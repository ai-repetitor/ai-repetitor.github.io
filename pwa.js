/* AI Repetitor — "Ilovani o'rnatish" (Android/Chrome + iPhone Safari) */
(() => {
  "use strict";
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ua = navigator.userAgent, isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios|chrome|android/i.test(ua);
  const lang = () => { const l = LS.get("am_lang"); return ["uz", "ru", "en"].includes(l) ? l : "uz"; };
  const TX = {
    uz: { t: "Ilovani o'rnatish", h: "Bosh ekranga qo'shish", s1: "Safari pastidagi <b>Ulashish</b> tugmasini (⬆️) bosing", s2: "«<b>Bosh ekranga qo'shish</b>» (Add to Home Screen) ni tanlang", s3: "Yuqori o'ngdagi «<b>Qo'shish</b>» ni bosing", n: "Eslatma: iPhone'da faqat Safari brauzeridan qo'shish mumkin.", ok: "Tushundim", inst: "O'rnatish", d: "Telefoningizga o'rnating — ilova kabi tez ochiladi va to'liq ekranda ishlaydi." },
    ru: { t: "Установка приложения", h: "Добавить на главный экран", s1: "Нажмите кнопку <b>«Поделиться»</b> (⬆️) внизу Safari", s2: "Выберите «<b>На экран «Домой»</b>» (Add to Home Screen)", s3: "Нажмите «<b>Добавить</b>» вверху справа", n: "Примечание: на iPhone добавить можно только из Safari.", ok: "Понятно", inst: "Установить", d: "Установите на телефон — открывается как приложение, на весь экран." },
    en: { t: "Install the app", h: "Add to Home Screen", s1: "Tap the <b>Share</b> button (⬆️) at the bottom of Safari", s2: "Choose “<b>Add to Home Screen</b>”", s3: "Tap “<b>Add</b>” at the top right", n: "Note: on iPhone you can only add it from Safari.", ok: "Got it", inst: "Install", d: "Install it on your phone — opens like an app, full screen." }
  };

  const css = document.createElement("style");
  css.textContent = `#pwa{position:fixed;inset:0;z-index:100;display:none;align-items:flex-end;justify-content:center;padding:16px;background:rgba(23,20,31,.5);backdrop-filter:blur(3px)}
#pwa.show{display:flex}@media(min-width:560px){#pwa{align-items:center}}
.pwa-c{position:relative;background:#fff;color:#17141F;border-radius:26px;width:min(420px,100%);padding:24px 22px 20px;box-shadow:0 30px 80px -20px rgba(0,0,0,.45);animation:pwaup .3s ease;font-family:'Onest',system-ui,sans-serif}
@keyframes pwaup{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.pwa-c h2{font-size:20px;letter-spacing:-.02em;margin:0 28px 4px 0;display:flex;gap:10px;align-items:center}.pwa-c h2 img{width:34px;height:34px;border-radius:10px}
.pwa-c p.d{color:#756F82;font-size:14px;margin:0 0 14px}.pwa-c h3{font-size:15.5px;margin:0 0 10px}
.pwa-x{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:10px;background:#F3F0F8;color:#3B3647;font-size:15px;border:0;cursor:pointer}
.pwa-s{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:10px}.pwa-s li{display:flex;gap:12px;align-items:flex-start;font-size:14.5px;line-height:1.45}
.pwa-s i{font-style:normal;width:26px;height:26px;border-radius:9px;background:#FFE9F0;color:#B3124A;font-weight:800;display:grid;place-items:center;flex:none;font-size:13px}
.pwa-n{background:#FFF6E6;border:1px solid #F6DFAE;color:#7A5300;border-radius:12px;padding:9px 12px;font-size:13px;margin-bottom:14px}
.pwa-b{width:100%;border:0;border-radius:13px;padding:12px;font:inherit;font-weight:700;background:#17141F;color:#fff;cursor:pointer}.pwa-b.acc{background:#E4205F}
html[data-theme="dark"] .pwa-c{background:#1B1822;color:#F3F0F8}html[data-theme="dark"] .pwa-x{background:#2C2739;color:#F3F0F8}`;
  document.head.appendChild(css);

  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", () => { LS.set("pwa_done", "1"); close(); });

  function close() { const m = document.getElementById("pwa"); if (m) m.classList.remove("show"); LS.set("pwa_seen", String(Date.now())); }
  function open(force) {
    if (standalone()) return;
    const L = TX[lang()]; let m = document.getElementById("pwa");
    if (!m) { m = document.createElement("div"); m.id = "pwa"; document.body.appendChild(m); m.addEventListener("click", ev => { if (ev.target === m) close(); }); }
    let body;
    if (isIOS) {
      body = `<h3>📲 ${L.h}</h3><ol class="pwa-s"><li><i>1</i><span>${L.s1}</span></li><li><i>2</i><span>${L.s2}</span></li><li><i>3</i><span>${L.s3}</span></li></ol><div class="pwa-n">${L.n}</div><button class="pwa-b" data-ok>${L.ok}</button>`;
    } else if (deferred) {
      body = `<p class="d">${L.d}</p><button class="pwa-b acc" data-go>📲 ${L.inst}</button>`;
    } else if (force) {
      body = `<p class="d">${L.d}</p><ol class="pwa-s"><li><i>1</i><span>Chrome / Edge: ⋮ menyu</span></li><li><i>2</i><span>«${L.inst}» / «Add to Home screen»</span></li></ol><button class="pwa-b" data-ok>${L.ok}</button>`;
    } else return;
    m.innerHTML = `<div class="pwa-c"><button class="pwa-x" data-ok aria-label="close">✕</button><h2><img src="logo.png" alt="">${L.t}</h2>${body}</div>`;
    m.classList.add("show");
    m.querySelectorAll("[data-ok]").forEach(b => b.onclick = close);
    const g = m.querySelector("[data-go]"); if (g) g.onclick = async () => { try { deferred.prompt(); await deferred.userChoice; } catch (e) {} deferred = null; close(); };
  }
  window.showInstall = () => open(true);

  // Birinchi tashrifda (kirish turi yopilgach) ko'rsatamiz; keyin 7 kunda bir marta eslatamiz
  function auto() {
    if (standalone() || LS.get("pwa_done")) return;
    const seen = +LS.get("pwa_seen") || 0; if (seen && Date.now() - seen < 7 * 864e5) return;
    if (isIOS && !isSafari) return; // iPhone'da Safari bo'lmasa ko'rsatmaymiz
    const tour = document.getElementById("tour"), busy = tour && tour.style.display && tour.style.display !== "none";
    if (busy) return setTimeout(auto, 1500);
    if (!isIOS && !deferred) return setTimeout(() => { if (deferred) open(); }, 2500);
    open();
  }
  window.addEventListener("load", () => setTimeout(auto, 3500));
})();
