import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, push, set, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const products = [
  {
    id: "plugins", title: "TL Plugins", short: "PLUGINS", url: "https://plugin.toolgool.site/",
    description: "Каталог и плагины exteraGram", accent: "#ff5148", tint: "rgba(255,81,72,.11)", icon: "▧",
    topics: ["Не устанавливается", "Ошибка или вылет", "Не работает функция", "Вопрос по плагину", "Другое"],
    detailLabel: "Название плагина", detailPlaceholder: "Например, TL Quick Reply"
  },
  {
    id: "list", title: "TL List", short: "LIST", url: "https://tllist.toolgool.site/",
    description: "Сайт TL List и его функции", accent: "#c6a2ff", tint: "rgba(198,162,255,.12)", icon: "☷",
    topics: ["Не открывается сайт", "Ошибка на странице", "Не работает функция", "Предложение", "Другое"],
    detailLabel: "Раздел сайта", detailPlaceholder: "В каком разделе возникла проблема?"
  },
  {
    id: "answers", title: "TL Answers", short: "ANSWERS", url: "https://answers.toolgool.site/",
    description: "Материалы и функции TL Answers", accent: "#8ab4ff", tint: "rgba(138,180,255,.12)", icon: "◫",
    topics: ["Не получается войти", "Проблема с материалом", "Ошибка сайта", "Вопрос по функциям", "Другое"],
    detailLabel: "Материал или раздел", detailPlaceholder: "Можно оставить пустым"
  },
  {
    id: "other", title: "Другой проект TL", short: "OTHER", url: "",
    description: "Помощь по другим сайтам и проектам", accent: "#85d6b0", tint: "rgba(133,214,176,.11)", icon: "⌘",
    topics: ["Ошибка или сбой", "Вопрос по проекту", "Предложение", "Другое"],
    detailLabel: "Название проекта", detailPlaceholder: "Какой проект?"
  }
];

const appRoot = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const requestedProduct = params.get("product")?.toLowerCase();
const selectedProduct = products.find(item => item.id === requestedProduct);
const icons = {
  arrow: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4l6 6-6 6"/></svg>',
  external: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 12 4M6 4h6v6"/></svg>',
  back: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4m6 6-6-6 6-6"/></svg>'
};
const esc = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
const configReady = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.databaseURL && firebaseConfig.projectId && firebaseConfig.appId);
let database;
let auth;
if (configReady) {
  try {
    const firebaseApp = initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    database = getDatabase(firebaseApp);
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
}

function renderHome() {
  appRoot.innerHTML = `
    <section class="hero home-hero">
      <div class="hero-copy">
        <div class="eyebrow"><span class="eyebrow-line"></span> ОФИЦИАЛЬНАЯ ПОДДЕРЖКА TOOLGOOL</div>
        <h1>Чем помочь<span class="title-dot">?</span></h1>
        <p>Выбери проект, с которым нужна помощь. Мы направим обращение в нужную категорию.</p>
      </div>
      <div class="hero-mark" aria-hidden="true"><span>TL</span><i></i></div>
    </section>
    <section class="product-section" aria-labelledby="product-title">
      <div class="section-heading"><div><span class="section-kicker">НАЧАТЬ</span><h2 id="product-title">Выбери продукт</h2></div><span class="section-meta">${products.length} НАПРАВЛЕНИЯ</span></div>
      <div class="product-grid">
        ${products.map((product, index) => `
          <a class="product-card" style="--accent:${product.accent};--tint:${product.tint};--index:${index}" href="?product=${encodeURIComponent(product.id)}">
            <div class="product-top"><span class="product-icon" aria-hidden="true">${product.icon}</span><span class="product-code">${product.short}</span></div>
            <div class="product-copy"><h3>${product.title}</h3><p>${product.description}</p></div>
            <span class="card-arrow">${icons.arrow}</span>
          </a>`).join("")}
      </div>
    </section>
    <section class="help-note">
      <span class="note-icon" aria-hidden="true">i</span>
      <div><strong>Перед отправкой</strong><p>Опиши, что произошло, и укажи шаги, после которых появилась проблема. Не отправляй пароли, коды подтверждения и другие секретные данные.</p></div>
    </section>`;
}

function renderForm(product) {
  appRoot.style.setProperty("--accent", product.accent);
  appRoot.style.setProperty("--accent-tint", product.tint);
  appRoot.innerHTML = `
    <a class="back-link" href="./">${icons.back} <span>Все проекты</span></a>
    <section class="hero support-hero">
      <div class="hero-copy">
        <div class="eyebrow"><span class="eyebrow-line"></span> ЦЕНТР ПОДДЕРЖКИ <span class="hero-version">${product.short}</span></div>
        <h1>${esc(product.title)}<span class="title-dot">.</span></h1>
        <p>${esc(product.description)}. Расскажи, что случилось, и мы разберёмся.</p>
      </div>
      <a class="product-visit" href="${product.url || "./"}" ${product.url ? 'target="_blank" rel="noopener noreferrer"' : ""}>
        <span>ОТКРЫТЬ ПРОЕКТ</span>${icons.external}
      </a>
    </section>
    <div class="support-layout">
      <form class="ticket-form" id="ticket-form" novalidate>
        <div class="form-heading"><div><span class="section-kicker">НОВОЕ ОБРАЩЕНИЕ</span><h2>Расскажи подробнее</h2></div><span class="required-note"><b>*</b> обязательные поля</span></div>
        <input type="hidden" name="productId" value="${product.id}">
        <label class="field"><span>Тема обращения <b>*</b></span><select name="topic" required><option value="">Выбери категорию</option>${product.topics.map(topic => `<option value="${esc(topic)}">${esc(topic)}</option>`).join("")}</select></label>
        <label class="field"><span>${esc(product.detailLabel)}</span><input name="productDetail" maxlength="100" placeholder="${esc(product.detailPlaceholder)}"></label>
        <label class="field"><span>Коротко опиши проблему <b>*</b></span><input name="title" required minlength="5" maxlength="100" placeholder="Например: после обновления не открывается меню"></label>
        <label class="field"><span>Подробности <b>*</b></span><textarea name="description" required minlength="15" maxlength="3000" rows="6" placeholder="Что ты делал перед ошибкой? Что появилось на экране? Если есть текст ошибки, скопируй его сюда."></textarea><small class="field-hint">Не добавляй пароли, коды входа и личные данные.</small></label>
        <div class="field-pair">
          <label class="field"><span>Как к тебе обращаться</span><input name="name" maxlength="60" autocomplete="name" placeholder="Имя или ник"></label>
          <label class="field"><span>Контакт для ответа</span><input name="contact" maxlength="120" autocomplete="email" placeholder="@username или email"></label>
        </div>
        <label class="consent"><input type="checkbox" name="consent" required><span>Согласен отправить это сообщение владельцу проекта для ответа на обращение. <b>*</b></span></label>
        <div id="form-status" class="form-status" role="status" aria-live="polite" hidden></div>
        <button class="submit-button" type="submit"><span>Отправить обращение</span>${icons.arrow}</button>
        <p class="form-footnote">Обращению будет присвоен номер. Сохрани его после отправки.</p>
      </form>
      <aside class="support-aside">
        <div class="aside-card aside-product">
          <span class="aside-label">ОБРАЩЕНИЕ ПО ПРОЕКТУ</span>
          <div class="aside-product-name"><span class="aside-icon">${product.icon}</span><div><strong>${esc(product.title)}</strong><small>${esc(product.description)}</small></div></div>
          <a href="${product.url || "./"}" ${product.url ? 'target="_blank" rel="noopener noreferrer"' : ""}>Перейти к проекту ${icons.external}</a>
        </div>
        <div class="aside-card response-card"><span class="response-light"></span><div><strong>Что будет дальше?</strong><p>Обращение сохранится в системе поддержки. Укажи удобный контакт, если хочешь получить ответ лично.</p></div></div>
        <div class="privacy-note"><span aria-hidden="true">◇</span><p>Отправляй только информацию, нужную для решения проблемы. Секретные данные сюда писать не нужно.</p></div>
      </aside>
    </div>`;
  document.querySelector("#ticket-form").addEventListener("submit", event => submitTicket(event, product));
}

function showStatus(message, type = "error") {
  const status = document.querySelector("#form-status");
  status.className = `form-status ${type}`;
  status.textContent = message;
  status.hidden = false;
  status.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function submitTicket(event, product) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const submitButton = form.querySelector(".submit-button");
  const formData = new FormData(form);
  const payload = {
    productId: product.id,
    productName: product.title,
    topic: String(formData.get("topic") || ""),
    productDetail: String(formData.get("productDetail") || "").trim(),
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    name: String(formData.get("name") || "").trim(),
    contact: String(formData.get("contact") || "").trim(),
    pageUrl: location.href.slice(0, 500),
    userAgent: navigator.userAgent.slice(0, 300),
    status: "new",
    createdAt: serverTimestamp()
  };
  if (!configReady || !database || !auth) {
    showStatus("Firebase ещё не подключён. Заполни firebase-config.js, включи Anonymous Authentication и Realtime Database, затем повтори отправку.");
    return;
  }
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  submitButton.querySelector("span").textContent = "Отправляем…";
  try {
    const credential = await signInAnonymously(auth);
    payload.ownerUid = credential.user.uid;
    const ticketRef = push(ref(database, "supportTickets"));
    await set(ticketRef, payload);
    const ticketCode = ticketRef.key;
    const status = document.querySelector("#form-status");
    status.className = "form-status success";
    status.innerHTML = `Обращение отправлено. Номер: <strong>${esc(ticketCode)}</strong>. Сохрани его, чтобы сослаться на заявку.`;
    status.hidden = false;
    status.scrollIntoView({ behavior: "smooth", block: "nearest" });
    form.reset();
  } catch (error) {
    console.error("Ticket submission failed:", error);
    const message = error?.code === "auth/operation-not-allowed"
      ? "В Firebase не включён Anonymous Authentication. Включи его в Authentication → Sign-in method."
      : "Не получилось отправить обращение. Проверь подключение Firebase и правила Realtime Database.";
    showStatus(message);
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    submitButton.querySelector("span").textContent = "Отправить обращение";
  }
}

if (selectedProduct) {
  renderForm(selectedProduct);
} else if (requestedProduct) {
  appRoot.innerHTML = `<section class="not-found"><span class="section-kicker">ПРОЕКТ НЕ НАЙДЕН</span><h1>Не нашли такой раздел<span class="title-dot">.</span></h1><p>Проверь ссылку или выбери проект на главной.</p><a class="button-secondary" href="./">Показать проекты ${icons.arrow}</a></section>`;
} else {
  renderHome();
}
