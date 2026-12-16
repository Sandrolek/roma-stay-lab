(() => {
  // Тарифы за 6 ночей. free — последний день бесплатной отмены в марте.
  const homes = [
    {
      id: 1,
      name: "Casa Oliva",
      area: "Монти",
      min: 8,
      kitchen: true,
      base: 640,
      flex: 680,
      free: 6,
      info: "Светлая гостиная, отдельная спальня и окна во двор.",
    },
    {
      id: 2,
      name: "Studio Rosa",
      area: "Челио",
      min: 5,
      kitchen: true,
      base: 670,
      flex: 720,
      free: 7,
      info: "Студия с обеденной зоной и видом на тихую улицу.",
    },
    {
      id: 7,
      name: "Via Aurelia",
      area: "Эсквилино",
      min: 16,
      kitchen: true,
      base: 555,
      flex: 595,
      free: 5,
      info: "Просторная квартира с большим обеденным столом.",
    },
    {
      id: 5,
      name: "Nido Verde",
      area: "Монти",
      min: 9,
      kitchen: true,
      base: 590,
      flex: 635,
      free: 5,
      info: "Небольшая квартира с растениями и уголком для чтения.",
    },
    {
      id: 3,
      name: "Terrazza Sole",
      area: "Челио",
      min: 6,
      kitchen: false,
      base: 615,
      flex: 655,
      free: 7,
      info: "Солнечные апартаменты с террасой. Есть чайник и холодильник.",
    },
    {
      id: 8,
      name: "Casa Bianca",
      area: "Монти",
      min: 10,
      kitchen: true,
      base: 615,
      flex: 645,
      free: 3,
      info: "Квартира в светлых тонах с отдельной гостиной.",
    },
  ];
  const stage = document.getElementById("stage");
  const dates = "8–14 марта 2027 · 2 взрослых · 6 ночей";
  const brief =
    "Жильё целиком с кухней, до 10 минут пешком от Колизея. Бюджет до 700 € за 6 ночей. Бесплатная отмена как минимум по 5 марта включительно.";
  const state = {
    view: "intro",
    max: "",
    kitchen: false,
    near: false,
    free: false,
    sort: "default",
    home: null,
    rate: "",
    error: "",
  };
  const icon = (d) =>
    '<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    d +
    "</svg>";
  const pin = icon(
    '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  );
  const fork = icon(
    '<path d="M3 2v6q0 4 4 4t4-4V2M7 2v20M20 22V2q-5 3-5 12h5"/>',
  );
  const arrow = icon('<path d="M3 12h18m-7-7 7 7-7 7"/>');
  const check = icon('<path d="m3 12 6 6L21 5"/>');
  const info = (h) =>
    '<div class="line">' +
    pin +
    h.min +
    ' мин пешком до Колизея</div><div class="line">' +
    fork +
    (h.kitchen ? "Своя кухня" : "Без кухни") +
    "</div>";
  const cancel = (h) =>
    "Бесплатная отмена по " + h.free + " марта включительно";
  const button = (id, label, style = "primary") =>
    '<button class="' +
    style +
    '" data-act="' +
    id +
    '">' +
    label +
    "</button>";
  function intro() {
    return (
      '<section class="intro"><div class="copy"><div class="eyebrow">Италия &nbsp; / &nbsp; Рим</div><h1>Каникулы<br>в Риме</h1><p class="dates">' +
      dates +
      "</p><p>Вы едете в Рим вдвоём. Подберите и забронируйте подходящий вариант в учебном сервисе.</p><p>" +
      brief +
      "</p>" +
      (COUNTER_ID
        ? '<p class="small">С вашего согласия Яндекс.Метрика зафиксирует визит и шаги для учебного исследования. Запись экрана отключена.</p>' +
          button("yes", "Согласиться и начать " + arrow) +
          button("no", "Начать без аналитики", "text")
        : button("no", "Подобрать жильё " + arrow)) +
      '</div><div class="art"><img src="roma.svg" alt="Колизей и римские сосны в закатном свете"></div></section>'
    );
  }
  function progressHeader(n) {
    return (
      '<div class="progress" aria-label="Шаг ' +
      n +
      ' из 4">' +
      ["Жильё", "Тариф", "Проверка", "Готово"]
        .map(
          (s, i) =>
            '<span class="' +
            (i < n ? "active" : "") +
            '" ' +
            (i === n - 1 ? 'aria-current="step"' : "") +
            ">" +
            (i + 1) +
            ". " +
            s +
            "</span>",
        )
        .join("") +
      "</div>" +
      (n < 4 ? '<div class="brief"><b>Задача</b> ' + brief + "</div>" : "")
    );
  }
  function catalog() {
    return (
      progressHeader(1) +
      '<h1>Жильё в Риме</h1><p class="dates">' +
      dates +
      '</p><div class="filters"><label>Бюджет за поездку <span class="amount"><input id="max" type="number" min="0" inputmode="numeric" placeholder="Любой" value="' +
      state.max +
      '"> €</span></label>' +
      [
        ["kitchen", "Кухня"],
        ["near", "До 10 мин пешком"],
        ["free", "Отмена по 5 марта или позже"],
      ]
        .map(
          ([key, title]) =>
            '<label><input id="' +
            key +
            '" type="checkbox" ' +
            (state[key] ? "checked" : "") +
            ">" +
            title +
            "</label>",
        )
        .join("") +
      button("reset", "Сбросить", "text") +
      "</div>" +
      '<div class="sort"><b id="count" aria-live="polite"></b><select aria-label="Сортировка" id="sort">' +
      [
        ["default", "Рекомендуемые"],
        ["price", "Сначала дешевле"],
        ["near", "Ближе к Колизею"],
      ]
        .map(
          ([v, s]) =>
            '<option value="' +
            v +
            '" ' +
            (v === state.sort ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      '</select></div><div id="grid"></div>'
    );
  }
  function results() {
    const price = (h) => (state.free ? h.flex : h.base);
    const items = homes.filter(
      (h) =>
        (!state.max || price(h) <= Number(state.max)) &&
        (!state.kitchen || h.kitchen) &&
        (!state.near || h.min <= 10) &&
        (!state.free || h.free >= 5),
    );
    if (state.sort === "price") items.sort((a, b) => price(a) - price(b));
    if (state.sort === "near") items.sort((a, b) => a.min - b.min);
    document.getElementById("count").textContent =
      "Найдено вариантов · " + items.length;
    document.getElementById("grid").innerHTML =
      items
        .map(
          (h) =>
            '<button class="card" data-act="home" data-id="' +
            h.id +
            '"><img alt="" src="img/' +
            h.id +
            '.jpg"><span class="inside"><span class="area">' +
            h.area +
            " · жильё целиком</span><strong>" +
            h.name +
            "</strong>" +
            info(h) +
            '<span class="policy">' +
            cancel(h) +
            (state.free ? "" : " за " + h.flex + " €") +
            '</span><span class="price"><span>' +
            (state.free ? "" : "от ") +
            "<b>" +
            price(h) +
            " €</b> за 6 ночей</span>" +
            arrow +
            "</span></span></button>",
        )
        .join("") ||
      '<div class="empty">Под эти условия ничего не нашлось. Увеличьте бюджет или сбросьте фильтры. ' +
        button("reset", "Сбросить фильтры", "text") +
        "</div>";
  }
  function detail() {
    const h = state.home;
    return (
      progressHeader(2) +
      button("back", "← Все варианты", "text back") +
      '<section class="split"><div><img class="photo" src="img/' +
      h.id +
      '.jpg" alt="Интерьер ' +
      h.name +
      '"><p>' +
      h.info +
      '</p></div><div><div class="eyebrow">' +
      h.area +
      " · жильё целиком</div><h1>" +
      h.name +
      '</h1><p class="dates">' +
      dates +
      "</p>" +
      info(h) +
      "<h2>Тариф за 6 ночей</h2>" +
      ["base", "flex"]
        .map(
          (v) =>
            '<label class="rate"><input name="rate" value="' +
            v +
            '" type="radio" ' +
            (state.rate === v ? "checked" : "") +
            "><span>" +
            (v === "base" ? "Без возврата" : cancel(h)) +
            "</span><b>" +
            h[v] +
            " €</b></label>",
        )
        .join("") +
      '<p class="small">Все сборы включены.</p><div role="alert" id="warning"></div>' +
      button("checkout", "Проверить бронь " + arrow) +
      "</div></section>"
    );
  }
  function summary() {
    const h = state.home;
    return (
      '<div class="summary"><img src="img/' +
      h.id +
      '.jpg" alt=""><div><h2>' +
      h.name +
      " · " +
      h.area +
      "</h2><p>" +
      dates +
      "</p>" +
      info(h) +
      "<p>" +
      (state.rate === "base" ? "Без возврата" : cancel(h)) +
      "</p><b>Итого за 6 ночей со сборами · " +
      h[state.rate] +
      " €</b></div></div>"
    );
  }
  function render() {
    if (state.view === "intro") stage.innerHTML = intro();
    if (state.view === "catalog") {
      stage.innerHTML = catalog();
      results();
    }
    if (state.view === "detail") stage.innerHTML = detail();
    if (state.view === "checkout")
      stage.innerHTML =
        progressHeader(3) +
        button("back", "← Изменить тариф", "text back") +
        "<h1>Проверьте бронь</h1>" +
        summary() +
        '<p>Это учебное бронирование. Деньги не спишутся.</p><div id="warning" role="alert">' +
        state.error +
        "</div>" +
        button("confirm", "Подтвердить бронь " + arrow) +
        button("list", "Выбрать другое жильё", "text");
    if (state.view === "success")
      stage.innerHTML =
        progressHeader(4) +
        '<div class="success">' +
        check +
        " Все условия выполнены</div><h1>Учебная бронь подтверждена</h1><p>Спасибо за участие! Настоящая бронь не создана. Страницу можно закрыть.</p>" +
        summary();
    stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function go(view, evt) {
    if (state.view !== "intro") history.replaceState({ ...state }, "");
    state.view = view;
    state.error = "";
    if (view !== "success") history.pushState({ ...state }, "");
    else history.replaceState({ ...state }, "");
    render();
    if (evt) track(evt);
  }
  function validate() {
    const h = state.home,
      errors = [];
    if (!h.kitchen) errors.push("нужна кухня");
    if (h.min > 10) errors.push("путь дольше 10 минут");
    if (h[state.rate] > 700) errors.push("сумма превышает 700 €");
    if (state.rate !== "flex" || h.free < 5)
      errors.push("нужна бесплатная отмена минимум по 5 марта");
    return errors;
  }
  window.addEventListener("popstate", (e) => {
    if (state.view === "success" || !e.state) {
      location.reload();
      return;
    }
    Object.assign(state, e.state);
    render();
  });
  stage.addEventListener("input", (e) => {
    if (e.target.id === "max") {
      state.max = e.target.value;
      results();
    }
  });
  stage.addEventListener("change", (e) => {
    const el = e.target;
    if (el.name === "rate") {
      state.rate = el.value;
      document.getElementById("warning").textContent = "";
      track("rate_select");
      return;
    }
    if (state.view === "catalog") {
      state[el.id] = el.type === "checkbox" ? el.checked : el.value;
      results();
      track(el.id === "sort" ? "sort_change" : "filter_apply");
    }
  });
  stage.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    switch (b.dataset.act) {
      case "yes":
      case "no":
        startAnalytics(b.dataset.act === "yes");
        go("catalog", "catalog_open");
        break;
      case "reset":
        Object.assign(state, {
          max: "",
          kitchen: false,
          near: false,
          free: false,
          sort: "default",
        });
        render();
        track("filter_reset");
        break;
      case "home":
        state.home = homes.find((h) => h.id === +b.dataset.id);
        state.rate = "";
        go("detail", "stay_open");
        break;
      case "list":
      case "back":
        go(
          b.dataset.act === "back" && state.view === "checkout"
            ? "detail"
            : "catalog",
        );
        break;
      case "checkout":
        if (!state.rate) {
          document.getElementById("warning").textContent =
            "Выберите тариф за 6 ночей.";
          stage.querySelector("[name=rate]").focus();
          track("rate_missing");
          return;
        }
        go("checkout", "checkout_start");
        break;
      case "confirm": {
        const errors = validate();
        if (errors.length) {
          if (!state.error) track("booking_mismatch");
          state.error =
            "Проверьте условия — " +
            errors.join(", ") +
            ". Измените тариф или жильё.";
          document.getElementById("warning").textContent = state.error;
          document
            .getElementById("warning")
            .scrollIntoView({ block: "center" });
          return;
        }
        go("success", "booking_success");
        break;
      }
    }
  });
  render();
})();
