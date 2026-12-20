(() => {
'use strict';

/* =====================================================================
   SOZLAMALAR  (kerak bo'lsa shu yerni o'zgartiring)
   ===================================================================== */
const CONFIG = {
  GEMINI_API_KEY: "",                 // xohlasangiz kalitni shu yerga yozing (ochiq saytda tavsiya etilmaydi)
  API_PROXY: "",                      // xavfsiz variant: "/.netlify/functions/gemini" (qo'llanmaga qarang)
  ADMIN_USERNAME: "Fayzullayevv_17",  // "Yozish" tugmasi shu akkauntga olib boradi
  BOT_LINK: "",                       // Telegram bot havolasi, masalan: "https://t.me/sizning_botingiz"
  DEFAULT_MODEL: "gemini-3.1-flash-lite",
  TIMEOUT: 40000,                     // ms (har bir urinish uchun)
  MAX_TEXT: 4000
};
const MODELS = [
  ["gemini-3.1-flash-lite", "⚡ Tez va arzon (3.1 flash-lite)"],
  ["gemini-3.6-flash", "🧠 Aqlliroq (3.6 flash)"]
];
const API = "https://generativelanguage.googleapis.com/v1beta/models";

/* =====================================================================
   YORDAMCHILAR
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
class AppErr extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

/* =====================================================================
   TILLAR  [uz, ru, en]
   ===================================================================== */
const LANGS = ["uz", "ru", "en"];
const LANG_NAME = { uz: "O'zbekcha", ru: "Русский", en: "English" };
const GEM_LANG = { uz: "Uzbek (Latin script only, never Cyrillic)", ru: "Russian", en: "English" };
const T = {
  nav_home: ["Bosh sahifa", "Главная", "Home"],
  nav_topics: ["Mavzular", "Темы", "Topics"],
  nav_formulas: ["Formulalar", "Формулы", "Formulas"],
  nav_help: ["Qo'llanma", "Руководство", "Guide"],
  nav_bot: ["Telegram bot", "Telegram-бот", "Telegram bot"],
  promo_t: ["Savol yoki taklif?", "Вопрос или идея?", "Question or idea?"],
  promo_s: ["Administratorga to'g'ridan-to'g'ri yozing.", "Напишите администратору напрямую.", "Message the admin directly."],
  promo_b: ["Yozish", "Написать", "Write"],
  hero1: ["Sizning AI matematik repetitoringiz", "Ваш AI-репетитор по математике", "Your AI math tutor"],
  hero2: ["Yubor, tushun, yech!", "Отправь, пойми, реши!", "Send it, get it, solve it!"],
  hero_sub: ["Matn yozing, daftardan rasm oling yoki ovoz yuboring — javobni darrov aytmay, yechishni o'rgataman.", "Напишите текст, сфотографируйте тетрадь или отправьте голос — я не выдам ответ сразу, а научу решать.", "Type, snap a photo of your notebook or send a voice message — I won't hand over the answer, I'll teach you to solve it."],
  ph_main: ["Misolni yozing yoki rasm / ovoz yuboring", "Напишите задачу или отправьте фото / голос", "Type a problem or send a photo / voice"],
  ph_follow: ["Davom ettiring…", "Продолжите…", "Continue…"],
  mode_solve: ["Yechish", "Решить", "Solve"],
  mode_lesson: ["Dars", "Урок", "Lesson"],
  symbols: ["Belgilar", "Символы", "Symbols"],
  feat_t: ["Mavzularni o'rganing", "Изучайте темы", "Explore topics"],
  feat_s: ["Mavzuni tanlang — AI repetitor qisqa dars va misollar bilan yo'l ko'rsatadi.", "Выберите тему — AI-репетитор проведёт мини-урок с примерами.", "Pick a topic — the AI tutor walks you through a mini-lesson with examples."],
  see_all: ["Hammasi", "Все темы", "See all"],
  attach: ["Rasm qo'shish", "Добавить фото", "Add photo"],
  mic: ["Ovoz yozish", "Записать голос", "Record voice"],
  send: ["Yuborish", "Отправить", "Send"],
  thinking: ["Misol tahlil qilinmoqda...", "Анализирую задачу...", "Analyzing the problem..."],
  rec_cancel: ["Bekor qilish", "Отмена", "Cancel"],
  problem: ["Misol", "Задача", "Problem"],
  topic: ["Mavzu", "Тема", "Topic"],
  try_hint: ["Avval o'zingiz yechib ko'ring. Qiynalsangiz — keyingi qadamni oching.", "Сначала попробуйте сами. Если сложно — откройте следующий шаг.", "Try it yourself first. If you get stuck, open the next step."],
  btn_next: ["Keyingi qadam", "Следующий шаг", "Next step"],
  btn_answer: ["Javobni ko'rish", "Показать ответ", "Show answer"],
  btn_new: ["Yangi misol", "Новая задача", "New problem"],
  full_sol: ["To'liq yechim", "Полное решение", "Full solution"],
  all_shown: ["Barcha qadamlar ko'rsatildi", "Показаны все шаги", "All steps are shown"],
  no_problem: ["Bu yerda matematik misol topa olmadim. Aniqroq rasm yoki matn yuboring.", "Не нашёл здесь математической задачи. Отправьте более чёткое фото или текст.", "I couldn't find a math problem here. Please send a clearer photo or text."],
  err_key: ["Gemini API kaliti kiritilmagan yoki noto'g'ri. Sozlamalardan kalitni tekshiring.", "Ключ Gemini API не указан или неверен. Проверьте ключ в настройках.", "The Gemini API key is missing or invalid. Check it in Settings."],
  err_over: ["AI xizmati hozir band. 10–20 soniyadan keyin qayta urinib ko'ring.", "Сервис ИИ перегружен. Попробуйте снова через 10–20 секунд.", "The AI service is busy. Try again in 10–20 seconds."],
  err_timeout: ["Javob juda uzoq kutildi. Qayta urinib ko'ring.", "Ответ занял слишком много времени. Попробуйте ещё раз.", "The response took too long. Please try again."],
  err_model: ["Tanlangan model topilmadi. Sozlamalardan boshqa model tanlang.", "Выбранная модель не найдена. Выберите другую в настройках.", "The selected model was not found. Pick another one in Settings."],
  err_net: ["Internet bilan aloqa yo'q yoki so'rov bloklandi.", "Нет связи с интернетом или запрос заблокирован.", "No internet connection or the request was blocked."],
  err_block: ["So'rov xavfsizlik filtri tomonidan to'xtatildi. Savolni boshqacha yozib ko'ring.", "Запрос остановлен фильтром безопасности. Переформулируйте вопрос.", "The request was stopped by a safety filter. Try rephrasing."],
  err_generic: ["Texnik xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.", "Произошла техническая ошибка. Попробуйте позже.", "A technical error occurred. Please try again shortly."],
  err_mic: ["Mikrofonga ruxsat berilmadi yoki u mavjud emas.", "Нет доступа к микрофону или он отсутствует.", "Microphone access was denied or is unavailable."],
  err_audio: ["Ovozni qayta ishlab bo'lmadi. Qaytadan yozib ko'ring.", "Не удалось обработать запись. Запишите ещё раз.", "Couldn't process the recording. Please record again."],
  err_img: ["Rasmni o'qib bo'lmadi. JPG yoki PNG yuboring.", "Не удалось прочитать фото. Отправьте JPG или PNG.", "Couldn't read the image. Send a JPG or PNG."],
  retry: ["Qayta urinish", "Повторить", "Retry"],
  busy: ["Oldingi misol tahlil qilinmoqda, biroz kuting...", "Предыдущая задача ещё анализируется, подождите...", "The previous problem is still being analyzed, please wait..."],
  history: ["Suhbatlar tarixi", "История чатов", "Chat history"],
  hist_empty: ["Hozircha suhbatlar yo'q.", "Пока нет чатов.", "No chats yet."],
  hist_clear: ["Tarixni tozalash", "Очистить историю", "Clear history"],
  hist_confirm: ["Barcha suhbatlar o'chirilsinmi?", "Удалить все чаты?", "Delete all chats?"],
  new_chat: ["Yangi suhbat", "Новый чат", "New chat"],
  settings: ["Sozlamalar", "Настройки", "Settings"],
  s_key: ["Gemini API kaliti", "Ключ Gemini API", "Gemini API key"],
  s_key_h: ["Kalit faqat shu brauzerda saqlanadi. Bepul olish: aistudio.google.com/apikey", "Ключ хранится только в этом браузере. Получить бесплатно: aistudio.google.com/apikey", "The key is stored only in this browser. Get one free at aistudio.google.com/apikey"],
  s_model: ["Model", "Модель", "Model"],
  s_custom: ["Boshqa model nomi (ixtiyoriy)", "Другое имя модели (необязательно)", "Custom model name (optional)"],
  s_lang: ["Til", "Язык", "Language"],
  s_test: ["Tekshirish", "Проверить", "Test"],
  s_save: ["Saqlash", "Сохранить", "Save"],
  s_close: ["Yopish", "Закрыть", "Close"],
  s_ok: ["Ulanish ishlayapti ✓", "Подключение работает ✓", "Connection works ✓"],
  s_testing: ["Tekshirilmoqda...", "Проверяю...", "Testing..."],
  s_saved: ["Saqlandi", "Сохранено", "Saved"],
  s_proxy: ["Server orqali ulanish yoqilgan — kalit kerak emas.", "Подключение через сервер включено — ключ не нужен.", "Server proxy is enabled — no key needed."],
  need_key_t: ["Boshlash uchun Gemini API kalitini kiriting.", "Чтобы начать, укажите ключ Gemini API.", "To get started, enter your Gemini API key."],
  need_key_b: ["Kalit kiritish", "Указать ключ", "Add key"],
  copy: ["Nusxalash", "Копировать", "Copy"],
  copied: ["Nusxalandi", "Скопировано", "Copied"],
  good: ["Foydali", "Полезно", "Helpful"],
  bad: ["Foydasiz", "Не помогло", "Not helpful"],
  photo: ["Rasm", "Фото", "Photo"],
  voice: ["Ovozli xabar", "Голосовое сообщение", "Voice message"],
  topics_t: ["Mavzular", "Темы", "Topics"],
  topics_s: ["Mavzuni tanlang — AI repetitor uni oddiy tilda, misollar bilan tushuntiradi.", "Выберите тему — AI-репетитор объяснит её простым языком с примерами.", "Choose a topic — the AI tutor explains it in plain language with examples."],
  search: ["Mavzuni qidirish...", "Поиск темы...", "Search topics..."],
  f_t: ["Formulalar", "Формулы", "Formulas"],
  f_s: ["Eng kerakli formulalar. «Tushuntirish» ni bossangiz, AI uni misol bilan o'rgatadi.", "Самые нужные формулы. Нажмите «Объяснить» — AI разберёт её на примере.", "The most useful formulas. Tap “Explain” and the AI will teach it with an example."],
  explain: ["Tushuntirish", "Объяснить", "Explain"],
  h_t: ["Qanday ishlaydi", "Как это работает", "How it works"],
  h_s: ["Bu oddiy kalkulyator emas — repetitor. U sizni o'zingiz yechishga o'rgatadi.", "Это не калькулятор, а репетитор. Он учит решать самому.", "This isn't a calculator — it's a tutor. It teaches you to solve things yourself."],
  h1t: ["Misolni yuboring", "Отправьте задачу", "Send the problem"], h1s: ["Matn yozing, daftardan rasm oling yoki ovoz yozing.", "Напишите текст, сфотографируйте тетрадь или запишите голос.", "Type it, snap a photo of your notebook or record your voice."],
  h2t: ["1-qadamni oling", "Получите шаг 1", "Get step 1"], h2s: ["Repetitor mavzuni aniqlaydi va yengil ishora beradi.", "Репетитор определит тему и даст лёгкую подсказку.", "The tutor spots the topic and gives a gentle nudge."],
  h3t: ["O'zingiz urinib ko'ring", "Попробуйте сами", "Try it yourself"], h3s: ["Qiynalsangiz, keyingi qadamni oching — har safar ozgina ko'proq ochiladi.", "Если сложно — откройте следующий шаг, подсказки становятся подробнее.", "Stuck? Open the next step — each one reveals a little more."],
  h4t: ["Javobni tekshiring", "Проверьте ответ", "Check the answer"], h4s: ["Oxirida to'liq yechimni ko'ring va savol bering.", "В конце посмотрите полное решение и задайте вопросы.", "At the end, view the full solution and ask follow-ups."],
  bot_t: ["Telegram botimiz ham bor", "У нас есть и Telegram-бот", "We have a Telegram bot too"],
  bot_s: ["Xuddi shu repetitor Telegram'da ham ishlaydi — matn, rasm va ovozli xabar yuboring.", "Тот же репетитор работает и в Telegram — отправляйте текст, фото и голос.", "The same tutor works in Telegram — send text, photos and voice messages."],
  bot_open: ["Botni ochish", "Открыть бота", "Open the bot"],
  bot_soon: ["Bot havolasi tez orada qo'shiladi.", "Ссылка на бота скоро появится.", "The bot link is coming soon."],
  contact_t: ["Administrator bilan bog'lanish", "Связь с администратором", "Contact the administrator"],
  contact_s: ["Taklif, savol yoki muammo bo'lsa — yozing. Tayyor xabar ochiladi.", "Есть предложение, вопрос или проблема — напишите. Сообщение уже подготовлено.", "Got a suggestion, question or issue? Write to us. A draft message opens for you."],
  contact_draft: ["Assalomu alaykum! Men AI Matematik sayti orqali murojaat qilyapman.", "Здравствуйте! Обращаюсь к вам через сайт AI Математик.", "Hello! I'm reaching out via the AI Math website."],
  drop_here: ["Rasmni shu yerga tashlang", "Перетащите фото сюда", "Drop the image here"],
  lesson_of: ["Dars", "Урок", "Lesson"],
  step_w: ["-qadam", "Шаг ", "Step "]
};
const A = (k, u, r, e) => { T[k] = [u, r, e]; };
A("nav_topics", "Fanlar", "Предметы", "Subjects");
A("nav_contact", "Bog'lanish", "Контакты", "Contact");
A("nav_admin", "Admin panel", "Админ-панель", "Admin panel");
A("hero1", "Har qanday fan bo'yicha AI repetitoringiz", "Ваш AI-репетитор по любому предмету", "Your AI tutor for any subject");
A("hero_sub", "Matematika, fizika, kimyo, biologiya, tarix, tillar… Matn yozing, rasm oling yoki ovoz yuboring — javobni darrov aytmay, qadam-baqadam o'rgataman.", "Математика, физика, химия, биология, история, языки… Напишите, сфотографируйте или надиктуйте — я не выдам ответ сразу, а проведу по шагам.", "Math, physics, chemistry, biology, history, languages… Type, snap or speak — I won't just give the answer, I'll walk you through step by step.");
A("ph_main", "Savol yoki misolni yozing yoki rasm / ovoz yuboring", "Напишите вопрос или отправьте фото / голос", "Type a question or send a photo / voice");
A("feat_t", "Fanlarni o'rganing", "Изучайте предметы", "Explore subjects");
A("feat_s", "Fanni tanlang — AI repetitor qisqa dars va misollar bilan yo'l ko'rsatadi.", "Выберите предмет — AI-репетитор проведёт мини-урок с примерами.", "Pick a subject — the AI tutor walks you through a mini-lesson.");
A("no_problem", "Bu yerda o'quv savoli topa olmadim. Aniqroq rasm yoki matn yuboring.", "Не нашёл здесь учебного вопроса. Отправьте более чёткое фото или текст.", "I couldn't find a study question here. Send a clearer photo or text.");
A("err_key", "Xizmat vaqtincha ishlamayapti. Administrator bilan bog'laning.", "Сервис временно недоступен. Свяжитесь с администратором.", "The service is temporarily unavailable. Contact the admin.");
A("contact_draft", "Assalomu alaykum! Men AI Repetitor sayti orqali murojaat qilyapman.", "Здравствуйте! Обращаюсь через сайт AI Repetitor.", "Hello! I'm reaching out via the AI Repetitor website.");
A("auth_exp", "Seans tugadi. Qayta kiring.", "Сеанс истёк. Войдите снова.", "Session expired. Please sign in again.");
A("a_title", "AI Repetitor'ga xush kelibsiz", "Добро пожаловать в AI Repetitor", "Welcome to AI Repetitor");
A("a_sub", "Google email va parol bilan kiring — API kalit kerak emas.", "Войдите с Google-почтой и паролем — ключ API не нужен.", "Sign in with your Google email and password — no API key needed.");
A("a_login", "Kirish", "Вход", "Sign in");
A("a_reg", "Ro'yxatdan o'tish", "Регистрация", "Sign up");
A("a_email", "Google email (Gmail)", "Google-почта (Gmail)", "Google email (Gmail)");
A("a_pass", "Parol", "Пароль", "Password");
A("a_note", "Faqat @gmail.com manzillari qabul qilinadi. Emailga kod yuborilmaydi.", "Принимаются только адреса @gmail.com. Код на почту не отправляется.", "Only @gmail.com addresses are accepted. No code is sent to your email.");
A("a_guest", "Mehmon sifatida kirish", "Войти как гость", "Continue as guest");
A("a_or", "yoki", "или", "or");
A("a_gnote", "Mehmon rejimida kunlik savollar soni cheklangan.", "В гостевом режиме число вопросов в день ограничено.", "Guest mode has a daily question limit.");
A("a_bad", "Faqat Google (Gmail) manzili: nom@gmail.com", "Только Google (Gmail): name@gmail.com", "Google (Gmail) address only: name@gmail.com");
A("a_short", "Parol kamida 6 ta belgi bo'lsin", "Пароль — минимум 6 символов", "Password must be at least 6 characters");
A("a_logout", "Chiqish", "Выйти", "Sign out");
A("a_guestname", "Mehmon", "Гость", "Guest");
A("a_signin", "Kirish / Ro'yxatdan o'tish", "Войти / Регистрация", "Sign in / Sign up");
A("tour_skip", "O'tkazib yuborish", "Пропустить", "Skip");
A("tour_next", "Keyingi", "Далее", "Next");
A("tour_back", "Orqaga", "Назад", "Back");
A("tour_done", "Boshlaymiz!", "Начнём!", "Let's start!");
A("tour_again", "Qo'llanmani qayta ko'rish", "Показать обучение снова", "Replay the tour");
A("c_t", "Biz bilan bog'laning", "Свяжитесь с нами", "Get in touch");
A("c_s", "Savol, taklif yoki muammo bo'lsa — yozing, tez javob beramiz.", "Вопрос, идея или проблема — пишите, ответим быстро.", "Question, idea or problem — write to us, we reply fast.");
A("c_mail", "Email", "Email", "Email");
A("c_tg", "Telegram", "Telegram", "Telegram");
A("rights", "Barcha huquqlar himoyalangan.", "Все права защищены.", "All rights reserved.");
const TOUR = [
  ["👋", ["Xush kelibsiz!", "Добро пожаловать!", "Welcome!"], ["AI Repetitor — matematika, fizika, kimyo, biologiya, tarix, tillar va boshqa fanlar bo'yicha shaxsiy ustozingiz. Boshlash uchun Sozlamalardan bepul Gemini API kalitingizni kiriting.", "AI Repetitor — ваш личный наставник по математике, физике, химии, биологии, истории, языкам и не только. Чтобы начать, укажите бесплатный ключ Gemini API в настройках.", "AI Repetitor is your personal tutor for math, physics, chemistry, biology, history, languages and more. To start, add your free Gemini API key in Settings."]],
  ["✍️", ["Savolni yuboring", "Отправьте вопрос", "Send your question"], ["Bosh sahifadagi oynaga yozing, 📷 bilan daftaringizni suratga oling yoki 🎤 bilan ovoz yuboring. Rasmni sudrab tashlash yoki joylashtirish ham mumkin.", "Пишите в окно на главной, фотографируйте тетрадь 📷 или говорите 🎤. Фото можно перетащить или вставить.", "Type in the box, snap your notebook with 📷 or speak with 🎤. You can also drag or paste an image."]],
  ["🪜", ["Qadam-baqadam o'rganing", "Учитесь по шагам", "Learn step by step"], ["Javob darrov berilmaydi. Avval maslahat chiqadi — o'zingiz urinib ko'ring, qiynalsangiz «Keyingi qadam»ni bosing. Oxirida «Javobni ko'rish» bor.", "Ответ сразу не показывается. Сначала подсказка — попробуйте сами, а если сложно, нажмите «Следующий шаг». В конце — «Показать ответ».", "No instant answers. You get a hint first — try it yourself, tap “Next step” if stuck, and “Show answer” at the end."]],
  ["📚", ["Fanlar va dars rejimi", "Предметы и режим урока", "Subjects & lesson mode"], ["«Fanlar» bo'limida fanni tanlang va mini-dars oling. «Dars» rejimi savolni emas, butun mavzuni o'rgatadi. «Sozlamalar»da darajangiz va javob tafsilotini tanlang.", "В «Предметах» выберите предмет и получите мини-урок. Режим «Урок» объясняет тему целиком. В «Настройках» выберите уровень и подробность.", "Pick a subject in “Subjects” for a mini-lesson. “Lesson” mode teaches a whole topic. In “Settings” choose your level and detail."]],
  ["🕘", ["Tarix, til va bog'lanish", "История, язык и связь", "History, language & contact"], ["Suhbatlar tarixi yuqori o'ngda. Tilni (UZ/RU/EN) chap pastdan almashtiring. Mehmon kuniga cheklangan savol beradi — Google email bilan kirsangiz cheklov yo'q.", "История чатов — справа вверху. Язык (UZ/RU/EN) — слева внизу. Гость задаёт ограниченное число вопросов в день, с Google-почтой лимита нет.", "Chat history is top-right. Switch language (UZ/RU/EN) bottom-left. Guests have a daily limit; sign in with Google email for no limit."]]
];

A("thinking", "Tahlil qilinmoqda", "Анализ", "Analyzing");
A("s_acc", "Hisob", "Аккаунт", "Account");
A("s_level", "Daraja", "Уровень", "Level");
A("lv_school", "Maktab", "Школа", "School");
A("lv_college", "Litsey / kollej", "Лицей / колледж", "High school / college");
A("lv_uni", "Universitet", "Университет", "University");
A("s_detail", "Javob tafsiloti", "Подробность ответа", "Answer detail");
A("dt_short", "Qisqa", "Кратко", "Short");
A("dt_normal", "O'rtacha", "Средне", "Normal");
A("dt_deep", "Batafsil", "Подробно", "Detailed");
A("s_font", "Matn o'lchami", "Размер текста", "Text size");
A("f_s", "Kichik", "Мелкий", "Small");
A("f_m", "O'rta", "Средний", "Medium");
A("f_l", "Katta", "Крупный", "Large");
A("s_all", "Barcha qadamlarni birdan ochish", "Показывать все шаги сразу", "Show all steps at once");
A("s_all_h", "O'chiq bo'lsa, qadamlar birma-bir ochiladi (o'rganish uchun eng yaxshisi).", "Если выключено, шаги открываются по одному (лучше для обучения).", "When off, steps open one by one (best for learning).");
A("s_clear", "Suhbatlar tarixini tozalash", "Очистить историю чатов", "Clear chat history");
A("s_saved2", "Saqlandi", "Сохранено", "Saved");
A("s_theme", "Mavzu (rang)", "Тема оформления", "Theme");
A("th_auto", "Tizim bo'yicha", "Как в системе", "System");
A("th_light", "Yorug'", "Светлая", "Light");
A("th_dark", "Qorong'i", "Тёмная", "Dark");
A("s_start", "Boshlanish rejimi", "Режим по умолчанию", "Default mode");
A("s_compact", "Ixcham ko'rinish", "Компактный вид", "Compact view");
A("s_export", "Suhbatlarni yuklab olish (JSON)", "Скачать чаты (JSON)", "Export chats (JSON)");
A("s_sec_look", "Ko'rinish", "Оформление", "Appearance");
A("s_sec_learn", "O'qish", "Обучение", "Learning");
A("s_sec_data", "Ma'lumotlar va hisob", "Данные и аккаунт", "Data & account");
A("s_sec_help", "Yordam", "Помощь", "Help");
A("s_logout", "Hisobdan chiqish", "Выйти из аккаунта", "Sign out");
const PREF = Object.assign({ level: "school", detail: "normal", font: "m", allsteps: "0", theme: "auto", start: "solve", compact: "0" }, (() => { try { return JSON.parse(LS.get("am_pref", "{}")) || {}; } catch (e) { return {}; } })());
const prefPrompt = () => ({ school: "Student level: school pupil (grades 5-11). Use simple, clear language.", college: "Student level: lyceum/college. Use clear language with proper terminology.", uni: "Student level: university. Be rigorous and use proper terminology." }[PREF.level] || "") + " " + ({ short: "Keep every step and the answer VERY short.", normal: "", deep: "Explain more richly and add one short worked example in [ANSWER]." }[PREF.detail] || "");

A("h_s", "Bu oddiy javob beruvchi emas — repetitor. U sizni o'zingiz yechishga o'rgatadi.", "Это не просто ответчик, а репетитор. Он учит решать самому.", "This is not an answer machine — it's a tutor that teaches you to solve it yourself.");
A("h1t", "Savolni yuboring", "Отправьте вопрос", "Send your question"); A("h1s", "Matn yozing, daftaringizni suratga oling yoki ovoz yozing — istalgan fan bo'yicha.", "Напишите, сфотографируйте тетрадь или запишите голос — по любому предмету.", "Type, snap your notebook or record your voice — any subject.");
A("h2t", "1-qadamni oling", "Получите 1-й шаг", "Get step 1"); A("h2s", "Repetitor mavzuni aniqlaydi va yengil ishora beradi.", "Репетитор определит тему и даст лёгкую подсказку.", "The tutor finds the topic and gives a gentle hint.");
A("h3t", "O'zingiz urinib ko'ring", "Попробуйте сами", "Try it yourself"); A("h3s", "Qiynalsangiz, keyingi qadamni oching — har safar ozgina ko'proq ochiladi.", "Если сложно — откройте следующий шаг, каждый раз чуть больше.", "If stuck, open the next step — a little more each time.");
A("h4t", "Javobni tekshiring", "Проверьте ответ", "Check the answer"); A("h4s", "Oxirida to'liq yechimni ko'ring va savol bering.", "В конце посмотрите полное решение и задайте вопросы.", "At the end, see the full solution and ask follow-ups.");

const t = k => (T[k] ? T[k][LANGS.indexOf(S.lang)] : k);
const stepLabel = n => S.lang === "uz" ? `${n}-qadam` : S.lang === "ru" ? `Шаг ${n}` : `Step ${n}`;

/* =====================================================================
   MAVZULAR VA FORMULALAR
   ===================================================================== */
const O = (uz, ru, en) => ({ uz, ru, en });
const TOPICS = [
  { id: "algebra", tag: O("Algebra", "Алгебра", "Algebra"), title: O("Algebra", "Алгебра", "Algebra"),
    sub: O("Tenglamalar, tengsizliklar, progressiyalar", "Уравнения, неравенства, прогрессии", "Equations, inequalities, sequences"),
    subs: [O("Chiziqli tenglamalar", "Линейные уравнения", "Linear equations"), O("Kvadrat tenglamalar", "Квадратные уравнения", "Quadratic equations"), O("Tengsizliklar", "Неравенства", "Inequalities"), O("Arifmetik va geometrik progressiya", "Арифметическая и геометрическая прогрессии", "Arithmetic & geometric sequences")] },
  { id: "geometry", tag: O("Geometriya", "Геометрия", "Geometry"), title: O("Geometriya", "Геометрия", "Geometry"),
    sub: O("Shakllar, yuzalar, hajmlar", "Фигуры, площади, объёмы", "Shapes, areas, volumes"),
    subs: [O("Uchburchaklar", "Треугольники", "Triangles"), O("Aylana va doira", "Окружность и круг", "Circles"), O("Yuza va perimetr", "Площадь и периметр", "Area & perimeter"), O("Hajm va sirt yuzasi", "Объём и поверхность", "Volume & surface area")] },
  { id: "trig", tag: O("Trigonometriya", "Тригонометрия", "Trigonometry"), title: O("Trigonometriya", "Тригонометрия", "Trigonometry"),
    sub: O("Sinus, kosinus va ayniyatlar", "Синус, косинус и тождества", "Sine, cosine and identities"),
    subs: [O("Sinus va kosinus", "Синус и косинус", "Sine and cosine"), O("Trigonometrik ayniyatlar", "Тригонометрические тождества", "Trig identities"), O("Trigonometrik tenglamalar", "Тригонометрические уравнения", "Trig equations"), O("Birlik aylana", "Единичная окружность", "The unit circle")] },
  { id: "functions", tag: O("Funksiyalar", "Функции", "Functions"), title: O("Funksiyalar va grafiklar", "Функции и графики", "Functions & graphs"),
    sub: O("Chiziqli, kvadratik, ko'rsatkichli", "Линейные, квадратичные, показательные", "Linear, quadratic, exponential"),
    subs: [O("Chiziqli funksiya", "Линейная функция", "Linear function"), O("Parabola", "Парабола", "The parabola"), O("Ko'rsatkichli va logarifmik funksiya", "Показательная и логарифмическая функции", "Exponential & logarithmic functions"), O("Aniqlanish sohasi", "Область определения", "Domain and range")] },
  { id: "calculus", tag: O("Analiz", "Анализ", "Calculus"), title: O("Hosila va integral", "Производная и интеграл", "Derivatives & integrals"),
    sub: O("Limit, hosila, aniq integral", "Предел, производная, интеграл", "Limits, derivatives, integrals"),
    subs: [O("Limitlar", "Пределы", "Limits"), O("Hosila qoidalari", "Правила дифференцирования", "Derivative rules"), O("Hosilaning tatbiqi", "Применение производной", "Applications of derivatives"), O("Aniq integral", "Определённый интеграл", "Definite integrals")] },
  { id: "prob", tag: O("Ehtimollik", "Вероятность", "Probability"), title: O("Ehtimollik va statistika", "Вероятность и статистика", "Probability & statistics"),
    sub: O("Kombinatorika, o'rtacha, ehtimollik", "Комбинаторика, среднее, вероятность", "Combinatorics, averages, chance"),
    subs: [O("Kombinatorika", "Комбинаторика", "Combinatorics"), O("Ehtimollik asoslari", "Основы вероятности", "Probability basics"), O("O'rtacha, mediana, moda", "Среднее, медиана, мода", "Mean, median, mode"), O("Standart og'ish", "Стандартное отклонение", "Standard deviation")] }
];

const ART = {
  algebra: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E2F7EC"/><stop offset="1" stop-color="#B7E6CE"/></linearGradient></defs><rect width="200" height="120" fill="url(#ga)"/><g stroke="#8FCFB1" stroke-width="1"><path d="M20 100H184M100 14V108"/></g><path d="M22 20Q100 150 178 20" fill="none" stroke="#17835A" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="55" r="5" fill="#fff" stroke="#17835A" stroke-width="3"/><circle cx="154" cy="55" r="5" fill="#fff" stroke="#17835A" stroke-width="3"/><text x="12" y="26" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#106442">x² − 5x + 6 = 0</text></svg>`,
  geometry: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4EEFF"/><stop offset="1" stop-color="#BFD3FA"/></linearGradient></defs><rect width="200" height="120" fill="url(#gg)"/><circle cx="118" cy="66" r="38" fill="none" stroke="#7FA2E8" stroke-width="2" stroke-dasharray="4 4"/><polygon points="52,100 150,100 118,28" fill="#fff" fill-opacity=".55" stroke="#2457D6" stroke-width="3.5" stroke-linejoin="round"/><path d="M52 100v-8h8" fill="none" stroke="#2457D6" stroke-width="2"/><circle cx="118" cy="28" r="4.5" fill="#2457D6"/><circle cx="52" cy="100" r="4.5" fill="#2457D6"/><circle cx="150" cy="100" r="4.5" fill="#2457D6"/></svg>`,
  trig: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0E8FF"/><stop offset="1" stop-color="#D3C3F7"/></linearGradient></defs><rect width="200" height="120" fill="url(#gt)"/><path d="M0 60H200" stroke="#B5A0EA" stroke-width="1.2"/><path d="M0 60C20 8 45 8 66 60S112 112 133 60S178 8 200 50" fill="none" stroke="#6B3FD1" stroke-width="4" stroke-linecap="round"/><path d="M0 60C20 112 45 112 66 60S112 8 133 60S178 112 200 70" fill="none" stroke="#E4205F" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/><text x="12" y="108" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#4B2AA0">sin x · cos x</text></svg>`,
  functions: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFEDDD"/><stop offset="1" stop-color="#FAC9A0"/></linearGradient></defs><rect width="200" height="120" fill="url(#gf)"/><path d="M24 104H184M40 14V108" stroke="#E8A877" stroke-width="1.2"/><path d="M52 18Q108 168 164 18" fill="none" stroke="#D2570F" stroke-width="4" stroke-linecap="round"/><path d="M44 96L176 40" stroke="#17141F" stroke-width="3" stroke-linecap="round"/><circle cx="76" cy="84" r="5" fill="#fff" stroke="#17141F" stroke-width="3"/><circle cx="148" cy="52" r="5" fill="#fff" stroke="#17141F" stroke-width="3"/><text x="132" y="108" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#9A3E08">f(x)</text></svg>`,
  calculus: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DDF6F8"/><stop offset="1" stop-color="#A9E0E6"/></linearGradient></defs><rect width="200" height="120" fill="url(#gc)"/><path d="M30 104H184" stroke="#7CC3CC" stroke-width="1.2"/><path d="M40 104C60 40 92 24 120 40S170 70 182 30V104Z" fill="#0E8A99" fill-opacity=".22"/><path d="M40 104C60 40 92 24 120 40S170 70 182 30" fill="none" stroke="#0A6F7C" stroke-width="4" stroke-linecap="round"/><path d="M84 54L152 22" stroke="#E4205F" stroke-width="2.6" stroke-linecap="round"/><circle cx="118" cy="38" r="5" fill="#E4205F"/><text x="12" y="30" font-family="Georgia,serif" font-size="26" font-weight="700" fill="#0A5E69">∫</text></svg>`,
  prob: `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE6EE"/><stop offset="1" stop-color="#F9BDD1"/></linearGradient></defs><rect width="200" height="120" fill="url(#gp)"/><g transform="rotate(-10 62 62)"><rect x="30" y="32" width="64" height="64" rx="14" fill="#fff" stroke="#E4205F" stroke-width="3"/><g fill="#E4205F"><circle cx="48" cy="50" r="5"/><circle cx="76" cy="50" r="5"/><circle cx="62" cy="64" r="5"/><circle cx="48" cy="78" r="5"/><circle cx="76" cy="78" r="5"/></g></g><g transform="rotate(12 150 60)"><rect x="118" y="28" width="56" height="56" rx="13" fill="#17141F"/><g fill="#fff"><circle cx="134" cy="44" r="4.5"/><circle cx="158" cy="68" r="4.5"/><circle cx="146" cy="56" r="4.5"/></g></g></svg>`
};

const FORMULAS = [
  { cat: O("Algebra", "Алгебра", "Algebra"), items: [
    [O("Kvadrat tenglama ildizlari", "Корни квадратного уравнения", "Quadratic formula"), String.raw`x_{1,2}=\dfrac{-b\pm\sqrt{D}}{2a},\quad D=b^2-4ac`],
    [O("Qisqa ko'paytirish: kvadrat", "Квадрат суммы", "Square of a sum"), String.raw`(a+b)^2=a^2+2ab+b^2`],
    [O("Kvadratlar ayirmasi", "Разность квадратов", "Difference of squares"), String.raw`a^2-b^2=(a-b)(a+b)`],
    [O("Arifmetik progressiya", "Арифметическая прогрессия", "Arithmetic sequence"), String.raw`a_n=a_1+(n-1)d,\quad S_n=\dfrac{n(a_1+a_n)}{2}`],
    [O("Geometrik progressiya", "Геометрическая прогрессия", "Geometric sequence"), String.raw`b_n=b_1q^{n-1},\quad S_n=\dfrac{b_1(q^n-1)}{q-1}`],
    [O("Logarifm xossasi", "Свойство логарифма", "Logarithm rule"), String.raw`\log_a(xy)=\log_a x+\log_a y`]
  ]},
  { cat: O("Geometriya", "Геометрия", "Geometry"), items: [
    [O("Pifagor teoremasi", "Теорема Пифагора", "Pythagorean theorem"), String.raw`a^2+b^2=c^2`],
    [O("Doira yuzi va aylana uzunligi", "Площадь круга и длина окружности", "Circle area and circumference"), String.raw`S=\pi r^2,\quad L=2\pi r`],
    [O("Geron formulasi", "Формула Герона", "Heron's formula"), String.raw`S=\sqrt{p(p-a)(p-b)(p-c)},\; p=\dfrac{a+b+c}{2}`],
    [O("Shar hajmi", "Объём шара", "Volume of a sphere"), String.raw`V=\dfrac{4}{3}\pi r^3`]
  ]},
  { cat: O("Trigonometriya", "Тригонометрия", "Trigonometry"), items: [
    [O("Asosiy ayniyat", "Основное тождество", "Fundamental identity"), String.raw`\sin^2x+\cos^2x=1`],
    [O("Qo'sh burchak", "Двойной угол", "Double angle"), String.raw`\sin2x=2\sin x\cos x,\quad \cos2x=\cos^2x-\sin^2x`],
    [O("Tangens", "Тангенс", "Tangent"), String.raw`\tan x=\dfrac{\sin x}{\cos x}`]
  ]},
  { cat: O("Analiz", "Анализ", "Calculus"), items: [
    [O("Darajaning hosilasi", "Производная степени", "Power rule"), String.raw`(x^n)'=nx^{n-1}`],
    [O("Ko'paytma hosilasi", "Производная произведения", "Product rule"), String.raw`(uv)'=u'v+uv'`],
    [O("Darajaning integrali", "Интеграл степени", "Integral of a power"), String.raw`\int x^n\,dx=\dfrac{x^{n+1}}{n+1}+C`]
  ]},
  { cat: O("Ehtimollik", "Вероятность", "Probability"), items: [
    [O("Birlashmalar soni", "Число сочетаний", "Combinations"), String.raw`C_n^k=\dfrac{n!}{k!\,(n-k)!}`],
    [O("Klassik ehtimollik", "Классическая вероятность", "Classical probability"), String.raw`P(A)=\dfrac{m}{n}`]
  ]}
];

/* =====================================================================
   HOLAT
   ===================================================================== */
const S = {
  lang: LS.get("am_lang", null) || (/^ru/i.test(navigator.language) ? "ru" : /^en/i.test(navigator.language) ? "en" : "uz"),
  view: "home", curId: null, chats: [], mode: "solve", draft: "",
  pend: { img: null, aud: null }, busy: false, lastReq: null,
  collapsed: LS.get("am_collapsed", "0") === "1", promoOff: LS.get("am_promo_off", "0") === "1"
};
try { S.chats = JSON.parse(LS.get("am_chats", "[]")) || []; } catch (e) { S.chats = []; }
if (!Array.isArray(S.chats)) S.chats = [];
const getKey = () => (LS.get("am_key", "") || CONFIG.GEMINI_API_KEY || "").trim();
const hasAccess = () => !!CONFIG.API_PROXY || !!getKey();
const getModel = () => (LS.get("am_custom", "") || "").trim() || LS.get("am_model", CONFIG.DEFAULT_MODEL);
function saveChats() {
  S.chats = S.chats.slice(0, 40);
  S.chats.forEach(c => { if (c.msgs.length > 80) c.msgs = c.msgs.slice(-80); });
  LS.set("am_chats", JSON.stringify(S.chats));
  syncPush();
}
const curChat = () => S.chats.find(c => c.id === S.curId) || null;

/* =====================================================================
   IKONKALAR
   ===================================================================== */
const sv = (p, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  home: sv('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  topics: sv('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19V5.5"/><path d="M9 8h6M9 12h4"/>'),
  formulas: sv('<path d="M18 5H7l6 7-6 7h11"/>'),
  help: sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8"/><path d="M12 17h.01"/>'),
  bot: sv('<path d="M21.5 4 2.8 11.2c-.8.3-.8 1.4 0 1.7l4.6 1.6 1.8 5.4c.2.7 1.1.9 1.6.4l2.6-2.5 4.7 3.5c.6.4 1.4.1 1.6-.6L22.9 5.4c.2-.9-.6-1.7-1.4-1.4z"/><path d="m8 14.5 9-6.5"/>'),
  panel: sv('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>', 20),
  history: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 21),
  edit: sv('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', 21),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 20),
  menu: sv('<path d="M4 7h16M4 12h16M4 17h16"/>', 22),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 24),
  mic: sv('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 22),
  up: sv('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>', 20),
  stop: sv('<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/>', 18),
  x: sv('<path d="M6 6l12 12M18 6 6 18"/>', 18),
  solve: sv('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', 17),
  lesson: sv('<path d="M2 7l10-4 10 4-10 4z"/><path d="M6 9.5V15c0 1.5 3 3 6 3s6-1.5 6-3V9.5"/>', 17),
  sigma: sv('<path d="M18 5H6l6.5 7L6 19h12"/>', 17),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 18),
  up2: sv('<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 3 2l-1 4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7"/>', 18),
  down2: sv('<path d="M7 13V4H4v9zM7 13l4 8a2 2 0 0 0 3-2l-1-4h6a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 4H7"/>', 18),
  copy: sv('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', 18),
  trash: sv('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 17),
  wave: '<i></i>'.repeat(0),
  spark: sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', 16),
  voice: sv('<path d="M4 12v0M8 8v8M12 5v14M16 9v6M20 12v0"/>', 18)
};

/* =====================================================================
   MATEMATIKA / MATN RENDERI
   ===================================================================== */
function md(s) {
  s = esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const lines = s.split("\n");
  let out = "", list = null;
  const close = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const ln of lines) {
    const m = ln.match(/^\s*([-*•]|\d+[.)])\s+(.*)$/);
    if (m) {
      const type = /\d/.test(m[1]) ? "ol" : "ul";
      if (list !== type) { close(); out += `<${type}>`; list = type; }
      out += `<li>${m[2]}</li>`;
    } else {
      close();
      if (ln.trim()) out += `<p>${ln}</p>`;
    }
  }
  close();
  return out;
}
function renderMath(root) {
  if (!root) return;
  if (typeof window.renderMathInElement !== "function") { renderMath.pending = true; return; }
  try {
    window.renderMathInElement(root, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
        { left: "$", right: "$", display: false }
      ], throwOnError: false
    });
  } catch (e) {}
}
window.addEventListener("load", () => { if (renderMath.pending) { renderMath.pending = false; renderMath(document.body); } });
document.addEventListener("DOMContentLoaded", () => {
  ["katex", "auto-render"].forEach(() => {});
});

/* =====================================================================
   GEMINI
   ===================================================================== */
function systemPrompt() {
  return `You are a world-class, patient and friendly tutor for ALL school and university subjects (math, physics, chemistry, biology, history, geography, languages, literature, computer science, economics and more) inside a website. A student sends a question or problem as text, as a photo of handwritten or printed work, or as a voice recording. Your job is to TEACH: guide the student's thinking step by step like a great human tutor. Never hand over the final answer in the guidance steps.

Reply ONLY in the tagged format below. No markdown code fences and no text outside the tags. Every tag starts on a new line and its content continues until the next tag.

[KIND] solve | chat | none
[PROBLEM] the problem restated clearly (solve only)
[TOPIC] short topic name (solve only)
[STEP] guidance step
[STEP] guidance step
[ANSWER] the complete worked solution and final answer (solve) or your reply (chat)
[SUGGEST] a short follow-up the student might want to ask
[SUGGEST] another short follow-up

Rules:
- Be fast and concise. For non-math subjects the [STEP] lines are reasoning stages (recall the concept, analyse the data, apply the rule, check) and the same no-spoiler rule applies.
- KIND=solve when the student gives a NEW problem, question or task from ANY study subject. Give 3 to 6 [STEP] lines. Step 1 is a gentle nudge (which concept or formula applies, what to isolate first) WITHOUT doing the work. Each next step reveals a bit more, but the LAST step must still stop short of the final result. Each step is 1-3 short, friendly sentences. The full solution and the final result belong ONLY in [ANSWER], written as a clear numbered worked solution.
- If the message starts with [LESSON], the student wants to LEARN a topic or formula: use KIND=solve, put the topic as a short title in [PROBLEM], give 4 to 6 [STEP] lines that build a mini-lesson from intuition to technique (each 1-3 sentences, small examples allowed), and in [ANSWER] give a compact summary, one fully worked example and one practice problem (without its solution).
- KIND=chat when the student asks a follow-up about the earlier conversation (why, explain a step, check my attempt, another example, describe a diagram in words). Give only [ANSWER] (plus [SUGGEST]); be concise, warm and encouraging. If the student shows their own attempt, say what is right, then point to the first mistake with a hint instead of the full fix.
- KIND=none when the input is not a study question or you cannot make out any problem in the image or audio. Output only [KIND] none. Never invent a problem.
- Write all math in LaTeX: inline $...$ and display $$...$$ (for example $x^2+5x+6=0$, $\\frac{3}{4}$, $\\sqrt{x}$). Never use plain-text math such as sqrt(x). Use **bold** sparingly and "- " bullets or "1. " numbered lines when helpful.
- Be encouraging. Use emoji very sparingly.
- Respond ENTIRELY in ${GEM_LANG[S.lang]}, regardless of the language of the input.
${prefPrompt()}`;
}

function parseTagged(raw) {
  raw = String(raw || "").replace(/```[a-zA-Z]*\n?/g, "").replace(/```/g, "");
  const re = /\[(KIND|PROBLEM|TOPIC|STEP|ANSWER|SUGGEST)\]/g;
  const marks = []; let m;
  while ((m = re.exec(raw))) marks.push({ tag: m[1], s: m.index, e: re.lastIndex });
  const d = { kind: "", problem: "", topic: "", steps: [], answer: "", suggest: [] };
  if (!marks.length) { d.kind = raw.trim() ? "chat" : "none"; d.answer = raw.trim(); return d; }
  marks.forEach((mk, i) => {
    const txt = raw.slice(mk.e, i + 1 < marks.length ? marks[i + 1].s : raw.length).trim();
    if (mk.tag === "KIND") d.kind = /solve/i.test(txt) ? "solve" : /chat/i.test(txt) ? "chat" : /none/i.test(txt) ? "none" : "";
    else if (mk.tag === "PROBLEM") d.problem = txt;
    else if (mk.tag === "TOPIC") d.topic = txt;
    else if (mk.tag === "STEP") { if (txt) d.steps.push(txt); }
    else if (mk.tag === "ANSWER") d.answer = d.answer ? d.answer + "\n" + txt : txt;
    else if (mk.tag === "SUGGEST") { if (txt) d.suggest.push(txt.split("\n")[0].slice(0, 140)); }
  });
  d.suggest = d.suggest.slice(0, 3);
  return d;
}

async function callGemini(contents) {
  const key = getKey();
  if (!CONFIG.API_PROXY && !key) throw new AppErr("key");
  const chosen = getModel();
  const models = [chosen, ...MODELS.map(x => x[0]).filter(x => x !== chosen)];
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt() }] },
    contents,
    generationConfig: { temperature: 0.25, maxOutputTokens: 4096 }
  };
  let lastErr = null;
  for (const model of models) {
    const delays = [0, 1200, 2500, 5000];
    let timeouts = 0;
    for (let i = 0; i < delays.length; i++) {
      if (delays[i]) await sleep(delays[i]);
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), CONFIG.TIMEOUT);
      let res;
      try {
        if (CONFIG.API_PROXY) {
          res = await fetch(CONFIG.API_PROXY, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + LS.get("am_tok", "") }, body: JSON.stringify({ model, body }), signal: ctl.signal });
        } else {
          res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body), signal: ctl.signal });
        }
      } catch (e) {
        clearTimeout(to);
        if (e && e.name === "AbortError") { lastErr = new AppErr("timeout"); if (++timeouts >= 2) break; continue; }
        lastErr = new AppErr("net", String(e)); continue;
      }
      clearTimeout(to);
      if (res.ok) {
        let j; try { j = await res.json(); } catch (e) { lastErr = new AppErr("generic"); continue; }
        const parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
        const txt = (parts || []).map(p => p.text || "").join("");
        if (txt.trim()) return txt;
        if (j && j.promptFeedback && j.promptFeedback.blockReason) throw new AppErr("block");
        lastErr = new AppErr("generic", "empty"); continue;
      }
      let msg = ""; try { const j = await res.json(); msg = (j.error && j.error.message) || ""; } catch (e) {}
      const c = res.status;
      if (c === 401) throw new AppErr("auth");
      if (/^Server /.test(msg)) throw new AppErr("key", msg);
      if (/^LIMIT/.test(msg)) throw new AppErr("limit", msg.replace(/^LIMIT:\s*/, ""));
      if (c === 401 || c === 403 || (c === 400 && /api key|API_KEY/i.test(msg))) throw new AppErr("key", msg);
      if (c === 404) { lastErr = new AppErr("model", msg); break; }
      if (c === 429 || c >= 500) { lastErr = new AppErr("over", msg); continue; }
      throw new AppErr("http", msg || ("HTTP " + c));
    }
  }
  throw lastErr || new AppErr("generic");
}
function errText(e) {
  const c = e instanceof AppErr ? e.code : "generic";
  if (c === "limit") return e.message;
  if (c === "key" && S.user && S.user.admin) return t("err_key") + " (Admin: Admin panel → API kalitlar)";
  if (c === "auth") { setTimeout(() => showAuth(), 0); return t("auth_exp"); }
  return ({ key: t("err_key"), over: t("err_over"), timeout: t("err_timeout"), model: t("err_model"), net: t("err_net"), block: t("err_block"), http: t("err_generic") }[c]) || t("err_generic");
}

/* =====================================================================
   RASM VA OVOZ
   ===================================================================== */
function readImg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); res(im); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
    im.src = url;
  });
}
function scaled(im, max, q) {
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}
async function attachFile(file) {
  if (!file || !/^image\//.test(file.type || "")) { toast(t("err_img")); return; }
  try {
    const im = await readImg(file);
    const full = scaled(im, 1600, 0.86), thumb = scaled(im, 240, 0.7);
    S.pend.img = { b64: full.split(",")[1], mime: "image/jpeg", thumb };
    syncComposer();
  } catch (e) { toast(t("err_img")); }
}
function b64(u8) { let s = ""; const n = 0x8000; for (let i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s); }
async function toWav(blob) {
  const buf = await blob.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const audio = await new Promise((res, rej) => { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.catch) p.catch(rej); });
  try { ctx.close(); } catch (e) {}
  const rate = 16000, len = Math.max(1, Math.ceil(audio.duration * rate));
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const off = new OAC(1, len, rate);
  const src = off.createBufferSource(); src.buffer = audio; src.connect(off.destination); src.start();
  const rendered = await off.startRendering();
  const pcm = rendered.getChannelData(0);
  const dv = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); dv.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  w(36, "data"); dv.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) { const x = Math.max(-1, Math.min(1, pcm[i])); dv.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return b64(new Uint8Array(dv.buffer));
}
const Rec = { mr: null, chunks: [], stream: null, t0: 0, timer: null, active: false, send: false };
async function recStart() {
  if (Rec.active) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast(t("err_mic")); return; }
  try { Rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast(t("err_mic")); return; }
  Rec.chunks = []; Rec.send = false;
  try { Rec.mr = new MediaRecorder(Rec.stream); } catch (e) { Rec.stream.getTracks().forEach(x => x.stop()); toast(t("err_mic")); return; }
  Rec.mr.ondataavailable = e => { if (e.data && e.data.size) Rec.chunks.push(e.data); };
  Rec.mr.onstop = async () => {
    Rec.stream.getTracks().forEach(x => x.stop());
    clearInterval(Rec.timer); Rec.active = false;
    const comp = $("#composer"); if (comp) comp.classList.remove("rec");
    if (!Rec.send) return;
    try {
      const blob = new Blob(Rec.chunks, { type: Rec.mr.mimeType || "audio/webm" });
      const data = await toWav(blob);
      S.pend.aud = { b64: data, mime: "audio/wav" };
      submit("");
    } catch (e) { toast(t("err_audio")); }
  };
  Rec.mr.start(); Rec.active = true; Rec.t0 = Date.now();
  const comp = $("#composer"); if (comp) comp.classList.add("rec");
  const tick = () => {
    const s = Math.floor((Date.now() - Rec.t0) / 1000);
    $$(".rec-time").forEach(el => el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
    if (s >= 120) recStop(true);
  };
  tick(); Rec.timer = setInterval(tick, 500);
}
function recStop(send) {
  if (!Rec.active || !Rec.mr) return;
  Rec.send = !!send;
  try { Rec.mr.stop(); } catch (e) { Rec.active = false; }
}

/* =====================================================================
   SUHBAT MANTIG'I
   ===================================================================== */
function histFor(chat) {
  const out = [];
  for (const m of chat.msgs) {
    if (m.role === "user") {
      const tx = m.apiText || m.text || (m.thumb ? "[photo]" : m.audio ? "[voice message]" : "");
      if (tx) out.push({ role: "user", text: tx.slice(0, 1500) });
    } else if (m.role === "ai" && !m.pending && !m.err && m.data) {
      let tx = "";
      if (m.kind === "solve") tx = `Problem: ${m.data.problem}\nTopic: ${m.data.topic}\nGuidance steps: ${m.data.steps.join(" | ")}\nFull solution: ${m.data.answer}`;
      else if (m.kind === "chat") tx = m.data.answer || m.data.problem || "";
      if (tx) out.push({ role: "model", text: tx.slice(0, 1800) });
    }
  }
  const merged = [];
  for (const h of out.slice(-8)) {
    const last = merged[merged.length - 1];
    if (last && last.role === h.role) last.text += "\n" + h.text; else merged.push({ ...h });
  }
  while (merged.length && merged[0].role !== "user") merged.shift();
  return merged.map(h => ({ role: h.role, parts: [{ text: h.text }] }));
}

async function submit(text, o = {}) {
  if (S.busy) { toast(t("busy")); return; }
  text = String(text || "").trim().slice(0, CONFIG.MAX_TEXT);
  const img = o.retry ? o.retry.img : S.pend.img, aud = o.retry ? o.retry.aud : S.pend.aud;
  if (!text && !img && !aud) return;
  if (!hasAccess()) { openSettings(); toast(t("need_key_t")); return; }
  const apiText = o.apiText || (S.mode === "lesson" && text && !img && !aud ? "[LESSON] " + text : text);

  let chat = curChat();
  if (!chat) {
    chat = { id: uid(), title: "", ts: Date.now(), msgs: [] };
    S.chats.unshift(chat); S.curId = chat.id;
  }
  const hist = histFor(chat);
  const um = { id: uid(), role: "user", text, apiText, thumb: img ? img.thumb : "", audio: !!aud };
  const am = { id: uid(), role: "ai", pending: true };
  chat.msgs.push(um, am);
  if (!chat.title) chat.title = (text || (img ? "📷 " + t("photo") : "🎤 " + t("voice"))).slice(0, 48);
  chat.ts = Date.now();
  S.lastReq = { text, apiText, img, aud };
  S.pend = { img: null, aud: null }; S.draft = ""; S.busy = true;
  const inChat = !!$("#msgs");
  S.view = "chat";
  renderTop(); if (inChat) renderMsgs(); else renderView(); scrollBottom();

  const parts = [];
  if (apiText) parts.push({ text: apiText });
  else if (img && !aud) parts.push({ text: "Solve the math problem shown in this image." });
  else parts.push({ text: "The student sent a voice recording that contains a math problem or question. Listen carefully." });
  if (img) parts.push({ inlineData: { mimeType: img.mime, data: img.b64 } });
  if (aud) parts.push({ inlineData: { mimeType: aud.mime, data: aud.b64 } });
  const contents = [...hist, { role: "user", parts }];

  try {
    const raw = await callGemini(contents);
    applyResult(am, parseTagged(raw), chat);
  } catch (e) {
    am.pending = false; am.err = errText(e);
  }
  am.pending = false; S.busy = false;
  saveChats();
  if (S.curId === chat.id && S.view === "chat") { renderMsgs(); scrollBottom(); }
  syncComposer();
}
function applyResult(am, d, chat) {
  am.pending = false; am.data = d;
  const hasSteps = d.steps.length > 0;
  if (d.kind === "none" || (!d.answer && !hasSteps && !d.problem)) { am.kind = "none"; return; }
  if (d.kind === "solve" || (hasSteps && d.problem)) {
    am.kind = "solve"; am.shown = hasSteps ? (PREF.allsteps === "1" ? d.steps.length : 1) : 0; am.revealed = !hasSteps;
    if (d.problem && chat.msgs.filter(m => m.role === "ai").length <= 1) chat.title = d.problem.replace(/\$/g, "").slice(0, 48);
    return;
  }
  am.kind = "chat";
}

/* =====================================================================
   RENDER: QOBIQ (sidebar, top)
   ===================================================================== */
function renderShell() {
  document.documentElement.lang = S.lang;
  $("#app").classList.toggle("collapsed", S.collapsed);
  const nav = [["home", "nav_home"], ["topics", "nav_topics"], ["help", "nav_help"], ["contact", "nav_contact"]].concat(S.user && S.user.admin ? [["admin", "nav_admin"]] : []);
  const on = S.view === "chat" ? "home" : S.view;
  $("#side").innerHTML = `
    <div class="side-top">
      <div class="logo"><img class="mark-img" src="logo.png" alt="AI Repetitor"><b>AI Repetitor</b></div>
      <button class="ic sm" data-act="collapse" aria-label="Toggle sidebar">${IC.panel}</button>
    </div>
    <nav class="nav" aria-label="Main">
      ${nav.map(([v, k]) => `<button class="${on === v ? "on" : ""}" data-act="nav" data-v="${v}" title="${esc(t(k))}">${IC[v]}<span class="lbl">${esc(t(k))}</span></button>`).join("")}
    </nav>
    <div class="side-bot">
      ${S.promoOff ? "" : `<div class="promo"><button class="x" data-act="promo-x" aria-label="${esc(t("s_close"))}">${IC.x}</button><span style="font-size:22px">💬</span><b>${esc(t("promo_t"))}</b><p>${esc(t("promo_s"))}</p><button class="btn-dark" data-act="contact">${esc(t("promo_b"))}</button></div>`}
      <div class="langs" role="group" aria-label="${esc(t("s_lang"))}">${LANGS.map(l => `<button class="${S.lang === l ? "on" : ""}" data-act="lang" data-v="${l}">${l.toUpperCase()}</button>`).join("")}</div>
      ${userChip()}
      <button class="set-btn" data-act="settings" title="${esc(t("settings"))}">${IC.gear}<span class="lbl">${esc(t("settings"))}</span></button>
    </div>`;
}
function renderTop() {
  $("#top").innerHTML = `
    <button class="ic burger" data-act="burger" aria-label="Menu">${IC.menu}</button>
    <div class="sp"></div>
    <button class="ic" data-act="newchat" title="${esc(t("new_chat"))}" aria-label="${esc(t("new_chat"))}">${IC.edit}</button>
    <button class="ic" data-act="history" title="${esc(t("history"))}" aria-label="${esc(t("history"))}">${IC.history}</button>`;
}

/* =====================================================================
   RENDER: YOZISH OYNASI
   ===================================================================== */
const SYMS = ["√", "²", "³", "π", "÷", "×", "±", "≤", "≥", "≠", "∞", "°", "∫", "Σ", "α", "β", "θ", "Δ", "(", ")", "^"];
function composerHTML(v) {
  const ph = v === "hero" ? t("ph_main") : t("ph_follow");
  const tile = S.pend.img
    ? `<button class="tile" data-act="attach" aria-label="${esc(t("attach"))}"><img src="${S.pend.img.thumb}" alt=""><span class="x" data-act="rm-img" role="button" aria-label="${esc(t("s_close"))}">✕</span></button>`
    : `<button class="tile" data-act="attach" title="${esc(t("attach"))}" aria-label="${esc(t("attach"))}">${IC.plus}</button>`;
  return `<div class="composer ${v}${S.busy ? " busy" : ""}" id="composer">
    <div class="c-top">${tile}<div class="c-mid"><textarea id="inp" rows="1" maxlength="${CONFIG.MAX_TEXT}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></textarea></div></div>
    <div class="c-bot">
      <div class="chips">
        <button class="chip ${S.mode === "solve" ? "on" : ""}" data-act="mode" data-v="solve">${IC.solve}${esc(t("mode_solve"))}</button>
        <button class="chip ${S.mode === "lesson" ? "on" : ""}" data-act="mode" data-v="lesson">${IC.lesson}${esc(t("mode_lesson"))}</button>
        <button class="chip" data-act="sym" aria-label="${esc(t("symbols"))}" title="${esc(t("symbols"))}">${IC.sigma}<span class="lbl">${esc(t("symbols"))}</span></button>
      </div>
      <div class="c-act">
        <button class="ic" data-act="mic" title="${esc(t("mic"))}" aria-label="${esc(t("mic"))}">${IC.mic}</button>
        <button class="send" data-act="send" title="${esc(t("send"))}" aria-label="${esc(t("send"))}">${IC.up}</button>
      </div>
    </div>
    <div class="recbar">
      <button class="ic" data-act="rec-cancel" title="${esc(t("rec_cancel"))}" aria-label="${esc(t("rec_cancel"))}">${IC.trash}</button>
      <span class="rec-dot"></span><span class="rec-time">0:00</span>
      <div class="rec-wave">${Array.from({ length: 34 }, (_, i) => `<i style="animation-delay:${(i % 9) * 0.11}s"></i>`).join("")}</div>
      <button class="send" data-act="rec-send" title="${esc(t("send"))}" aria-label="${esc(t("send"))}">${IC.up}</button>
    </div>
    <div class="sympop" id="sympop">${SYMS.map(s => `<button data-act="symins" data-ch="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    <input type="file" id="file" accept="image/*" hidden>
  </div>`;
}
function bindComposer() {
  const inp = $("#inp"); if (!inp) return;
  inp.value = S.draft || "";
  const fit = () => { inp.style.height = "auto"; inp.style.height = Math.min(inp.scrollHeight, 180) + "px"; };
  fit();
  inp.addEventListener("input", () => { S.draft = inp.value; fit(); });
  inp.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && window.matchMedia("(pointer:fine)").matches) { e.preventDefault(); doSend(); }
  });
  const f = $("#file");
  f.addEventListener("change", () => { if (f.files && f.files[0]) attachFile(f.files[0]); f.value = ""; });
  if (Rec.active) $("#composer").classList.add("rec");
}
function syncComposer() {
  const c = $("#composer"); if (!c) return;
  c.classList.toggle("busy", S.busy);
  const tileOld = $(".tile", c); if (tileOld) {
    const tmp = document.createElement("div");
    tmp.innerHTML = S.pend.img
      ? `<button class="tile" data-act="attach" aria-label="${esc(t("attach"))}"><img src="${S.pend.img.thumb}" alt=""><span class="x" data-act="rm-img" role="button" aria-label="${esc(t("s_close"))}">✕</span></button>`
      : `<button class="tile" data-act="attach" title="${esc(t("attach"))}" aria-label="${esc(t("attach"))}">${IC.plus}</button>`;
    tileOld.replaceWith(tmp.firstChild);
  }
}
function doSend() {
  const inp = $("#inp");
  const text = inp ? inp.value : S.draft;
  submit(text);
}

/* =====================================================================
   RENDER: SAHIFALAR
   ===================================================================== */
function artCard(tp, cls) {
  return `<button class="course" data-act="topic" data-id="${tp.id}"><div class="art">${ART[tp.id]}</div><div class="cb"><span class="tag">${esc(tp.tag[S.lang])}</span><b>${esc(tp.title[S.lang])}</b><small>${esc(tp.sub[S.lang])}</small></div></button>`;
}
function viewHome() {
  const keyBanner = !hasAccess() ? `<div class="banner"><span>${esc(t("need_key_t"))}</span><button data-act="settings">${esc(t("need_key_b"))}</button></div>` : "";
  return `<div class="scroll"><div class="wrap">
    <section class="hero">
      <h1>${esc(t("hero1"))}<span>${esc(t("hero2"))}</span></h1>
      <p class="hero-sub" style="max-width:600px;margin-left:auto;margin-right:auto">${esc(t("hero_sub"))}</p>
      ${composerHTML("hero")}
      ${keyBanner}
    </section>
    <div class="sec-h"><h2>${esc(t("feat_t"))}</h2><button class="link" data-act="nav" data-v="topics">${esc(t("see_all"))}</button></div>
    <p class="sec-s">${esc(t("feat_s"))}</p>
    <div class="cards">${TOPICS.map(artCard).join("")}</div>
  </div></div>`;
}
function viewTopics() {
  return `<div class="scroll"><div class="wrap">
    <div class="page-h"><h1>${esc(t("topics_t"))}</h1><p>${esc(t("topics_s"))}</p></div>
    <div class="search">${IC.search}<input id="tsearch" type="search" placeholder="${esc(t("search"))}" aria-label="${esc(t("search"))}"></div>
    <div class="tgrid" id="tgrid">${TOPICS.map(tp => `
      <article class="tcard" data-s="${esc((tp.title[S.lang] + " " + tp.sub[S.lang] + " " + tp.subs.map(s => s[S.lang]).join(" ")).toLowerCase())}">
        <div class="art" data-act="topic" data-id="${tp.id}">${ART[tp.id]}</div>
        <div class="cb"><h3>${esc(tp.title[S.lang])}</h3><p>${esc(tp.sub[S.lang])}</p>
          <div class="subs">${tp.subs.map((s, i) => `<button class="sub" data-act="subtopic" data-id="${tp.id}" data-i="${i}">${esc(s[S.lang])}</button>`).join("")}</div>
        </div>
      </article>`).join("")}</div>
  </div></div>`;
}
function viewFormulas() {
  return `<div class="scroll"><div class="wrap">
    <div class="page-h"><h1>${esc(t("f_t"))}</h1><p>${esc(t("f_s"))}</p></div>
    ${FORMULAS.map((g, gi) => `<section class="fgroup"><h3>${esc(g.cat[S.lang])}</h3><div class="fgrid">
      ${g.items.map((it, ii) => `<div class="fcard"><b>${esc(it[0][S.lang])}</b><div class="fm">$$${esc(it[1])}$$</div><button data-act="fexplain" data-g="${gi}" data-i="${ii}">${esc(t("explain"))}</button></div>`).join("")}
    </div></section>`).join("")}
  </div></div>`;
}
function viewHelp() {
  const steps = [["h1t", "h1s"], ["h2t", "h2s"], ["h3t", "h3s"], ["h4t", "h4s"]];
  return `<div class="scroll"><div class="wrap">
    <div class="page-h"><h1>${esc(t("h_t"))}</h1><p>${esc(t("h_s"))}</p></div>
    <div class="help-grid">${steps.map(([a, b], i) => `<div class="hcard"><div class="n">${i + 1}</div><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></div>`).join("")}</div>
    <div class="wide"><div><h3>${esc(t("contact_t"))}</h3><p>${esc(t("contact_s"))}</p></div><button class="btn-dark" data-act="contact">@${esc(CONFIG.ADMIN_USERNAME)}</button></div>
  </div></div>`;
}
function viewChat() {
  return `<div class="scroll" id="scroll"><div class="msgs" id="msgs"></div></div><div class="dock">${composerHTML("dock")}</div>`;
}

/* ---------- xabarlar ---------- */
function msgHTML(m, isLast) {
  if (m.role === "user") {
    const inner = (m.thumb ? `<img src="${m.thumb}" alt="">` : "") + (m.audio ? `<span class="vchip">${IC.voice} ${esc(t("voice"))}</span>` : "") + (m.text ? esc(m.text) : "");
    return `<div class="msg user" id="m-${m.id}"><div class="bubble">${inner}</div></div>`;
  }
  if (m.pending) return `<div class="msg ai" id="m-${m.id}"><div class="think"><i></i><i></i><i></i><span>${esc(t("thinking"))}</span></div></div>`;
  if (m.err) return `<div class="msg ai" id="m-${m.id}"><div class="errbox"><span>⚠️ ${esc(m.err)}</span>${isLast && S.lastReq ? `<button data-act="retry" data-id="${m.id}">${esc(t("retry"))}</button>` : ""}</div></div>`;
  const d = m.data || {};
  let body = "";
  if (m.kind === "none") body = `<div class="ai-body"><p>${esc(t("no_problem"))}</p></div>`;
  else if (m.kind === "chat") body = `<div class="ai-body">${md(d.answer || d.problem || "")}</div>`;
  else {
    const total = d.steps.length, shown = Math.min(m.shown || 0, total);
    const pct = total ? Math.round(((m.revealed ? total : shown) / total) * 100) : 100;
    const steps = d.steps.slice(0, shown).map((s, i) => `<li class="step${m.fresh === i ? " new" : ""}"><span class="num">${i + 1}</span><div class="sx"><div class="sl">${esc(stepLabel(i + 1))}</div><div class="ai-body">${md(s)}</div></div></li>`).join("");
    const canNext = shown < total && !m.revealed;
    body = `<div class="tutor">
      <div class="t-head"><div class="row"><span class="pill p">${esc(t("problem"))}</span>${d.topic ? `<span class="pill t">${esc(t("topic"))}: ${esc(d.topic)}</span>` : ""}</div>
        <div class="prob ai-body">${md(d.problem || "")}</div>${total ? `<div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ""}</div>
      ${steps ? `<ol class="steps">${steps}</ol>` : ""}
      <div class="t-foot">
        ${!m.revealed ? `<p class="hint">${esc(t("try_hint"))}</p>` : (total ? `<p class="hint">🎉 ${esc(t("all_shown"))}</p>` : "")}
        <div class="btns">
          ${canNext ? `<button class="b pri" data-act="next" data-id="${m.id}">${esc(t("btn_next"))}</button>` : ""}
          ${!m.revealed ? `<button class="b out" data-act="answer" data-id="${m.id}">${esc(t("btn_answer"))}</button>` : ""}
          ${isLast ? `<button class="b out" data-act="newprob">${esc(t("btn_new"))}</button>` : ""}
        </div>
      </div>
      ${m.revealed ? `<div class="answer"><div class="al">${esc(t("full_sol"))}</div><div class="ai-body">${md(d.answer || "")}</div></div>` : ""}
    </div>`;
  }
  const sug = isLast && d.suggest && d.suggest.length && m.kind !== "none" ? `<div class="sugg">${d.suggest.map(q => `<button data-act="sugg" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : "";
  const acts = m.kind === "none" ? "" : `<div class="acts">
    <button class="${m.like === 1 ? "on" : ""}" data-act="like" data-id="${m.id}" title="${esc(t("good"))}" aria-label="${esc(t("good"))}">${IC.up2}</button>
    <button class="${m.like === -1 ? "on" : ""}" data-act="dislike" data-id="${m.id}" title="${esc(t("bad"))}" aria-label="${esc(t("bad"))}">${IC.down2}</button>
    <button data-act="copy" data-id="${m.id}" title="${esc(t("copy"))}" aria-label="${esc(t("copy"))}">${IC.copy}</button></div>`;
  return `<div class="msg ai" id="m-${m.id}">${body}${acts}${sug}</div>`;
}
function renderMsgs() {
  const box = $("#msgs"); const chat = curChat();
  if (!box || !chat) return;
  const lastAi = [...chat.msgs].reverse().find(m => m.role === "ai");
  const sc = $("#scroll"); const near = sc ? sc.scrollHeight - sc.scrollTop - sc.clientHeight < 160 : true; const prev = sc ? sc.scrollTop : 0;
  box.innerHTML = chat.msgs.map(m => msgHTML(m, lastAi && m.id === lastAi.id)).join("");
  renderMath(box);
  if (sc) sc.scrollTop = near ? sc.scrollHeight : prev;
}
function updateMsg(id) {
  const chat = curChat(); if (!chat) return;
  const m = chat.msgs.find(x => x.id === id); const el = $("#m-" + id);
  if (!m || !el) return;
  const lastAi = [...chat.msgs].reverse().find(x => x.role === "ai");
  const tmp = document.createElement("div");
  tmp.innerHTML = msgHTML(m, lastAi && m.id === lastAi.id);
  const nu = tmp.firstChild; el.replaceWith(nu); renderMath(nu);
  return nu;
}
function scrollBottom() { const sc = $("#scroll"); if (sc) { sc.style.scrollBehavior = "auto"; requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; }); } }

function renderView() {
  const v = $("#view");
  if (S.view === "chat" && !curChat()) S.view = "home";
  const html = { home: viewHome, topics: viewTopics, formulas: viewFormulas, help: viewHelp, chat: viewChat, contact: viewContact, admin: viewAdmin }[S.view]();
  if (S.view === "admin" && !(S.user && S.user.admin)) S.view = "home";
  v.innerHTML = html;
  if (S.view !== "chat") { const w = $(".wrap", v); if (w) { if (S.announce) w.insertAdjacentHTML("afterbegin", `<div class="annc">📢 ${esc(S.announce)}</div>`); w.insertAdjacentHTML("beforeend", footerHTML()); } }
  if (S.view === "admin") admInit();
  if (S.view === "home" || S.view === "chat") bindComposer();
  if (S.view === "chat") renderMsgs();
  if (S.view === "formulas") renderMath(v);
  if (S.view === "topics") {
    const si = $("#tsearch");
    if (si) si.addEventListener("input", () => {
      const q = si.value.trim().toLowerCase();
      $$("#tgrid .tcard").forEach(c => { c.style.display = !q || c.dataset.s.includes(q) ? "" : "none"; });
    });
  }
  if (S.view === "home" && window.matchMedia("(pointer:fine)").matches) { const i = $("#inp"); if (i) i.focus(); }
}
function go(view) {
  S.view = view; closeSide();
  renderShell(); renderTop(); renderView();
}

/* =====================================================================
   TARIX, SOZLAMALAR, TOAST
   ===================================================================== */
function renderDrawer() {
  const list = S.chats.length
    ? S.chats.map(c => `<div class="hi"><button class="o" data-act="openchat" data-id="${c.id}"><b>${esc(c.title || t("new_chat"))}</b><small>${esc(new Date(c.ts).toLocaleString(S.lang === "uz" ? "uz-UZ" : S.lang === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</small></button><button class="d" data-act="delchat" data-id="${c.id}" aria-label="Delete">${IC.trash}</button></div>`).join("")
    : `<div class="empty">${esc(t("hist_empty"))}</div>`;
  $("#drawer").innerHTML = `<div class="dr-h"><span>${esc(t("history"))}</span><button class="ic" data-act="close-overlays" aria-label="${esc(t("s_close"))}">${IC.x}</button></div>
    <div class="dr-l">${list}</div>
    ${S.chats.length ? `<div class="dr-f"><button class="b out" style="width:100%;justify-content:center" data-act="clearhist">${esc(t("hist_clear"))}</button></div>` : ""}`;
}
function openDrawer() { renderDrawer(); $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); }
function closeOverlays() {
  $("#drawer").classList.remove("open"); $("#modal").classList.remove("open");
  $("#scrim").classList.remove("open"); closeSide();
}
function closeSide() { $("#app").classList.remove("menu"); if (!$("#drawer").classList.contains("open") && !$("#modal").classList.contains("open")) $("#scrim").classList.remove("open"); }
function openSettingsOld() {
  const cur = getModel();
  const known = MODELS.some(m => m[0] === cur);
  $("#modal").innerHTML = `<div class="mbox">
    <h2>${esc(t("settings"))}</h2>
    ${CONFIG.API_PROXY ? `<p class="tstat ok" style="margin:0 0 14px">${esc(t("s_proxy"))}</p>` : `<div class="fld"><label for="s-key">${esc(t("s_key"))}</label><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="AIza..." value="${esc(LS.get("am_key", ""))}"><small>${esc(t("s_key_h"))}</small></div>`}
    <div class="fld"><label for="s-model">${esc(t("s_model"))}</label><select id="s-model">${MODELS.map(m => `<option value="${m[0]}" ${m[0] === (known ? cur : CONFIG.DEFAULT_MODEL) ? "selected" : ""}>${esc(m[1])}</option>`).join("")}</select></div>
    <div class="fld"><label for="s-custom">${esc(t("s_custom"))}</label><input id="s-custom" type="text" spellcheck="false" placeholder="gemini-..." value="${esc(LS.get("am_custom", ""))}"></div>
    <div class="fld"><label for="s-lang">${esc(t("s_lang"))}</label><select id="s-lang">${LANGS.map(l => `<option value="${l}" ${S.lang === l ? "selected" : ""}>${LANG_NAME[l]}</option>`).join("")}</select></div>
    <div class="tstat" id="s-stat" aria-live="polite"></div>
    <div class="mrow"><button class="b out" data-act="close-overlays">${esc(t("s_close"))}</button><button class="b out" data-act="s-test">${esc(t("s_test"))}</button><button class="b pri" data-act="s-save">${esc(t("s_save"))}</button></div>
  </div>`;
  $("#modal").classList.add("open"); $("#scrim").classList.add("open");
  const k = $("#s-key"); if (k) setTimeout(() => k.focus(), 50);
}
function saveSettingsOld() {
  const k = $("#s-key"); if (k) LS.set("am_key", k.value.trim());
  LS.set("am_model", $("#s-model").value);
  LS.set("am_custom", $("#s-custom").value.trim());
  const nl = $("#s-lang").value;
  const changed = nl !== S.lang;
  S.lang = nl; LS.set("am_lang", nl);
  return changed;
}
async function testConnOld() {
  const st = $("#s-stat"); saveSettings();
  st.className = "tstat"; st.textContent = t("s_testing");
  try {
    const txt = await callGemini([{ role: "user", parts: [{ text: "[LESSON] 1+1" }] }]);
    st.className = "tstat ok"; st.textContent = txt ? t("s_ok") : t("err_generic");
  } catch (e) { st.className = "tstat bad"; st.textContent = errText(e); }
}
let toastT;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2600);
}
function openLink(u) { window.open(u, "_blank", "noopener"); }
function copyText(s) {
  const done = () => toast(t("copied"));
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(done, () => fallbackCopy(s, done));
  else fallbackCopy(s, done);
}
function fallbackCopy(s, done) {
  const ta = document.createElement("textarea"); ta.value = s; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove();
}

/* =====================================================================
   HODISALAR
   ===================================================================== */
function startLesson(title, extra) {
  S.curId = null;
  submit(title, { apiText: "[LESSON] " + title + (extra ? ": " + extra : ""), retry: { img: null, aud: null } });
}
function newChat() {
  if (Rec.active) recStop(false);
  S.curId = null; S.pend = { img: null, aud: null }; S.draft = "";
  go("home");
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  const sp = $("#sympop");
  if (sp && sp.classList.contains("open") && act !== "sym" && act !== "symins") sp.classList.remove("open");
  switch (act) {
    case "nav": go(el.dataset.v); break;
    case "collapse": S.collapsed = !S.collapsed; LS.set("am_collapsed", S.collapsed ? "1" : "0"); $("#app").classList.toggle("collapsed", S.collapsed); break;
    case "burger": $("#app").classList.add("menu"); $("#scrim").classList.add("open"); break;
    case "scrim": case "close-overlays": closeOverlays(); break;
    case "promo-x": S.promoOff = true; LS.set("am_promo_off", "1"); renderShell(); break;
    case "contact": openLink(`https://t.me/${CONFIG.ADMIN_USERNAME}?text=${encodeURIComponent(t("contact_draft") + "\n\n")}`); break;
    case "bot": if (CONFIG.BOT_LINK) openLink(CONFIG.BOT_LINK); else { go("help"); toast(t("bot_soon")); } break;
    case "lang": { S.lang = el.dataset.v; LS.set("am_lang", S.lang); renderShell(); renderTop(); renderView(); break; }
    case "newchat": newChat(); break;
    case "history": openDrawer(); break;
    case "openchat": S.curId = id; closeOverlays(); S.view = "chat"; renderShell(); renderTop(); renderView(); scrollBottom(); break;
    case "delchat": {
      S.chats = S.chats.filter(c => c.id !== id); if (S.curId === id) { S.curId = null; if (S.view === "chat") S.view = "home"; }
      saveChats(); renderDrawer(); renderView(); break;
    }
    case "clearhist": if (confirm(t("hist_confirm"))) { S.chats = []; S.curId = null; saveChats(); closeOverlays(); go("home"); } break;
    case "settings": openSettings(); break;
    case "s-export": { dl("suhbatlar-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(S.chats, null, 2), "application/json"); break; }
    case "s-save": { const ch = saveSettings(); closeOverlays(); toast(t("s_saved")); renderShell(); renderTop(); renderView(); break; }
    case "s-test": testConn(); break;
    case "attach": if (!e.target.closest('[data-act="rm-img"]')) { const f = $("#file"); if (f) f.click(); } break;
    case "rm-img": e.stopPropagation(); S.pend.img = null; syncComposer(); break;
    case "mode": S.mode = el.dataset.v; $$('[data-act="mode"]').forEach(b => b.classList.toggle("on", b.dataset.v === S.mode)); break;
    case "sym": { const p = $("#sympop"); if (p) p.classList.toggle("open"); break; }
    case "symins": {
      const inp = $("#inp"); if (!inp) break; const ch = el.dataset.ch;
      const a = inp.selectionStart || 0, b = inp.selectionEnd || 0;
      inp.value = inp.value.slice(0, a) + ch + inp.value.slice(b);
      inp.selectionStart = inp.selectionEnd = a + ch.length; inp.focus(); S.draft = inp.value; inp.dispatchEvent(new Event("input")); break;
    }
    case "mic": recStart(); break;
    case "rec-cancel": recStop(false); break;
    case "rec-send": recStop(true); break;
    case "send": doSend(); break;
    case "topic": { const tp = TOPICS.find(x => x.id === id); if (tp) startLesson(tp.title[S.lang]); break; }
    case "subtopic": { const tp = TOPICS.find(x => x.id === id); if (tp) startLesson(tp.subs[+el.dataset.i][S.lang], tp.title[S.lang]); break; }
    case "fexplain": { const it = FORMULAS[+el.dataset.g].items[+el.dataset.i]; startLesson(it[0][S.lang], it[1]); break; }
    case "sugg": submit(el.dataset.q, { apiText: el.dataset.q }); break;
    case "newprob": { S.curId = null; S.draft = ""; go("home"); break; }
    case "next": case "answer": {
      const chat = curChat(); const m = chat && chat.msgs.find(x => x.id === id); if (!m) break;
      if (act === "next") { if (m.shown < m.data.steps.length) { m.shown++; m.fresh = m.shown - 1; } }
      else { m.revealed = true; m.shown = m.data.steps.length; m.fresh = -1; }
      saveChats();
      const nu = updateMsg(id); m.fresh = -1;
      if (nu) { const target = act === "answer" ? $(".answer", nu) : $(".step:last-child", nu); if (target) target.scrollIntoView({ block: "center", behavior: "smooth" }); }
      break;
    }
    case "like": case "dislike": {
      const chat = curChat(); const m = chat && chat.msgs.find(x => x.id === id); if (!m) break;
      const v = act === "like" ? 1 : -1; m.like = m.like === v ? 0 : v; saveChats(); updateMsg(id); break;
    }
    case "copy": {
      const chat = curChat(); const m = chat && chat.msgs.find(x => x.id === id); if (!m || !m.data) break;
      copyText(m.kind === "solve" ? `${m.data.problem}\n\n${m.data.answer}` : (m.data.answer || m.data.problem || "")); break;
    }
    case "retry": {
      const chat = curChat(); if (!chat || !S.lastReq || S.busy) break;
      const i = chat.msgs.findIndex(x => x.id === id);
      if (i >= 1) chat.msgs.splice(i - 1, 2);
      const r = S.lastReq; submit(r.text, { apiText: r.apiText, retry: { img: r.img, aud: r.aud } }); break;
    }
  }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (Rec.active) recStop(false);
    closeOverlays(); const sp = $("#sympop"); if (sp) sp.classList.remove("open");
  }
});
document.addEventListener("input", e => {
  if (e.target && e.target.id === "tsearch") return;
});
document.addEventListener("paste", e => {
  const items = (e.clipboardData && e.clipboardData.items) || [];
  for (const it of items) {
    if (it.kind === "file" && /^image\//.test(it.type)) {
      if (S.view !== "home" && S.view !== "chat") return;
      attachFile(it.getAsFile()); e.preventDefault(); return;
    }
  }
});
let dragN = 0;
const dz = $("#dropzone");
window.addEventListener("dragenter", e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) { dragN++; dz.textContent = "📷 " + t("drop_here"); dz.classList.add("show"); } });
window.addEventListener("dragleave", () => { dragN = Math.max(0, dragN - 1); if (!dragN) dz.classList.remove("show"); });
window.addEventListener("dragover", e => e.preventDefault());
window.addEventListener("drop", e => {
  e.preventDefault(); dragN = 0; dz.classList.remove("show");
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f && (S.view === "home" || S.view === "chat")) attachFile(f);
});

/* =====================================================================
   BOSHLASH
   ===================================================================== */
/* =====================================================================
   KIRISH, MEHMON, QO'LLANMA, BOG'LANISH, ADMIN PANEL
   ===================================================================== */

function mkArt(id, c1, c2, em) { ART[id] = `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="200" height="120" fill="url(#g_${id})"/><circle cx="150" cy="30" r="46" fill="#fff" opacity=".25"/><text x="100" y="78" font-size="52" text-anchor="middle">${em}</text></svg>`; }
[["physics", "#E4EEFF", "#B8CCF5", "⚛️", O("Fizika", "Физика", "Physics"), O("Mexanika, elektr, optika", "Механика, электричество, оптика", "Mechanics, electricity, optics"), [O("Nyuton qonunlari", "Законы Ньютона", "Newton's laws"), O("Elektr toki", "Электрический ток", "Electric current"), O("Optika", "Оптика", "Optics"), O("Energiya va ish", "Энергия и работа", "Energy & work")]],
 ["chem", "#E2F7EC", "#A9E3C4", "🧪", O("Kimyo", "Химия", "Chemistry"), O("Reaksiyalar, mollar, davriy jadval", "Реакции, моли, таблица Менделеева", "Reactions, moles, periodic table"), [O("Davriy jadval", "Периодическая таблица", "Periodic table"), O("Kimyoviy reaksiyalar", "Химические реакции", "Chemical reactions"), O("Mol va massa", "Моль и масса", "Moles & mass"), O("Kislota va asoslar", "Кислоты и основания", "Acids & bases")]],
 ["bio", "#EAF8DD", "#BFE59A", "🧬", O("Biologiya", "Биология", "Biology"), O("Hujayra, genetika, ekologiya", "Клетка, генетика, экология", "Cells, genetics, ecology"), [O("Hujayra", "Клетка", "The cell"), O("Genetika", "Генетика", "Genetics"), O("Fotosintez", "Фотосинтез", "Photosynthesis"), O("Ekologiya", "Экология", "Ecology")]],
 ["history", "#FFF0D9", "#F6CE8F", "🏛️", O("Tarix", "История", "History"), O("O'zbekiston va jahon tarixi", "История Узбекистана и мира", "Uzbek and world history"), [O("Amir Temur davri", "Эпоха Амира Темура", "Amir Timur's era"), O("Buyuk ipak yo'li", "Великий шёлковый путь", "The Silk Road"), O("Jahon urushlari", "Мировые войны", "World wars"), O("Mustaqillik tarixi", "История независимости", "Independence era")]],
 ["geo", "#DDF6F8", "#9FDDE6", "🌍", O("Geografiya", "География", "Geography"), O("Iqlim, xaritalar, mamlakatlar", "Климат, карты, страны", "Climate, maps, countries"), [O("Iqlim zonalari", "Климатические пояса", "Climate zones"), O("Xarita va koordinatalar", "Карты и координаты", "Maps & coordinates"), O("Aholi va shaharlar", "Население и города", "Population & cities"), O("Tabiiy resurslar", "Природные ресурсы", "Natural resources")]],
 ["lang", "#F0E8FF", "#CDBBF5", "🔤", O("Tillar", "Языки", "Languages"), O("Ingliz, rus, ona tili grammatikasi", "Грамматика английского, русского, узбекского", "English, Russian, Uzbek grammar"), [O("Ingliz tili zamonlari", "Времена английского", "English tenses"), O("Rus tili grammatikasi", "Грамматика русского", "Russian grammar"), O("Ona tili", "Узбекский язык", "Uzbek language"), O("Insho yozish", "Написание сочинения", "Essay writing")]],
 ["cs", "#FFE6EE", "#F5B8CE", "💻", O("Informatika", "Информатика", "Computer science"), O("Algoritm, dasturlash, mantiq", "Алгоритмы, программирование, логика", "Algorithms, coding, logic"), [O("Algoritmlar", "Алгоритмы", "Algorithms"), O("Python asoslari", "Основы Python", "Python basics"), O("Ikkilik sanoq tizimi", "Двоичная система", "Binary numbers"), O("Mantiqiy amallar", "Логические операции", "Boolean logic")]]
].forEach(([id, c1, c2, em, title, sub, subs]) => { mkArt(id, c1, c2, em); TOPICS.push({ id, tag: title, title, sub, subs }); });

for (const id of ["trig", "functions", "calculus", "prob"]) { const i = TOPICS.findIndex(x => x.id === id); if (i > -1) TOPICS.splice(i, 1); }
[["math", "#FFE9F0", "#F7B6CB", "➗", O("Matematika", "Математика", "Mathematics"), O("Arifmetika, kasrlar, masalalar", "Арифметика, дроби, задачи", "Arithmetic, fractions, word problems"), [O("Arifmetika", "Арифметика", "Arithmetic"), O("Kasrlar va foizlar", "Дроби и проценты", "Fractions & percents"), O("Matnli masalalar", "Текстовые задачи", "Word problems"), O("Sonlar nazariyasi", "Теория чисел", "Number theory")]],
 ["lit", "#FBE9E0", "#F2BFA5", "📖", O("Adabiyot", "Литература", "Literature"), O("Asarlar tahlili, insho, shoirlar", "Анализ произведений, сочинения", "Analysis, essays, authors"), [O("She'riy asar tahlili", "Анализ стихотворения", "Poem analysis"), O("Insho yozish", "Написание сочинения", "Essay writing"), O("Navoiy ijodi", "Творчество Навои", "Navoi's works"), O("Jahon adabiyoti", "Мировая литература", "World literature")]]
].forEach(([id, c1, c2, em, title, sub, subs]) => { mkArt(id, c1, c2, em); TOPICS.push({ id, tag: title, title, sub, subs }); });
const ORDER = ["math", "algebra", "geometry", "physics", "chem", "bio", "history", "geo", "lang", "lit", "cs"]; TOPICS.sort((a, c) => ORDER.indexOf(a.id) - ORDER.indexOf(c.id));
IC.contact = sv('<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>');
IC.admin = sv('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>');
const MAIL = "samirjonfayzulloyev@gmail.com", TG = "Fayzullayevv_17";
const tok = () => LS.get("am_tok", "");
async function api(path, body, method) {
  const r = await fetch(path, { method: method || (body ? "POST" : "GET"), headers: { "Content-Type": "application/json", "Authorization": "Bearer " + tok() }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 && S.user) { S.user = null; showAuth(); }
  if (!r.ok) throw new Error(j.error && j.error.message || j.error || ("HTTP " + r.status));
  return j;
}
function footerHTML() {
  return `<footer class="foot"><div class="foot-in"><div><b class="flogo"><img class="mark-img" src="logo.png" alt=""> AI Repetitor</b><p>${esc(t("hero_sub").split("…")[0])}…</p></div>
    <div class="foot-c"><a href="mailto:${MAIL}">✉️ ${MAIL}</a><a href="https://t.me/${TG}" target="_blank" rel="noopener">✈️ Telegram: @${TG}</a></div></div>
    <div class="foot-b">© ${new Date().getFullYear()} AI Repetitor. ${esc(t("rights"))}</div></footer>`;
}
function userChip() {
  return "";
  const u = S.user; if (!u) return "";
  const name = u.guest ? t("a_guestname") : u.email;
  return `<div class="uchip"><div class="av">${u.guest ? "👤" : esc(name[0].toUpperCase())}</div><div class="un lbl"><b>${esc(name)}</b><small>${u.admin ? "Admin" : u.guest ? esc(t("a_gnote")) : "Google"}</small></div>
    <button class="ic sm" data-x="${u.guest ? "login" : "logout"}" title="${esc(u.guest ? t("a_signin") : t("a_logout"))}">${u.guest ? IC.contact : IC.x}</button></div><div class="copy lbl">© ${new Date().getFullYear()} AI Repetitor</div>`;
}
function viewContact() {
  return `<div class="scroll"><div class="wrap"><div class="page-h"><h1>${esc(t("c_t"))}</h1><p>${esc(t("c_s"))}</p></div>
    <div class="help-grid"><a class="hcard clink" href="mailto:${MAIL}"><div class="n">✉️</div><h3>${esc(t("c_mail"))}</h3><p>${MAIL}</p></a>
    <a class="hcard clink" href="https://t.me/${TG}" target="_blank" rel="noopener"><div class="n">✈️</div><h3>${esc(t("c_tg"))}</h3><p>@${TG}</p></a></div>
    <div class="wide"><div><h3>${esc(t("tour_again"))}</h3></div><button class="btn-dark" data-x="tour">▶</button></div></div></div>`;
}

/* ---------- Auth ---------- */
let authMode = "login";
function showAuth() {
  let a = $("#auth"); if (!a) { a = document.createElement("div"); a.id = "auth"; document.body.appendChild(a); }
  const L = S.lang;
  a.innerHTML = `<div class="a-card"><div class="a-logo"><img class="mark-img" src="logo.png" alt=""><b>AI Repetitor</b></div>
    <h2>${esc(t("a_title"))}</h2><p class="a-sub">${esc(t("a_sub"))}</p>
    <div class="a-tabs"><button data-x="amode" data-m="login" class="${authMode === "login" ? "on" : ""}">${esc(t("a_login"))}</button><button data-x="amode" data-m="reg" class="${authMode === "reg" ? "on" : ""}">${esc(t("a_reg"))}</button></div>
    <div class="fld"><label for="a-em">${esc(t("a_email"))}</label><input id="a-em" type="email" autocomplete="email" placeholder="nom@gmail.com" inputmode="email"></div>
    <div class="fld"><label for="a-pw">${esc(t("a_pass"))}</label><div class="pw"><input id="a-pw" type="password" autocomplete="${authMode === "login" ? "current-password" : "new-password"}" placeholder="••••••"><button type="button" data-x="eye" aria-label="show">👁</button></div><small>${esc(t("a_note"))}</small></div>
    <div class="tstat bad" id="a-err" aria-live="polite"></div>
    <button class="b pri a-go" data-x="asubmit">${esc(authMode === "login" ? t("a_login") : t("a_reg"))}</button>
    <div class="a-or"><span>${esc(t("a_or"))}</span></div>
    <button class="b out a-go" data-x="guest">👤 ${esc(t("a_guest"))}</button><p class="a-g">${esc(t("a_gnote"))}</p>
    <div class="langs a-l">${LANGS.map(l => `<button class="${L === l ? "on" : ""}" data-x="alang" data-v="${l}">${l.toUpperCase()}</button>`).join("")}</div>
    <div class="a-c">© ${new Date().getFullYear()} AI Repetitor · ${MAIL} · @${TG}</div></div>`;
  a.style.display = "grid";
  const f = $("#a-em"); if (f) setTimeout(() => f.focus(), 60);
}
async function authDone(j) { LS.set("am_tok", j.token); S.user = j.user; $("#auth").style.display = "none"; try { const m = await api("/api/me"); S.announce = m.announce; } catch (e) {} start(); }
async function authSubmit() {
  const em = $("#a-em").value.trim().toLowerCase(), pw = $("#a-pw").value, er = $("#a-err");
  if (!/^[a-z0-9._+-]{3,64}@(gmail|googlemail)\.com$/.test(em)) { er.textContent = t("a_bad"); return; }
  if (pw.length < 6) { er.textContent = t("a_short"); return; }
  er.textContent = ""; const b = $(".a-go.pri"); b.disabled = true;
  try { const r = await fetch(authMode === "login" ? "/api/login" : "/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em, password: pw }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "Xato"); await authDone(j);
  } catch (e) { er.textContent = e.message === "Failed to fetch" ? t("err_net") : e.message; } b.disabled = false;
}
async function guestIn() {
  try { const r = await fetch("/api/guest", { method: "POST" }); const j = await r.json(); if (!r.ok) throw new Error(j.error); await authDone(j); }
  catch (e) { $("#a-err").textContent = e.message === "Failed to fetch" ? t("err_net") : e.message; }
}

/* ---------- Tour ---------- */
let tourI = 0;
function showTour() {
  tourI = 0; let o = $("#tour"); if (!o) { o = document.createElement("div"); o.id = "tour"; document.body.appendChild(o); } o.style.display = "grid"; drawTour();
}
function drawTour() {
  const i = LANGS.indexOf(S.lang), s = TOUR[tourI], last = tourI === TOUR.length - 1;
  $("#tour").innerHTML = `<div class="t-card"><button class="t-skip" data-x="tourx">${esc(t("tour_skip"))}</button><div class="t-em">${s[0]}</div><h2>${esc(s[1][i])}</h2><p>${esc(s[2][i])}</p>
    <div class="dots">${TOUR.map((_, k) => `<i class="${k === tourI ? "on" : ""}"></i>`).join("")}</div>
    <div class="btns" style="justify-content:center">${tourI ? `<button class="b out" data-x="tback">${esc(t("tour_back"))}</button>` : ""}<button class="b acc" data-x="${last ? "tourx" : "tnext"}">${esc(last ? t("tour_done") : t("tour_next"))}</button></div></div>`;
}

/* ---------- Admin ---------- */
const ADM = { tab: "ov", ov: null, users: [], logs: [], keys: [], q: "", lt: "", uf: "", us: "last", page: 0 };
const fd = ts => ts ? new Date(ts).toLocaleString("uz-UZ", { dateStyle: "short", timeStyle: "short" }) : "—";
const dev = ua => { ua = ua || ""; return ((/Android|iPhone|iPad|Windows|Mac OS|Linux/.exec(ua) || ["?"])[0]) + " · " + ((/Edg|OPR|YaBrowser|Chrome|Firefox|Safari/.exec(ua) || ["?"])[0]); };
const upt = s => s > 86400 ? Math.floor(s / 86400) + " kun " + Math.floor(s % 86400 / 3600) + " soat" : s > 3600 ? Math.floor(s / 3600) + " soat " + Math.floor(s % 3600 / 60) + " daq" : Math.floor(s / 60) + " daq";
function viewAdmin() {
  const tabs = [["ov", "📊 Umumiy"], ["us", "👥 Foydalanuvchilar"], ["key", "🔑 API kalitlar"], ["lg", "🧾 Jurnal"], ["st", "⚙️ Sozlamalar"]];
  return `<div class="scroll"><div class="wrap"><div class="page-h"><h1>Admin panel</h1><p>Bu bo'lim faqat sizga ko'rinadi. Barcha ma'lumotlar server tomonidan himoyalangan.</p></div>
    <div class="adm-tabs">${tabs.map(([k, n]) => `<button data-x="atab" data-k="${k}" class="${ADM.tab === k ? "on" : ""}">${n}</button>`).join("")}</div><div id="adm-body" class="adm-body">Yuklanmoqda…</div></div></div>`;
}
async function admInit() { await admLoad(); }
async function admLoad() {
  const b = $("#adm-body"); if (!b) return;
  try {
    if (["ov", "st"].includes(ADM.tab)) ADM.ov = await api("/api/admin/overview");
    if (ADM.tab === "us") ADM.users = (await api("/api/admin/users")).users;
    if (ADM.tab === "lg") ADM.logs = (await api("/api/admin/logs")).logs;
    if (ADM.tab === "key") { ADM.keys = (await api("/api/admin/keys")).keys; ADM.ov = await api("/api/admin/overview"); }
  } catch (e) { b.innerHTML = `<div class="errbox">${esc(e.message)}</div>`; return; }
  admDraw();
}
function admDraw() {
  const b = $("#adm-body"); if (!b) return; const o = ADM.ov || {}, T0 = Date.now();
  if (ADM.tab === "ov") {
    const c = [["👥", o.users, "Foydalanuvchilar"], ["🟢", o.active24, "24 soatda faol"], ["🆕", o.new7, "7 kunda yangi"], ["⛔", o.blocked, "Bloklangan"], ["💬", o.reqToday, "Bugungi so'rovlar"], ["📈", o.reqs, "Jami so'rovlar"], ["👤", o.guests24, "Bugungi mehmonlar"], ["🚨", o.fails24, "Xato kirishlar (24 s)"], ["⚠️", o.errToday, "Bugungi AI xatolar"], ["🔑", o.keysOn + " / " + o.keysAll, "Faol kalitlar"]];
    const mx = Math.max(1, ...o.days.map(d => d.req)), ms = Math.max(1, ...o.days.map(d => d.signup));
    b.innerHTML = (o.keysOn ? "" : `<div class="errbox" style="margin-bottom:14px">⚠️ Faol Gemini kaliti yo'q — sayt javob bera olmaydi. «API kalitlar» bo'limidan kalit qo'shing.</div>`) +
      `<div class="stats">${c.map(x => `<div class="stat"><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join("")}</div>
      <div class="two"><div class="card-a"><h3>So'nggi 14 kun</h3><div class="chart">${o.days.map(d => `<div class="bar" title="${d.d}: ${d.req} so'rov, ${d.signup} yangi, ${d.guest} mehmon"><i class="r" style="height:${Math.max(3, d.req / mx * 100)}%"></i><i class="s" style="height:${Math.max(3, d.signup / ms * 40)}%"></i><small>${d.d.slice(8)}</small></div>`).join("")}</div><p class="sec-s" style="margin:8px 0 0"><span class="dot r"></span>so'rovlar <span class="dot s"></span>yangi foydalanuvchilar</p></div>
      <div class="card-a"><h3>Eng faol 5 foydalanuvchi</h3>${o.top.map((u, i) => `<div class="toprow"><span>${i + 1}. ${esc(u.email)}</span><b>${u.reqs}</b></div>`).join("") || '<p class="sec-s">Hozircha yo\'q</p>'}
      <h3 style="margin-top:18px">Tizim holati</h3><div class="toprow"><span>Ishlash vaqti</span><b>${upt(o.uptime)}</b></div><div class="toprow"><span>Xotira</span><b>${o.mem} MB</b></div><div class="toprow"><span>Ma'lumotlar hajmi</span><b>${o.dataKB} KB</b></div><div class="toprow"><span>Faol seanslar</span><b>${o.sessions}</b></div><div class="toprow"><span>Node.js</span><b>${esc(o.node)}</b></div></div></div>`;
  } else if (ADM.tab === "us") {
    const q = ADM.q.toLowerCase(), D = 864e5;
    let us = ADM.users.filter(u => (!q || u.email.includes(q)) && (!ADM.uf || (ADM.uf === "act" && T0 - u.last < D) || (ADM.uf === "blk" && u.blocked) || (ADM.uf === "new" && T0 - u.created < 7 * D)));
    us.sort((a, c) => ADM.us === "reqs" ? c.reqs - a.reqs : ADM.us === "new" ? c.created - a.created : c.last - a.last);
    const pages = Math.max(1, Math.ceil(us.length / 25)); ADM.page = Math.min(ADM.page, pages - 1); const pg = us.slice(ADM.page * 25, ADM.page * 25 + 25);
    b.innerHTML = `<div class="note">🔒 Parollar qaytarib bo'lmaydigan shifrlangan (hash) holatda saqlanadi — ularni hech kim, hatto admin ham ko'ra olmaydi (foydalanuvchilarni himoya qilish uchun). Parolni unutsa, «🔁 Parol» orqali yangisini bering.</div>
    <div class="toolbar"><input id="adm-q" placeholder="Email bo'yicha qidirish…" value="${esc(ADM.q)}"><select id="adm-uf"><option value="">Hammasi (${ADM.users.length})</option><option value="act" ${ADM.uf === "act" ? "selected" : ""}>Faol (24 soat)</option><option value="new" ${ADM.uf === "new" ? "selected" : ""}>Yangi (7 kun)</option><option value="blk" ${ADM.uf === "blk" ? "selected" : ""}>Bloklangan</option></select>
    <select id="adm-us"><option value="last">Oxirgi faollik</option><option value="new" ${ADM.us === "new" ? "selected" : ""}>Yangi ro'yxatdan o'tgan</option><option value="reqs" ${ADM.us === "reqs" ? "selected" : ""}>Eng ko'p so'rov</option></select><button class="b out" data-x="csv">⬇️ CSV</button></div>
    <div class="tbl"><table><thead><tr><th>Email</th><th>Ro'yxatdan o'tgan</th><th>Oxirgi faollik</th><th>IP</th><th>Qurilma</th><th>Kirish</th><th>So'rov</th><th>Suhbat</th><th>Holat</th><th></th></tr></thead><tbody>
    ${pg.map(u => `<tr><td><b>${esc(u.email)}</b>${u.admin ? ' <span class="pill p">admin</span>' : ""}</td><td>${fd(u.created)}</td><td>${fd(u.last)}</td><td>${esc(u.ip)}</td><td>${esc(dev(u.ua))}</td><td>${u.logins}</td><td>${u.reqs}</td><td>${u.chats}</td><td>${u.blocked ? '<span class="pill p">bloklangan</span>' : '<span class="pill t">faol</span>'}</td>
    <td class="ac">${u.admin ? `<button data-x="aud" data-a="resetpw" data-id="${u.id}">🔁 Parol</button>` : `<button data-x="aud" data-a="${u.blocked ? "unblock" : "block"}" data-id="${u.id}">${u.blocked ? "✅ Ochish" : "⛔ Bloklash"}</button><button data-x="aud" data-a="resetpw" data-id="${u.id}">🔁 Parol</button><button data-x="aud" data-a="delete" data-id="${u.id}">🗑</button>`}</td></tr>`).join("") || '<tr><td colspan="10" class="empty">Hech narsa topilmadi</td></tr>'}</tbody></table></div>
    <div class="pager"><button class="b out" data-x="upage" data-d="-1" ${ADM.page ? "" : "disabled"}>←</button><span>${ADM.page + 1} / ${pages} · ${us.length} ta</span><button class="b out" data-x="upage" data-d="1" ${ADM.page < pages - 1 ? "" : "disabled"}>→</button></div>`;
    const qi = $("#adm-q"); qi.addEventListener("input", () => { ADM.q = qi.value; ADM.page = 0; const p = qi.selectionStart; admDraw(); const n = $("#adm-q"); n.focus(); n.setSelectionRange(p, p); });
    $("#adm-uf").addEventListener("change", e => { ADM.uf = e.target.value; ADM.page = 0; admDraw(); }); $("#adm-us").addEventListener("change", e => { ADM.us = e.target.value; admDraw(); });
  } else if (ADM.tab === "key") {
    b.innerHTML = `<div class="note">💡 Bir nechta kalit qo'shsangiz, sayt ularni navbat bilan ishlatadi. Biri limitga yetsa yoki ishlamasa — avtomatik keyingisiga o'tadi, foydalanuvchi hech narsani sezmaydi. Kalitlar brauzerga hech qachon yuborilmaydi.</div>
    <div class="tbl"><table><thead><tr><th>Nomi</th><th>Kalit</th><th>Holat</th><th>Muvaffaqiyatli</th><th>Xatolar</th><th>Oxirgi</th><th></th></tr></thead><tbody>
    ${ADM.keys.map(k => `<tr><td><b>${esc(k.label)}</b></td><td><code>${esc(k.mask)}</code></td><td>${k.on ? '<span class="pill t">faol</span>' : '<span class="pill p">o\'chiq</span>'}${k.err ? ` <span class="mut">(oxirgi xato: ${esc(k.err)})</span>` : ""}</td><td>${k.uses}</td><td>${k.fails}</td><td>${fd(k.last)}</td>
    <td class="ac"><button data-x="kop" data-op="test" data-id="${k.id}">🧪 Tekshirish</button><button data-x="kop" data-op="toggle" data-id="${k.id}">${k.on ? "⏸ O'chirish" : "▶ Yoqish"}</button><button data-x="kop" data-op="delete" data-id="${k.id}">🗑</button></td></tr>`).join("") || '<tr><td colspan="7" class="empty">Kalit yo\'q — pastdan qo\'shing</td></tr>'}</tbody></table></div>
    <div class="card-a" style="margin-top:16px"><h3>Yangi kalit qo'shish</h3><div class="fld"><label for="adm-kl">Nomi (ixtiyoriy)</label><input id="adm-kl" placeholder="Masalan: Asosiy"></div>
    <div class="fld"><label for="adm-key">Gemini API kalit(lar)i</label><textarea id="adm-key" rows="3" spellcheck="false" placeholder="AIza..."></textarea><small>Bir nechta kalitni probel yoki yangi qator bilan ajratib bir vaqtda qo'shish mumkin. Olish: aistudio.google.com/apikey</small></div>
    <div class="tstat" id="adm-ks"></div><div class="btns"><button class="b pri" data-x="kadd">➕ Qo'shish</button></div></div>`;
  } else if (ADM.tab === "lg") {
    const types = [...new Set(ADM.logs.map(l => l.type))], lg = ADM.logs.filter(l => !ADM.lt || l.type === ADM.lt).slice(0, 300);
    b.innerHTML = `<div class="fld" style="max-width:260px"><select id="adm-lt"><option value="">Barcha voqealar</option>${types.map(x => `<option ${x === ADM.lt ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    <div class="tbl"><table><thead><tr><th>Vaqt</th><th>Voqea</th><th>Kim</th><th>IP</th><th>Tafsilot</th><th></th></tr></thead><tbody>${lg.map(l => `<tr><td>${fd(l.t)}</td><td><span class="pill ${/fail|error/.test(l.type) ? "p" : "t"}">${esc(l.type)}</span></td><td>${esc(l.who)}</td><td>${esc(l.ip)}</td><td class="mut">${esc(l.extra)}</td><td class="ac">${l.ip ? `<button data-x="ban" data-ip="${esc(l.ip)}" data-on="1">🚫 IP</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="6" class="empty">Bo\'sh</td></tr>'}</tbody></table></div>`;
    $("#adm-lt").addEventListener("change", e => { ADM.lt = e.target.value; admDraw(); });
  } else {
    const s = o.settings || {};
    b.innerHTML = `<div class="two"><div class="card-a"><h3>Sayt sozlamalari</h3>
    <div class="fld"><label>Asosiy model</label><select id="as-m">${MODELS.map(m => `<option value="${m[0]}" ${m[0] === s.model ? "selected" : ""}>${esc(m[1])}</option>`).join("")}</select></div>
    <div class="fld"><label>Mehmon: kunlik savollar (IP bo'yicha)</label><input id="as-g" type="number" min="0" value="${s.guestDaily}"></div>
    <div class="fld"><label>Foydalanuvchi: kunlik savollar (0 = cheklovsiz)</label><input id="as-d" type="number" min="0" value="${s.userDaily}"></div>
    <div class="fld"><label>Daqiqasiga maksimal savollar (spamdan himoya)</label><input id="as-p" type="number" min="1" value="${s.userPerMin}"></div>
    <div class="fld"><label>E'lon (hammaga sahifa tepasida ko'rinadi)</label><input id="as-a" maxlength="300" value="${esc(s.announce)}" placeholder="Bo'sh = e'lon yo'q"></div>
    <label class="chk"><input id="as-c" type="checkbox" ${s.closed ? "checked" : ""}> Yangi ro'yxatdan o'tishni yopish</label>
    <label class="chk"><input id="as-mt" type="checkbox" ${s.maint ? "checked" : ""}> Texnik ishlar rejimi (AI vaqtincha o'chadi, admin ishlaydi)</label>
    <div class="tstat" id="as-s"></div><div class="btns"><button class="b pri" data-x="aset">💾 Saqlash</button></div></div>
    <div class="card-a"><h3>Bloklangan IP manzillar</h3>${(o.banned || []).map(i => `<div class="toprow"><span>${esc(i)}</span><button class="b out" data-x="ban" data-ip="${esc(i)}" data-on="0">Ochish</button></div>`).join("") || '<p class="sec-s">Yo\'q</p>'}
    <div class="fld" style="margin-top:12px"><input id="as-ip" placeholder="IP manzil"></div><button class="b out" data-x="banadd">🚫 Bloklash</button>
    <h3 style="margin-top:24px">Zaxira nusxa</h3><p class="sec-s">Barcha ma'lumotlar (foydalanuvchilar, sozlamalar, suhbatlar) serverdagi <code>data/</code> papkada saqlanadi va har kuni avtomatik zaxiralanadi.</p><button class="b out" data-x="backup">⬇️ Zaxirani yuklab olish</button></div></div>`;
  }
}
async function admAct(x, el) {
  const st = (id, m, ok) => { const e = $(id); if (e) { e.textContent = m; e.className = "tstat " + (ok ? "ok" : "bad"); } };
  try {
    if (x === "atab") { ADM.tab = el.dataset.k; $$(".adm-tabs button").forEach(b => b.classList.toggle("on", b.dataset.k === ADM.tab)); $("#adm-body").textContent = "Yuklanmoqda…"; await admLoad(); }
    else if (x === "upage") { ADM.page = Math.max(0, ADM.page + +el.dataset.d); admDraw(); }
    else if (x === "aud") {
      const a = el.dataset.a; let pw;
      if (a === "delete" && !confirm("Foydalanuvchi o'chirilsinmi? Uning suhbatlari ham o'chadi.")) return;
      if (a === "resetpw") { pw = prompt("Yangi parol (kamida 6 belgi):"); if (!pw) return; }
      await api("/api/admin/user", { id: el.dataset.id, action: a, password: pw }); toast("Bajarildi"); await admLoad();
    }
    else if (x === "csv") { const rows = [["email", "royxatdan_otgan", "oxirgi_faollik", "ip", "kirishlar", "sorovlar", "holat"], ...ADM.users.map(u => [u.email, fd(u.created), fd(u.last), u.ip, u.logins, u.reqs, u.blocked ? "bloklangan" : "faol"])]; dl("users.csv", "\ufeff" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n"), "text/csv"); }
    else if (x === "kadd") { await api("/api/admin/keyadd", { key: $("#adm-key").value, label: $("#adm-kl").value }); toast("Kalit qo'shildi ✅"); await admLoad(); }
    else if (x === "kop") {
      const op = el.dataset.op; if (op === "delete" && !confirm("Kalit o'chirilsinmi?")) return;
      if (op === "test") { toast("Tekshirilmoqda…"); const r = await api("/api/admin/keyop", { id: el.dataset.id, op }); toast(r.ok ? "✅ Kalit ishlayapti" : "❌ Ishlamayapti (kod " + r.status + ")" + (r.msg ? ": " + r.msg : "")); }
      else { await api("/api/admin/keyop", { id: el.dataset.id, op }); await admLoad(); }
    }
    else if (x === "aset") { await api("/api/admin/settings", { model: $("#as-m").value, guestDaily: $("#as-g").value, userDaily: $("#as-d").value, userPerMin: $("#as-p").value, announce: $("#as-a").value, closed: $("#as-c").checked, maint: $("#as-mt").checked }); st("#as-s", "✅ Saqlandi", true); S.announce = $("#as-a").value; }
    else if (x === "ban") { await api("/api/admin/ban", { ip: el.dataset.ip, on: el.dataset.on === "1" }); toast(el.dataset.on === "1" ? "IP bloklandi" : "IP ochildi"); if (ADM.tab === "st") await admLoad(); }
    else if (x === "banadd") { await api("/api/admin/ban", { ip: $("#as-ip").value, on: true }); await admLoad(); }
    else if (x === "backup") { const r = await fetch("/api/admin/backup", { headers: { Authorization: "Bearer " + tok() } }); dl("backup-" + new Date().toISOString().slice(0, 10) + ".json", await r.text(), "application/json"); }
  } catch (e) { st(x === "kadd" ? "#adm-ks" : "#as-s", e.message, false); toast(e.message); }
}
function dl(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

/* ---------- Sozlamalar (foydalanuvchi) ---------- */
function applyPrefs() {
  document.body.style.fontSize = { s: "14px", m: "15px", l: "17px" }[PREF.font] || "15px";
  const dark = PREF.theme === "dark" || (PREF.theme !== "light" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.body.classList.toggle("compact", PREF.compact === "1");
}
function openSettings() {
  const u = S.user || {}, sel = (id, lab, opts, cur) => `<div class="fld"><label for="${id}">${esc(t(lab))}</label><select id="${id}">${opts.map(([v, k]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${esc(t(k))}</option>`).join("")}</select></div>`;
  const chk = (id, lab, on, hint) => `<label class="chk"><input id="${id}" type="checkbox" ${on ? "checked" : ""}> ${esc(t(lab))}</label>${hint ? `<small class="sh">${esc(t(hint))}</small>` : ""}`;
  $("#modal").innerHTML = `<div class="mbox"><h2>${esc(t("settings"))}</h2>
    <div class="fld"><label for="s-key">${esc(t("s_key"))}</label><input id="s-key" type="password" autocomplete="off" spellcheck="false" placeholder="AIza..." value="${esc(LS.get("am_key", ""))}"><small>${esc(t("s_key_h"))}</small></div>
    <h3 class="sg">${esc(t("s_sec_look"))}</h3>
    ${sel("s-lang", "s_lang", LANGS.map(l => [l, LANG_NAME[l]]), S.lang)}
    ${sel("s-theme", "s_theme", [["auto", "th_auto"], ["light", "th_light"], ["dark", "th_dark"]], PREF.theme)}
    ${sel("s-font", "s_font", [["s", "f_s"], ["m", "f_m"], ["l", "f_l"]], PREF.font)}
    ${chk("s-compact", "s_compact", PREF.compact === "1")}
    <h3 class="sg">${esc(t("s_sec_learn"))}</h3>
    ${sel("s-start", "s_start", [["solve", "mode_solve"], ["lesson", "mode_lesson"]], PREF.start)}
    ${sel("s-level", "s_level", [["school", "lv_school"], ["college", "lv_college"], ["uni", "lv_uni"]], PREF.level)}
    ${sel("s-detail", "s_detail", [["short", "dt_short"], ["normal", "dt_normal"], ["deep", "dt_deep"]], PREF.detail)}
    ${chk("s-all", "s_all", PREF.allsteps === "1", "s_all_h")}
    <h3 class="sg">${esc(t("s_sec_data"))}</h3>
    <div class="mrow wrapbtn"><button class="b out" data-act="s-export">⬇️ ${esc(t("s_export"))}</button><button class="b out" data-act="clearhist">🗑 ${esc(t("s_clear"))}</button><button class="b out" onclick="window.showInstall&&window.showInstall()">📲 ${esc({uz:"Ilovani o'rnatish",ru:"Установить",en:"Install app"}[S.lang]||"Install")}</button>${u.guest ? "" : `<button class="b out" data-x="logout">↪ ${esc(t("s_logout"))}</button>`}</div>
    <h3 class="sg">${esc(t("s_sec_help"))}</h3>
    <div class="mrow wrapbtn"><a class="b out" href="mailto:${MAIL}">✉️ ${MAIL}</a><a class="b out" href="https://t.me/${TG}" target="_blank" rel="noopener">✈️ @${TG}</a></div>
    <div class="mrow" style="margin-top:18px"><button class="b out" data-act="close-overlays">${esc(t("s_close"))}</button><button class="b pri" data-act="s-save">${esc(t("s_save"))}</button></div></div>`;
  $("#modal").classList.add("open"); $("#scrim").classList.add("open");
}
function saveSettings() {
  { const k = $("#s-key"); if (k) LS.set("am_key", k.value.trim()); }
  PREF.level = $("#s-level").value; PREF.detail = $("#s-detail").value; PREF.font = $("#s-font").value; PREF.allsteps = $("#s-all").checked ? "1" : "0";
  PREF.theme = $("#s-theme").value; PREF.start = $("#s-start").value; PREF.compact = $("#s-compact").checked ? "1" : "0";
  LS.set("am_pref", JSON.stringify(PREF)); applyPrefs(); syncPush(); S.mode = PREF.start;
  const nl = $("#s-lang").value, ch = nl !== S.lang; S.lang = nl; LS.set("am_lang", nl); return ch;
}
function testConn() {}

/* ---------- Server bilan sinxronlash (yangilanishda ham yo'qolmaydi) ---------- */
let syncT;
function syncPush() { if (!S.user || S.user.guest) return; clearTimeout(syncT); syncT = setTimeout(() => { api("/api/sync", { chats: S.chats, prefs: PREF }, "PUT").catch(() => {}); }, 1200); }
async function syncPull() {
  applyPrefs(); if (!S.user || S.user.guest) return;
  try {
    const j = await api("/api/sync"); if (LS.get("am_uid", "") !== S.user.id) { S.chats = []; LS.set("am_uid", S.user.id); }
    if (j.chats && j.chats.length) { S.chats = j.chats; LS.set("am_chats", JSON.stringify(S.chats)); } else if (S.chats.length) syncPush();
    if (j.prefs) { Object.assign(PREF, j.prefs); LS.set("am_pref", JSON.stringify(PREF)); }
  } catch (e) {}
  applyPrefs();
}

/* ---------- global handlers ---------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-x]"); if (!el) return; const x = el.dataset.x;
  if (x === "amode") { authMode = el.dataset.m; showAuth(); }
  else if (x === "asubmit") authSubmit();
  else if (x === "guest") guestIn();
  else if (x === "eye") { const i = $("#a-pw"); i.type = i.type === "password" ? "text" : "password"; }
  else if (x === "alang") { S.lang = el.dataset.v; LS.set("am_lang", S.lang); showAuth(); }
  else if (x === "logout") { try { await api("/api/logout", {}); } catch (e) {} LS.del("am_tok"); LS.del("am_chats"); location.reload(); }
  else if (x === "login") { LS.del("am_tok"); S.user = null; showAuth(); }
  else if (x === "tour") showTour();
  else if (x === "tourx") { LS.set("am_tour", "1"); $("#tour").style.display = "none"; }
  else if (x === "tnext") { tourI++; drawTour(); }
  else if (x === "tback") { tourI--; drawTour(); }
  else admAct(x, el);
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && (e.target.id === "a-em" || e.target.id === "a-pw")) { e.preventDefault(); authSubmit(); } });

/* ---------- boot ---------- */
async function start() { await syncPull(); S.mode = PREF.start || S.mode; renderShell(); renderTop(); renderView(); if (!LS.get("am_tour", "")) showTour(); }
async function boot() {
  S.user = { guest: true, email: "", admin: false, local: true };
  S.announce = "";
  start();
}

A("err_key", "Gemini API kaliti kiritilmagan yoki noto'g'ri. Sozlamalardan (⚙️) kalitni tekshiring.", "Ключ Gemini API не указан или неверен. Проверьте ключ в настройках (⚙️).", "The Gemini API key is missing or invalid. Check it in Settings (⚙️).");
boot();
window.__AIMATH__ = { S, parseTagged, md, submit, callGemini }; // sinov uchun
})();
