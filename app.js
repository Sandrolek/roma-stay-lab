(() => {
  const $ = (sel) => document.querySelector(sel);
  const stage = $("#stage"),
    modal = $("#modal");
  const svg = (key, n = 20) =>
    `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
  const btn = (act, txt, cls = "", attrs = "") =>
    `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${txt}</button>`;
  const labelled = (act, key, label, extra = "") =>
    btn(act, svg(key), "round", `aria-label="${label}" ${extra}`);
  const selected = (b) => (b ? "selected" : ""),
    checked = (b) => (b ? "checked" : "");
  const fmt = (d, style = { month: "short", day: "numeric" }) =>
    new Date(d)
      .toLocaleDateString("ru-RU", { ...style, timeZone: "UTC" })
      .replace(/\.$/, "");
  const full = (d) => fmt(d, { day: "numeric", month: "long" });
  function dates(q) {
    const a = q.start,
      b = q.end;
    return (
      (a.slice(0, 7) === b.slice(0, 7)
        ? Number(a.slice(8))
        : fmt(a) +
          (a.slice(0, 4) !== b.slice(0, 4) ? " " + a.slice(0, 4) : "")) +
      " – " +
      fmt(b) +
      " " +
      b.slice(0, 4)
    );
  }
  function ru(n, words) {
    const k = n % 10;
    return (
      n +
      " " +
      words.split(" ")[
        n % 100 >= 11 && n % 100 <= 14
          ? 2
          : k === 1
            ? 0
            : k >= 2 && k <= 4
              ? 1
              : 2
      ]
    );
  }
  const nights = (n) => ru(n, "ночь ночи ночей"),
    guests = (n) => ru(n, "гость гостя гостей"),
    count = (n) => ru(n, "вариант варианта вариантов");
  const eur = (n) =>
    n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " €";
  const home = (id) => homes.find((h) => h.id === id);
  const defaults = () => ({
    min: "",
    max: "",
    unit: "total",
    types: [],
    features: [],
    cancel: false,
    stars: 0,
    beds: 1,
    landmark: -1,
    walk: 0,
  });
  const today = new Date().toLocaleDateString("sv-SE");
  const emptyQuery = () => ({ start: "", end: "", area: "", guests: null });
  let state = {
    view: "catalog",
    q: emptyQuery(),
    f: defaults(),
    sort: "default",
    id: 0,
    rate: "",
    origin: "catalog",
    scroll: 0,
  };
  let draft,
    month,
    cal,
    started = !invited;
  const load = (k) => {
    try {
      return JSON.parse(localStorage.getItem("casa3:" + k) || "[]");
    } catch {
      return [];
    }
  };
  const store = (k, data) => {
    try {
      localStorage.setItem("casa3:" + k, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  };
  const validDay = (d) =>
    typeof d === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d));
  const validTrip = (t) =>
    t &&
    home(t.id) &&
    t.q &&
    validDay(t.q.start) &&
    validDay(t.q.end) &&
    t.q.start < t.q.end &&
    (areas.includes(t.q.area) || t.q.area === "") &&
    Number.isInteger(t.q.guests) &&
    t.q.guests >= 1 &&
    t.q.guests <= 6 &&
    ["base", "flex"].includes(t.rate);
  let favs = [].concat(load("favs")).filter(home),
    trips = [].concat(load("trips")).filter(validTrip);
  const brief = `<p>Вы едете вдвоём в Рим <b>с 8 по 14 марта 2027 года</b>. Выберите и подтвердите жильё целиком с кухней. До Колизея должно быть не больше 10 минут пешком.</p><p>На шесть ночей у вас <b>700 €</b> с учётом сборов. Планы могут измениться, поэтому нужна бесплатная отмена как минимум по 5 марта включительно.</p>`;
  function invitation() {
    stage.innerHTML = `<div class="wrap welcome"><section><div class="kicker">Задание</div><h1>Жильё в Риме</h1>${brief}
 <div class="consent"><details><summary>Разрешить статистические cookie? ${svg("Info", 16)}</summary><p>Если разрешите, Яндекс.Метрика зафиксирует шаги на сайте, параметры подтверждённого варианта и расхождения с заданием. Запись экрана отключена. Отказ не ограничит поиск.</p></details>
 </div>
 <div class="start">${btn("yes", "Разрешить и начать", "primary")}${btn("no", "Начать без них", "primary")}</div></section><img src="roma.svg" alt=""></div>`;
  }

  function nav() {
    $("#nav").innerHTML = started
      ? [
          ["catalog", "Search", "Поиск"],
          ["favorites", "Heart", "Избранное"],
          ["trips", "BriefcaseBusiness", "Поездки"],
          ["brief", "NotebookPen", "Задание"],
        ]
          .map(([act, ic, text]) =>
            btn(
              act,
              svg(ic, 19) +
                `<span>${text}</span>` +
                (act === "favorites" && favs.length
                  ? `<b>${favs.length}</b>`
                  : ""),
              "",
              `aria-label="${text}" ${state.view === act ? 'aria-current="page"' : ""}`,
            ),
          )
          .join("")
      : "";
  }
  const cases = ["Колизей", "Фонтан Треви", "Метро", "Пантеон"];
  const order = {
    default: "Рекомендуемые",
    cheap: "Сначала дешевле",
    rating: "По рейтингу",
    close: "Ближе к ориентиру",
  };
  function search() {
    const q = state.q;
    return `<section class="banner"><div class="wrap">
 <div class="goal"><div class="kicker">Задание</div><h1>Жильё в Риме</h1>${brief}</div>
 <div class="search">
 ${[
   ["area", "MapPin", "Район", q.area || "Любой район"],
   [
     "dates",
     "CalendarDays",
     "Даты поездки",
     q.start ? dates(q) : "Выберите даты",
   ],
   [
     "people",
     "UsersRound",
     "Гости",
     q.guests ? guests(q.guests) : "Сколько гостей?",
   ],
 ]
   .map(([key, ic, label, value]) =>
     btn(
       key,
       svg(ic, 23) +
         `<span><small>${label}</small><strong>${value}</strong></span>` +
         svg("ChevronDown", 16),
       "field" +
         ({ area: q.area, dates: q.start, people: q.guests }[key]
           ? ""
           : " placeholder"),
     ),
   )
   .join("")}
 ${btn("find", svg("Search") + "Найти", "primary")}</div></div></section>`;
  }
  function options(items, current) {
    return items
      .map(
        ([v, label]) =>
          `<option value="${v}" ${selected(v == current)}>${label}</option>`,
      )
      .join("");
  }
  function filterCount(f) {
    return (
      f.types.length +
      f.features.length +
      Number(f.cancel) +
      Number(!!f.stars) +
      Number(f.beds > 1) +
      Number(f.landmark >= 0) +
      Number(!!(f.min || f.max))
    );
  }
  function filters(f) {
    const dated = !!state.q.start;
    const group = (title, html) =>
      `<fieldset><legend>${title}</legend>${html}</fieldset>`;
    const box = (key, value, label, on) =>
      `<label class="tick"><input type="checkbox" data-key="${key}" value="${value}" ${checked(on)}>${label}</label>`;
    return `<div class="filterBody">${group(
      "Стоимость, €",
      `${
        dated
          ? `<div class="seg">${[
              ["total", "За поездку"],
              ["night", "За ночь"],
            ]
              .map(([v, s]) =>
                btn(
                  "unit",
                  s,
                  "",
                  `data-v="${v}" aria-pressed="${f.unit === v}"`,
                ),
              )
              .join("")}</div>`
          : "<small>За ночь без сбора за уборку</small>"
      }
 <div class="prices">${["min", "max"].map((k, i) => `<label>${i ? "До" : "От"}<input type="number" step="any" min="0" max="1000000" inputmode="numeric" placeholder="${i ? "∞" : "0"}" data-key="${k}" value="${f[k]}"></label>`).join("")}</div><small>${dated ? "С учётом всех сборов" : "Выберите даты для расчёта за поездку"}</small>`,
    )}
 ${group("Тип жилья", types.map((s, i) => box("types", i, s, f.types.includes(i))).join(""))}
 ${group(
   "Оценка гостей",
   `<select aria-label="Оценка гостей" data-key="stars">${options(
     [
       [0, "Любая"],
       [4.7, "От 4,7"],
       [4.8, "От 4,8"],
       [4.9, "От 4,9"],
     ],
     f.stars,
   )}</select>`,
 )}
 ${group(
   "Удобства",
   Object.entries(amenities)
     .map(([v, [s]]) => box("features", v, s, f.features.includes(v)))
     .join(""),
 )}
 ${group("Условия тарифа", box("cancel", 1, "Бесплатная отмена", f.cancel))}
 ${group(
   "Пешком до ориентира",
   `<select data-key="landmark" aria-label="Ориентир">${options([[-1, "Выберите ориентир"], ...Object.entries(cases)], f.landmark)}</select>
 <select aria-label="Время пешком" data-key="walk" ${f.landmark < 0 ? "disabled" : ""}>${options([[0, "Любое время"], ...[5, 10, 15, 20, 30].map((v) => [v, `До ${v} минут`])], f.walk)}</select>`,
 )}
 ${group(
   "Кровати",
   `<select data-key="beds" aria-label="Минимум кроватей">${options(
     [
       [1, "Любое количество"],
       [2, "От двух"],
       [3, "От трёх"],
       [4, "От четырёх"],
     ],
     f.beds,
   )}</select>`,
 )}
 ${btn("reset", "Сбросить фильтры", "link")}</div>`;
  }
  function listed(f = state.f) {
    const q = state.q;
    const amount = (h) => {
      if (!q.start) return nightPrice(h, f);
      const c = quote(h, q, f.cancel ? "flex" : "base");
      return f.unit === "total"
        ? c.total
        : Math.round((100 * c.total) / c.nights) / 100;
    };
    const result = homes.filter(
      (h) =>
        (state.view !== "favorites" || favs.includes(h.id)) &&
        (!q.area || q.area === h.area) &&
        (!q.guests || h.capacity >= q.guests) &&
        (!f.types.length || f.types.includes(types.indexOf(h.type))) &&
        f.features.every((k) => h.features.includes(k)) &&
        h.rating >= f.stars &&
        h.beds >= f.beds &&
        (!f.cancel || h.extra) &&
        (!f.walk || h.walk[f.landmark] <= f.walk) &&
        (!f.min || amount(h) >= +f.min) &&
        (!f.max || amount(h) <= +f.max),
    );
    const sorts = {
      cheap: (a, b) => amount(a) - amount(b),
      rating: (a, b) => b.rating - a.rating,
      close: (a, b) => a.walk[f.landmark] - b.walk[f.landmark],
    };
    if (state.sort === "close" && f.landmark < 0) return result;
    return sorts[state.sort] ? result.sort(sorts[state.sort]) : result;
  }
  function heart(h) {
    const on = favs.includes(h.id);
    return btn(
      "heart",
      svg("Heart", 20),
      "heart",
      `aria-label="${on ? "Убрать из избранного" : "В избранное"} · ${h.name}" aria-pressed="${on}" data-id="${h.id}"`,
    );
  }
  const rating = (h) =>
    `<span class="rating">${svg("Star", 15)}${h.rating.toFixed(2).replace(".", ",")}</span>`;
  const facts = (h) =>
    `до ${h.capacity} гостей · ${ru(h.beds, "кровать кровати кроватей")}`;
  function nightPrice(h, f) {
    return Math.round(100 * (h.nightly + (f.cancel ? h.extra / 6 : 0))) / 100;
  }
  function card(h, i) {
    const f = state.f,
      c = state.q.start ? quote(h, state.q, f.cancel ? "flex" : "base") : null;
    return `<article class="card"><button class="open" data-act="open" data-id="${h.id}">
 <span class="pic"><img src="img/${h.id}.jpg" alt="" loading="${i < 6 ? "eager" : "lazy"}"></span>
 <span class="title"><strong>${h.name}</strong>${rating(h)}</span>
 <span>${h.type} · ${h.area}</span><span>${facts(h)}</span>
 ${f.landmark >= 0 ? `<span>${cases[f.landmark]} · ${h.walk[f.landmark]} мин пешком</span>` : ""}
 ${
   c
     ? `${c.until ? `<span class="good">Отмена по ${full(c.until)} включительно</span>` : ""}
 <span class="price"><b>${f.unit === "total" ? eur(c.total) : eur(c.total / c.nights)}</b> за ${f.unit === "total" ? nights(c.nights) : "ночь"}</span>
 <span class="night">${f.unit === "total" ? eur(c.total / c.nights) + " за ночь" : eur(c.total) + " за " + nights(c.nights)}</span>`
     : `
 ${f.cancel ? '<span class="good">Бесплатная отмена</span>' : ""}
 <span class="price"><b>${eur(nightPrice(h, f))}</b> за ночь</span>
 <span class="night">${h.fee ? "Уборка за весь срок · " + eur(h.fee) : "Без доплаты за уборку"}</span>`
 }
 </button>${heart(h)}</article>`;
  }
  function applied(f) {
    const chips = [];
    const chip = (label, key, index = "") =>
      chips.push(
        btn(
          "unset",
          label + svg("X", 14),
          "chip",
          `data-key="${key}" data-i="${index}" aria-label="Убрать фильтр ${label}"`,
        ),
      );
    if (f.min || f.max)
      chip(
        [f.min ? "От " + f.min : "", f.max ? "до " + f.max : ""]
          .filter(Boolean)
          .join(" ") +
          " € за " +
          (state.q.start && f.unit === "total" ? "поездку" : "ночь"),
        "price",
      );
    f.types.forEach((v, i) => chip(types[v], "types", i));
    f.features.forEach((v, i) => chip(amenities[v][0], "features", i));
    if (f.stars) chip("От " + f.stars + " ★", "stars");
    if (f.cancel) chip("Бесплатная отмена", "cancel");
    if (f.landmark >= 0)
      chip(
        cases[f.landmark] + (f.walk ? " · до " + f.walk + " мин" : ""),
        "landmark",
      );
    if (f.beds > 1) chip("Кровати · от " + f.beds, "beds");
    return chips.join("");
  }
  function showJump() {
    const jump = $("#jump");
    if (jump) jump.hidden = $("#count").getBoundingClientRect().bottom >= 0;
  }
  window.addEventListener("scroll", showJump, { passive: true });
  function results() {
    if (state.f.landmark < 0 && state.sort === "close") state.sort = "default";
    $("#sort").innerHTML = options(
      Object.entries(order).filter(
        ([k]) => k !== "close" || state.f.landmark >= 0,
      ),
      state.sort,
    );
    const list = listed(),
      n = filterCount(state.f);
    $("#jump").textContent = "К результатам · " + list.length;
    showJump();
    $("#applied").innerHTML = applied(state.f);
    $("#count").textContent =
      state.view === "favorites"
        ? "Избранное · " + list.length
        : count(list.length);
    $("#mobileFilters").innerHTML =
      svg("SlidersHorizontal", 17) + "Фильтры" + (n ? " · " + n : "");
    $("#grid").innerHTML =
      list.map(card).join("") ||
      `<div class="empty"><h2>${state.view === "favorites" && !favs.length ? "Здесь пока пусто" : "Нет подходящего жилья"}</h2><p>${state.view === "favorites" && !favs.length ? "Нажмите на сердце рядом с жильём, чтобы вернуться к нему позже." : "Попробуйте изменить район, число гостей или условия поиска."}</p>${btn("all", "Показать всё жильё", "primary")}</div>`;
  }
  function catalog() {
    stage.innerHTML =
      search() +
      `<div class="wrap layout" id="matches"><aside class="filters"><div class="row"><b>${svg("SlidersHorizontal", 18)} Фильтры</b>${btn("reset", "Сбросить", "link")}</div>${filters(state.f)}</aside><button id="jump" data-act="find" class="primary" hidden></button>
 <section class="list"><div class="row tools"><h2 id="count" aria-live="polite"></h2><button id="mobileFilters" data-act="filters"></button>
 <label class="order">${svg("ArrowDownUp", 16)}<select id="sort" aria-label="Сортировка"></select>${svg("ChevronDown", 15)}</label></div><div id="applied"></div><div id="grid"></div></section></div>`;
    results();
  }
  const back = (act, label) => btn(act, svg("ArrowLeft", 17) + label, "back");
  const when = (q) => dates(q) + " · " + guests(q.guests);
  const policy = (c) =>
    c.until
      ? "Бесплатная отмена по " + full(c.until) + " включительно"
      : "Без возврата";
  function detail() {
    const h = home(state.id);
    stage.innerHTML = `<section class="wrap page">
 ${back("return", state.origin === "favorites" ? "В избранное" : "К результатам поиска")}
 <div class="row"><h1>${h.name}</h1>${heart(h)}</div>
 <div class="subtitle">${rating(h)} <span>${h.area}, Рим · ${h.type} · ${["Комната", "Отель"].includes(h.type) ? "Отдельная комната" : "Жильё целиком"} · ${facts(h)}</span></div>
 <div class="split"><div><img class="mainPhoto" src="img/${h.id}.jpg" alt="Интерьер ${h.name}">
 <p>${h.description}</p><h2>Удобства</h2><div class="features">${h.features.map((k) => `<span>${svg(amenities[k][1])}${amenities[k][0]}</span>`).join("")}</div>
 <h2>Что рядом</h2>${cases.map((label, i) => `<div class="row place"><span>${svg(i === 2 ? "TrainFront" : "Landmark", 18)}${label}</span>${h.walk[i]} мин пешком</div>`).join("")}
 </div><div class="panel"></div></div></section>`;
    panel();
  }
  function panel() {
    const h = home(state.id),
      q = state.q;
    const ready = q.start && q.end && q.guests;
    const fields = `<div class="tripFields">
      ${btn("dates", svg("CalendarDays", 17) + (q.start ? dates(q) : "Выберите даты"), "tripField")}
      ${btn("people", svg("UsersRound", 17) + (q.guests ? guests(q.guests) : "Укажите гостей"), "tripField")}
    </div>`;
    const el = $(".panel");
    if (!ready) {
      el.innerHTML = `<h2>${q.start ? "От " + eur(quote(h, q, "base").total) + " за " + nights(daysBetween(q.start, q.end)) : "От " + eur(h.nightly) + " за ночь"}</h2>
      <p>${!q.start && !q.guests ? "Укажите даты и число гостей" : q.start ? "Укажите число гостей" : "Выберите даты"}, чтобы увидеть тарифы.</p>${fields}`;
      return;
    }
    el.innerHTML = `<h2>Тариф за ${nights(daysBetween(q.start, q.end))}</h2>${fields}
 ${(h.extra ? ["base", "flex"] : ["base"])
   .map((rate) => {
     const c = quote(h, q, rate);
     return `<label class="rate"><input type="radio" name="rate" value="${rate}" ${checked(state.rate === rate)}><span><b>${rate === "flex" ? "Гибкий" : "Базовый"}</b><small>${policy(c)}</small></span><strong>${eur(c.total)}</strong></label>`;
   })
   .join("")}
 <div id="breakdown"></div><div role="alert" id="warning"></div>
 ${btn("checkout", "К оформлению " + svg("ArrowRight"), "primary wide")}`;
    breakdown();
  }
  function bill(h, q, rate) {
    const c = quote(h, q, rate);
    return `<div class="bill"><div>${eur(h.nightly)} × ${nights(c.nights)}<span>${eur(c.rent)}</span></div>
 ${h.fee ? `<div>Уборка<span>${eur(h.fee)}</span></div>` : ""}${c.extra ? `<div>Гибкий тариф<span>${eur(c.extra)}</span></div>` : ""}
 <div><b>Итого</b><b>${eur(c.total)}</b></div></div>`;
  }
  function breakdown() {
    $("#breakdown").innerHTML = state.rate
      ? bill(home(state.id), state.q, state.rate)
      : "<p>Все сборы включены в стоимость.</p>";
  }
  function summary({ id, q, rate }) {
    const h = home(id),
      c = quote(h, q, rate);
    return `<div class="summary"><img src="img/${id}.jpg" alt=""><div><h2>${h.name}</h2>${h.area}, Рим · ${h.type}</div></div>
 <div class="place">${svg("CalendarDays")}${when(q)}</div>
 <div class="place">${svg("Clock3")}${policy(c)}</div>
 ${bill(h, q, rate)}`;
  }
  function review(done) {
    stage.innerHTML = `<section class="wrap page narrow">${done ? svg("CircleCheck", 44) : back("detail", "Изменить тариф")}
 <h1>${done ? "Поездка сохранена" : "Проверьте детали"}</h1>${summary(state)}
 <p>${done ? "Вариант доступен в разделе «Поездки» в этом браузере." : "Вы сохраните выбор в этом браузере. Жильё не резервируется, оплата не требуется."}</p>
 <div id="warning" role="alert"></div>${done ? btn("trips", "Мои поездки", "primary") : btn("confirm", "Подтвердить выбор", "primary")} ${btn("return", "Вернуться к поиску", "link")}</section>`;
  }
  function plans() {
    stage.innerHTML = `<section class="wrap page narrow"><h1>Мои поездки</h1><p>${trips.length ? "Сохранено в этом браузере. Жильё не зарезервировано." : "Здесь появятся варианты, которые вы подтвердите при оформлении."}</p>
 ${trips.map((t, i) => `<section class="saved">${summary(t)}<div class="row">${btn("reopen", "Посмотреть жильё", "link", `data-i="${i}"`)}${labelled("remove", "Trash2", "Удалить из поездок", `data-i="${i}"`)}</div></section>`).join("")}
 ${btn("catalog", "Найти жильё", "primary")}</section>`;
  }
  function render(y = 0) {
    nav();
    if (!started) invitation();
    else if (["catalog", "favorites"].includes(state.view)) catalog();
    else if (state.view === "detail") detail();
    else if (state.view === "trips") plans();
    else review(state.view === "done");
    stage.focus({ preventScroll: true });
    window.scrollTo(0, y);
  }
  function remember() {
    history.replaceState({ ...state, y: window.scrollY }, "");
  }
  function go(view, patch = {}, y = 0) {
    remember();
    Object.assign(state, patch, { view });
    history.pushState({ ...state, y }, "");
    render(y);
  }
  history.scrollRestoration = "manual";
  window.addEventListener("popstate", (e) => {
    modal.close();
    if (e.state) {
      state = e.state;
      render(state.y);
    }
  });
  function show(title, html, cls = "") {
    modal.className = cls;
    modal.innerHTML = `<div class="row dialogTitle"><h2 id="modalTitle">${title}</h2>${labelled("close", "X", "Закрыть")}</div>${html}`;
    if (!modal.open) modal.showModal();
  }
  function calendar() {
    let first = month,
      offset = (new Date(first).getUTCDay() + 6) % 7;
    let days = [];
    for (
      let day = first;
      day.slice(0, 7) === first.slice(0, 7);
      day = shiftDay(day, 1)
    ) {
      const on = day === cal.start || day === cal.end;
      days.push(
        btn(
          "day",
          Number(day.slice(8)),
          on ? "on" : day > cal.start && day < cal.end ? "between" : "",
          `data-v="${day}" aria-pressed="${on}" aria-label="${full(day)}" ${day < today ? "disabled" : ""}`,
        ),
      );
    }
    const next = shiftDay(first, 32).slice(0, 7) + "-01";
    show(
      "Даты поездки",
      `<div class="row month">${labelled("month", "ChevronLeft", "Предыдущий месяц", `data-v="${shiftDay(first, -1).slice(0, 7)}-01" ${first <= today ? "disabled" : ""}`)}
 <b>${fmt(first, { month: "long", year: "numeric" })}</b>${labelled("month", "ChevronRight", "Следующий месяц", `data-v="${next}"`)}</div>
 <div class="week">${"Пн Вт Ср Чт Пт Сб Вс"
   .split(" ")
   .map((d) => `<small>${d}</small>`)
   .join("")}${"<i></i>".repeat(offset)}${days.join("")}</div>
 <div class="row bottom"><span aria-live="polite">${!cal.start ? "Выберите заезд" : cal.end ? dates(cal) : "Заезд " + fmt(cal.start) + " · Выберите выезд"}</span>${btn("saveDates", "Готово", "primary", cal.end ? "" : "disabled")}</div>${state.q.start ? btn("clearDates", "Сбросить даты", "link") : ""}`,
    );
  }
  function updateSearch(q) {
    modal.close();
    const f = state.f;
    if (q.start && !state.q.start) f.unit = f.min || f.max ? "night" : "total";
    if (q.start === "" && f.unit === "total") {
      f.min = "";
      f.max = "";
    }
    state.q = { ...state.q, ...q };
    if (state.view === "detail") {
      state.rate = "";
      panel();
    } else catalog();
    remember();
    track("filter_apply");
  }
  function updateFilters() {
    if (draft) {
      $("#apply").textContent = "Показать · " + count(listed(draft).length);
    } else {
      results();
      remember();
    }
  }
  function changeFilter(el) {
    const f = draft || state.f,
      k = el.dataset.key;
    if (Array.isArray(f[k])) {
      const v = k === "types" ? +el.value : el.value;
      f[k] = el.checked ? [...f[k], v] : f[k].filter((i) => i !== v);
    } else if (k === "min" || k === "max") {
      f[k] = el.value ? String(Math.max(0, Math.min(1e6, +el.value))) : "";
    } else f[k] = el.type === "checkbox" ? el.checked : +el.value;
    if (k === "landmark") {
      if (f.landmark < 0) f.walk = 0;
      const walk = el.closest("fieldset").querySelector('[data-key="walk"]');
      walk.disabled = f.landmark < 0;
      walk.value = f.walk;
    }
    updateFilters();
  }
  document.addEventListener("input", (e) => {
    if (e.target.type === "number" && e.target.dataset.key)
      changeFilter(e.target);
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.name === "rate") {
      state.rate = el.value;
      $("#warning").textContent = "";
      breakdown();
      remember();
      track("rate_select");
    } else if (el.id === "sort") {
      state.sort = el.value;
      results();
      remember();
      track("sort_change");
    } else if (el.dataset.key) {
      if (el.type !== "number") changeFilter(el);
      else el.value = (draft || state.f)[el.dataset.key];
      if (!draft) track("filter_apply");
    }
  });
  modal.addEventListener("close", () => {
    draft = null;
  });
  function showFilters() {
    show(
      "Фильтры",
      `<div class="scroll">${filters(draft)}</div><div class="row bottom">${btn("reset", "Сбросить", "link")}${btn("apply", "Показать · " + count(listed(draft).length), "primary", 'id="apply"')}</div>`,
      "drawer",
    );
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const { act, v, id, i } = b.dataset;
    switch (act) {
      case "yes":
      case "no":
        started = true;
        startAnalytics(act === "yes");
        render();
        remember();
        track("catalog_open");
        break;
      case "brief":
        show("Задание", brief + btn("close", "К поездке", "primary"));
        break;
      case "about":
        show(
          "О Casa Roma",
          `<p>Здесь можно сравнить жильё в Риме и составить план поездки. Цены, расстояния и оценки приведены для примера. Предложения вымышлены.</p><p>Избранное и поездки хранятся только в вашем браузере. Сервис не отправляет заявки владельцам и не принимает оплату.</p>`,
        );
        break;
      case "close":
        modal.close();
        break;
      case "area":
        show(
          "Район Рима",
          ["", ...areas]
            .map((s, i) =>
              btn(
                "district",
                (s || "Весь Рим") + (s === state.q.area ? svg("Check") : ""),
                "district",
                `data-i="${i}"`,
              ),
            )
            .join(""),
        );
        break;
      case "district":
        updateSearch({ area: areas[+i - 1] || "" });
        break;
      case "people":
        show(
          "Количество гостей",
          `${state.view === "detail" ? `<p>Здесь могут остановиться до ${home(state.id).capacity} гостей.</p>` : ""}<div class="guests">${[1, 2, 3, 4, 5, 6].map((n) => btn("number", n, "", `aria-pressed="${n === state.q.guests}" data-v="${n}" ${state.view === "detail" && n > home(state.id).capacity ? "disabled" : ""}`)).join("")}</div>${state.q.guests ? btn("clearGuests", "Сбросить число гостей", "link") : ""}`,
        );
        break;
      case "clearGuests":
        updateSearch({ guests: null });
        break;
      case "number":
        updateSearch({ guests: +v });
        break;
      case "dates":
        cal = { ...state.q };
        month = (cal.start || today).slice(0, 7) + "-01";
        calendar();
        break;
      case "month":
        month = v;
        calendar();
        break;
      case "day":
        if (!cal.start || cal.end || v <= cal.start) {
          cal.start = v;
          cal.end = "";
        } else cal.end = v;
        calendar();
        break;
      case "clearDates":
        updateSearch({ start: "", end: "" });
        break;
      case "saveDates":
        updateSearch(cal);
        break;
      case "find":
        results();
        $("#matches").scrollIntoView({ block: "start" });
        break;
      case "filters":
        draft = structuredClone(state.f);
        showFilters();
        break;
      case "apply":
        state.f = draft;
        draft = null;
        modal.close();
        catalog();
        $("#matches").scrollIntoView();
        remember();
        track(filterCount(state.f) ? "filter_apply" : "filter_reset");
        break;
      case "unset": {
        const k = b.dataset.key;
        if (k === "price") {
          state.f.min = "";
          state.f.max = "";
        } else if (Array.isArray(state.f[k])) state.f[k].splice(+i, 1);
        else state.f[k] = defaults()[k];
        if (k === "landmark") state.f.walk = 0;
        catalog();
        remember();
        track("filter_apply");
        break;
      }
      case "reset":
        if (draft) {
          draft = defaults();
          showFilters();
          modal.querySelector(".scroll").scrollTop = 0;
        } else {
          state.f = defaults();
          catalog();
          remember();
          $("#matches").scrollIntoView();
          track("filter_reset");
        }
        break;
      case "unit": {
        const f = draft || state.f;
        if (f.unit === v) break;
        const mult =
          daysBetween(state.q.start, state.q.end) ** (v === "total" ? 1 : -1);
        for (const k of ["min", "max"])
          if (f[k] !== "") f[k] = String(Math.round(f[k] * mult * 100) / 100);
        f.unit = v;
        b.closest(".filterBody").outerHTML = filters(f);
        updateFilters();
        if (!draft) track("filter_apply");
        break;
      }
      case "all":
        go("catalog", {
          f: defaults(),
          q: emptyQuery(),
          sort: "default",
        });
        track("filter_reset");
        break;
      case "catalog":
      case "favorites":
      case "trips":
        if (started) go(act);
        break;
      case "heart": {
        const n = +id;
        favs = favs.includes(n) ? favs.filter((x) => x !== n) : [...favs, n];
        store("favs", favs);
        nav();
        if (state.view === "favorites") results();
        else b.outerHTML = heart(home(n));
        break;
      }
      case "open":
      case "reopen": {
        const t = act === "reopen" ? trips[+i] : { id: +id, q: state.q };
        go("detail", {
          id: t.id,
          q: t.q,
          origin: state.view === "favorites" ? "favorites" : "catalog",
          scroll: act === "open" ? window.scrollY : 0,
          rate: "",
        });
        track("stay_open");
        break;
      }
      case "return":
        go(state.origin, {}, state.scroll);
        break;
      case "detail":
        go("detail");
        break;
      case "checkout":
        if (!state.rate) {
          $("#warning").textContent = "Выберите тариф, чтобы продолжить.";
          stage.querySelector("input").focus();
          track("rate_missing");
          break;
        }
        go("checkout");
        track("checkout_start");
        break;
      case "confirm": {
        const { id, q, rate } = state;
        const next = [
          { id, q, rate },
          ...trips.filter(
            (t) =>
              !(
                t.id === id &&
                t.q.start === q.start &&
                t.q.end === q.end &&
                t.q.guests === q.guests
              ),
          ),
        ];
        if (!store("trips", next)) {
          $("#warning").textContent =
            "Не удалось сохранить поездку. Разрешите хранение данных в браузере.";
          break;
        }
        trips = next;
        recordChoice(home(id), q, rate);
        state.view = "done";
        render();
        remember();
        break;
      }
      case "remove":
        show(
          "Удалить поездку?",
          `<p>${home(trips[+i].id).name} · ${dates(trips[+i].q)}</p>` +
            btn("delete", "Удалить", "primary", `data-i="${i}"`) +
            btn("close", "Отмена", "link"),
        );
        break;
      case "delete":
        trips.splice(+i, 1);
        store("trips", trips);
        modal.close();
        plans();
        break;
    }
  });
  render();
  remember();
})();
