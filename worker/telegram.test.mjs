import assert from "node:assert/strict";
import test from "node:test";
import worker from "./telegram.mjs";

const env = {
  SITE_ORIGIN: "https://example.org",
  INVITE_KEY: "test-invitation-please-ignore",
  BOT_TOKEN: "fake",
  CHAT_ID: "123",
};
const answer = { id: "dinner", date: "2099-12-31", time: "19:30" };
function call(data = answer, headers = {}, method = "POST", config = env) {
  const request = new Request("https://example.net", {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: env.SITE_ORIGIN,
      Authorization: "Bearer " + env.INVITE_KEY,
      ...headers,
    },
    body: method === "POST" ? JSON.stringify(data) : undefined,
  });
  return worker.fetch(request, config);
}

test("All nine cards produce distinct, valid replies", () => {
  assert.equal(plan.ideas.length, 9);
  assert.equal(new Set(plan.ideas.map(idea => idea.id)).size, 9);
  for (const { id, title } of plan.ideas) {
    const selection = { id, date: "", time: "" };
    assert.equal(meeting.check(selection), "");
    assert.ok(meeting.message(selection).includes(title));
  }
});

test("Additional places are distinct and included in the Telegram reply", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  for (const extraIds of [null, "ice", ["dinner"], ["ice", "ice"], ["custom"]]) {
    assert.equal((await call({ ...answer, extraIds })).status, 400);
  }
  assert.equal((await call({ ...answer, extraIds: ["ice", "secret"] })).status, 200);
  assert.equal(network.mock.calls.length, 1);
  const { text } = JSON.parse(network.mock.calls[0].arguments[1].body);
  assert.match(text, /«Ужин вдвоём», «Каток», «Мой сюрприз»/);
});

test("Moscow day boundary, leap days and optional fields", () => {
  const now = new Date("2028-02-28T21:05:00Z");
  assert.equal(meeting.today(now), "2028-02-29");
  const check = (date, time) => meeting.check({ id: "walk", date, time }, now);
  assert.equal(check("", ""), "");
  assert.equal(check("", "18:00"), "");
  assert.equal(check("2028-02-29", ""), "");
  assert.equal(check("2028-02-29", "00:06"), "");
  assert.ok(check("2028-02-28", ""));
  assert.ok(check("2028-02-29", "00:05"));
  assert.ok(check("2029-02-29", "15:30"));
  assert.ok(check("", "24:00"));
});

test("CORS, key and payload are checked before contacting Telegram", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("No traffic expected"); });
  const cors = await call(answer, {}, "OPTIONS");
  assert.equal(cors.status, 204);
  assert.equal(cors.headers.get("access-control-allow-origin"), env.SITE_ORIGIN);
  assert.equal((await call(answer, { Origin: "https://other.invalid" })).status, 403);
  assert.equal((await call(answer, { Authorization: "" })).status, 403);
  assert.equal((await call(answer, {}, "GET")).status, 405);
  assert.equal((await call(answer, {}, "POST", { ...env, BOT_TOKEN: "" })).status, 503);
  assert.equal((await call(answer, { "Content-Type": "text/plain" })).status, 415);
  for (const data of [null, {}, { ...answer, id: "custom" }, { ...answer, date: "2099-02-30" },
    { ...answer, time: "20:88" }, { ...answer, date: "1998-01-01" }, { ...answer, time: [] }]) {
    assert.equal((await call(data)).status, 400);
  }
  assert.equal(network.mock.calls.length, 0);
});

test("Only validated content reaches the configured recipient", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  const result = await call({ ...answer, chat_id: "other", text: "spam" });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { ok: true });
  assert.equal(network.mock.calls.length, 1);
  const [url, options] = network.mock.calls[0].arguments;
  assert.equal(url, "https://api.telegram.org/botfake/sendMessage");
  const { chat_id, text } = JSON.parse(options.body);
  assert.equal(chat_id, "123");
  assert.match(text, /Ужин вдвоём/);
  assert.match(text, /31 декабря 2099/);
  assert.match(text, /19:30 мск/);
  assert.doesNotMatch(text, /spam/);
});

test("Telegram errors and network failures never report success", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: false }));
  assert.equal((await call()).status, 502);
  network.mock.mockImplementation(async () => { throw new Error("network error"); });
  const failure = await call();
  assert.equal(failure.status, 502);
  assert.deepEqual(await failure.json(), { ok: false });
});
