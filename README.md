# TL Support

Единый центр поддержки на https://support.toolgool.site/. Главная имеет свой фирменный стиль. Формы TL Plugins и TL GDPS используют разные визуальные системы, а общий раздел открывает отдельный сценарий. Страницы TL List нет.

## Разделы

- /?product=plugins — поддержка TL Plugins.
- /?product=gdps — поддержка TL GDPS.
- /?product=other — общий вопрос по другому проекту.

## Куда приходят обращения и как отвечать

Новые обращения сохраняются в Firebase Realtime Database в supportTickets. Панель входящих находится по адресу https://support.toolgool.site/?admin=1. Ответ отправляется из карточки заявки. Пользователь увидит ответ в разделе «Мои обращения» (?requests=1) или откроет ссылку на свою заявку (?ticket=ID) в том же браузере, где отправлял её.

Сайт не рассылает уведомления на почту или в Telegram. Переписка обновляется в реальном времени, пока пользователь открыл страницу заявки. При очистке данных браузера анонимный доступ к старым заявкам теряется.

## Однократная настройка панели поддержки

1. В Firebase Authentication включи Email/Password. Anonymous оставь включённым для посетителей.
2. Создай аккаунт поддержки в Authentication → Users.
3. Скопируй его UID.
4. В Realtime Database → Data добавь supportAdmins → <твой UID> → true. Это назначает администратора панели.
5. Опубликуй правила из database.rules.json. Посетители читают только свои заявки и сообщения; отвечать от имени поддержки и менять статусы может только UID из supportAdmins.

## Firebase и GitHub Pages

Параметры Firebase находятся в firebase-config.js. Firebase Authentication, Realtime Database и Authorized domains должны быть настроены. Корневой CNAME указывает на support.toolgool.site. Для публикации включи GitHub Pages для ветки main и корневой папки; DNS для домена настраивается у регистратора отдельно.

## Изменение направлений

В начале app.js находится объект products. Там задаются заголовки, темы, цвета, категории и ссылки. Сейчас настроены TL Plugins, TL GDPS и общий раздел.

## Файлы

- index.html — страница приложения и метаданные.
- styles.css — отдельные темы главной, плагинов и GDPS.
- app.js — формы, заявки, inbox и переписка.
- firebase-config.js — параметры Firebase.
- database.rules.json — правила доступа.
- assets/mark.svg — знак поддержки.
