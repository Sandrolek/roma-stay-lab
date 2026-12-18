// Аналитика только на опубликованном сайте и после согласия участника.
const COUNTER_ID = location.hostname === "sandrolek.github.io" && location.pathname.startsWith("/roma-stay-lab/") ? 115195044 : 0;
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
    params: { run_type: debug ? "check" : "study" },
  });
}
function track(name) {
  log.push(name);
  if (enabled)
    window.ym(COUNTER_ID, "reachGoal", name, {
      run_type: debug ? "check" : "study",
    });
  showLog();
}
showLog();
