// Аналитика только на опубликованном сайте и после согласия участника.
const COUNTER_ID =
  location.hostname === "sandrolek.github.io" &&
  location.pathname.startsWith("/roma-stay-lab/")
    ? 115195044
    : 0;
const params = new URLSearchParams(location.search);
const debug = params.has("debug") || params.has("_ym_debug");
const log = [];
let enabled = false;
function showLog() {
  if (!params.has("debug")) return;
  const panel = document.getElementById("debug");
  panel.hidden = false;
  panel.textContent =
    (enabled
      ? "Вызовы Метрики № " + COUNTER_ID
      : "Локальная проверка · без отправки") +
    "\n" +
    log.map((name, i) => i + 1 + ". " + name).join("\n");
  panel.scrollTop = panel.scrollHeight;
}
function startAnalytics(consent) {
  enabled = Boolean(COUNTER_ID && consent);
  if (!enabled) return;
  window.ym =
    window.ym ||
    function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
  window.ym.l = Date.now();
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://mc.yandex.ru/metrika/tag.js?id=" + COUNTER_ID;
  document.head.appendChild(script);
  window.ym(COUNTER_ID, "init", {
    ssr: true,
    referrer: document.referrer,
    url: location.href,
    clickmap: false,
    trackLinks: false,
    webvisor: false,
    accurateTrackBounce: true,
    params: { run_type: debug ? "check" : "study_v2" },
  });
}
function track(name, details = {}) {
  if (params.has("debug")) {
    log.push(
      details.booking_attempt ? name + "\n" + details.booking_attempt : name,
    );
  }
  if (enabled)
    window.ym(COUNTER_ID, "reachGoal", name, {
      ...details,
      run_type: debug ? "check" : "study_v2",
    });
  showLog();
}
showLog();

// Условия конкретного приглашения. Результат не влияет на доступные тарифы и сохранение поездки.
const invited = params.get("trip") === "rome";
// Один набор проверок определяет и исход, и все расхождения с заданием.
function choiceErrors(h, q, price) {
  const errors = {};
  if (q.start !== "2027-03-08" || q.end !== "2027-03-14")
    errors["Другие даты"] = q.start + " — " + q.end;
  if (q.guests !== 2) errors["Другое число гостей"] = String(q.guests);
  if (!["Студия", "Апартаменты", "Дом"].includes(h.type))
    errors["Жильё не целиком"] = h.type;
  if (!h.features.includes("kitchen"))
    errors["Нет кухни"] = "Кухня отсутствует";
  if (h.walk[0] > 10) errors["Далеко от Колизея"] = h.walk[0] + " мин пешком";
  if (price.total > 700)
    errors["Превышен бюджет"] = "+" + (price.total - 700) + " €";
  if (!price.until) errors["Нет бесплатной отмены"] = "Без возврата";
  else if (price.until < "2027-03-05")
    errors["Отмена заканчивается раньше срока"] = price.until;
  return errors;
}

function recordChoice(h, q, rate) {
  if (!invited) return;
  const price = quote(h, q, rate);
  const errors = choiceErrors(h, q, price);
  if (Object.keys(errors).length === 0) {
    track("booking_success");
    return;
  }
  // Метрика объединяет параметры визита. Связываем все детали одной
  // попытки в строке, чтобы не смешать их при повторном подтверждении.
  const tariff = rate === "flex" ? "Гибкий" : "Базовый";
  const time = new Date().toLocaleTimeString("ru-RU", {
    timeZone: "Europe/Moscow",
  });
  const reasons = Object.entries(errors).map(([reason, value]) =>
    reason === "Нет кухни" || reason === "Нет бесплатной отмены"
      ? reason
      : reason + " (" + value + ")",
  );
  track("booking_mismatch", {
    booking_errors: errors,
    booking_home: h.name,
    booking_rate: tariff,
    booking_total_eur: price.total,
    booking_attempt: [
      time,
      h.name,
      tariff,
      price.total + " €",
      reasons.join(", "),
    ].join(" · "),
  });
}
