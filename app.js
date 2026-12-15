import { firebaseConfig } from "./firebase-config.js";
import { firebaseConfig as reviewsFirebaseConfig } from "./firebase-reviews-config.js?v=2";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, push, set, get, update, remove, query, orderByChild, equalTo, onValue, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseRequiredKeys = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
const firebaseMissingKeys = firebaseRequiredKeys.filter(key => typeof firebaseConfig?.[key] !== "string" || !firebaseConfig[key].trim());
const firebaseReady = firebaseMissingKeys.length === 0;
let auth = null, db = null, authInitialPromise = Promise.resolve(null), firebaseInitError = null;
let reviewAuth = null, reviewDb = null, reviewAuthInitialPromise = Promise.resolve(null), reviewInitError = null;
if (!firebaseReady) firebaseInitError = new Error(`Missing Firebase Web app fields: ${firebaseMissingKeys.join(", ")}`);
if (firebaseReady) {
  try { const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getDatabase(app); authInitialPromise = new Promise(resolve => { const unsubscribe = onAuthStateChanged(auth, user => { unsubscribe(); resolve(user); }); }); }
  catch (error) { firebaseInitError = error; console.error("Firebase initialization failed", error); }
}
try {
  const reviewsApp = initializeApp(reviewsFirebaseConfig, "tl-reviews-admin");
  reviewAuth = getAuth(reviewsApp);
  reviewDb = getDatabase(reviewsApp);
  reviewAuthInitialPromise = new Promise(resolve => {
    const unsubscribe = onAuthStateChanged(reviewAuth, user => { unsubscribe(); resolve(user); });
  });
} catch (error) {
  reviewInitError = error;
  console.error("TL Reviews Firebase initialization failed", error);
}

const products = {
  plugins: { id:"plugins", title:"TL Plugins", code:"TL / PLUGINS", description:"Каталог и плагины для exteraGram", url:"https://plugin.toolgool.site/", accent:"#ff453a", topics:["Плагин не устанавливается","Ошибка или вылет","Не работает функция","Вопрос по плагину","Другое"], detailLabel:"Название плагина", detailPlaceholder:"Например, TL Quick Reply", theme:"plugins", eyebrow:"PLUGIN SUPPORT // TOOLGOOL" },
  gdps: { id:"gdps", title:"TL GDPS", code:"TL / GDPS", description:"Приватный сервер Geometry Dash", url:"https://tlgdps.duckdns.org/", accent:"#b3ff54", topics:["Не получается подключиться","Проблема с установкой","Ошибка в игре","Вопрос по серверу","Предложение","Другое"], detailLabel:"Устройство и версия игры", detailPlaceholder:"Например, Android 14, Geometry Dash 2.2", theme:"gdps", eyebrow:"PLAYER SUPPORT // TL GDPS" },
  nexora: { id:"nexora", title:"NEXORA", code:"NEXORA / SUPPORT", description:"Социальная сеть и проект экосистемы Toolgool", url:"https://tlnexora.duckdns.org/", logo:"https://tlnexora.duckdns.org/image/icon.png", accent:"#8b9dff", topics:["Не получается войти","Ошибка или сбой","Проблема с профилем","Вопрос по функциям","Идея или предложение","Другое"], detailLabel:"Раздел или функция", detailPlaceholder:"Например, вход или профиль", theme:"nexora", eyebrow:"ПОДДЕРЖКА // NEXORA" },
  nexora_ai: { id:"nexora_ai", title:"NEXORA AI", code:"NEXORA AI / SUPPORT", description:"Справочный ИИ-помощник экосистемы NEXORA", url:"https://tlnexora-ai.duckdns.org/", logo:"https://tlnexora.duckdns.org/image/icon.png", accent:"#87a6ff", topics:["Не работает ответ","Проблема с интерфейсом","Вопрос по возможностям","Идея или предложение","Другое"], detailLabel:"Вопрос или тема", detailPlaceholder:"Например, ответ на вопрос о правилах", theme:"nexora-ai", eyebrow:"NEXORA INTELLIGENCE // SUPPORT" },
  tlschool: { id:"tlschool", title:"TL School", code:"TL SCHOOL / SUPPORT", description:"Расписание, звонки и учебные инструменты", url:"https://tlschool.duckdns.org/", logo:"https://raw.githubusercontent.com/toolgool2021-coder/TL-Schedules/main/pwa-icon.png", accent:"#b9f582", topics:["Ошибка в расписании","Не работает таймер","Проблема с отображением","Вопрос по функциям","Идея или предложение","Другое"], detailLabel:"Раздел или устройство", detailPlaceholder:"Например, расписание на Android", theme:"school", eyebrow:"TL SCHEDULES // SUPPORT" },
  tlwebsite: { id:"tlwebsite", title:"TL Website", code:"TOOLGOOL.SITE / SUPPORT", description:"Личный сайт Toolgool и переходы к проектам", url:"https://toolgool.site/", logo:"https://toolgool.site/images/icon.jpg", accent:"#c3fb65", topics:["Ссылка не работает","Проблема с отображением","Не открывается раздел","Вопрос по сайту","Другое"], detailLabel:"Страница или ссылка", detailPlaceholder:"Например, раздел проектов", theme:"website", eyebrow:"PERSONAL SPACE // SUPPORT" },
  answers: { id:"answers", title:"TL Answers", brandLabel:"ПРОСТРАНСТВО КЛАССА", code:"TL ANSWERS / SUPPORT", description:"Учебные материалы и общение класса в одном месте", url:"https://answers.toolgool.site/", logo:"", accent:"#c3fb65", topics:["Не получается войти","Проблема с материалом","Ошибка или сбой","Вопрос по функциям","Другое"], detailLabel:"Раздел или материал", detailPlaceholder:"Например, вход или публикация", theme:"answers", eyebrow:"TL / CLASS WORKSPACE" },
  other: { id:"other", title:"Другие проекты", code:"TL / SUPPORT", description:"Общий вопрос или помощь по другому проекту Toolgool", url:"", accent:"#c65b38", topics:["Ошибка или сбой","Вопрос по проекту","Идея или предложение","Другое"], detailLabel:"Какой проект?", detailPlaceholder:"Напиши название проекта", theme:"hub", eyebrow:"ОБЩАЯ ПОДДЕРЖКА // TOOLGOOL" }
};
const ADMIN_UID = "Ry9R5dDIfFVkVDXHPoKNun6MZTi2";
const REVIEW_ADMIN_UID = "Ec3x4NJPz2UrstMyKoAMvKZACYy1";
const appRoot = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const requestedProduct = params.get("product")?.toLowerCase();
const requestedTicket = params.get("ticket");
const isAdmin = params.get("admin") === "1";
const icons = {
  arrow:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4l6 6-6 6"/></svg>',
  external:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 12 4M6 4h6v6"/></svg>',
  back:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4m6 6-6-6 6-6"/></svg>',
};
let messagesOff=null, liveOff=null, currentTicket=null, currentRole="customer";
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const setTheme = (theme, product=null) => { document.body.dataset.theme=theme; document.documentElement.style.setProperty("--route-accent",product?.accent||(theme==="gdps"?"#b3ff54":theme==="plugins"?"#ff453a":"#c65b38")); };
const dateText = value => Number.isFinite(Number(value)) ? new Date(Number(value)).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}) : "только что";
const statusText = s => ({new:"Новая",in_progress:"В работе",answered:"Есть ответ",closed:"Закрыта"}[s]||"Новая");
const statusClass = s => ({new:"new",in_progress:"working",answered:"answered",closed:"closed"}[s]||"new");
function firebaseErrorText(error, flow="general") {
  const code = error?.code || "";
  if (error?.message === "firebase-not-ready") return "Firebase не настроен. Открой firebase-config.js и вставь значения из Firebase Console → Project settings → General → Your apps → Web app.";
  if (error === firebaseInitError && firebaseMissingKeys.length) return `В firebase-config.js не заполнены обязательные поля Web-приложения Firebase: ${firebaseMissingKeys.join(", ")}.`;
  if (firebaseInitError && error === firebaseInitError) return "Не удалось запустить Firebase. Проверь Web-конфигурацию в firebase-config.js и соответствие Firebase SDK настройкам проекта.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Firebase не принял email или пароль. Проверь данные и убедись, что пользователь создан в Authentication → Users.";
  if (code === "auth/user-not-found") return "Этот email ещё не зарегистрирован в Firebase Authentication → Users.";
  if (code === "auth/invalid-email") return "Проверь формат email адреса.";
  if (code.includes("api-key-not-valid") || code.includes("invalid-api-key")) return "API-ключ Firebase не подходит этому проекту. Сверь firebase-config.js с Web-конфигурацией приложения в настройках Firebase.";
  if (code === "auth/operation-not-allowed") return flow === "admin" ? "Включи Email/Password в Firebase Authentication → Sign-in method." : "Включи Anonymous в Firebase Authentication → Sign-in method.";
  if (code === "auth/unauthorized-domain") return "Домен support.toolgool.site не разрешён. Добавь его в Authentication → Settings → Authorized domains.";
  if (code === "auth/network-request-failed") return "Firebase не отвечает по сети. Проверь интернет и попробуй ещё раз.";
  if (code === "auth/too-many-requests") return "Firebase временно ограничил вход после нескольких попыток. Попробуй позже.";
  if (code === "auth/user-disabled") return "Этот аккаунт отключён в Firebase Authentication.";
  if (code.toLowerCase().includes("permission-denied")) return "Firebase запретил доступ к базе. Проверь опубликованные Realtime Database Rules и права UID администратора.";
  if (code === "NETWORK_ERROR") return "Не удалось связаться с Firebase по сети. Проверь интернет и повтори попытку.";
  if (code === "auth/invalid-api-key" || code === "auth/api-key-not-valid") return "Firebase отклонил API-ключ. Сверь firebase-config.js с Web-конфигурацией приложения в Firebase Console.";
  return code ? `Ошибка Firebase (${code}). Проверь настройки проекта и повтори попытку.` : "Не удалось связаться с Firebase. Проверь настройки проекта и интернет.";
}

function header(theme="hub", product=null) {
  const gdps=theme==="gdps", branded=product&&product.id!=="other"&&!["plugins","gdps"].includes(product.id);
  const brand=gdps
    ? '<img class="gdps-brand-mark" src="./assets/tl-gdps-logo.jpg" alt=""><span>TL<span class="brand-faded"> / </span>GDPS <small>SUPPORT</small></span>'
    : theme==="plugins"
      ? '<img class="plugin-brand-mark" src="./assets/tl-plugins-mark.svg" alt="" width="34" height="34"><span>TL<span class="brand-dot">.</span> PLUGINS <small>SUPPORT</small></span>'
      : branded
        ? `${product.logo?`<span class="project-header-mark">${projectMark(product)}</span>`:""}<span class="project-header-name">${esc(product.brandLabel||product.title)} <small>${esc(product.id==="answers"?"TL ANSWERS · SUPPORT":"SUPPORT")}</small></span>`
        : '<span>TOOLGOOL <small>SUPPORT STUDIO</small></span>';
  const cls=gdps?"site-header gdps-header":theme==="plugins"?"topbar plugin-topbar":branded?`topbar project-topbar theme-${theme}`:"topbar hub-topbar";
  return `<header class="${cls}"><a class="brand" href="./" aria-label="Центр поддержки">${brand}</a><nav class="header-actions" aria-label="Навигация">${product?.url?`<a class="site-link" href="${product.url}" target="_blank" rel="noopener noreferrer"><span>Открыть проект</span>${icons.external}</a>`:""}<a class="inbox-link" href="?requests=1"><span>Мои обращения</span></a></nav></header>`;
}

function projectMark(product){
  if(product.id==="plugins") return '<img src="./assets/tl-plugins-mark.svg" alt="" width="34" height="34">';
  if(product.id==="gdps") return '<img src="./assets/tl-gdps-logo.jpg" alt="" width="34" height="34">';
  if(product.logo) return `<img src="${esc(product.logo)}" alt="" width="40" height="40" loading="lazy" onerror="this.hidden=true">`;
  return `<span class="text-project-mark" aria-hidden="true">${product.id==="other"?"ДРУГОЕ":esc(product.title)}</span>`;
}
function projectCard(product,index){
  const id=product.id, label=id==="nexora_ai"?"NEXORA AI":id==="tlwebsite"?"TL WEBSITE":id==="tlschool"?"TL SCHOOL":id.toUpperCase();
  return `<a class="hub-card card-project card-${esc(id)}" href="?product=${encodeURIComponent(id)}" style="--i:${index};--card-accent:${esc(product.accent)}"><span class="card-index">${String(index+1).padStart(2,"0")} / ${esc(label)}</span><span class="hub-card-symbol project-logo">${projectMark(product)}</span><span class="hub-card-title">${esc(product.title)}</span><span class="hub-card-desc">${esc(product.description)}</span><span class="hub-card-arrow">${icons.arrow}</span></a>`;
}

function renderHome(){
  setTheme("hub");
  const cards=[products.plugins,products.gdps,products.nexora,products.nexora_ai,products.tlschool,products.tlwebsite,products.answers,products.other];
  appRoot.innerHTML=`
  ${header()}
  <main class="hub-shell">
    <section class="hub-hero">
      <div class="hero-copy"><div class="hub-kicker"><span class="kicker-line"></span> TL SUPPORT STUDIO <span class="kicker-index">01 / ${String(cards.length).padStart(2,"0")}</span></div>
        <h1>Давай<br><em>разберёмся.</em></h1>
        <p>Выбери проект, по которому нужна помощь. Для каждого есть отдельная форма, а остальные вопросы можно отправить в общее направление.</p>
        <a class="scroll-cue" href="#choose"><span class="scroll-cue-line"></span> ВЫБРАТЬ НАПРАВЛЕНИЕ</a>
      </div>
      <div class="hub-art" aria-label="Проекты поддержки"><div class="home-project-logos"><div class="home-project-logo"><img src="./assets/tl-plugins-mark.svg" alt="TL Plugins"><span>TL Plugins</span></div><div class="home-project-logo"><img src="./assets/tl-gdps-logo.jpg" alt="TL GDPS"><span>TL GDPS</span></div></div><span class="home-art-caption">ПОДДЕРЖКА ПРОЕКТОВ TOOLGOOL</span></div>
    </section>
    <section class="choose-section" id="choose"><div class="section-head"><div><span class="section-kicker">НАПРАВЛЕНИЯ</span><h2>С чего начнём?</h2></div><span class="section-side-note">ВЫБЕРИ ПРОЕКТ <b>↘</b></span></div>
      <div class="hub-cards">${cards.map(projectCard).join("")}</div>
    </section>
    <section class="hub-note"><span class="note-number">i</span><p>Опиши, что именно произошло и какие шаги привели к проблеме. Не отправляй пароли и коды входа.</p><span class="note-tail">TL / HELP DESK</span></section>
    <footer class="hub-footer"><span>TL SUPPORT STUDIO</span><span>СОЗДАНО TOOLGOOL</span><a href="?admin=1">ВХОД ДЛЯ ПОДДЕРЖКИ ${icons.arrow}</a></footer>
  </main>`;
}

function renderForm(product){
  setTheme(product.theme,product);
  const gdps=product.id==="gdps", plugin=product.id==="plugins";
  appRoot.innerHTML=`
  ${header(product.theme,product)}
  <main class="support-shell ${plugin?"plugin-shell":""} ${gdps?"gdps-shell":"hub-shell"}">
    <a class="back-link" href="./">${icons.back}<span>Все направления</span></a>
    <section class="support-hero route-hero route-${esc(product.id)}"><div class="support-hero-copy"><div class="support-eyebrow"><span class="live-dot"></span>${esc(product.eyebrow)} <span class="hero-id">/ 001</span></div>
      <h1>${plugin?'<span class="plugin-word">Plugins</span><span class="plugin-dot">.</span>':gdps?'ТВОЙ МИР.<br><span class="gdps-title-accent">ТВОЯ ПОДДЕРЖКА.</span>':product.id==="other"?'Общий<br><em>вопрос.</em>':product.id==="answers"?'Нужна<br><em>помощь?</em>':`${esc(product.title)}<br><em>поддержка.</em>`}</h1>
      <p>${esc(product.description)}. Опиши ситуацию, и обращение появится в системе поддержки.</p>
    </div>
    <div class="support-hero-art" aria-label="${esc(product.title)}">${product.id==="answers"?'<div class="answers-hero-card"><span class="answers-card-kicker">TL / CLASS WORKSPACE</span><strong>Помощь по учебному пространству</strong><p>Материалы, вход и общение класса</p><span class="answers-card-status"><i></i> НОВОЕ ОБРАЩЕНИЕ</span></div>':gdps?'<div class="gdps-hero-card"><div class="gdps-hero-card-top"><span>TL / GDPS</span><span>PLAYER SUPPORT</span></div><img src="./assets/tl-gdps-logo.jpg" alt="Официальный логотип TL GDPS"><div class="gdps-hero-card-bottom"><strong>ТВОЙ МИР. ТВОЯ ПОДДЕРЖКА.</strong><span>GEOMETRY DASH</span></div></div>':plugin?'<div class="plugin-hero-card"><img src="./assets/tl-plugins-mark.svg" alt="Логотип TL Plugins"><div><strong>TL PLUGINS</strong><span>КАТАЛОГ И ПЛАГИНЫ EXTERAGRAM</span></div></div>':product.id==="other"?'<div class="general-project-list"><span class="side-card-kicker">ПОДДЕРЖКА ДРУГИХ ПРОЕКТОВ</span><div><img src="./assets/tl-plugins-mark.svg" alt=""><b>TL Plugins</b></div><div><img src="./assets/tl-gdps-logo.jpg" alt=""><b>TL GDPS</b></div></div>':`<div class="plugin-hero-card project-hero-card">${projectMark(product)}<div><strong>${esc(product.title)}</strong><span>${esc(product.code)}</span></div></div>`}</div>
    </section>
    ${gdps?'<div class="gdps-support-ribbon"><span>✳</span> CREATE YOUR WORLD <span>✳</span> PLAYER SUPPORT <span>✳</span> TL GDPS <span>✳</span> CREATE YOUR WORLD</div>':""}
    <div class="form-layout">
      <form class="ticket-form" id="ticket-form">
        <div class="form-title-row"><div><span class="section-kicker">${product.id==="other"?"ОБЩЕЕ ОБРАЩЕНИЕ":"НОВОЕ ОБРАЩЕНИЕ"}</span><h2>Расскажи, что случилось</h2></div><small><b>*</b> обязательно</small></div>
        <input type="hidden" name="productId" value="${product.id}">
        ${product.id==="other"?`<label class="field"><span>${esc(product.detailLabel)} <b>*</b></span><input name="productDetail" required maxlength="100" placeholder="${esc(product.detailPlaceholder)}"></label>`:`<label class="field"><span>${esc(product.detailLabel)}</span><input name="productDetail" maxlength="100" placeholder="${esc(product.detailPlaceholder)}"></label>`}
        <label class="field"><span>Категория <b>*</b></span><select name="topic" required><option value="">Выбери тему</option>${product.topics.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select></label>
        <label class="field"><span>Короткий заголовок <b>*</b></span><input name="title" required minlength="5" maxlength="100" placeholder="${gdps?"Например: не подключается сервер":"Например: после обновления не открывается меню"}"></label>
        <label class="field"><span>Подробности <b>*</b></span><textarea name="description" required minlength="15" maxlength="3000" rows="6" placeholder="Что ты делал? Что ожидал увидеть? Что произошло на самом деле?"></textarea><small class="field-hint">Не отправляй пароли, коды подтверждения и личные данные.</small></label>
        <div class="field-pair"><label class="field"><span>Имя или ник</span><input name="name" maxlength="60" autocomplete="nickname" placeholder="Как к тебе обращаться"></label><label class="field"><span>Контакт (по желанию)</span><input name="contact" maxlength="120" placeholder="@username или email"></label></div>
        <label class="consent"><input type="checkbox" name="consent" required><span>Согласен отправить это сообщение владельцу проекта для ответа на обращение. <b>*</b></span></label>
        <div id="form-status" class="form-status" role="status" aria-live="polite" hidden></div>
        <button class="submit-button" type="submit"><span>Отправить обращение</span>${icons.arrow}</button>
        <p class="form-footnote">Ответы появятся в «Моих обращениях» на этом устройстве.</p>
      </form>
      <aside class="support-side"><div class="side-project-card"><span class="side-card-kicker">ВЫБРАННЫЙ ПРОЕКТ</span><div class="side-project-mark">${projectMark(product)}</div><strong>${esc(product.title)}</strong><p>${esc(product.description)}</p>${product.url?`<a href="${product.url}" target="_blank" rel="noopener noreferrer">Открыть проект ${icons.external}</a>`:""}</div>
        <div class="side-answer-card"><span class="answer-pulse"></span><div><strong>Диалог не потеряется</strong><p>Открой заявку в «Моих обращениях», чтобы прочитать ответ или продолжить переписку.</p></div></div><div class="side-privacy">TL SUPPORT <span>•</span> НЕ ОТПРАВЛЯЙ СЕКРЕТЫ</div></aside>
    </div>
    <footer class="route-footer"><span>${esc(product.code)}</span><a href="?requests=1">МОИ ОБРАЩЕНИЯ ${icons.arrow}</a><a href="?admin=1">ВХОД ДЛЯ ПОДДЕРЖКИ</a></footer>
  </main>`;
  document.querySelector("#ticket-form").addEventListener("submit",event=>submitTicket(event,product));
  if(firebaseInitError) setFormStatus(firebaseErrorText(firebaseInitError));
}

function setFormStatus(message,type="error",ticketId=""){
  const box=document.querySelector("#form-status"); if(!box)return;
  box.className=`form-status ${type}`;
  box.innerHTML=esc(message)+(ticketId?`<a class="ticket-open-link" href="?ticket=${encodeURIComponent(ticketId)}">Открыть заявку ${icons.arrow}</a><span class="ticket-code">НОМЕР: ${esc(ticketId)}</span>`:"");
  box.hidden=false; box.classList.remove("status-enter"); void box.offsetWidth; box.classList.add("status-enter"); box.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});
}
async function ensureCustomer(){
  if(!auth||!db)throw new Error("firebase-not-ready");
  await authInitialPromise;
  if(auth.currentUser?.isAnonymous)return auth.currentUser;
  if(auth.currentUser)await signOut(auth);
  return (await signInAnonymously(auth)).user;
}
async function submitTicket(event,product){
  event.preventDefault(); const form=event.currentTarget; if(!form.reportValidity())return;
  const button=form.querySelector(".submit-button"), data=new FormData(form);
  button.disabled=true; button.classList.add("loading"); button.setAttribute("aria-busy","true"); button.querySelector("span").textContent="Отправляем обращение…";
  try{
    const user=await ensureCustomer(), ticketRef=push(ref(db,"supportTickets"));
    await set(ticketRef,{ownerUid:user.uid,productId:product.id,productName:product.title,productDetail:String(data.get("productDetail")||"").trim(),topic:String(data.get("topic")||""),title:String(data.get("title")||"").trim(),description:String(data.get("description")||"").trim(),name:String(data.get("name")||"").trim(),contact:String(data.get("contact")||"").trim(),pageUrl:location.href.slice(0,500),userAgent:navigator.userAgent.slice(0,300),status:"new",createdAt:serverTimestamp()});
    form.reset(); setFormStatus("Обращение отправлено. Вернись сюда через «Мои обращения», чтобы увидеть ответ.","success",ticketRef.key);
  }catch(error){
    console.error("Ticket submit failed:",error);
    const msg=firebaseErrorText(error,"anonymous");
    setFormStatus(msg);
  }finally{button.disabled=false;button.classList.remove("loading");button.removeAttribute("aria-busy");button.querySelector("span").textContent="Отправить обращение";}
}

function renderNotice(title,text,back="?requests=1"){
  setTheme("hub"); appRoot.innerHTML=`${header()}<main class="notice-shell"><a class="back-link" href="${back}">${icons.back}<span>Назад</span></a><div class="notice-panel"><span class="section-kicker">TL SUPPORT / STATUS</span><h1>${esc(title)}</h1><p>${esc(text)}</p></div></main>`;
}
function renderMineLoading(){
  setTheme("hub"); appRoot.innerHTML=`${header()}<main class="workspace-shell"><a class="back-link" href="./">${icons.back}<span>В центр поддержки</span></a><section class="workspace-heading"><span class="section-kicker">ЛИЧНЫЙ РАЗДЕЛ</span><h1>Мои обращения<span>.</span></h1><p>Здесь появятся заявки и ответы поддержки.</p></section><div id="ticket-list" class="ticket-list"><div class="loading-row"><span class="boot-spinner"></span> Подключаюсь к Firebase…</div></div></main>`;
}
async function openMine(){
  renderMineLoading(); const host=document.querySelector("#ticket-list");
  if(!firebaseReady||!db||!auth){host.innerHTML=`<div class="empty-state">${esc(firebaseErrorText(firebaseInitError||new Error("firebase-not-ready")))}</div>`;return;}
  try{
    const user=await ensureCustomer(), q=query(ref(db,"supportTickets"),orderByChild("ownerUid"),equalTo(user.uid));
    liveOff?.(); liveOff=onValue(q,snapshot=>{
      const list=document.querySelector("#ticket-list");if(!list)return;
      const items=[];snapshot.forEach(child=>items.push({id:child.key,...child.val()}));items.sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
      list.innerHTML=items.length?items.map(t=>`<a class="ticket-row" href="?ticket=${encodeURIComponent(t.id)}"><span class="ticket-row-mark">${projectMark(products[t.productId]||products.other)}</span><span class="ticket-row-main"><small>${esc(t.productName)} · ${esc(t.topic)}</small><strong>${esc(t.title)}</strong><span>${dateText(t.createdAt)}</span></span><span class="status-pill ${statusClass(t.status)}">${statusText(t.status)}</span>${icons.arrow}</a>`).join(""):'<div class="empty-state">Пока заявок нет.<p>Отправленная заявка появится здесь.</p><a class="button-secondary" href="./">Выбрать проект</a></div>';
    },error=>{console.error("Ticket list failed:",error);const list=document.querySelector("#ticket-list");if(list)list.innerHTML=`<div class="empty-state">${esc(firebaseErrorText(error))}</div>`;});
  }catch(error){console.error("Customer sign-in failed:",error);host.innerHTML=`<div class="empty-state">${esc(firebaseErrorText(error,"anonymous"))}</div>`;}
}

function renderConversation(ticket,role){
  currentTicket=ticket; currentRole=role;
  const product=products[ticket.productId]||null; const theme=product?.theme||"hub"; setTheme(theme,product);
  const back=role==="support"?"?admin=1":"?requests=1";
  appRoot.innerHTML=`${header(theme,products[ticket.productId]||null)}<main class="conversation-shell"><a class="back-link" href="${back}">${icons.back}<span>${role==="support"?"Входящие заявки":"Мои обращения"}</span></a>
    <section class="conversation-heading"><div><span class="section-kicker">${esc(ticket.productName)} / ${esc(ticket.topic)}</span><h1>${esc(ticket.title)}</h1><p>Заявка ${esc(ticket.id)} <span>·</span> ${dateText(ticket.createdAt)}</p></div><span class="status-pill ${statusClass(ticket.status)}" id="conversation-status">${statusText(ticket.status)}</span></section>
    <div class="conversation-layout"><section class="thread-card"><div class="original-message"><div class="message-author"><span class="message-avatar customer-avatar">${esc((ticket.name||"Г")[0].toUpperCase())}</span><span><b>${esc(ticket.name||"Автор обращения")}</b><small>Исходное сообщение · ${dateText(ticket.createdAt)}</small></span></div><p>${esc(ticket.description)}</p>${ticket.productDetail?`<small class="thread-detail">${esc(ticket.productDetail)}</small>`:""}</div>
      <div class="thread-divider"><span>ПЕРЕПИСКА</span><i></i></div><div class="messages" id="messages"><div class="loading-row"><span class="boot-spinner"></span> Загружаю ответы…</div></div>
      ${ticket.status==="closed"&&role==="customer"?'<div class="closed-note">Обращение закрыто. Если вопрос остался, создай новую заявку.</div>':'<form class="reply-form" id="reply-form"><label for="reply-text">'+(role==="support"?"Твой ответ":"Ответить поддержке")+'</label><textarea id="reply-text" name="text" required minlength="2" maxlength="3000" rows="3" placeholder="Напиши сообщение…"></textarea><div class="reply-bottom"><small>Не отправляй пароли и коды.</small><button class="submit-button" type="submit"><span aria-live="polite">Отправить ответ</span>'+icons.arrow+'</button></div><div class="reply-status" id="reply-status" role="status" aria-live="polite" hidden></div></form>'}</section>
      <aside class="conversation-aside"><div class="conversation-project"><span class="section-kicker">ПРОЕКТ</span><strong>${esc(ticket.productName)}</strong><span>${esc(ticket.productDetail||ticket.productName)}</span></div>
      ${role==="support"?'<label class="field status-control"><span>Статус заявки</span><select id="status-select"><option value="new">Новая</option><option value="in_progress">В работе</option><option value="answered">Есть ответ</option><option value="closed">Закрыта</option></select></label>':'<div class="reply-note"><span class="answer-pulse"></span><p>Новые ответы появятся здесь автоматически, пока открыта эта страница.</p></div>'}
      ${ticket.contact?`<div class="contact-card"><span class="section-kicker">КОНТАКТ ИЗ ЗАЯВКИ</span><p>${esc(ticket.contact)}</p></div>`:""}</aside></div></main>`;
  messagesOff?.();
  const seenMessageIds=new Set(); let initialMessageSnapshot=true;
  messagesOff=onValue(ref(db,`supportTickets/${ticket.id}/messages`),snapshot=>{
    const host=document.querySelector("#messages");if(!host)return;const items=[];snapshot.forEach(child=>items.push({id:child.key,...child.val()}));items.sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0));
    const newItems=items.filter(m=>!seenMessageIds.has(m.id));
    const viewportNearBottom=host.scrollHeight-host.scrollTop-host.clientHeight<120;
    host.innerHTML=items.length?items.map((m,index)=>{const entering=!initialMessageSnapshot&&!seenMessageIds.has(m.id),initial=initialMessageSnapshot?" message-enter":"",arrival=entering?" message-arrival":"";return `<article class="message-bubble ${m.senderRole==="support"?"from-support":"from-customer"}${initial}${arrival}"${initial?` style="--message-index:${Math.min(index,5)}"`:""}><div class="message-author"><span class="message-avatar ${m.senderRole==="support"?"support-avatar":"customer-avatar"}">${m.senderRole==="support"?"TL":esc((ticket.name||"Г")[0].toUpperCase())}</span><span><b>${m.senderRole==="support"?"Поддержка":esc(ticket.name||"Ты")}</b><small>${dateText(m.createdAt)}</small></span></div><p>${esc(m.text)}</p></article>`}).join(""):'<div class="empty-thread">Пока нет ответов. Напиши сообщение ниже, если нужно дополнить обращение.</div>';
    items.forEach(m=>seenMessageIds.add(m.id));
    if(initialMessageSnapshot){requestAnimationFrame(()=>{host.scrollTop=host.scrollHeight});initialMessageSnapshot=false;}
    else if(newItems.length&&viewportNearBottom){requestAnimationFrame(()=>host.scrollTo({top:host.scrollHeight,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));}
  },error=>{console.error("Message listener failed:",error);const host=document.querySelector("#messages");if(host)host.innerHTML=`<div class="empty-thread">${esc(firebaseErrorText(error))}</div>`;});
  document.querySelector("#reply-form")?.addEventListener("submit",sendReply);
  const statusSelect=document.querySelector("#status-select");
  if(statusSelect){statusSelect.value=ticket.status||"new";statusSelect.addEventListener("change",async()=>{
    try{await update(ref(db,`supportTickets/${ticket.id}`),{status:statusSelect.value});const badge=document.querySelector("#conversation-status");if(badge){badge.className=`status-pill ${statusClass(statusSelect.value)}`;badge.textContent=statusText(statusSelect.value);}}
    catch(error){console.error("Status update failed:",error);alert(firebaseErrorText(error));statusSelect.value=ticket.status||"new";}
  });}
}
async function openConversation(id,role="customer"){
  setTheme("hub");appRoot.innerHTML=`${header()}<main class="workspace-shell"><div class="loading-row"><span class="boot-spinner"></span> Открываю обращение…</div></main>`;
  try{
    if(role==="customer")await ensureCustomer();
    const snapshot=await get(ref(db,`supportTickets/${id}`));
    if(!snapshot.exists()){renderNotice("Заявка не найдена","Проверь номер обращения. Заявка доступна в том же браузере, где её создали.",role==="support"?"?admin=1":"?requests=1");return;}
    renderConversation({id,...snapshot.val()},role);
  }catch(error){
    console.error("Could not open ticket:",error);
    renderNotice(role==="support"?"Нет доступа к заявке":"Не удалось открыть заявку",role==="support"?"Войди в Firebase-аккаунт, чей UID назначен администратором.":"Заявка доступна только в браузере, где была создана. Проверь, не очищал ли ты данные сайта.",role==="support"?"?admin=1":"?requests=1");
  }
}
async function sendReply(event){
  event.preventDefault();const form=event.currentTarget;if(!form.reportValidity()||!currentTicket)return;
  const input=form.elements.text,text=input.value.trim();if(text.length<2)return;const button=form.querySelector("button"),label=button.querySelector("span"),status=document.querySelector("#reply-status");if(status)status.hidden=true;button.classList.remove("sent");button.disabled=true;button.classList.add("loading");button.setAttribute("aria-busy","true");label.textContent="Отправляем…";let sent=false;
  try{
    const user=auth.currentUser,messageRef=push(ref(db,`supportTickets/${currentTicket.id}/messages`));
    await set(messageRef,{senderUid:user.uid,senderRole:currentRole,text,createdAt:serverTimestamp()});
    sent=true;button.classList.remove("loading");button.classList.add("sent");label.textContent="Отправлено";
    input.value="";
    if(currentRole==="support")await update(ref(db,`supportTickets/${currentTicket.id}`),{status:"answered"});
    else if(currentTicket.status==="answered"||currentTicket.status==="closed")await update(ref(db,`supportTickets/${currentTicket.id}`),{status:"new"});
  }catch(error){console.error("Reply failed:",error);if(status){status.textContent=firebaseErrorText(error);status.hidden=false;status.classList.remove("status-enter");void status.offsetWidth;status.classList.add("status-enter");}}
  finally{button.disabled=false;button.classList.remove("loading");button.removeAttribute("aria-busy");if(sent){window.setTimeout(()=>{if(!button.isConnected)return;button.classList.remove("sent");label.textContent="Отправить ответ";},1000);}else{button.classList.remove("sent");label.textContent="Отправить ответ";}}
}

function renderAdminLogin(errorText=""){
  setTheme("hub");
  appRoot.innerHTML=`${header()}<main class="admin-shell"><a class="back-link" href="./">${icons.back}<span>Центр поддержки</span></a><section class="admin-login-card"><span class="section-kicker">TL SUPPORT / АДМИНИСТРАТОР</span><h1>Вход для поддержки</h1><p>Войди в Firebase-аккаунт владельца, закреплённый в правилах базы.</p><form id="admin-login-form"><label class="field"><span>Email</span><input type="email" name="email" autocomplete="username" required placeholder="email"></label><label class="field"><span>Пароль</span><input type="password" name="password" autocomplete="current-password" required placeholder="Пароль Firebase"></label><div class="form-status" id="admin-error" ${errorText?"":"hidden"}>${esc(errorText)}</div><button class="submit-button" type="submit"><span>Войти в панель</span>${icons.arrow}</button></form></section></main>`;
  document.querySelector("#admin-login-form").addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector("button"),box=document.querySelector("#admin-error");button.disabled=true;
    try{
      const credentials=await signInWithEmailAndPassword(auth,form.elements.email.value.trim(),form.elements.password.value);
      if(credentials.user.uid!==ADMIN_UID){await signOut(auth);throw new Error("Этот Firebase-аккаунт не совпадает с UID администратора.");}
      openAdmin();
    }catch(error){console.error("Admin login failed:",error);box.textContent=error.message?.startsWith("Этот Firebase-аккаунт")?error.message:firebaseErrorText(error,"admin");box.hidden=false;}
    finally{button.disabled=false;}
  });
}
async function openAdmin(){
  setTheme("hub");
  if(!firebaseReady||!auth||!db){renderNotice("Firebase не подключён",firebaseErrorText(firebaseInitError||new Error("firebase-not-ready")));return;}
  await authInitialPromise;
  const user=auth.currentUser;if(!user||user.isAnonymous){renderAdminLogin();return;}
  try{
    if(user.uid!==ADMIN_UID){await signOut(auth);renderAdminLogin("Вошёл другой Firebase-аккаунт. Используй email, связанный с указанным UID администратора.");return;}
    const currentParams=new URLSearchParams(location.search);const id=currentParams.get("ticket");if(id)await openConversation(id,"support");else if(currentParams.get("section")==="reviews")openAdminReviews(currentParams.get("edit")||"");else openAdminInbox();
  }catch(error){console.error("Admin role check failed:",error);renderAdminLogin(firebaseErrorText(error,"admin"));}
}
function openAdminInbox(){
  setTheme("hub");
  appRoot.innerHTML=`${header()}<main class="workspace-shell admin-workspace"><div class="admin-title-row"><div><span class="section-kicker">ЗАКРЫТАЯ ЗОНА / TL SUPPORT</span><h1>Входящие<span>.</span></h1><p>Открой заявку, чтобы ответить и обновить её статус.</p></div><button id="admin-logout" class="logout-button">Выйти</button></div><nav class="support-admin-tabs"><a class="active" href="?admin=1">Входящие</a><a href="?admin=1&section=reviews">Отзывы сообщества <span>↗</span></a></nav><div class="admin-filter-row"><span>ПОСЛЕДНИЕ ОБРАЩЕНИЯ</span><span id="admin-count">ЗАГРУЗКА…</span></div><div id="admin-ticket-list" class="ticket-list"><div class="loading-row"><span class="boot-spinner"></span> Загружаю заявки…</div></div></main>`;
  document.querySelector("#admin-logout").addEventListener("click",async()=>{await signOut(auth);location.href="./";});
  liveOff?.();liveOff=onValue(ref(db,"supportTickets"),snapshot=>{
    const list=document.querySelector("#admin-ticket-list");if(!list)return;const items=[];snapshot.forEach(child=>items.push({id:child.key,...child.val()}));items.sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
    document.querySelector("#admin-count").textContent=`${items.length} ЗАЯВОК`;
    list.innerHTML=items.length?items.map(t=>`<a class="ticket-row admin-ticket-row" href="?admin=1&ticket=${encodeURIComponent(t.id)}"><span class="ticket-row-mark">${projectMark(products[t.productId]||products.other)}</span><span class="ticket-row-main"><small>${esc(t.productName)} · ${esc(t.topic)} · ${esc(t.name||"без имени")}</small><strong>${esc(t.title)}</strong><span>${dateText(t.createdAt)} · ${esc(t.contact||"контакт не указан")}</span></span><span class="status-pill ${statusClass(t.status)}">${statusText(t.status)}</span>${icons.arrow}</a>`).join(""):'<div class="empty-state">Пока обращений нет.</div>';
  },error=>{console.error("Admin inbox failed:",error);const list=document.querySelector("#admin-ticket-list");if(list)list.innerHTML=`<div class="empty-state">${esc(firebaseErrorText(error))}</div>`;});
}

let reviewAdminOff=null, reviewQueueOff=null, reviewInvitesOff=null, reviewQueueData={}, reviewInviteData={};
async function openAdminReviews(editId=""){
  await reviewAuthInitialPromise;
  setTheme("hub");
  if(!reviewAuth||!reviewDb){
    renderNotice("Firebase отзывов не подключён","Проверь Web-конфигурацию отдельного проекта TL Reviews.");
    return;
  }
  if(reviewAuth.currentUser?.uid!==REVIEW_ADMIN_UID){
    reviewAdminOff?.();reviewQueueOff?.();reviewInvitesOff?.();
    appRoot.innerHTML=header()+'<main class="workspace-shell admin-workspace"><a class="back-link" href="?admin=1">'+icons.back+'<span>К панели поддержки</span></a><section class="admin-login-card"><span class="section-kicker">TL REVIEWS / ОТДЕЛЬНАЯ БАЗА</span><h1>Вход для модерации</h1><p>Используй Firebase-аккаунт, созданный в проекте TL Reviews. Вход в поддержку не заменяет этот доступ.</p><form id="review-db-login"><label class="field"><span>Email</span><input type="email" name="email" autocomplete="username" required placeholder="Email Firebase"></label><label class="field"><span>Пароль</span><input type="password" name="password" autocomplete="current-password" required placeholder="Пароль Firebase"></label><div class="form-status" id="review-db-error" hidden></div><button class="submit-button" type="submit"><span>Войти в модерацию</span>'+icons.arrow+'</button></form></section></main>';
    document.querySelector("#review-db-login").addEventListener("submit",async event=>{
      event.preventDefault();
      const form=event.currentTarget,button=form.querySelector("button"),box=document.querySelector("#review-db-error");
      button.disabled=true;box.hidden=true;
      try{
        const credentials=await signInWithEmailAndPassword(reviewAuth,form.elements.email.value.trim(),form.elements.password.value);
        if(credentials.user.uid!==REVIEW_ADMIN_UID){await signOut(reviewAuth);throw new Error("Этот аккаунт не совпадает с UID администратора отзывов.");}
        await openAdminReviews(editId);
      }catch(error){
        console.error("TL Reviews admin login failed",error);
        box.textContent=error.message?.startsWith("Этот аккаунт")?error.message:firebaseErrorText(error,"admin");
        box.hidden=false;
      }finally{button.disabled=false;}
    });
    return;
  }
  reviewAdminOff?.();reviewQueueOff?.();reviewInvitesOff?.();
  let editor="";
  if(editId) editor='<section class="review-admin-editor"><div class="admin-filter-row"><span>РЕДАКТИРОВАТЬ ПУБЛИКАЦИЮ</span><span>TL REVIEWS</span></div><form id="support-review-form" class="support-review-form"><label class="field"><span>Имя или ник</span><input name="name" maxlength="50" required></label><label class="field"><span>Проект</span><input name="project" maxlength="40" required></label><label class="field"><span>Заголовок</span><input name="title" maxlength="80" required></label><label class="field"><span>Оценка</span><select name="rating"><option value="5">5 из 5</option><option value="4">4 из 5</option><option value="3">3 из 5</option><option value="2">2 из 5</option><option value="1">1 из 5</option></select></label><label class="field support-review-wide"><span>Текст отзыва</span><textarea name="text" maxlength="1200" minlength="8" required></textarea></label><label class="field support-review-wide"><span>Ссылка для связи</span><input name="contactUrl" type="url" maxlength="500"></label><div class="support-review-error" id="support-review-error" role="status" hidden></div><div class="support-review-actions"><button class="submit-button" type="submit"><span>Сохранить изменения</span>'+icons.arrow+'</button><button id="cancel-review-edit" class="logout-button" type="button">Отмена</button></div></form></section>';
  appRoot.innerHTML=header()+'<main class="workspace-shell admin-workspace review-admin-workspace"><div class="admin-title-row"><div><span class="section-kicker">ЗАКРЫТАЯ ЗОНА / TL SUPPORT</span><h1>Отзывы<span>.</span></h1><p>Создай одноразовую ссылку и отправь её автору. Сначала отзыв появится здесь, затем ты решишь, публиковать его или нет.</p></div><button id="admin-logout" class="logout-button">Выйти</button></div><nav class="support-admin-tabs"><a href="?admin=1">Входящие</a><a class="active" href="?admin=1&section=reviews">Отзывы сообщества <span>↗</span></a></nav><div class="review-workflow-grid"><section class="review-invite-manager"><div class="review-section-heading"><div><span class="section-kicker">ШАГ 01 / ПРИГЛАШЕНИЕ</span><h2>Создать ссылку</h2></div><span class="review-heading-mark">01</span></div><p>Каждая ссылка принимает один отзыв. После отправки она закрывается, а отзыв ждёт твоего одобрения.</p><form id="review-invite-form" class="review-invite-form"><label class="field"><span>Метка для тебя <small>необязательно</small></span><input name="label" maxlength="50" placeholder="Например, кому отправишь"><small class="field-hint">Эта пометка видна только тебе. Автор сам укажет ник в отзыве.</small></label><button class="submit-button" type="submit"><span>Создать одноразовую ссылку</span>'+icons.arrow+'</button></form><div id="review-invite-result" class="review-invite-result" hidden></div><div class="review-subsection-title"><span>АКТИВНЫЕ ССЫЛКИ</span><button id="cleanup-closed-invites" class="cleanup-invites-button" type="button">Удалить закрытые</button></div><div id="review-invite-list" class="review-invite-list"><div class="loading-row"><span class="boot-spinner"></span> Загружаю ссылки…</div></div></section><section class="review-queue-section"><div class="review-section-heading"><div><span class="section-kicker">ШАГ 02 / ПРОВЕРКА</span><h2>На одобрение</h2></div><span id="review-queue-count" class="review-heading-mark">…</span></div><p>Проверь содержание, ник и ссылку для связи перед публикацией. После решения ссылка удалится.</p><div id="review-queue-list" class="review-queue-list"><div class="loading-row"><span class="boot-spinner"></span> Загружаю очередь…</div></div></section></div>'+editor+'<section class="review-admin-list-section"><div class="admin-filter-row"><span>ОПУБЛИКОВАННЫЕ ОТЗЫВЫ</span><span id="review-admin-count">…</span></div><div id="support-review-list" class="support-review-list"><div class="loading-row"><span class="boot-spinner"></span> Загружаю отзывы…</div></div></section></main>';
  document.querySelector("#admin-logout").addEventListener("click",async()=>{await Promise.all([signOut(auth),signOut(reviewAuth)]);location.href="./";});
  document.querySelector("#review-invite-form").addEventListener("submit",createReviewInvite);
  document.querySelector("#cleanup-closed-invites").addEventListener("click",cleanupClosedReviewInvites);
  document.querySelector("#cancel-review-edit")?.addEventListener("click",()=>location.href="?admin=1&section=reviews");
  document.querySelector("#support-review-form")?.addEventListener("submit",saveSupportReview);
  reviewAdminOff=onValue(ref(reviewDb,"publicReviews"),snapshot=>{
    const data=snapshot.val()||{};const list=Object.entries(data).map(([id,item])=>({id,...item})).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
    const count=document.querySelector("#review-admin-count"),host=document.querySelector("#support-review-list");if(!host)return;
    if(count)count.textContent=list.length+" ОТЗЫВОВ";
    const selected=list.find(item=>item.id===editId);
    if(editId&&selected&&!document.querySelector("#support-review-form").dataset.loaded){const form=document.querySelector("#support-review-form");for(const key of ["name","project","title","text","contactUrl"])form.elements[key].value=selected[key]||"";form.elements.rating.value=String(selected.rating||5);form.dataset.loaded="1";}
    host.innerHTML=list.length?list.map(item=>'<article class="support-review-row"><div class="support-review-copy"><strong>'+esc(item.title||"Отзыв")+'</strong><span>'+esc(item.name||"Анонимно")+' · '+esc(item.project||"Toolgool")+'</span><small>'+(item.contactUrl?'Связь: '+esc(item.contactUrl):"Без ссылки для связи")+'</small></div><div class="support-review-row-actions"><a class="logout-button" href="?admin=1&section=reviews&edit='+encodeURIComponent(item.id)+'">Изменить</a><button class="support-review-delete" data-remove-review="'+esc(item.id)+'">Удалить</button></div></article>').join(""):'<div class="empty-state">Пока нет опубликованных отзывов.</div>';
    host.querySelectorAll("[data-remove-review]").forEach(button=>button.addEventListener("click",()=>deleteSupportReview(button.dataset.removeReview)));
  },error=>{console.error("Review manager failed",error);const host=document.querySelector("#support-review-list");if(host)host.innerHTML='<div class="empty-state">'+esc(firebaseErrorText(error))+'</div>';});
  reviewQueueOff=onValue(ref(reviewDb,"reviewSubmissions"),snapshot=>{reviewQueueData=snapshot.val()||{};renderReviewQueue();renderReviewInvites();},error=>{console.error("Review queue failed",error);const host=document.querySelector("#review-queue-list");if(host)host.innerHTML='<div class="empty-state">'+esc(firebaseErrorText(error))+'</div>';});
  reviewInvitesOff=onValue(ref(reviewDb,"reviewInvites"),snapshot=>{reviewInviteData=snapshot.val()||{};renderReviewInvites();},error=>console.error("Review invites failed",error));
}
function renderReviewQueue(){
  const host=document.querySelector("#review-queue-list");if(!host)return;
  const items=Object.entries(reviewQueueData).map(([id,item])=>({id,...item})).filter(item=>(item.status||"pending")==="pending").sort((a,b)=>Number(b.submittedAt||0)-Number(a.submittedAt||0));
  const count=document.querySelector("#review-queue-count");if(count)count.textContent=String(items.length).padStart(2,"0");
  host.innerHTML=items.length?items.map(item=>{const contact=validReviewLink(item.contactUrl);return '<article class="review-moderation-card"><div class="review-moderation-meta"><span>'+esc(item.project||"Проект")+'</span><time>'+new Date(Number(item.submittedAt||Date.now())).toLocaleDateString("ru-RU",{day:"numeric",month:"short"})+'</time></div><div class="review-moderation-copy"><h3>'+esc(item.title||"Отзыв")+'</h3><p>'+esc(item.text||"")+'</p></div><div class="review-moderation-author"><span class="review-moderation-avatar">'+esc((item.publicName||"А").slice(0,1).toUpperCase())+'</span><div><strong>'+esc(item.publicName||"Анонимно")+'</strong><small>'+(item.anonymous&&item.name?"Ник скрыт: "+esc(item.name):contact?"Есть ссылка для связи":"Без ссылки для связи")+'</small></div>'+(contact?'<a href="'+esc(contact)+'" target="_blank" rel="noopener noreferrer">Связь ↗</a>':"")+'</div><div class="review-moderation-actions"><button class="moderate-approve" data-approve-review="'+esc(item.id)+'">Одобрить и опубликовать</button><button class="moderate-reject" data-reject-review="'+esc(item.id)+'">Отклонить</button></div></article>';}).join(""):'<div class="empty-state">Новых отзывов пока нет. Здесь появятся отправленные формы.</div>';
  host.querySelectorAll("[data-approve-review]").forEach(button=>button.addEventListener("click",()=>approveReviewSubmission(button.dataset.approveReview)));
  host.querySelectorAll("[data-reject-review]").forEach(button=>button.addEventListener("click",()=>rejectReviewSubmission(button.dataset.rejectReview)));
}
function renderReviewInvites(){
  const host=document.querySelector("#review-invite-list");if(!host)return;
  const items=Object.entries(reviewInviteData).map(([id,item])=>({id,...item})).filter(item=>item.active===true).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0)).slice(0,8);
  host.innerHTML=items.length?items.map(item=>{const pending=reviewQueueData[item.id]&&(reviewQueueData[item.id].status||"pending")==="pending";const link="https://reviews.toolgool.site/?invite="+encodeURIComponent(item.id);const state=pending?"Отзыв получен":item.active?"Можно отправить":"Ссылка закрыта";return '<article class="review-invite-row"><div class="review-invite-copy"><strong>'+esc(item.label||"Одноразовое приглашение")+'</strong><span>'+state+'</span></div>'+(item.active&&!pending?'<button class="copy-invite-button" data-copy-invite="'+esc(link)+'" type="button">Копировать</button>':"")+'</article>';}).join(""):'<div class="review-invite-empty">Активных ссылок нет. Создай приглашение для автора.</div>';
  host.querySelectorAll("[data-copy-invite]").forEach(button=>button.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(button.dataset.copyInvite);button.textContent="Ссылка скопирована";}catch{button.textContent=button.dataset.copyInvite;}}));
}
async function cleanupClosedReviewInvites(){
  const closed=Object.entries(reviewInviteData).filter(([,item])=>item.active!==true).map(([id])=>id);
  if(!closed.length){alert("Закрытых ссылок нет.");return;}
  if(!confirm("Удалить "+closed.length+" закрытых ссылок? Удалятся только ссылки и их пометки. Отзывы в очереди и на сайте останутся."))return;
  const changes={};closed.forEach(id=>changes["reviewInvites/"+id]=null);
  try{await update(ref(reviewDb),changes);}
  catch(error){console.error("Closed invite cleanup failed",error);alert("Не удалось очистить закрытые ссылки.");}
}
async function createReviewInvite(event){
  event.preventDefault();const form=event.currentTarget,button=form.querySelector("button[type=submit]"),status=document.querySelector("#review-invite-result");button.disabled=true;
  try{const inviteRef=push(ref(reviewDb,"reviewInvites"));const label=String(new FormData(form).get("label")||"").trim();await set(inviteRef,{active:true,createdAt:Date.now(),label});const link="https://reviews.toolgool.site/?invite="+encodeURIComponent(inviteRef.key);status.innerHTML='<span class="invite-created-label">ССЫЛКА СОЗДАНА</span><div class="invite-created-link"><input readonly value="'+esc(link)+'" aria-label="Одноразовая ссылка"><button type="button" id="copy-created-invite">Копировать</button></div><small>После одной отправки ссылка закроется.</small>';status.hidden=false;document.querySelector("#copy-created-invite").addEventListener("click",async e=>{try{await navigator.clipboard.writeText(link);e.currentTarget.textContent="Скопировано";}catch{e.currentTarget.textContent=link;}});form.reset();}
  catch(error){console.error("Invite creation failed",error);status.innerHTML='<span class="invite-error">Не удалось создать ссылку. Проверь правила Firebase.</span>';status.hidden=false;}
  finally{button.disabled=false;}
}
async function approveReviewSubmission(id){
  const item=reviewQueueData[id];if(!item)return;
  const reviewRef=push(ref(reviewDb,"publicReviews"));const now=Date.now();
  const published={name:String(item.publicName||"Анонимно"),project:String(item.project||"Другой проект"),title:String(item.title||"Отзыв"),text:String(item.text||""),rating:Number(item.rating||5),contactUrl:String(item.contactUrl||""),createdAt:now,updatedAt:now};
  try{await update(ref(reviewDb),{["publicReviews/"+reviewRef.key]:published,["reviewSubmissions/"+id]:null,["reviewInvites/"+id]:null});}
  catch(error){console.error("Review approval failed",error);alert("Не удалось опубликовать отзыв. Проверь правила Firebase.");}
}
async function rejectReviewSubmission(id){
  if(!confirm("Отклонить отзыв? Он не появится на сайте. Заявка останется в истории, а одноразовая ссылка и её пометка удалятся."))return;
  try{const now=Date.now();await update(ref(reviewDb),{["reviewSubmissions/"+id+"/status"]:"rejected",["reviewInvites/"+id]:null});}
  catch(error){console.error("Review rejection failed",error);alert("Не удалось отклонить отзыв. Проверь правила Firebase.");}
}
function validReviewLink(value){try{const url=new URL(String(value||""));return ["http:","https:"].includes(url.protocol)?url.href:"";}catch{return "";}}
async function saveSupportReview(event){
  event.preventDefault();const form=event.currentTarget,data=new FormData(form),error=document.querySelector("#support-review-error");
  const contactUrl=String(data.get("contactUrl")||"").trim();if(contactUrl&&!validReviewLink(contactUrl)){error.textContent="Ссылка должна начинаться с http:// или https://";error.hidden=false;return;}
  const editId=new URLSearchParams(location.search).get("edit");const payload={name:String(data.get("name")||"").trim(),project:String(data.get("project")||"").trim(),title:String(data.get("title")||"").trim(),text:String(data.get("text")||"").trim(),rating:Number(data.get("rating")||5),contactUrl,updatedAt:serverTimestamp()};
  try{if(editId)await update(ref(reviewDb,`publicReviews/${editId}`),payload);else{const reviewRef=push(ref(reviewDb,"publicReviews"));await set(reviewRef,{...payload,createdAt:serverTimestamp()});}location.href="?admin=1&section=reviews";}
  catch(e){console.error("Review save failed",e);error.textContent="Не удалось сохранить. Проверь правила Firebase из database.rules.json.";error.hidden=false;}
}
async function deleteSupportReview(id){
  if(!confirm("Удалить этот отзыв? Это действие нельзя отменить."))return;
  try{await remove(ref(reviewDb,`publicReviews/${id}`));await remove(ref(reviewDb,`reviewVotes/${id}`));}
  catch(e){console.error("Review delete failed",e);alert("Не удалось удалить отзыв. Проверь правила Firebase.");}
}

if(requestedTicket){
  if(!firebaseReady||!auth||!db)renderNotice("Firebase не подключён",firebaseErrorText(firebaseInitError||new Error("firebase-not-ready")),"?requests=1");
  else if(isAdmin)openAdmin();else openConversation(requestedTicket,"customer");
}else if(isAdmin){
  if(firebaseReady&&auth&&db)openAdmin();else renderNotice("Firebase не подключён",firebaseErrorText(firebaseInitError||new Error("firebase-not-ready")));
}else if(params.get("requests")==="1")openMine();
else if(requestedProduct&&products[requestedProduct])renderForm(products[requestedProduct]);
else if(requestedProduct)renderNotice("Такого направления нет","Проверь ссылку или вернись в центр поддержки.");
else renderHome();
