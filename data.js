/* ============================================================================
 * TourScout Interactive Demo — Offline Sample Datasets
 * Никаких вызовов внешних LLM или поисковых API: все сценарии, источники,
 * фактчек и трассировка пайплайна встроены локально для автономного ревью.
 * ============================================================================ */

window.TOURSCOUT_RATES = {
  // Базовая валюта хранения цен в датасете — USD за весь пакет (перелёт + отель)
  USD: { symbol: "$", code: "USD", rateFromUsd: 1, decimals: 0 },
  KZT: { symbol: "₸", code: "KZT", rateFromUsd: 500, decimals: 0 },
  RUB: { symbol: "₽", code: "RUB", rateFromUsd: 92, decimals: 0 }
};

window.TOURSCOUT_SCENARIOS = [
  {
    id: "antalya-adults",
    shortTitle: "Анталья · 18+ первая линия",
    badge: "Турция · All Inclusive",
    subtitle: "Вылет из Новосибирска · 11 ночей · 2 взр. · 5★",
    promptText:
      "Из Новосибирска в Анталью на 11 ночей, 2 взрослых, вылет около 8 марта. Нужен отель 5★ строго 18+, первая береговая линия с песчаным пляжем, всё включено и реальный рейтинг от 4.5. Бюджет до 1 700 000 ₸. Отсей фейковые пятёрки и шумные отели на второй линии.",
    voiceTranscript:
      "Анталья, одиннадцать ночей, двое взрослых, только восемнадцать плюс, первая линия, песок, всё включено, рейтинг не ниже четыре и пять, бюджет миллион семьсот тысяч тенге.",
    profile: {
      from_city: "Новосибирск",
      to_destination: "Анталья (Белек / Сиде / Кемер)",
      dates_hint: "8–19 марта 2027",
      nights: 11,
      adults: 2,
      children: 0,
      budget_usd: 3400,
      default_currency: "KZT",
      min_rating: 4.5,
      rating_mode: "demote",
      min_stars: 4,
      max_stars: 5,
      must_have: [
        "отель 18+ (Adults Only)",
        "первая береговая линия",
        "песчаный пляж",
        "всё включено (AI / UAI)"
      ],
      nice_to_have: [
        "тихая зелёная территория",
        "подогреваемый бассейн весной"
      ]
    },
    quickChips: [
      { label: "Только рейтинг 4.6+", action: { minRating: 4.6 } },
      { label: "Скрыть фейк-звёзды", action: { hideFakeStars: true } },
      { label: "Только 1-я линия", action: { firstLineOnly: true } },
      { label: "Пересчитать в USD", action: { currency: "USD" } },
      { label: "Без провалов Must-Have", action: { hideFailedMust: true } }
    ],
    pipelineStats: {
      durationSec: 18.4,
      candidatesFound: 10,
      verifiedCount: 6,
      filteredOutCount: 4,
      waves: 2,
      concurrency: 4,
      searchCascade: [
        { name: "Serper.dev (Google + Places)", role: "Primary", status: "active", calls: 9, fallbackTriggered: false },
        { name: "Tavily Search", role: "Fallback 1", status: "fallback", calls: 2, fallbackTriggered: true, note: "2 добора по отзывам 2026" },
        { name: "DuckDuckGo (ddgs)", role: "Fallback 2", status: "standby", calls: 0, fallbackTriggered: false }
      ],
      llmCascade: [
        { name: "Gemini Flash-Lite", role: "Primary", status: "active", calls: 5, jsonRepair: 0 },
        { name: "AnyModel (am/free)", role: "Fallback 1", status: "standby", calls: 0, jsonRepair: 0 },
        { name: "Groq gpt-oss-120b + json_repair", role: "Fallback 2", status: "fallback", calls: 1, jsonRepair: 1, note: "Авторемонт JSON для Amon Hotels" }
      ],
      traceSteps: [
        { t: "00:00.2", stage: "parse_query", provider: "Gemini Flash-Lite (mock)", status: "ok", ms: 240, text: "Разобрана JSON-анкета: 4 обязательных, 2 желательных критерия, бюджет $3 400 (1.7 млн ₸)." },
        { t: "00:01.9", stage: "search_wave_1", provider: "Serper Places + Web (mock)", status: "ok", ms: 1680, text: "Найдено 10 кандидатов Adults Only в Белеке, Сиде, Кемере и Анталье." },
        { t: "00:06.1", stage: "verify_batch_1", provider: "Semaphore(4) · Gemini (mock)", status: "ok", ms: 4210, text: "Проверены ROBINSON ÇAMYUVA (98%), The Raga Side (94%), Adam & Eve (88%), Flora Garden (84%)." },
        { t: "00:11.8", stage: "search_fallback", provider: "Tavily Fallback (mock)", status: "warn", ms: 1920, text: "Serper вернул мало свежих отзывов по Amon Hotels — выполнен фолбэк на Tavily (8 источников)." },
        { t: "00:15.3", stage: "llm_json_repair", provider: "Groq + json_repair (mock)", status: "warn", ms: 1410, text: "Gemini 429 rate-limit на 6-м отеле -> переключение на Groq + json_repair, выявлен флаг fake_stars_warning." },
        { t: "00:18.4", stage: "stream_complete", provider: "SSE Dispatcher (mock)", status: "ok", ms: 90, text: "В выдачу передано 6 проверенных карточек, 4 дубля/закрытых отсеяны." }
      ]
    },
    hotels: [
      {
        id: "robinson-camyuva",
        current_name: "ROBINSON ÇAMYUVA",
        old_name: "Robinson Club Camyuva",
        region: "Кемер · Чамьюва",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.8,
        rating_sources: ["Google Maps 4.8/5", "TripAdvisor 4.8/5", "HolidayCheck 5.7/6"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3260,
        recommended_room: "Standard Garden View (тихий корпус в соснах)",
        meal_plan: "UAI",
        meal_plan_label: "Ультра всё включено (UAI)",
        beach_info: "1-я линия, собственный пляж 320 м в бухте (песок + мелкая галька у кромки, пирс).",
        surroundings_info: "Окружён хвойным парком в 10 км от центра Кемера; тихо ночью, без транзитной трассы.",
        match_score: 98,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4120,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Строгая концепция 18+ подтверждена на официальном сайте ROBINSON и в отзывах 2026 года." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Территория выходит напрямую на собственный пляж без переходов через дорогу." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Насыпная песчаная зона шезлонгов и пологий заход с мелкой галькой в воде." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "ok", proof: "Формат All Inclusive made by ROBINSON: 3-разовый буфет, вино и коктейли включены." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "ok", proof: "100 000 м² соснового парка, вечерние шоу вынесены в отдельную зону амфитеатра." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "ok", proof: "В марте работает подогреваемый открытый бассейн и спа-комплекс WellFit." }
        ],
        reviews_summary: {
          pros: [
            "Исключительное качество питания и свежих морепродуктов без очередей",
            "Сосновый воздух, спорт-программы и взрослая интеллигентная публика",
            "Регулярно обновляемые номера и безупречная чистота пляжа"
          ],
          cons: [
            "Вход в море — мелкая галька, при чувствительных стопах лучше взять аквашузы",
            "Большая часть анимации ориентирована на немецко- и англоговорящих гостей"
          ],
          verdict: "Лучший баланс цены, репутации и честных 5★ для спокойного и активного отдыха 18+ в марте. Рекомендуем брать номера в дальних сосновых блоках подальше от теннисных кортов."
        },
        sources: [
          { domain: "robinson.com", title: "ROBINSON ÇAMYUVA — Official Club Facts & 18+ Policy", date: "2026-11", status: "verified", snippet: "Adults-only club (18+), direct beachfront 100,000 m² pine grounds, heated outdoor pool during spring season." },
          { domain: "tripadvisor.com", title: "Traveler Reviews 2025–2026 (2,140 reviews)", date: "2026-12", status: "verified", snippet: "Rated 4.8/5. Guests praise food variety, quiet sleep quality and clean pier; pebble waterline noted." },
          { domain: "google.com/maps", title: "Google Maps Rating & Beach Distance Check", date: "2026-12", status: "verified", snippet: "4.8 stars across 1,890 reviews. 0 m to private beach, 9.8 km to Kemer center." },
          { domain: "holidaycheck.de", title: "HolidayCheck 2026 Recommendations (97%)", date: "2026-10", status: "verified", snippet: "5.7/6 overall score; WellFit spa and spring pool temperature confirmed at 26–27°C." }
        ]
      },
      {
        id: "the-raga-side",
        current_name: "The Raga Side — Adult Only",
        old_name: null,
        region: "Сиде · Центр",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.7,
        rating_sources: ["Google Maps 4.7/5", "Booking 9.1/10", "TripAdvisor 4.6/5"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3120,
        recommended_room: "Sea View Double Room (4+ этаж)",
        meal_plan: "UAI",
        meal_plan_label: "Ультра всё включено (UAI)",
        beach_info: "1-я линия (выход по пешеходному променаду, 40 м), широкий мягкий песчаный пляж Сиде.",
        surroundings_info: "До античного старого города Сиде 15 минут пешком по набережной, аптеки и кафе рядом.",
        match_score: 94,
        from_cache: true,
        cache_age_days: 2,
        verification_meta: {
          search_provider: "Serper.dev (Cache L2)",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 1940,
          wave: 1,
          checked_at: "2026-12-16"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Принимает гостей строго от 16/18 лет, подтверждено Booking и туроператорами (в отзывах 2026 — только взрослые пары)." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Собственный сектор пляжа через пешеходный променад (~40 м от выхода из корпуса)." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Знаменитый мелкий песок Сиде и пологий безопасный вход без камней." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "ok", proof: "Круглосуточный UAI с импортными напитками и кофейней." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "warn", proof: "Территория компактная городского типа (не сосновый парк), но без шумных ночных клубов." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "ok", proof: "Есть подогреваемый крытый и открытый бассейны в зимне-весеннем сезоне." }
        ],
        reviews_summary: {
          pros: [
            "Идеальный песчаный пляж и красивая прогулочная набережная до Старого Сиде",
            "Стильный современный интерьер, вкусные завтраки и быстрое обслуживание",
            "Уверенно укладывается в бюджет с запасом"
          ],
          cons: [
            "Компактная территория — погулять внутри отеля почти негде, выручает променад",
            "Номера Land View на нижних этажах выходят на городскую улицу"
          ],
          verdict: "Отличный вариант для пар, которым важен чистый песчаный пляж, современный стиль и прогулки по античному Сиде. Обязательно бронируйте Sea View от 4-го этажа, чтобы исключить уличный шум."
        },
        sources: [
          { domain: "booking.com", title: "The Raga Side Fine Dining Adult Only — Guest Score 9.1", date: "2026-12", status: "verified", snippet: "Location rated 9.5/10, beachfront promenade access, heated indoor/outdoor pools confirmed." },
          { domain: "tripadvisor.com", title: "Side Adults Only Hotels Ranking (#3)", date: "2026-11", status: "verified", snippet: "Sandy beach with free sunbeds and beach bar; compact resort grounds noted by reviewers." },
          { domain: "google.com/maps", title: "Google Maps Reviews & Promenade Verification", date: "2026-12", status: "verified", snippet: "4.7/5 (1,620 reviews). 40 m across pedestrian beachfront walkway to sand." }
        ]
      },
      {
        id: "adam-and-eve",
        current_name: "Adam & Eve",
        old_name: null,
        region: "Белек · Искеле",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.6,
        rating_sources: ["Google Maps 4.6/5", "TripAdvisor 4.5/5", "TopHotels 4.5/5"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3580,
        recommended_room: "Design Room Sea View (64 м²)",
        meal_plan: "UAI",
        meal_plan_label: "Ультра всё включено (UAI)",
        beach_info: "1-я линия, широкий песчаный пляж Белека 300 м с белыми павильонами и пирсом.",
        surroundings_info: "Респектабельная зона гольф-полей Белека; до посёлка Белек 1.5 км.",
        match_score: 88,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4860,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Строгая политика 16+/18+ Adults Only, ориентирован на взрослые пары и компании." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Прямой выход к собственному песчаному пляжу." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Широкая береговая полоса Белека с мягким песком." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "ok", proof: "UAI с расширенной картой напитков и поздним ужином." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "fail", proof: "Отель известен громкими DJ-вечеринками в атриуме до 01:00; в марте спокойнее, но музыка слышна." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "ok", proof: "Подогреваемый крытый бассейн в крупном Eden SPA." }
        ],
        reviews_summary: {
          pros: [
            "Огромные дизайнерские номера 64 м² с зеркалами, джакузи и подсветкой",
            "Отличный песчаный пляж и масштабный спа-центр с хаммамом",
            "Высокий уровень сервиса и эффектная архитектура"
          ],
          cons: [
            "Незначительно превышает целевой бюджет (+$180 / +90 000 ₸)",
            "Тусовочный профиль — вечером в главном корпусе может быть шумно",
            "Белый глянцевый дизайн местами требует косметического обновления"
          ],
          verdict: "Выбирайте, если хочется эффектных больших номеров и вайба вечеринок. Если в приоритете полная тишина и точное попадание в бюджет — лучше ROBINSON или The Raga Side."
        },
        sources: [
          { domain: "adamevehotel.com", title: "Adam & Eve Official Factsheet 2026", date: "2026-10", status: "verified", snippet: "Design rooms starting at 64 m², 300 m private sandy beach in Belek, Adults Only concept." },
          { domain: "tripadvisor.com", title: "Adam & Eve Reviews 2025–2026", date: "2026-12", status: "verified", snippet: "Frequent mentions of loud atrium parties; quietest rooms are on higher floors facing pine side." },
          { domain: "tophotels.ru", title: "Отзывы туристов весна 2026", date: "2026-04", status: "verified", snippet: "В марте-апреле спокойнее, чем летом, крытый бассейн тёплый, питание на уровне." }
        ]
      },
      {
        id: "flora-garden-beach",
        current_name: "Flora Garden Beach",
        old_name: "Flora Garden Beach Club",
        region: "Сиде · Кызылот",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.5,
        rating_sources: ["Google Maps 4.5/5", "TripAdvisor 4.4/5", "Booking 8.6/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2790,
        recommended_room: "Deluxe Bungalow Sea Front",
        meal_plan: "AI",
        meal_plan_label: "Всё включено (AI)",
        beach_info: "1-я линия, протяжённый песчано-галечный пляж 850 м, очень много свободных лежаков.",
        surroundings_info: "Уединённое место в посёлке Кызылот (18 км от Сиде); вокруг сады, аптек в пешей доступности мало.",
        match_score: 84,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4510,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Спокойный резорт только для взрослых (16+)." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Бунгало стоят непосредственно вдоль линии пляжа." },
          { type: "must_have", item: "Песчаный пляж", status: "warn", proof: "Берег песчаный, но при входе в воду ощутимая полоса гальки и быстрый набор глубины." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "ok", proof: "Классический AI с местными напитками и 3 ресторанами a la carte." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "ok", proof: "Уединённый утопающий в зелени сад, идеальная тишина по ночам." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "warn", proof: "Подогрев открытого бассейна включают нестабильно, зависит от погоды в марте." }
        ],
        reviews_summary: {
          pros: [
            "Очень выгодная цена (экономия ~$610 от бюджета) при формате бунгало у моря",
            "Огромный пустой пляж и абсолютный релакс без громкой музыки",
            "Дружелюбный персонал и ухоженная зелёная территория"
          ],
          cons: [
            "Галька на входе в море и резкая глубина",
            "Питание проще, чем в люксовых пятёрках Белека",
            "Удалённость от городской инфраструктуры — до Сиде только такси/долмуш"
          ],
          verdict: "Лучший бюджетный вариант 18+ на первой линии, если приоритет — тишина и домики-бунгало в саду, а не гастрономия уровня люкс."
        },
        sources: [
          { domain: "booking.com", title: "Flora Garden Beach Adults Only — Verified Reviews", date: "2026-11", status: "verified", snippet: "8.6/10. Quiet garden bungalows right on the beach; pebble entry noted." },
          { domain: "tripadvisor.com", title: "Flora Garden Beach Kizilot Q&A", date: "2026-10", status: "verified", snippet: "Spring pool heating varies; quiet resort 20 minutes from Side old town." }
        ]
      },
      {
        id: "wise-hotel-spa",
        current_name: "Wise Hotel & SPA — Adult Only",
        old_name: null,
        region: "Анталья · Лара (город)",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.4,
        rating_sources: ["Google Maps 4.4/5", "TripAdvisor 4.0/5"],
        fake_stars_warning: false,
        first_line: false,
        price_total_usd: 2150,
        recommended_room: "Standard Room, BB",
        meal_plan: "BB",
        meal_plan_label: "Только завтраки (BB)",
        beach_info: "Не 1-я линия: городской пляж в 350–500 м пешком через жилую застройку.",
        surroundings_info: "Городской район Лары: рядом кофейни, аптеки и торговые центры.",
        match_score: 58,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 5930,
          wave: 2,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Бутик-формат только для взрослых." },
          { type: "must_have", item: "Первая береговая линия", status: "fail", proof: "Находится в городской черте, до моря 350–500 м пешком." },
          { type: "must_have", item: "Песчаный пляж", status: "warn", proof: "Поблизости скалистый спуск / городская платформа, до песка Лары нужно ехать." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "fail", proof: "Работает преимущественно на завтраках (BB), полноценного AI нет." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "warn", proof: "Компактный городской бутик-отель без парка." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "warn", proof: "Небольшой спа-бассейн внутри." }
        ],
        reviews_summary: {
          pros: [
            "Очень дружелюбный персонал и камерная домашняя атмосфера",
            "Отличный городской спа-центр и чистые номера"
          ],
          cons: [
            "Нет первой линии и собственного песчаного пляжа",
            "Нет формата All Inclusive, рейтинг 4.4 ниже заданного порога 4.5"
          ],
          verdict: "Понижен в выдаче: хороший городской бутик-отель, но не соответствует жёстким требованиям по первой линии и системе «всё включено»."
        },
        sources: [
          { domain: "tripadvisor.com", title: "Wise Hotel & SPA Antalya Reviews", date: "2026-11", status: "verified", snippet: "Boutique adult-only property in city area, breakfast only, 5–8 min walk to coast." },
          { domain: "expedia.com", title: "Property Amenities & Meal Plans", date: "2026-10", status: "verified", snippet: "4-star boutique hotel, BB plan, no private sandy beach." }
        ]
      },
      {
        id: "amon-hotels-belek",
        current_name: "Amon Hotels Belek — Adult Only",
        old_name: "Sensimar / Belconti annex (локальный ребрендинг)",
        region: "Белек · Кадрие",
        stars: 4,
        claimed_stars: 5,
        real_rating: 3.7,
        rating_sources: ["Trivago 6.8/10", "Google Maps 3.7/5", "TripAdvisor 3.5/5"],
        fake_stars_warning: true,
        first_line: false,
        price_total_usd: 2480,
        recommended_room: "Standard Room, AI",
        meal_plan: "AI",
        meal_plan_label: "Всё включено (AI)",
        beach_info: "2–3 линия в Кадрие: до собственного сектора пляжа требуется трансфер шаттлом (~1.6 км).",
        surroundings_info: "Рядом тематический парк The Land of Legends и гольф-поля Кадрие.",
        match_score: 41,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Tavily (Fallback 1)",
          llm_provider: "Groq gpt-oss-120b + json_repair",
          duration_ms: 7780,
          wave: 2,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Отель 18+ (Adults Only)", status: "ok", proof: "Формат Adults Only 16+ подтверждён." },
          { type: "must_have", item: "Первая береговая линия", status: "fail", proof: "Отель расположен в глубине Кадрие, до моря ходит шаттл (~1.6 км)." },
          { type: "must_have", item: "Песчаный пляж", status: "warn", proof: "Сам пляж песчаный, но зависит от расписания автобуса." },
          { type: "must_have", item: "Всё включено (AI / UAI)", status: "warn", proof: "Заявлен UAI, но гости жалуются на ограниченный бар и очереди." },
          { type: "nice_to_have", item: "Тихая зелёная территория", status: "fail", proof: "Громкая музыка у бассейна и слабая шумоизоляция номеров." },
          { type: "nice_to_have", item: "Подогреваемый бассейн весной", status: "fail", proof: "По отзывам весны 2026 подогрев не работал." }
        ],
        reviews_summary: {
          pros: [
            "Бюджетная цена для района Белек и близость к The Land of Legends",
            "Концепция без детей и симпатичный лобби-дизайн"
          ],
          cons: [
            "Заявлены 5★, но по факту сервиса, уборки и номерного фонда это слабые 4★",
            "Не первая линия — нужен трансфер к морю",
            "Повторяющиеся жалобы 2025–2026 на чистоту и сервис в барах"
          ],
          verdict: "Фактчек выявил завышенную звёздность (fake_stars_warning): при поиске 5★ на первой линии этот отель брать не рекомендуем — велик риск разочарования."
        },
        sources: [
          { domain: "trivago.com", title: "Amon Hotels Belek Aggregated Rating 6.8/10", date: "2026-12", status: "warning", snippet: "Listed as 5-star by some agencies, actual guest ratings hover at 3.5–3.7/5 due to maintenance issues." },
          { domain: "tripadvisor.com", title: "Recent Guest Complaints 2025–2026", date: "2026-11", status: "warning", snippet: "Shuttle required to reach beach (approx. 1.6 km); cleaning and bar queues frequently criticized." },
          { domain: "booking.com", title: "Distance & Classification Check", date: "2026-11", status: "verified", snippet: "Classified as 4-star property in Kadriye district, 1.6 km from beach." }
        ]
      }
    ]
  },

  {
    id: "phu-quoc-bungalow",
    shortTitle: "Фукуок · Бунгало на песке",
    badge: "Вьетнам · Завтраки",
    subtitle: "Вылет из Алматы · 11 ночей · 2 взр. · 4★–5★",
    promptText:
      "Из Алматы на остров Фукуок, 11 ночей, 2 взрослых, март 2027. Ищем тихий отель 4★ с отдельным бунгало или виллой, строго первая береговая линия, чистый песчаный пляж и включённые завтраки (шведский стол). Бюджет до 1 400 000 ₸, рейтинг от 4.5.",
    voiceTranscript:
      "Хотим полететь из Алматы на Фукуок на одиннадцать ночей вдвоём, обязательно домик бунгало прямо на первой линии с хорошим песчаным пляжем и завтраками, до миллиона четырёхсот тысяч тенге.",
    profile: {
      from_city: "Алматы",
      to_destination: "Вьетнам, о. Фукуок",
      dates_hint: "8–19 марта 2027",
      nights: 11,
      adults: 2,
      children: 0,
      budget_usd: 2800,
      default_currency: "KZT",
      min_rating: 4.5,
      rating_mode: "demote",
      min_stars: 4,
      max_stars: 5,
      must_have: [
        "завтраки включены",
        "первая береговая линия",
        "песчаный пляж",
        "бунгало / вилла"
      ],
      nice_to_have: [
        "шведский стол",
        "спокойная бухта без бич-клабов"
      ]
    },
    quickChips: [
      { label: "Только 1-я линия", action: { firstLineOnly: true } },
      { label: "Без провалов Must-Have", action: { hideFailedMust: true } },
      { label: "Сортировать дешевле", action: { sortBy: "price_asc" } },
      { label: "Показать в RUB ₽", action: { currency: "RUB" } },
      { label: "Рейтинг от 4.7+", action: { minRating: 4.7 } }
    ],
    pipelineStats: {
      durationSec: 14.9,
      candidatesFound: 8,
      verifiedCount: 5,
      filteredOutCount: 3,
      waves: 2,
      concurrency: 4,
      searchCascade: [
        { name: "Serper.dev (Google + Places)", role: "Primary", status: "active", calls: 8, fallbackTriggered: false },
        { name: "Tavily Search", role: "Fallback 1", status: "standby", calls: 0, fallbackTriggered: false },
        { name: "DuckDuckGo (ddgs)", role: "Fallback 2", status: "standby", calls: 0, fallbackTriggered: false }
      ],
      llmCascade: [
        { name: "Gemini Flash-Lite", role: "Primary", status: "active", calls: 5, jsonRepair: 0 },
        { name: "AnyModel (am/free)", role: "Fallback 1", status: "standby", calls: 0, jsonRepair: 0 },
        { name: "Groq gpt-oss-120b + json_repair", role: "Fallback 2", status: "standby", calls: 0, jsonRepair: 0 }
      ],
      traceSteps: [
        { t: "00:00.2", stage: "parse_query", provider: "Gemini Flash-Lite (mock)", status: "ok", ms: 210, text: "Анкета Фукуок: 4★–5★, бунгало, 1-я линия, песок, бюджет $2 800 (1.4 млн ₸)." },
        { t: "00:01.7", stage: "search_wave_1", provider: "Serper Places + Web (mock)", status: "ok", ms: 1490, text: "Отобрано 8 кандидатов на пляжах Ong Lang и Long Beach." },
        { t: "00:07.8", stage: "verify_batch_1", provider: "Semaphore(4) · Gemini (mock)", status: "ok", ms: 5890, text: "Проверены Sea Sense (96%), Mango Bay (91%), Dusit Princess (86%), La Veranda (83%)." },
        { t: "00:13.6", stage: "verify_wave_2", provider: "Semaphore(4) · Gemini (mock)", status: "ok", ms: 3420, text: "Проверен Sunset Beach (62% — понижен из-за шума бич-клаба и рейтинга 4.1)." },
        { t: "00:14.9", stage: "stream_complete", provider: "SSE Dispatcher (mock)", status: "ok", ms: 75, text: "Стриминг завершён: 5 проверенных карточек готовы к сравнению." }
      ]
    },
    hotels: [
      {
        id: "sea-sense-phu-quoc",
        current_name: "Sea Sense Resort Phu Quoc",
        old_name: null,
        region: "Фукуок · Пляж Онг Ланг",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.7,
        rating_sources: ["Google Maps 4.7/5", "Booking 9.0/10", "TripAdvisor 4.6/5"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2540,
        recommended_room: "Senior Ocean View Bungalow",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "1-я линия, собственная защищённая песчаная полоса 600 м в бухте Онг Ланг.",
        surroundings_info: "Тропический склон, 10 мин до локальных ресторанов Онг Ланга, 15 мин такси до ночного рынка.",
        match_score: 96,
        from_cache: true,
        cache_age_days: 1,
        verification_meta: {
          search_provider: "Serper.dev (Cache L2)",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 2340,
          wave: 1,
          checked_at: "2026-12-17"
        },
        checklist: [
          { type: "must_have", item: "Завтраки включены", status: "ok", proof: "Разнообразный завтрак «шведский стол» с видом на море входит во все тарифы." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Частный пляж прямо на территории резорта, до воды 30–80 м." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Мелкий золотистый песок Онг Ланга и чистая спокойная вода в марте." },
          { type: "must_have", item: "Бунгало / вилла", status: "ok", proof: "Отдельно стоящие деревянные бунгало с террасами и кондиционером." },
          { type: "nice_to_have", item: "Шведский стол", status: "ok", proof: "Хвалят свежие тропические фрукты, фо-бо и выпечку на завтраке." },
          { type: "nice_to_have", item: "Спокойная бухта без бич-клабов", status: "ok", proof: "Собственный тихий залив без ночных дискотек и толп." }
        ],
        reviews_summary: {
          pros: [
            "Настоящие приватные деревянные бунгало в зелени с видом на закаты",
            "Один из самых чистых и спокойных пляжей на западном побережье Фукуока",
            "С запасом проходит по бюджету и без скрытых доплат"
          ],
          cons: [
            "Территория на холме — до верхних бунгало есть ступеньки (возят на багги)",
            "По вечерам за территорией спокойно — за тусовками нужно ехать в Дуонг Донг"
          ],
          verdict: "Идеальное попадание в запрос по Фукуоку: честные 4★, деревянные бунгало прямо у чистого песчаного пляжа и вкусные завтраки. Выбирайте Senior Ocean View — ближе к морю и меньше ступенек."
        },
        sources: [
          { domain: "booking.com", title: "Sea Sense Resort — 9.0 Superb (1,420 reviews)", date: "2026-12", status: "verified", snippet: "Private 600 m sandy beach on Ong Lang, standalone wooden bungalows, buffet breakfast included." },
          { domain: "tripadvisor.com", title: "Ong Lang Beach Resorts 2026 Reviews", date: "2026-11", status: "verified", snippet: "Cleanest water in dry season (Nov–Apr); buggy service helps with hillside layout." },
          { domain: "google.com/maps", title: "Google Maps Location & Beach Verification", date: "2026-12", status: "verified", snippet: "4.7/5 (2,310 reviews). Direct beachfront bay with sunset restaurant." }
        ]
      },
      {
        id: "mango-bay-phu-quoc",
        current_name: "Mango Bay Resort",
        old_name: null,
        region: "Фукуок · Пляж Онг Ланг",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.8,
        rating_sources: ["Google Maps 4.8/5", "TripAdvisor 4.7/5", "Booking 9.2/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2690,
        recommended_room: "Plantation Villa (проверьте наличие кондиционера!)",
        meal_plan: "BB",
        meal_plan_label: "Завтраки a la carte + мини-буфет (BB)",
        beach_info: "1-я линия, две уединённые песчаные бухты и каменистый мыс для снорклинга.",
        surroundings_info: "Эко-заповедник 20 га джунглей прямо на берегу; знаменитый ресторан On The Rocks.",
        match_score: 91,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4290,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Завтраки включены", status: "ok", proof: "Включены органические завтраки на террасе у моря." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Огромная 700-метровая береговая линия с двумя тихими пляжами." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Два чистых песчаных пляжа с гамаками и бесплатными каяками." },
          { type: "must_have", item: "Бунгало / вилла", status: "ok", proof: "Аутентичные эко-бунгало из натурального дерева и глины." },
          { type: "nice_to_have", item: "Шведский стол", status: "warn", proof: "Завтрак в формате качественного a la carte + фруктовый стол, не классический большой буфет." },
          { type: "nice_to_have", item: "Спокойная бухта без бич-клабов", status: "ok", proof: "Абсолютное единение с природой, один из самых рейтинговых эко-отелей острова." }
        ],
        reviews_summary: {
          pros: [
            "Фантастическая атмосфера джунглей и лучший ресторан закатов On The Rocks",
            "Самый высокий пользовательский рейтинг (4.8/5) на всём побережье Онг Ланг",
            "Две уединённые бухты без посторонних"
          ],
          cons: [
            "В базовых бунгало НЕТ кондиционера (только потолочный вентилятор и антимоскитная сетка) — критичный нюанс эко-концепции!",
            "Нет бассейна и телевизоров в номерах"
          ],
          verdict: "Выдающийся эко-резорт для цифрового детокса. Перед бронированием обязательно проверьте категорию: кондиционер есть только в обновлённых виллах, базовые Verandah — с вентиляторами."
        },
        sources: [
          { domain: "mangobayphuquoc.com", title: "Mango Bay Eco-Resort Policy & Bungalow Specs", date: "2026-11", status: "verified", snippet: "No TVs, natural ventilation in classic bungalows; check villa category for A/C availability." },
          { domain: "tripadvisor.com", title: "Mango Bay Resort Reviews 2025–2026", date: "2026-12", status: "verified", snippet: "4.7/5 across 2,800+ reviews. Guests rave about On The Rocks dining and private beaches." }
        ]
      },
      {
        id: "dusit-princess-phu-quoc",
        current_name: "Dusit Princess Moonrise Beach Resort",
        old_name: null,
        region: "Фукуок · Лонг Бич",
        stars: 4,
        claimed_stars: 5,
        real_rating: 4.6,
        rating_sources: ["Google Maps 4.6/5", "Booking 8.8/10", "Agoda 8.9/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2610,
        recommended_room: "Deluxe Ocean View",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "1-я линия, ровный широкий песчаный пляж Лонг Бич и инфинити-бассейн у кромки.",
        surroundings_info: "10 минут от аэропорта, рядом кафе, массажные салоны и минимаркеты.",
        match_score: 86,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 3890,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Завтраки включены", status: "ok", proof: "Богатый международный и тайско-вьетнамский шведский стол." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Собственный чистый участок пляжа Лонг Бич без дорог." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Мягкий песок и идеальный пологий заход." },
          { type: "must_have", item: "Бунгало / вилла", status: "warn", proof: "Классический 4-этажный корпус (номера с балконами), отдельных бунгало нет." },
          { type: "nice_to_have", item: "Шведский стол", status: "ok", proof: "Один из лучших завтраков-буфетов на Лонг Бич." },
          { type: "nice_to_have", item: "Спокойная бухта без бич-клабов", status: "ok", proof: "Спокойный семейно-парный участок пляжа." }
        ],
        reviews_summary: {
          pros: [
            "Безупречный тайский сервис сети Dusit, кондиционированные свежие номера",
            "Отличный инфинити-бассейн прямо у песка и сильный завтрак-буфет"
          ],
          cons: [
            "Нет формата отдельных бунгало — только номера в основном корпусе",
            "В высокий сезон нужно заранее занимать шезлонги у бассейна"
          ],
          verdict: "Лучшая альтернатива, если важен классический отельный комфорт, мощный кондиционер и большой шведский стол, и вы готовы заменить бунгало на номер с видом на океан."
        },
        sources: [
          { domain: "dusit.com", title: "Dusit Princess Moonrise — Room Categories", date: "2026-10", status: "verified", snippet: "108 modern rooms and suites in low-rise beachfront building; no detached bungalows." },
          { domain: "agoda.com", title: "Verified Reviews 2026 (8.9/10)", date: "2026-12", status: "verified", snippet: "Strong breakfast buffet, clean sandy beach, convenient 10-min airport transfer." }
        ]
      },
      {
        id: "la-veranda-phu-quoc",
        current_name: "La Veranda Resort Phu Quoc — MGallery",
        old_name: null,
        region: "Фукуок · Дуонг Донг",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.7,
        rating_sources: ["Google Maps 4.7/5", "Booking 9.1/10", "TripAdvisor 4.7/5"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3390,
        recommended_room: "Premier Garden Villa",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол + шампанское (BB)",
        beach_info: "1-я линия, ухоженный широкий песчаный пляж с ежедневной уборкой.",
        surroundings_info: "Прямо в шаговой доступности от ресторанов и аптек, но внутри — закрытый колониальный сад.",
        match_score: 83,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4100,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Завтраки включены", status: "ok", proof: "Премиальный завтрак в ресторане The Peppertree с игристым." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Прямой выход на собственный песчаный пляж." },
          { type: "must_have", item: "Песчаный пляж", status: "ok", proof: "Чистый песок и аккуратные деревянные шезлонги." },
          { type: "must_have", item: "Бунгало / вилла", status: "ok", proof: "Есть колониальные садовые и пляжные виллы (Premier Garden / Beachfront Villa)." },
          { type: "nice_to_have", item: "Шведский стол", status: "ok", proof: "Высочайший стандарт Accor MGallery." },
          { type: "nice_to_have", item: "Спокойная бухта без бич-клабов", status: "ok", proof: "Закрытая бутик-территория 5★ с тихим садом." }
        ],
        reviews_summary: {
          pros: [
            "Уровень бутика 5★ Accor в стиле французского колониального особняка",
            "Роскошные завтраки и идеальный сервис"
          ],
          cons: [
            "Заметно выше целевого бюджета (+$590 / +295 000 ₸) за категорию виллы",
            "Пляжная линия чуть уже в часы прилива"
          ],
          verdict: "Эталонный бутик-отель 5★ на Фукуоке, если готовы расширить бюджет до ~1.7 млн ₸ ради сервиса MGallery."
        },
        sources: [
          { domain: "all.accor.com", title: "La Veranda Resort MGallery Specs", date: "2026-11", status: "verified", snippet: "5-star colonial boutique resort, beachfront villas, Peppertree restaurant." },
          { domain: "booking.com", title: "La Veranda Guest Score 9.1", date: "2026-12", status: "verified", snippet: "Breakfast rated 9.4/10; premium pricing above mid-range Ong Lang bungalows." }
        ]
      },
      {
        id: "sunset-beach-phu-quoc",
        current_name: "Sunset Beach Resort & Spa",
        old_name: null,
        region: "Фукуок · Лонг Бич (центр)",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.1,
        rating_sources: ["Google Maps 4.2/5", "TripAdvisor 4.0/5", "Booking 8.0/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2050,
        recommended_room: "Deluxe Ocean View",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "1-я линия, но пляж делит территорию с популярным публичным баром Sunset Beach Bar.",
        surroundings_info: "Оживлённая улица Tran Hung Dao, бары и музыка слышны до полуночи.",
        match_score: 62,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 3420,
          wave: 2,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Завтраки включены", status: "ok", proof: "Базовый шведский стол включён." },
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Выходит прямо на песок Лонг Бич." },
          { type: "must_have", item: "Песчаный пляж", status: "warn", proof: "Много посторонних посетителей бич-бара на закате." },
          { type: "must_have", item: "Бунгало / вилла", status: "fail", proof: "Только многоэтажный городской корпус, бунгало нет." },
          { type: "nice_to_have", item: "Шведский стол", status: "ok", proof: "Средний выбор блюд." },
          { type: "nice_to_have", item: "Спокойная бухта без бич-клабов", status: "fail", proof: "При отеле работает один из самых громких бич-клабов района." }
        ],
        reviews_summary: {
          pros: [
            "Низкая стоимость и центральное расположение на Лонг Бич"
          ],
          cons: [
            "Громкая музыка из Sunset Beach Bar, многолюдный пляж и рейтинг 4.1 ниже порога 4.5",
            "Нет бунгало — стандартный многоэтажный корпус"
          ],
          verdict: "Понижен в выдаче: подойдёт молодёжи ради баров и бюджетной цены, но противоречит запросу на тихие бунгало."
        },
        sources: [
          { domain: "tripadvisor.com", title: "Sunset Beach Resort Reviews 2026", date: "2026-11", status: "warning", snippet: "Loud beach club music until midnight; great for party-goers, poor for quiet rest." },
          { domain: "booking.com", title: "Sunset Beach Property Type", date: "2026-11", status: "verified", snippet: "Multi-story hotel rooms, 8.0/10 rating." }
        ]
      }
    ]
  },

  {
    id: "phuket-family-quiet",
    shortTitle: "Пхукет · Тихий семейный",
    badge: "Таиланд · 2 взр. + ребёнок",
    subtitle: "Вылет из Алматы · 10 ночей · пологий пляж и аптека",
    promptText:
      "Из Алматы на Пхукет, 10 ночей, 2 взрослых и ребёнок 5 лет. Нужен отель 4★–5★ прямо у пляжа с пологим песчаным входом без сильных волн, тихий номер (не на шумную дорогу), детский бассейн и аптека/кафе в пешей доступности до 500 м. Бюджет 1 650 000 ₸, рейтинг от 4.5.",
    voiceTranscript:
      "Летим с пятилетним ребёнком на Пхукет из Алматы на десять ночей, обязательно тихий номер, пологий песчаный пляж, детский бассейн и чтобы аптека была рядом пешком, бюджет до одного и шести с половиной миллиона тенге.",
    profile: {
      from_city: "Алматы",
      to_destination: "Таиланд, Пхукет (Ката / Банг Тао / Панва)",
      dates_hint: "12–22 февраля 2027",
      nights: 10,
      adults: 2,
      children: 1,
      budget_usd: 3300,
      default_currency: "KZT",
      min_rating: 4.5,
      rating_mode: "demote",
      min_stars: 4,
      max_stars: 5,
      must_have: [
        "первая береговая линия",
        "пологий песчаный вход",
        "тихий номер (не на дорогу)",
        "детский бассейн"
      ],
      nice_to_have: [
        "аптека и кафе < 500 м",
        "свежая реновация (2023–2026)"
      ]
    },
    quickChips: [
      { label: "Скрыть фейк-звёзды", action: { hideFakeStars: true } },
      { label: "Без провалов Must-Have", action: { hideFailedMust: true } },
      { label: "Только 1-я линия", action: { firstLineOnly: true } },
      { label: "Пересчитать в RUB", action: { currency: "RUB" } },
      { label: "Сначала выше рейтинг", action: { sortBy: "rating_desc" } }
    ],
    pipelineStats: {
      durationSec: 16.2,
      candidatesFound: 9,
      verifiedCount: 5,
      filteredOutCount: 4,
      waves: 2,
      concurrency: 4,
      searchCascade: [
        { name: "Serper.dev (Google + Places)", role: "Primary", status: "active", calls: 7, fallbackTriggered: false },
        { name: "Tavily Search", role: "Fallback 1", status: "fallback", calls: 1, fallbackTriggered: true, note: "Проверка ребрендинга Beyond Kata" },
        { name: "DuckDuckGo (ddgs)", role: "Fallback 2", status: "standby", calls: 0, fallbackTriggered: false }
      ],
      llmCascade: [
        { name: "Gemini Flash-Lite", role: "Primary", status: "active", calls: 4, jsonRepair: 0 },
        { name: "AnyModel (am/free)", role: "Fallback 1", status: "fallback", calls: 1, jsonRepair: 0, note: "Проверка The Marina Phuket" },
        { name: "Groq gpt-oss-120b + json_repair", role: "Fallback 2", status: "standby", calls: 0, jsonRepair: 0 }
      ],
      traceSteps: [
        { t: "00:00.3", stage: "parse_query", provider: "Gemini Flash-Lite (mock)", status: "ok", ms: 260, text: "Семейная анкета Пхукет: 2 взр. + 1 реб., гео-радиус аптеки < 500 м, бюджет $3 300." },
        { t: "00:02.1", stage: "search_wave_1", provider: "Serper Places + OSM Geo (mock)", status: "ok", ms: 1810, text: "Собрано 9 кандидатов, вычислены расстояния до ближайших аптек и кромки пляжа." },
        { t: "00:07.5", stage: "rebrand_check", provider: "Tavily Fallback (mock)", status: "ok", ms: 1620, text: "Подтверждён ребрендинг Kata Beach Resort -> Beyond Kata и реновация корпусов 2024." },
        { t: "00:13.9", stage: "verify_wave_2", provider: "AnyModel Fallback (mock)", status: "warn", ms: 2780, text: "У The Marina Phuket выявлен fake_stars_warning (900 м до пляжа, шумная улица Патонга)." },
        { t: "00:16.2", stage: "stream_complete", provider: "SSE Dispatcher (mock)", status: "ok", ms: 80, text: "5 карточек отсортированы по match_score с учётом семейных требований." }
      ]
    },
    hotels: [
      {
        id: "beyond-kata",
        current_name: "Beyond Kata",
        old_name: "Kata Beach Resort & Spa",
        region: "Пхукет · Пляж Ката",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.7,
        rating_sources: ["Google Maps 4.7/5", "TripAdvisor 4.6/5", "Booking 8.9/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3140,
        recommended_room: "Deluxe Pool View (внутренний корпус)",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "1-я линия (единственный отель прямо на песке центральной Каты), идеальный пологий вход без камней.",
        surroundings_info: "Аптека Fascino в 240 м, 7-Eleven в 180 м, десятки семейных кафе в 3 минутах ходьбы.",
        match_score: 95,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper + Tavily (rebrand)",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4620,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Редкое для Каты прямое расположение на пляже без перехода через дорогу." },
          { type: "must_have", item: "Пологий песчаный вход", status: "ok", proof: "В феврале бухта Ката абсолютно спокойная, мелкий белый песок и мелководье для детей." },
          { type: "must_have", item: "Тихий номер (не на дорогу)", status: "ok", proof: "Корпуса Pool View / Sea View смотрят во внутренний сад и на море, шум улицы не доходит." },
          { type: "must_have", item: "Детский бассейн", status: "ok", proof: "Отдельный мелкий детский бассейн и теневая зона у главного пула." },
          { type: "nice_to_have", item: "Аптека и кафе < 500 м", status: "ok", proof: "Проверено по Places: аптека Fascino 240 м, 7-Eleven 180 м, семейные кафе по всей улице." },
          { type: "nice_to_have", item: "Свежая реновация (2023–2026)", status: "ok", proof: "Пройдена реновация интерьеров и ребрендинг из Kata Beach Resort в Beyond Kata." }
        ],
        reviews_summary: {
          pros: [
            "Уникальная для Каты 1-я линия прямо на песке — с ребёнком не нужно переходить дорогу",
            "Аптека, супермаркет и вкусные кафе буквально за воротами (2–3 минуты)",
            "Чистейшее спокойное море в феврале и обновлённые номера"
          ],
          cons: [
            "Общественный пляж Ката в пик февраля оживлённый (лежаки на песке муниципальные)",
            "Популярные семейные номера раскупают за 2–3 месяца"
          ],
          verdict: "Топ-1 для семьи с 5-летним ребёнком на Пхукете: честная первая линия, пологий пляж без волн в феврале и вся городская инфраструктура с аптекой в 240 метрах."
        },
        sources: [
          { domain: "katagroup.com", title: "Beyond Kata (formerly Kata Beach Resort) — Factsheet", date: "2026-10", status: "verified", snippet: "Direct beachfront access on Kata Bay, kids pool, renovated rooms." },
          { domain: "google.com/maps", title: "POI Check: Pharmacy & Beachfront Distance", date: "2026-12", status: "verified", snippet: "0 m to Kata Beach sand; Fascino Pharmacy 240 m walk; 7-Eleven 180 m." },
          { domain: "tripadvisor.com", title: "Family Reviews 2025–2026", date: "2026-12", status: "verified", snippet: "4.6/5. Parents praise no-road beach access and calm winter water." }
        ]
      },
      {
        id: "sunwing-bangtao",
        current_name: "Sunwing Bangtao Beach",
        old_name: null,
        region: "Пхукет · Пляж Банг Тао",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.6,
        rating_sources: ["Google Maps 4.6/5", "Booking 8.8/10", "TripAdvisor 4.5/5"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 2980,
        recommended_room: "Happy Baby Studio (1-й этаж, терраса в сад)",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол + детское меню (BB)",
        beach_info: "1-я линия, просторный тихий участок пляжа Банг Тао с пологим песком.",
        surroundings_info: "Аптека Bangtao Pharmacy 380 м, рынок и кафе вдоль дороги; спокойный зелёный район.",
        match_score: 93,
        from_cache: true,
        cache_age_days: 3,
        verification_meta: {
          search_provider: "Serper.dev (Cache L2)",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 1850,
          wave: 1,
          checked_at: "2026-12-15"
        },
        checklist: [
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Зелёная лужайка отеля напрямую переходит в песчаный пляж Банг Тао." },
          { type: "must_have", item: "Пологий песчаный вход", status: "ok", proof: "Широкая береговая линия и плавный заход в воду." },
          { type: "must_have", item: "Тихий номер (не на дорогу)", status: "ok", proof: "Все корпуса внутри закрытой зелёной территории вдали от трассы." },
          { type: "must_have", item: "Детский бассейн", status: "ok", proof: "7 бассейнов, водные горки, детский клуб MiniLand и номера Happy Baby." },
          { type: "nice_to_have", item: "Аптека и кафе < 500 м", status: "ok", proof: "Аптека и мини-маркет в 380 м пешком." },
          { type: "nice_to_have", item: "Свежая реновация (2023–2026)", status: "warn", proof: "Номера ухоженные и чистые, но ремонт 2019–2022 годов (скандинавская классика)." }
        ],
        reviews_summary: {
          pros: [
            "Спроектирован скандинавами специально для семей: 7 бассейнов, горки, детские коляски в номере",
            "Намного свободнее и тише на пляже, чем на Кате или Патонге",
            "Уверенно ниже бюджета (экономия ~$320)"
          ],
          cons: [
            "Очень много семей с маленькими детьми — у центрального бассейна оживлённо днём",
            "Интерьеры практичные, но без дизайнерского глянца"
          ],
          verdict: "Абсолютный фаворит по детской инфраструктуре и спокойствию пляжа. Если хочется 7 бассейнов, горки и свободный песок — берите Sunwing; если свежий ремонт и больше ресторанов рядом — Beyond Kata."
        },
        sources: [
          { domain: "sunwingphuket.com", title: "Sunwing Bangtao — Happy Baby & Pool Map", date: "2026-11", status: "verified", snippet: "7 swimming pools including kids splash area, direct beachfront on Bangtao." },
          { domain: "booking.com", title: "Family Reviews 2026 (8.8/10)", date: "2026-12", status: "verified", snippet: "Families rate location 9.3/10; pharmacy and restaurants within 5-min walk." }
        ]
      },
      {
        id: "pullman-panwa",
        current_name: "Pullman Phuket Panwa Beach Resort",
        old_name: "Radisson Blu Plaza Resort Phuket",
        region: "Пхукет · Мыс Панва",
        stars: 5,
        claimed_stars: 5,
        real_rating: 4.6,
        rating_sources: ["Google Maps 4.6/5", "TripAdvisor 4.6/5", "Booking 8.8/10"],
        fake_stars_warning: false,
        first_line: true,
        price_total_usd: 3250,
        recommended_room: "Deluxe Sea View (тихое крыло)",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "1-я линия, закрытая лагуна Макам без волн круглый год (но выражены отливы!).",
        surroundings_info: "Уединённый мыс Панва: до ближайшей крупной аптеки ~2.2 км (такси 5 мин).",
        match_score: 89,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 4310,
          wave: 1,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Первая береговая линия", status: "ok", proof: "Собственный приватный пляж в бухте без посторонних." },
          { type: "must_have", item: "Пологий песчаный вход", status: "ok", proof: "Волн не бывает даже в межсезонье, но во время сильного отлива вода уходит далеко." },
          { type: "must_have", item: "Тихий номер (не на дорогу)", status: "ok", proof: "Абсолютно тихая уединённая бухта, никакого трафика." },
          { type: "must_have", item: "Детский бассейн", status: "ok", proof: "Детский клуб Sapparot, горка и детский бассейн." },
          { type: "nice_to_have", item: "Аптека и кафе < 500 м", status: "warn", proof: "В 300 м лишь пара локальных кафе, полноценная аптека — в 2.2 км на такси." },
          { type: "nice_to_have", item: "Свежая реновация (2023–2026)", status: "ok", proof: "Высокий стандарт сети Accor Pullman, ухоженное состояние." }
        ],
        reviews_summary: {
          pros: [
            "Настоящие 5★ в уединённой бухте с нулевыми волнами и отличным детским клубом",
            "Шикарные завтраки и абсолютная приватность"
          ],
          cons: [
            "Выраженные отливы на восточной стороне Пхукета (купание зависит от графика приливов)",
            "Слабая пешая инфраструктура — за аптекой и выбором кафе нужно вызывать такси"
          ],
          verdict: "Отличный 5★ резорт, если нужен формат «не выходить из отеля» и максимальная тишина. Если важны пешие прогулки до кафе и купание без отливов — лучше Ката или Банг Тао."
        },
        sources: [
          { domain: "pullmanphuketpanwa.com", title: "Pullman Panwa — Makham Bay Tide & Kids Club", date: "2026-10", status: "verified", snippet: "Private bay with calm waters year-round; tidal variations occur on East coast." },
          { domain: "google.com/maps", title: "Distance Check to Pharmacies", date: "2026-12", status: "verified", snippet: "Nearest full pharmacy 2.2 km away (5 min drive)." }
        ]
      },
      {
        id: "holiday-inn-busakorn",
        current_name: "Holiday Inn Resort Phuket — Busakorn Wing",
        old_name: null,
        region: "Пхукет · Патонг",
        stars: 4,
        claimed_stars: 4,
        real_rating: 4.5,
        rating_sources: ["Google Maps 4.5/5", "TripAdvisor 4.5/5", "Booking 8.7/10"],
        fake_stars_warning: false,
        first_line: false,
        price_total_usd: 2890,
        recommended_room: "Family Suite (Main Wing)",
        meal_plan: "BB",
        meal_plan_label: "Завтраки шведский стол (BB)",
        beach_info: "Через оживлённую прибрежную дорогу Thaweewong Road (~100 м до пляжа Патонг).",
        surroundings_info: "Центр Патонга: аптеки, ТЦ Jungceylon и кафе в 100–250 м, но очень шумный район.",
        match_score: 76,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "Gemini Flash-Lite",
          duration_ms: 3980,
          wave: 2,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Первая береговая линия", status: "fail", proof: "Между отелем и пляжем проходит загруженная дорога Патонга." },
          { type: "must_have", item: "Пологий песчаный вход", status: "ok", proof: "На Патонге песок и пологий заход, но много водных мотоциклов." },
          { type: "must_have", item: "Тихий номер (не на дорогу)", status: "warn", proof: "Во внутреннем дворе тише, но слышен фон оживлённого Патонга." },
          { type: "must_have", item: "Детский бассейн", status: "ok", proof: "Отличная детская зона, семейные сьюты и детский клуб." },
          { type: "nice_to_have", item: "Аптека и кафе < 500 м", status: "ok", proof: "Аптека Boots в 120 м, десятки ресторанов." },
          { type: "nice_to_have", item: "Свежая реновация (2023–2026)", status: "ok", proof: "Хорошо поддерживаемый бренд IHG." }
        ],
        reviews_summary: {
          pros: [
            "Сильные семейные номера и всё под рукой в 2 минутах ходьбы",
            "Надёжный сетевой сервис IHG"
          ],
          cons: [
            "Не первая линия — нужно каждый раз переходить оживлённую дорогу с ребёнком",
            "Шумная и многолюдная атмосфера Патонга"
          ],
          verdict: "Хороший сетевой отель, но для тихого семейного отдыха с малышом проигрывает Beyond Kata и Sunwing из-за дороги и суеты Патонга."
        },
        sources: [
          { domain: "ihg.com", title: "Holiday Inn Resort Phuket Location Details", date: "2026-11", status: "verified", snippet: "Across Thaweewong Road from Patong Beach; Kids Club and Family Suites available." },
          { domain: "tripadvisor.com", title: "Patong Family Stay Feedback 2026", date: "2026-11", status: "verified", snippet: "Great staff and convenience, busy street crossing to beach." }
        ]
      },
      {
        id: "the-marina-phuket",
        current_name: "The Marina Phuket Hotel",
        old_name: null,
        region: "Пхукет · Патонг (глубина)",
        stars: 3,
        claimed_stars: 4,
        real_rating: 3.8,
        rating_sources: ["Google Maps 3.9/5", "TripAdvisor 3.5/5", "Booking 7.6/10"],
        fake_stars_warning: true,
        first_line: false,
        price_total_usd: 1920,
        recommended_room: "Deluxe Room (без гарантии тишины)",
        meal_plan: "BB",
        meal_plan_label: "Базовые завтраки (BB)",
        beach_info: "3-я линия: ~900 м пешком по загруженным улицам Патонга до моря.",
        surroundings_info: "Плотная городская застройка, рядом бары, ночной трафик байков под окнами.",
        match_score: 44,
        from_cache: false,
        cache_age_days: 0,
        verification_meta: {
          search_provider: "Serper.dev",
          llm_provider: "AnyModel (Fallback 1)",
          duration_ms: 4890,
          wave: 2,
          checked_at: "2026-12-18"
        },
        checklist: [
          { type: "must_have", item: "Первая береговая линия", status: "fail", proof: "900 м до пляжа по городской улице с плотным трафиком." },
          { type: "must_have", item: "Пологий песчаный вход", status: "warn", proof: "Общественный пляж Патонг далеко пешком с ребёнком." },
          { type: "must_have", item: "Тихий номер (не на дорогу)", status: "fail", proof: "Массовые жалобы 2025–2026 на шум байков, кондиционеров и ночной улицы." },
          { type: "must_have", item: "Детский бассейн", status: "fail", proof: "Только тесный rooftop-бассейн на крыше для взрослых." },
          { type: "nice_to_have", item: "Аптека и кафе < 500 м", status: "ok", proof: "Аптека в 150 м." },
          { type: "nice_to_have", item: "Свежая реновация (2023–2026)", status: "fail", proof: "Жалобы на сырость, устаревшую сантехнику и уборку." }
        ],
        reviews_summary: {
          pros: [
            "Низкая цена и близость к ночной жизни Патонга"
          ],
          cons: [
            "Заявлены 4★, но по факту сервиса и состояния комнат — городские 3★ (fake_stars_warning)",
            "900 м до моря, шумная улица и нет детского бассейна"
          ],
          verdict: "Исключён из рекомендаций для семейного отдыха: фактчек подтвердил завышенную звёздность, шум и отсутствие пляжной и детской инфраструктуры."
        },
        sources: [
          { domain: "tripadvisor.com", title: "The Marina Phuket Hotel Reviews 2025–2026", date: "2026-11", status: "warning", snippet: "3.5/5. Frequent complaints about street noise, small rooms and damp bathrooms; 12–15 min walk to beach." },
          { domain: "booking.com", title: "Location & Facilities Verification", date: "2026-12", status: "warning", snippet: "900 m from Patong Beach, rooftop pool only, rating 7.6/10." }
        ]
      }
    ]
  }
];
