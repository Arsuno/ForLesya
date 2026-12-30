import "../docs/plan.js";

export default {
  async fetch(request, env) {
    if (!env.SITE_ORIGIN || request.headers.get("Origin") !== env.SITE_ORIGIN) {
      return new Response(null, { status: 403 });
    }
    const headers = {
      "Access-Control-Allow-Origin": env.SITE_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Cache-Control": "no-store",
      "Vary": "Origin",
    };
    const reply = status => Response.json({ ok: status === 200 }, { status, headers });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply(405);
    if (!env.BOT_TOKEN || !env.CHAT_ID || !env.INVITE_KEY || env.INVITE_KEY.length < 20) {
      return reply(503);
    }
    if (request.headers.get("Authorization") !== "Bearer " + env.INVITE_KEY) return reply(403);
    if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415);
    if (Number(request.headers.get("Content-Length")) > 512) return reply(413);

    let answer;
    try {
      answer = await request.json();
      if (!answer || meeting.check(answer)) return reply(400);
    } catch {
      return reply(400);
    }

    // Only the predefined idea and a validated date/time can reach a single configured chat.
    try {
      const result = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/sendMessage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.CHAT_ID, text: meeting.message(answer) }),
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      return reply(result.ok && (await result.json()).ok === true ? 200 : 502);
    } catch {
      return reply(502);
    }
  },
};
