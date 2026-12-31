// Этот файл виден всем посетителям. Токен бота и ключ приглашения сюда не добавлять.
globalThis.plan = {
  name: "Леся",
  telegram: "", // Имя пользователя без @ для ручной отправки.
  endpoint: "", // Адрес Worker, например https://date.example.workers.dev
  ideas: [
    { id: "dinner", title: "Ужин вдвоём", detail: "Выберем уютный ресторан на Патриарших и закажем две разные пасты, чтобы пробовать друг у друга." },
    { id: "cinema", title: "Кинотеатр)", detail: "Выберем фильм, возьмём большой попкорн на двоих и займём последний ряд." },
    { id: "walk", title: "На твой выбор)", detail: "Лесь, куда тебе давно хотелось сходить? Выбирай место, а я всё организую)" },
    { id: "ice", title: "Каток", detail: "Возьмём коньки и будем держаться за руки. Даже если вдруг научимся кататься!" },
    { id: "fair", title: "Гум-Ярмарка", detail: "Прогуляемся между нарядными домиками на Красной площади, согреемся горячим чаем и выберем игрушку на ёлку." },
    { id: "cocoa", title: "Шоколадница", detail: "Заглянем в «Шоколадницу» за горячим шоколадом. А потом выберем друг другу по десерту." },
    { id: "tavern", title: "Ведьмачье кафе", detail: "Заглянем в таверну после долгой дороги. Закажем по зелью и сыграем в гвинт. Проигравший угощает десертом)" },
    { id: "capybara", title: "Капибара кафе", detail: "Познакомимся с капибарами и попробуем перенять у них умение никуда не спешить. А потом обнимемся так же, как они на картинке)" },
    { id: "secret", title: "Мой сюрприз", detail: "Место пока останется секретом. Ты просто одевайся потеплее, а я всё придумаю!" },
  ],
};

// Одна проверка для страницы и сервера. Время встречи всегда московское.
globalThis.meeting = {
  today(now = new Date()) {
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(now);
  },
  check({ id, extraIds = [], date, time }, now = new Date()) {
    if (!Array.isArray(extraIds) || extraIds.length >= plan.ideas.length) return "Проверь выбранные места.";
    const ids = [id, ...extraIds];
    if (new Set(ids).size !== ids.length || ids.some(key => !plan.ideas.some(idea => idea.id === key))) {
      return "Проверь выбранные места.";
    }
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
  titles({ id, extraIds = [] }) {
    return [id, ...extraIds].map(key => plan.ideas.find(idea => idea.id === key).title);
  },
  message(answer) {
    return "Я согласна на свидание! ♥\nМой выбор — «" + meeting.titles(answer).join("», «") + "»\n" + meeting.when(answer);
  },
};
