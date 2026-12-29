// Этот файл виден всем посетителям. Токен бота и ключ приглашения сюда не добавлять.
globalThis.plan = {
  name: "Леся",
  telegram: "", // Имя пользователя без @ для ручной отправки.
  endpoint: "", // Адрес Worker, например https://date.example.workers.dev
  ideas: [
    { id: "dinner", title: "Ужин вдвоём", detail: "Выберем уютный ресторан на Патриарших и закажем две разные пасты, чтобы пробовать друг у друга." },
    { id: "cinema", title: "Кино в ГУМе", detail: "Последний ряд, большой попкорн на двоих и прогулка по Красной площади после сеанса." },
    { id: "walk", title: "Огни Москвы", detail: "Пройдём по Никольской под гирляндами до Зарядья. Я буду греть твои руки в своих карманах." },
    { id: "ice", title: "Каток на ВДНХ", detail: "Возьмём коньки и будем держаться за руки. Даже если вдруг научимся кататься!" },
    { id: "wheel", title: "Солнце Москвы", detail: "Поднимемся над вечерним городом на колесе обозрения и поищем сверху наши любимые места." },
    { id: "cocoa", title: "Какао на Арбате", detail: "Заглянем в маленькую кофейню за горячим шоколадом. А потом выберем друг другу по десерту." },
    { id: "gallery", title: "Третьяковка", detail: "Найдём по картине, которая напоминает нам друг о друге, и расскажем почему." },
    { id: "city", title: "Москва-Сити", detail: "Встретим закат на смотровой площадке и сделаем первую фотографию для нашего альбома." },
    { id: "secret", title: "Сюрприз", detail: "Место пока останется секретом. Ты просто одевайся потеплее, а я всё придумаю!" },
  ],
};

// Одна проверка для страницы и сервера. Время встречи всегда московское.
globalThis.meeting = {
  today(now = new Date()) {
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(now);
  },
  check({ id, date, time }, now = new Date()) {
    if (!plan.ideas.some(idea => idea.id === id)) return "Выбери вариант свидания.";
    if (typeof date !== "string" || typeof time !== "string") return "Проверь дату и время.";
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "Проверь время.";
    if (!date) return "";
    const day = new Date(date + "T00:00:00Z");
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(day) || day.toISOString().slice(0, 10) !== date)
      return "Проверь дату.";
    if (date < meeting.today(now)) return "Выбери сегодня или день в будущем.";
    if (time && new Date(date + "T" + time + ":00+03:00") <= now)
      return "Это время уже прошло. Выбери другое.";
    return "";
  },
  when({ date, time }) {
    const day = date && new Date(date + "T12:00:00Z").toLocaleDateString("ru-RU", {
      timeZone: "Europe/Moscow", day: "numeric", month: "long", year: "numeric",
    });
    if (day && time) return day + " в " + time + " мск";
    if (day) return day + " · время выберем вместе";
    if (time) return time + " мск · день выберем вместе";
    return "О дне и времени договоримся вместе";
  },
  message(answer) {
    const idea = plan.ideas.find(item => item.id === answer.id);
    return "Я согласна на свидание! ♥\nМой выбор — «" + idea.title + "»\n" + meeting.when(answer);
  },
};
