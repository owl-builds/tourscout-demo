/* ============================================================================
 * TourScout Interactive Demo — Client Application (Zero External API Calls)
 * ============================================================================ */

(function () {
  "use strict";

  const SCENARIOS = Array.isArray(window.TOURSCOUT_SCENARIOS) ? window.TOURSCOUT_SCENARIOS : [];
  const RATES = window.TOURSCOUT_RATES || {
    USD: { symbol: "$", code: "USD", rateFromUsd: 1 },
    KZT: { symbol: "₸", code: "KZT", rateFromUsd: 500 },
    RUB: { symbol: "₽", code: "RUB", rateFromUsd: 92 }
  };

  const MAX_COMPARE = 4;

  const state = {
    scenarioId: SCENARIOS[0] ? SCENARIOS[0].id : "",
    theme: "dark",
    currency: "KZT",
    budgetUsd: 3400,
    starsFilter: "all",
    minRating: 4.5,
    sortBy: "match_desc",
    searchQuery: "",
    hideLowRating: false,
    hideFakeStars: false,
    firstLineOnly: false,
    hideFailedMust: false,
    mustTags: [],
    niceTags: [],
    compareIds: [],
    revealedCount: null,
    streamTimers: [],
    lastExport: null,
    toastTimer: null
  };

  // ---------- Utility helpers ----------

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getScenario() {
    return SCENARIOS.find((s) => s.id === state.scenarioId) || SCENARIOS[0];
  }

  function convertFromUsd(usdAmount, currencyCode) {
    const meta = RATES[currencyCode] || RATES.USD;
    return Math.round(usdAmount * meta.rateFromUsd);
  }

  function formatMoney(usdAmount, currencyCode) {
    const meta = RATES[currencyCode] || RATES.USD;
    const converted = convertFromUsd(usdAmount, currencyCode);
    const formatted = converted.toLocaleString("ru-RU");
    return currencyCode === "USD" ? `${meta.symbol}${formatted}` : `${formatted} ${meta.symbol}`;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2800);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (_err) {
        // Игнорируем ограничения песочницы браузера
      }
      resolve();
    });
  }

  function hasFailedMust(hotel) {
    return (hotel.checklist || []).some((item) => item.type === "must_have" && item.status === "fail");
  }

  function computeEffectiveScore(hotel) {
    // Базовый match_score адаптируется при добавлении новых пользовательских тегов в анкету
    let score = Number(hotel.match_score) || 0;
    const scenario = getScenario();
    const baseMust = new Set((scenario.profile.must_have || []).map((t) => t.toLowerCase()));
    const extraMust = state.mustTags.filter((t) => !baseMust.has(t.toLowerCase()));
    if (extraMust.length > 0) {
      const haystack = [
        hotel.current_name,
        hotel.region,
        hotel.recommended_room,
        hotel.meal_plan_label,
        hotel.beach_info,
        hotel.surroundings_info,
        (hotel.reviews_summary && hotel.reviews_summary.verdict) || "",
        ...(hotel.checklist || []).map((c) => `${c.item} ${c.proof}`)
      ]
        .join(" ")
        .toLowerCase();

      extraMust.forEach((tag) => {
        const words = tag.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
        const matched = words.length > 0 && words.some((w) => haystack.includes(w));
        score = matched ? Math.min(100, score + 2) : Math.max(20, score - 7);
      });
    }
    return Math.round(score);
  }

  function getFilteredHotels() {
    const scenario = getScenario();
    if (!scenario) return [];

    let list = scenario.hotels.slice();
    if (state.revealedCount !== null) {
      list = list.slice(0, state.revealedCount);
    }

    const q = state.searchQuery.trim().toLowerCase();

    list = list.filter((hotel) => {
      if (state.starsFilter !== "all") {
        const minStars = Number(state.starsFilter);
        if (state.starsFilter === "5" && hotel.stars !== 5) return false;
        if (state.starsFilter !== "5" && hotel.stars < minStars) return false;
      }

      if (state.hideLowRating && hotel.real_rating < state.minRating) return false;
      if (state.hideFakeStars && hotel.fake_stars_warning) return false;
      if (state.firstLineOnly && !hotel.first_line) return false;
      if (state.hideFailedMust && hasFailedMust(hotel)) return false;

      if (q) {
        const text = [
          hotel.current_name,
          hotel.old_name || "",
          hotel.region,
          hotel.recommended_room,
          hotel.meal_plan_label,
          hotel.beach_info,
          hotel.surroundings_info,
          (hotel.reviews_summary && hotel.reviews_summary.verdict) || "",
          ...((hotel.reviews_summary && hotel.reviews_summary.pros) || []),
          ...((hotel.reviews_summary && hotel.reviews_summary.cons) || []),
          ...(hotel.checklist || []).map((c) => `${c.item} ${c.proof}`)
        ]
          .join(" ")
          .toLowerCase();
        if (!text.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      const aDemoted = a.real_rating < state.minRating ? 1 : 0;
      const bDemoted = b.real_rating < state.minRating ? 1 : 0;
      if (!state.hideLowRating && aDemoted !== bDemoted) {
        return aDemoted - bDemoted;
      }
      if (state.sortBy === "rating_desc") {
        return b.real_rating - a.real_rating || computeEffectiveScore(b) - computeEffectiveScore(a);
      }
      if (state.sortBy === "price_asc") {
        return a.price_total_usd - b.price_total_usd;
      }
      if (state.sortBy === "price_desc") {
        return b.price_total_usd - a.price_total_usd;
      }
      return computeEffectiveScore(b) - computeEffectiveScore(a) || b.real_rating - a.real_rating;
    });

    return list;
  }

  // ---------- Scenario Initialization ----------

  function clearStreamTimers() {
    state.streamTimers.forEach((id) => clearTimeout(id));
    state.streamTimers = [];
  }

  function loadScenario(scenarioId, runAnimation) {
    clearStreamTimers();
    const scenario = SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0];
    if (!scenario) return;

    state.scenarioId = scenario.id;
    state.currency = scenario.profile.default_currency || "KZT";
    state.budgetUsd = scenario.profile.budget_usd;
    state.starsFilter = "all";
    state.minRating = scenario.profile.min_rating;
    state.sortBy = "match_desc";
    state.searchQuery = "";
    state.hideLowRating = false;
    state.hideFakeStars = false;
    state.firstLineOnly = false;
    state.hideFailedMust = false;
    state.mustTags = [...scenario.profile.must_have];
    state.niceTags = [...scenario.profile.nice_to_have];
    state.compareIds = [];
    state.revealedCount = null;

    const promptInput = document.getElementById("prompt-input");
    if (promptInput) promptInput.value = scenario.promptText;

    const voiceNotice = document.getElementById("voice-notice");
    if (voiceNotice) {
      voiceNotice.classList.remove("is-visible");
      voiceNotice.textContent = "";
    }

    syncFilterInputs();
    renderAll();

    if (runAnimation) {
      startStreamSimulation();
    } else {
      hideStreamBanner();
    }
  }

  function syncFilterInputs() {
    const map = [
      ["filter-search", state.searchQuery],
      ["filter-currency", state.currency],
      ["filter-stars", state.starsFilter],
      ["filter-rating", String(state.minRating)],
      ["filter-sort", state.sortBy]
    ];
    map.forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    });

    const checks = [
      ["toggle-hide-low-rating", state.hideLowRating],
      ["toggle-hide-fake", state.hideFakeStars],
      ["toggle-first-line", state.firstLineOnly],
      ["toggle-no-failed-must", state.hideFailedMust]
    ];
    checks.forEach(([id, checked]) => {
      const el = document.getElementById(id);
      if (el) el.checked = checked;
    });
  }

  // ---------- SSE Stream Simulation ----------

  function hideStreamBanner() {
    const banner = document.getElementById("stream-banner");
    if (banner) banner.classList.remove("is-visible");
  }

  function startStreamSimulation() {
    clearStreamTimers();
    const scenario = getScenario();
    if (!scenario) return;

    const total = scenario.hotels.length;
    state.revealedCount = 0;
    renderResults();
    renderKpiStrip();

    const banner = document.getElementById("stream-banner");
    const stageLabel = document.getElementById("stream-stage-label");
    const fill = document.getElementById("stream-progress-fill");
    const log = document.getElementById("stream-log");

    if (banner) banner.classList.add("is-visible");
    if (stageLabel) stageLabel.textContent = "Этап 1/2: парсинг анкеты и сбор кандидатов (Serper -> Tavily mock)…";
    if (fill) fill.style.width = "12%";
    if (log) log.textContent = `Пул кандидатов: ${scenario.pipelineStats.candidatesFound} отелей -> запуск Semaphore(4)`;

    scenario.hotels.forEach((hotel, idx) => {
      const timerId = setTimeout(() => {
        state.revealedCount = idx + 1;
        const pct = Math.round(((idx + 1) / total) * 100);
        if (stageLabel) {
          stageLabel.textContent =
            idx + 1 < total
              ? `Этап 2/2: параллельный фактчек Semaphore(4) — проверено ${idx + 1} из ${total}…`
              : `Готово: проверено ${total} отелей (${scenario.pipelineStats.waves} волны фактчека)`;
        }
        if (fill) fill.style.width = `${pct}%`;
        if (log) {
          log.textContent = `[SSE card #${idx + 1}] ${hotel.current_name} · ${hotel.verification_meta.search_provider} + ${hotel.verification_meta.llm_provider} · match ${computeEffectiveScore(hotel)}%`;
        }
        renderResults();
        renderKpiStrip();
      }, 360 + idx * 380);
      state.streamTimers.push(timerId);
    });

    const finishId = setTimeout(() => {
      state.revealedCount = null;
      hideStreamBanner();
      renderResults();
      renderKpiStrip();
      showToast(`Симуляция SSE завершена: загружено ${total} проверенных карточек`);
    }, 360 + total * 380 + 550);
    state.streamTimers.push(finishId);
  }

  function skipStreamSimulation() {
    clearStreamTimers();
    state.revealedCount = null;
    hideStreamBanner();
    renderResults();
    renderKpiStrip();
  }

  // ---------- Natural Language Offline Parser ----------

  function applyNaturalPrompt(rawText) {
    const text = (rawText || "").trim();
    if (!text) {
      showToast("Введите текст правки или выберите быстрый чипс");
      return;
    }

    const lower = text.toLowerCase();
    const changes = [];

    if (/usd|доллар|\$/.test(lower)) {
      state.currency = "USD";
      changes.push("валюта USD");
    } else if (/rub|рубл|₽/.test(lower)) {
      state.currency = "RUB";
      changes.push("валюта RUB");
    } else if (/kzt|тенге|₸/.test(lower)) {
      state.currency = "KZT";
      changes.push("валюта KZT");
    }

    const ratingMatch = lower.match(/(?:рейтинг|от)\s*(4\.[2-8])/);
    if (ratingMatch) {
      const parsed = parseFloat(ratingMatch[1]);
      if (parsed >= 4.7) state.minRating = 4.7;
      else if (parsed >= 4.6) state.minRating = 4.6;
      else if (parsed >= 4.5) state.minRating = 4.5;
      else state.minRating = 4.2;
      changes.push(`мин. рейтинг ${state.minRating}`);
    }

    if (/только\s*5|5\s*★|5\s*зв[её]зд/.test(lower)) {
      state.starsFilter = "5";
      changes.push("только 5★");
    }

    if (/фейк|завышен|без\s+фейк/.test(lower)) {
      state.hideFakeStars = true;
      changes.push("скрыты фейк-звёзды");
    }

    if (/1-я\s*лин|перв\w+\s+лин|только\s+перв/.test(lower)) {
      state.firstLineOnly = true;
      changes.push("только 1-я линия");
    }

    if (/без\s+провал|строго\s+must/.test(lower)) {
      state.hideFailedMust = true;
      changes.push("без провалов Must-Have");
    }

    if (/дешевл|минимальн\w+\s+цен/.test(lower)) {
      state.sortBy = "price_asc";
      changes.push("сортировка: сначала дешевле");
    } else if (/по\s+рейтинг/.test(lower)) {
      state.sortBy = "rating_desc";
      changes.push("сортировка: по рейтингу");
    }

    const addMatch = text.match(/добав[ьи]\s+([^.,;!\n]{3,45})/i);
    if (addMatch) {
      const newTag = addMatch[1].trim();
      if (newTag && !state.mustTags.some((t) => t.toLowerCase() === newTag.toLowerCase())) {
        state.mustTags.push(newTag);
        changes.push(`+ тег «${newTag}»`);
      }
    }

    const mlnMatch = lower.match(/(?:бюджет|до)\s*(\d+(?:[.,]\d+)?)\s*млн/);
    if (mlnMatch) {
      const mln = parseFloat(mlnMatch[1].replace(",", ".")) * 1000000;
      const rate = (RATES[state.currency] || RATES.KZT).rateFromUsd;
      if (mln > 0 && rate > 0) {
        state.budgetUsd = Math.round(mln / rate);
        changes.push(`бюджет ${formatMoney(state.budgetUsd, state.currency)}`);
      }
    }

    syncFilterInputs();
    renderProfile();
    renderKpiStrip();
    renderResults();

    if (changes.length > 0) {
      showToast(`Анкета обновлена (offline parser): ${changes.join(", ")}`);
    } else {
      showToast("Анкета перепроверена: используйте ключевые слова (рейтинг 4.6, USD, фейк-звёзды, 1-я линия, «добавь спа»)");
    }
  }

  // ---------- Render Functions ----------

  function renderAll() {
    renderScenarios();
    renderQuickChips();
    renderProfile();
    renderKpiStrip();
    renderResults();
    renderCompareDock();
  }

  function renderScenarios() {
    const grid = document.getElementById("scenarios-grid");
    if (!grid) return;

    grid.innerHTML = SCENARIOS.map((sc) => {
      const active = sc.id === state.scenarioId;
      return `
        <button
          type="button"
          class="scenario-card ${active ? "is-active" : ""}"
          data-scenario-id="${escapeHtml(sc.id)}"
          aria-pressed="${active ? "true" : "false"}"
        >
          <div class="scenario-top">
            <span class="scenario-badge">${escapeHtml(sc.badge)}</span>
            <span class="scenario-count mono">${sc.hotels.length} отелей</span>
          </div>
          <div class="scenario-title">${escapeHtml(sc.shortTitle)}</div>
          <div class="scenario-sub">${escapeHtml(sc.subtitle)}</div>
        </button>
      `;
    }).join("");
  }

  function renderQuickChips() {
    const wrap = document.getElementById("quick-chips");
    const scenario = getScenario();
    if (!wrap || !scenario) return;

    wrap.innerHTML = (scenario.quickChips || [])
      .map(
        (chip, idx) =>
          `<button type="button" class="chip" data-chip-idx="${idx}">${escapeHtml(chip.label)}</button>`
      )
      .join("");
  }

  function renderProfile() {
    const scenario = getScenario();
    if (!scenario) return;
    const p = scenario.profile;

    const routePill = document.getElementById("profile-route-pill");
    if (routePill) {
      routePill.textContent = `${p.from_city} -> ${p.to_destination}`;
    }

    const metaGrid = document.getElementById("profile-meta-grid");
    if (metaGrid) {
      const guests = p.children > 0 ? `${p.adults} взр. + ${p.children} реб.` : `${p.adults} взр.`;
      metaGrid.innerHTML = `
        <div class="meta-tile">
          <div class="meta-k">Направление</div>
          <div class="meta-v">${escapeHtml(p.to_destination)}</div>
        </div>
        <div class="meta-tile">
          <div class="meta-k">Даты и ночей</div>
          <div class="meta-v">${escapeHtml(p.dates_hint)} · <span class="mono">${p.nights} н.</span></div>
        </div>
        <div class="meta-tile">
          <div class="meta-k">Состав</div>
          <div class="meta-v">${escapeHtml(guests)}</div>
        </div>
        <div class="meta-tile">
          <div class="meta-k">Целевой бюджет</div>
          <div class="meta-v mono">${escapeHtml(formatMoney(state.budgetUsd, state.currency))}</div>
        </div>
        <div class="meta-tile">
          <div class="meta-k">Порог рейтинга</div>
          <div class="meta-v mono">≥ ${state.minRating.toFixed(1)} ★ (${state.hideLowRating ? "скрывать" : "понижать"})</div>
        </div>
        <div class="meta-tile">
          <div class="meta-k">Звёзды / фильтр</div>
          <div class="meta-v mono">${state.starsFilter === "all" ? `${p.min_stars}★–${p.max_stars}★` : `${state.starsFilter}★+`}</div>
        </div>
      `;
    }

    const mustWrap = document.getElementById("must-tags");
    if (mustWrap) {
      mustWrap.innerHTML = state.mustTags.length
        ? state.mustTags
            .map(
              (tag, idx) => `
                <span class="tag-pill must">
                  <span>${escapeHtml(tag)}</span>
                  <button type="button" class="tag-remove" data-remove-tag="must" data-tag-idx="${idx}" aria-label="Удалить ${escapeHtml(tag)}">×</button>
                </span>`
            )
            .join("")
        : `<span class="run-hint">Нет обязательных тегов</span>`;
    }

    const niceWrap = document.getElementById("nice-tags");
    if (niceWrap) {
      niceWrap.innerHTML = state.niceTags.length
        ? state.niceTags
            .map(
              (tag, idx) => `
                <span class="tag-pill nice">
                  <span>${escapeHtml(tag)}</span>
                  <button type="button" class="tag-remove" data-remove-tag="nice" data-tag-idx="${idx}" aria-label="Удалить ${escapeHtml(tag)}">×</button>
                </span>`
            )
            .join("")
        : `<span class="run-hint">Нет желательных тегов</span>`;
    }
  }

  function renderKpiStrip() {
    const strip = document.getElementById("kpi-strip");
    const scenario = getScenario();
    if (!strip || !scenario) return;

    const visible = getFilteredHotels();
    const totalSources = visible.reduce((acc, h) => acc + (h.sources ? h.sources.length : 0), 0);
    const fakeWarnings = visible.filter((h) => h.fake_stars_warning).length;
    const inBudget = visible.filter((h) => h.price_total_usd <= state.budgetUsd).length;
    const topScore = visible.length ? Math.max(...visible.map((h) => computeEffectiveScore(h))) : 0;

    strip.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Показано / проверено</div>
        <div class="kpi-val mono">${visible.length} / ${scenario.hotels.length}</div>
        <div class="kpi-sub">Отсеяно до выдачи: ${scenario.pipelineStats.filteredOutCount}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">В рамках бюджета</div>
        <div class="kpi-val mono">${inBudget} из ${visible.length}</div>
        <div class="kpi-sub">Лимит: ${escapeHtml(formatMoney(state.budgetUsd, state.currency))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Проверено источников</div>
        <div class="kpi-val mono">${totalSources}</div>
        <div class="kpi-sub">Лучшее совпадение: ${topScore}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Флаги fake_stars_warning</div>
        <div class="kpi-val mono">${fakeWarnings}</div>
        <div class="kpi-sub">${fakeWarnings > 0 ? "Выявлены завышенные звёзды" : "Завышенных звёзд в выборке нет"}</div>
      </div>
    `;
  }

  function renderResults() {
    const listEl = document.getElementById("results-list");
    const counterEl = document.getElementById("results-counter");
    const scenario = getScenario();
    if (!listEl || !scenario) return;

    const visible = getFilteredHotels();
    if (counterEl) {
      counterEl.textContent = `${visible.length} из ${scenario.hotels.length} вариантов`;
    }

    if (visible.length === 0) {
      listEl.innerHTML = `
        <div class="surface empty-state">
          <h3>По текущим фильтрам вариантов не найдено</h3>
          <p>Попробуйте снизить минимальный рейтинг, отключить часть строгих чекбоксов или сбросить поисковый запрос.</p>
          <button type="button" id="empty-reset-btn" class="btn btn-accent">Сбросить фильтры</button>
        </div>
      `;
      const emptyBtn = document.getElementById("empty-reset-btn");
      if (emptyBtn) emptyBtn.addEventListener("click", resetFilters);
      return;
    }

    const nights = scenario.profile.nights || 10;

    listEl.innerHTML = visible
      .map((hotel, idx) => {
        const score = computeEffectiveScore(hotel);
        const failedMust = hasFailedMust(hotel);
        const demoted = hotel.real_rating < state.minRating;
        const selected = state.compareIds.includes(hotel.id);

        let scoreClass = "low";
        if (!failedMust && score >= 90) scoreClass = "high";
        else if (score >= 70) scoreClass = "mid";

        const overBudgetUsd = hotel.price_total_usd - state.budgetUsd;
        const budgetBadge =
          overBudgetUsd <= 0
            ? `<span class="badge badge-ok">В бюджете (−${escapeHtml(formatMoney(Math.abs(overBudgetUsd), state.currency))})</span>`
            : `<span class="badge badge-warn">Выше бюджета (+${escapeHtml(formatMoney(overBudgetUsd, state.currency))})</span>`;

        const perNightUsd = Math.round(hotel.price_total_usd / nights);
        const mustItems = (hotel.checklist || []).filter((c) => c.type === "must_have");
        const niceItems = (hotel.checklist || []).filter((c) => c.type === "nice_to_have");

        const renderCheck = (item) => {
          const sym = item.status === "ok" ? "✓" : item.status === "warn" ? "!" : "✕";
          return `
            <li class="check-item">
              <span class="check-icon ${escapeHtml(item.status)}" aria-hidden="true">${sym}</span>
              <div>
                <div><strong>${escapeHtml(item.item)}</strong></div>
                <div class="check-proof">${escapeHtml(item.proof)}</div>
              </div>
            </li>
          `;
        };

        const sourcesHtml = (hotel.sources || [])
          .map(
            (src) =>
              `<button type="button" class="source-chip" data-open-sources="${escapeHtml(hotel.id)}" title="Открыть сниппет и проверку источника">${escapeHtml(src.domain)}</button>`
          )
          .join("");

        return `
          <article
            class="surface hotel-card ${demoted ? "is-demoted" : ""} ${selected ? "is-selected" : ""}"
            style="animation-delay:${Math.min(idx * 45, 220)}ms"
            data-hotel-id="${escapeHtml(hotel.id)}"
          >
            <div class="card-header">
              <div class="card-title-block">
                <div class="card-title-row">
                  <h3 class="hotel-name">${escapeHtml(hotel.current_name)}</h3>
                  ${hotel.old_name ? `<span class="badge">ex. ${escapeHtml(hotel.old_name)}</span>` : ""}
                  <span class="badge badge-stars mono">${"★".repeat(hotel.stars)} (${hotel.stars}★ факт)</span>
                  <span class="badge">${escapeHtml(hotel.region)}</span>
                </div>
                <div class="rating-line">
                  <span class="rating-num mono">★ ${hotel.real_rating.toFixed(1)} / 5</span>
                  <span>(${escapeHtml((hotel.rating_sources || []).join(" · "))})</span>
                  ${demoted ? `<span class="badge badge-warn">Ниже мин. рейтинга ${state.minRating.toFixed(1)}</span>` : ""}
                  ${hotel.from_cache ? `<span class="badge mono">cache L2 · ${hotel.cache_age_days} дн.</span>` : `<span class="badge mono">live fact-check</span>`}
                </div>
              </div>

              <div class="score-pill ${scoreClass}">
                <span class="score-val mono">${score}%</span>
                <span class="score-lbl">совпадение</span>
              </div>
            </div>

            ${
              hotel.fake_stars_warning
                ? `
                  <div class="fake-stars-alert" role="alert">
                    <span aria-hidden="true">⚠</span>
                    <span>Звёзды только на бумаге: на витринах заявлено ${hotel.claimed_stars}★, но фактчекинг отзывов и сервиса подтвердил уровень ${hotel.stars}★ (рейтинг ${hotel.real_rating.toFixed(1)}/5).</span>
                  </div>
                `
                : ""
            }

            <div class="info-grid">
              <div class="info-box room-box">
                <div class="info-k">Что брать в пакете</div>
                <div class="info-main">${escapeHtml(hotel.recommended_room)}</div>
                <div><span class="badge">${escapeHtml(hotel.meal_plan_label)}</span></div>
              </div>

              <div class="info-box">
                <div class="info-k">Ориентир бюджета (${nights} н.)</div>
                <div class="info-main mono">${escapeHtml(formatMoney(hotel.price_total_usd, state.currency))}</div>
                <div class="info-sub mono">~${escapeHtml(formatMoney(perNightUsd, state.currency))} / ночь</div>
                <div>${budgetBadge}</div>
              </div>

              <div class="info-box">
                <div class="info-k">Пляж и окружение</div>
                <div class="info-sub"><strong>Пляж:</strong> ${escapeHtml(hotel.beach_info)}</div>
                <div class="info-sub"><strong>Рядом:</strong> ${escapeHtml(hotel.surroundings_info)}</div>
              </div>
            </div>

            <div class="details-grid">
              <div class="detail-box">
                <div class="info-k">Чек-лист фактчека по требованиям</div>
                <div class="tags-box-head must">● Обязательные</div>
                <ul class="check-list">${mustItems.map(renderCheck).join("")}</ul>
                ${
                  niceItems.length
                    ? `<div class="tags-box-head nice" style="margin-top:4px;">● Желательные</div><ul class="check-list">${niceItems.map(renderCheck).join("")}</ul>`
                    : ""
                }
              </div>

              <div class="detail-box">
                <div class="info-k">Сводка свежих отзывов (2025–2026)</div>
                <div class="pros-cons-grid">
                  <div>
                    <div class="review-col-title pros">Хвалят</div>
                    <ul class="review-list">
                      ${(hotel.reviews_summary.pros || []).map((p) => `<li>+ ${escapeHtml(p)}</li>`).join("")}
                    </ul>
                  </div>
                  <div>
                    <div class="review-col-title cons">Ругают чаще всего</div>
                    <ul class="review-list">
                      ${(hotel.reviews_summary.cons || []).map((c) => `<li>− ${escapeHtml(c)}</li>`).join("")}
                    </ul>
                  </div>
                </div>
                <div class="verdict-box">
                  <div class="verdict-k">Итог и совет TourScout</div>
                  <p class="verdict-text">${escapeHtml(hotel.reviews_summary.verdict)}</p>
                </div>
              </div>
            </div>

            <div class="card-footer">
              <div class="sources-preview">
                <span>Источники:</span>
                ${sourcesHtml}
              </div>

              <div class="card-actions">
                <button type="button" class="btn btn-sm" data-open-sources="${escapeHtml(hotel.id)}">
                  <span>Проверить источники (${(hotel.sources || []).length})</span>
                </button>
                <button type="button" class="btn btn-sm" data-copy-brief="${escapeHtml(hotel.id)}">
                  <span>Копировать бриф</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm ${selected ? "btn-primary" : "btn-accent"}"
                  data-toggle-compare="${escapeHtml(hotel.id)}"
                  aria-pressed="${selected ? "true" : "false"}"
                >
                  <span>${selected ? "✓ В сравнении" : "+ Сравнить"}</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderCompareDock() {
    const dock = document.getElementById("compare-dock");
    const itemsEl = document.getElementById("compare-dock-items");
    const countEl = document.getElementById("compare-count");
    const scenario = getScenario();
    if (!dock || !itemsEl || !countEl || !scenario) return;

    const selectedHotels = state.compareIds
      .map((id) => scenario.hotels.find((h) => h.id === id))
      .filter(Boolean);

    countEl.textContent = String(selectedHotels.length);

    if (selectedHotels.length === 0) {
      dock.classList.remove("is-visible");
      itemsEl.innerHTML = "";
      return;
    }

    dock.classList.add("is-visible");
    itemsEl.innerHTML = selectedHotels
      .map(
        (h) => `
          <span class="compare-dock-chip">
            <span>${escapeHtml(h.current_name)}</span>
            <button type="button" class="tag-remove" data-toggle-compare="${escapeHtml(h.id)}" aria-label="Убрать ${escapeHtml(h.current_name)}">×</button>
          </span>
        `
      )
      .join("");
  }

  // ---------- Modals ----------

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("is-open");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("is-open");
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-overlay.is-open").forEach((m) => m.classList.remove("is-open"));
  }

  function openSourcesModal(hotelId) {
    const scenario = getScenario();
    const hotel = scenario && scenario.hotels.find((h) => h.id === hotelId);
    if (!hotel) return;

    const titleEl = document.getElementById("modal-sources-title");
    const bodyEl = document.getElementById("modal-sources-body");
    if (titleEl) titleEl.textContent = `Фактчек и источники · ${hotel.current_name}`;

    const meta = hotel.verification_meta || {};
    const statusBadge = (st) =>
      st === "verified"
        ? `<span class="badge badge-ok">Подтверждено</span>`
        : `<span class="badge badge-warn">Сигнал риска</span>`;

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="profile-meta-grid">
          <div class="meta-tile">
            <div class="meta-k">Поисковый провайдер</div>
            <div class="meta-v mono">${escapeHtml(meta.search_provider || "Serper.dev")}</div>
          </div>
          <div class="meta-tile">
            <div class="meta-k">LLM верификатор</div>
            <div class="meta-v mono">${escapeHtml(meta.llm_provider || "Gemini Flash-Lite")}</div>
          </div>
          <div class="meta-tile">
            <div class="meta-k">Волна / время</div>
            <div class="meta-v mono">Wave ${meta.wave || 1} · ${meta.duration_ms || 0} ms</div>
          </div>
        </div>

        <div class="section-label" style="margin:0;">Собранные выдержки источников (${(hotel.sources || []).length})</div>
        ${(hotel.sources || [])
          .map(
            (src) => `
              <div class="source-item">
                <div class="source-head">
                  <span class="source-domain mono">${escapeHtml(src.domain)}</span>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="badge mono">${escapeHtml(src.date)}</span>
                    ${statusBadge(src.status)}
                  </div>
                </div>
                <div style="font-size:13px;font-weight:700;">${escapeHtml(src.title)}</div>
                <p class="source-snippet">«${escapeHtml(src.snippet)}»</p>
              </div>
            `
          )
          .join("")}
      `;
    }

    openModal("modal-sources");
  }

  function openCompareModal() {
    const scenario = getScenario();
    if (!scenario) return;

    let selected = state.compareIds
      .map((id) => scenario.hotels.find((h) => h.id === id))
      .filter(Boolean);

    if (selected.length < 2) {
      // Если выбрано меньше 2, подставим топ видимых отелей
      selected = getFilteredHotels().slice(0, 3);
      state.compareIds = selected.map((h) => h.id);
      renderResults();
      renderCompareDock();
    }

    if (selected.length === 0) {
      showToast("Нет вариантов для сравнения в текущей выборке");
      return;
    }

    const bestScore = Math.max(...selected.map((h) => computeEffectiveScore(h)));
    const bestRating = Math.max(...selected.map((h) => h.real_rating));
    const minPrice = Math.min(...selected.map((h) => h.price_total_usd));

    const mustSummary = (hotel) => {
      const must = (hotel.checklist || []).filter((c) => c.type === "must_have");
      const ok = must.filter((c) => c.status === "ok").length;
      const fail = must.filter((c) => c.status === "fail").length;
      return `${ok}/${must.length} OK${fail > 0 ? `, ${fail} провал` : ""}`;
    };

    const bodyEl = document.getElementById("modal-compare-body");
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="run-hint">Зелёным подсвечены лидеры по совпадению, рейтингу и цене. Таблица прокручивается горизонтально на мобильных экранах.</div>
        <div class="table-scroll">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Параметр</th>
                ${selected
                  .map(
                    (h) => `
                      <th>
                        <div>${escapeHtml(h.current_name)}</div>
                        <div class="run-hint">${escapeHtml(h.region)} · ${h.stars}★</div>
                      </th>
                    `
                  )
                  .join("")}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Совпадение</th>
                ${selected
                  .map((h) => {
                    const sc = computeEffectiveScore(h);
                    return `<td class="mono ${sc === bestScore ? "is-best" : ""}"><strong>${sc}%</strong>${sc === bestScore ? " · лидер" : ""}</td>`;
                  })
                  .join("")}
              </tr>
              <tr>
                <th>Реальный рейтинг</th>
                ${selected
                  .map(
                    (h) =>
                      `<td class="mono ${h.real_rating === bestRating ? "is-best" : ""}"><strong>★ ${h.real_rating.toFixed(1)}</strong><div class="run-hint">${escapeHtml((h.rating_sources || []).join(", "))}</div></td>`
                  )
                  .join("")}
              </tr>
              <tr>
                <th>Цена (${scenario.profile.nights} н.)</th>
                ${selected
                  .map(
                    (h) =>
                      `<td class="mono ${h.price_total_usd === minPrice ? "is-best" : ""}"><strong>${escapeHtml(formatMoney(h.price_total_usd, state.currency))}</strong><div class="run-hint">${h.price_total_usd <= state.budgetUsd ? "В бюджете" : "Выше бюджета"}</div></td>`
                  )
                  .join("")}
              </tr>
              <tr>
                <th>Рекомендуемый номер</th>
                ${selected
                  .map((h) => `<td><strong>${escapeHtml(h.recommended_room)}</strong><div class="run-hint">${escapeHtml(h.meal_plan_label)}</div></td>`)
                  .join("")}
              </tr>
              <tr>
                <th>Must-Have фактчек</th>
                ${selected
                  .map((h) => `<td class="mono">${escapeHtml(mustSummary(h))}</td>`)
                  .join("")}
              </tr>
              <tr>
                <th>Пляж и линия</th>
                ${selected
                  .map((h) => `<td><strong>${h.first_line ? "1-я линия" : "Не 1-я линия"}</strong><div class="run-hint">${escapeHtml(h.beach_info)}</div></td>`)
                  .join("")}
              </tr>
              <tr>
                <th>Риск звёздности</th>
                ${selected
                  .map((h) =>
                    h.fake_stars_warning
                      ? `<td><span class="badge badge-fail">⚠ Завышены (${h.claimed_stars}★ -> ${h.stars}★)</span></td>`
                      : `<td><span class="badge badge-ok">Честные ${h.stars}★</span></td>`
                  )
                  .join("")}
              </tr>
              <tr>
                <th>Итоговый совет</th>
                ${selected.map((h) => `<td>${escapeHtml(h.reviews_summary.verdict)}</td>`).join("")}
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }

    openModal("modal-compare");
  }

  function openTraceModal() {
    const scenario = getScenario();
    if (!scenario) return;
    const stats = scenario.pipelineStats;

    const statusBadge = (st) => {
      if (st === "active") return `<span class="badge badge-ok">Active</span>`;
      if (st === "fallback") return `<span class="badge badge-warn">Fallback used</span>`;
      return `<span class="badge">Standby</span>`;
    };

    const bodyEl = document.getElementById("modal-trace-body");
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="profile-meta-grid">
          <div class="meta-tile">
            <div class="meta-k">Сценарий</div>
            <div class="meta-v">${escapeHtml(scenario.shortTitle)}</div>
          </div>
          <div class="meta-tile">
            <div class="meta-k">Время / волны</div>
            <div class="meta-v mono">${stats.durationSec}s · ${stats.waves} волны · Semaphore(${stats.concurrency})</div>
          </div>
          <div class="meta-tile">
            <div class="meta-k">Расход живых API</div>
            <div class="meta-v mono">0 вызовов (Offline Mock)</div>
          </div>
        </div>

        <div class="cascade-grid">
          <div class="cascade-card">
            <div class="info-k">Каскад поиска (3-tier fallback)</div>
            ${stats.searchCascade
              .map(
                (p) => `
                  <div class="cascade-row">
                    <div>
                      <strong>${escapeHtml(p.name)}</strong>
                      <div class="run-hint">${escapeHtml(p.role)}${p.note ? ` · ${escapeHtml(p.note)}` : ""}</div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <span class="mono">${p.calls} calls</span>
                      ${statusBadge(p.status)}
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>

          <div class="cascade-card">
            <div class="info-k">Каскад LLM (+ json_repair)</div>
            ${stats.llmCascade
              .map(
                (p) => `
                  <div class="cascade-row">
                    <div>
                      <strong>${escapeHtml(p.name)}</strong>
                      <div class="run-hint">${escapeHtml(p.role)}${p.note ? ` · ${escapeHtml(p.note)}` : ""}</div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <span class="mono">${p.calls} calls</span>
                      ${statusBadge(p.status)}
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>

        <div class="section-label" style="margin:0;">Таймлайн шагов (/api/debug)</div>
        <div class="trace-list">
          ${stats.traceSteps
            .map(
              (st) => `
                <div class="trace-row">
                  <span class="mono" style="color:var(--text-muted);">${escapeHtml(st.t)}</span>
                  <span class="mono" style="color:var(--accent-teal);font-weight:700;">${escapeHtml(st.stage)}</span>
                  <span>${escapeHtml(st.text)} <span class="run-hint">(${escapeHtml(st.provider)})</span></span>
                  <span class="mono" style="text-align:right;">${st.ms} ms</span>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    openModal("modal-trace");
  }

  // ---------- Export Engine (JSON / Markdown / CSV) ----------

  function getHotelsForScope(scope) {
    const scenario = getScenario();
    if (!scenario) return [];
    if (scope === "compare" && state.compareIds.length > 0) {
      return state.compareIds
        .map((id) => scenario.hotels.find((h) => h.id === id))
        .filter(Boolean);
    }
    return getFilteredHotels();
  }

  function buildJsonReport(hotels) {
    const scenario = getScenario();
    const payload = {
      exported_at: new Date().toISOString(),
      mode: "Interactive Demo · Offline sample data",
      scenario_id: scenario.id,
      scenario_title: scenario.shortTitle,
      profile: {
        ...scenario.profile,
        display_currency: state.currency,
        budget_display: formatMoney(state.budgetUsd, state.currency),
        min_rating: state.minRating,
        must_have: state.mustTags,
        nice_to_have: state.niceTags
      },
      hotels_count: hotels.length,
      hotels: hotels.map((h) => ({
        id: h.id,
        name: h.current_name,
        old_name: h.old_name,
        region: h.region,
        stars_fact: h.stars,
        stars_claimed: h.claimed_stars,
        fake_stars_warning: h.fake_stars_warning,
        real_rating: h.real_rating,
        match_score: computeEffectiveScore(h),
        first_line: h.first_line,
        price_total: convertFromUsd(h.price_total_usd, state.currency),
        currency: state.currency,
        in_budget: h.price_total_usd <= state.budgetUsd,
        recommended_room: h.recommended_room,
        meal_plan: h.meal_plan_label,
        beach_info: h.beach_info,
        checklist: h.checklist,
        verdict: h.reviews_summary.verdict,
        sources: h.sources
      }))
    };
    return JSON.stringify(payload, null, 2);
  }

  function buildMarkdownReport(hotels) {
    const scenario = getScenario();
    const lines = [
      `# TourScout — Отчёт по подбору: ${scenario.shortTitle}`,
      ``,
      `> Interactive Demo · Offline sample data (API calls mocked for browser review)`,
      ``,
      `- **Маршрут:** ${scenario.profile.from_city} -> ${scenario.profile.to_destination}`,
      `- **Даты / ночей:** ${scenario.profile.dates_hint} (${scenario.profile.nights} ночей)`,
      `- **Целевой бюджет:** ${formatMoney(state.budgetUsd, state.currency)}`,
      `- **Мин. рейтинг:** ${state.minRating.toFixed(1)}`,
      `- **Вариантов в отчёте:** ${hotels.length}`,
      ``,
      `## Сводная таблица`,
      ``,
      `| Отель | Район | Звёзды | Рейтинг | Совпадение | Цена (${state.currency}) | Номер | Риск звёзд |`,
      `|---|---|---:|---:|---:|---:|---|---|`
    ];

    hotels.forEach((h) => {
      const warn = h.fake_stars_warning ? `⚠ фейк (${h.claimed_stars}★ -> ${h.stars}★)` : "OK";
      lines.push(
        `| ${h.current_name} | ${h.region} | ${h.stars}★ | ${h.real_rating.toFixed(1)} | ${computeEffectiveScore(h)}% | ${formatMoney(h.price_total_usd, state.currency)} | ${h.recommended_room} | ${warn} |`
      );
    });

    lines.push(``, `## Детали и фактчек`);
    hotels.forEach((h, i) => {
      lines.push(
        ``,
        `### ${i + 1}. ${h.current_name} (${computeEffectiveScore(h)}% · ★ ${h.real_rating.toFixed(1)})`,
        `- **Номер и питание:** ${h.recommended_room} · ${h.meal_plan_label}`,
        `- **Цена:** ${formatMoney(h.price_total_usd, state.currency)} (${h.price_total_usd <= state.budgetUsd ? "в бюджете" : "выше бюджета"})`,
        `- **Пляж:** ${h.beach_info}`,
        `- **Итог:** ${h.reviews_summary.verdict}`,
        `- **Источники:** ${(h.sources || []).map((s) => s.domain).join(", ")}`
      );
    });

    return lines.join("\n");
  }

  function csvEscape(val) {
    const str = String(val == null ? "" : val).replace(/"/g, '""');
    return `"${str}"`;
  }

  function buildCsvReport(hotels) {
    const headers = [
      "hotel_name",
      "region",
      "stars_fact",
      "stars_claimed",
      "fake_stars_warning",
      "real_rating",
      "match_score_pct",
      "first_line",
      `price_total_${state.currency}`,
      "in_budget",
      "recommended_room",
      "meal_plan",
      "sources_count",
      "verdict"
    ];

    const rows = hotels.map((h) =>
      [
        h.current_name,
        h.region,
        h.stars,
        h.claimed_stars,
        h.fake_stars_warning ? "true" : "false",
        h.real_rating.toFixed(1),
        computeEffectiveScore(h),
        h.first_line ? "true" : "false",
        convertFromUsd(h.price_total_usd, state.currency),
        h.price_total_usd <= state.budgetUsd ? "true" : "false",
        h.recommended_room,
        h.meal_plan_label,
        (h.sources || []).length,
        h.reviews_summary.verdict
      ]
        .map(csvEscape)
        .join(",")
    );

    return [headers.join(","), ...rows].join("\r\n");
  }

  function openExportModal(format, scope) {
    const hotels = getHotelsForScope(scope);
    if (hotels.length === 0) {
      showToast("Нет карточек для экспорта — ослабьте фильтры");
      return;
    }

    const scenario = getScenario();
    const baseName = `tourscout-${scenario.id}-${scope}`;
    let content = "";
    let filename = "";
    let mime = "text/plain;charset=utf-8";
    let label = "";

    if (format === "json") {
      content = buildJsonReport(hotels);
      filename = `${baseName}.json`;
      mime = "application/json;charset=utf-8";
      label = "JSON";
    } else if (format === "md") {
      content = buildMarkdownReport(hotels);
      filename = `${baseName}.md`;
      mime = "text/markdown;charset=utf-8";
      label = "Markdown";
    } else {
      content = buildCsvReport(hotels);
      filename = `${baseName}.csv`;
      mime = "text/csv;charset=utf-8";
      label = "CSV";
    }

    state.lastExport = {
      filename,
      mime,
      content,
      isCsv: format === "csv"
    };

    const titleEl = document.getElementById("modal-export-title");
    const metaEl = document.getElementById("export-meta");
    const preEl = document.getElementById("export-preview");

    if (titleEl) titleEl.textContent = `Экспорт отчёта (${label})`;
    if (metaEl) metaEl.textContent = `${filename} · ${hotels.length} отелей · ${content.length.toLocaleString("ru-RU")} симв.`;
    if (preEl) preEl.textContent = content;

    openModal("modal-export");
  }

  function triggerExportDownload() {
    if (!state.lastExport) return;
    const { filename, mime, content, isCsv } = state.lastExport;
    const payload = isCsv ? `\uFEFF${content}` : content;
    const blob = new Blob([payload], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Скачан файл ${filename}`);
  }

  function copyHotelBrief(hotelId) {
    const scenario = getScenario();
    const h = scenario && scenario.hotels.find((item) => item.id === hotelId);
    if (!h) return;

    const brief = [
      `TourScout бриф: ${h.current_name} (${h.region}, ${h.stars}★ факт)`,
      `Рейтинг: ${h.real_rating.toFixed(1)}/5 · Совпадение: ${computeEffectiveScore(h)}%`,
      `Номер: ${h.recommended_room} (${h.meal_plan_label})`,
      `Ориентир бюджета (${scenario.profile.nights} н.): ${formatMoney(h.price_total_usd, state.currency)}`,
      `Пляж: ${h.beach_info}`,
      `Итог: ${h.reviews_summary.verdict}`
    ].join("\n");

    copyTextToClipboard(brief).then(() => {
      showToast(`Бриф по «${h.current_name}» скопирован в буфер`);
    });
  }

  // ---------- Theme & Filters ----------

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    const sun = document.getElementById("theme-icon-sun");
    const moon = document.getElementById("theme-icon-moon");
    if (sun) sun.style.display = state.theme === "dark" ? "block" : "none";
    if (moon) moon.style.display = state.theme === "light" ? "block" : "none";
    try {
      localStorage.setItem("tourscout-demo-theme", state.theme);
    } catch (_err) {
      // Безопасный fallback без localStorage
    }
  }

  function resetFilters() {
    const scenario = getScenario();
    state.starsFilter = "all";
    state.minRating = scenario ? scenario.profile.min_rating : 4.5;
    state.sortBy = "match_desc";
    state.searchQuery = "";
    state.hideLowRating = false;
    state.hideFakeStars = false;
    state.firstLineOnly = false;
    state.hideFailedMust = false;
    syncFilterInputs();
    renderProfile();
    renderKpiStrip();
    renderResults();
    showToast("Фильтры сброшены к параметрам сценария");
  }

  function toggleCompare(hotelId) {
    const idx = state.compareIds.indexOf(hotelId);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= MAX_COMPARE) {
        showToast(`Можно сравнить не более ${MAX_COMPARE} отелей одновременно`);
        return;
      }
      state.compareIds.push(hotelId);
    }
    renderResults();
    renderCompareDock();
  }

  function addCustomTag(kind) {
    const input = document.getElementById(kind === "must" ? "must-tag-input" : "nice-tag-input");
    if (!input) return;
    const val = input.value.trim();
    if (!val) return;

    const target = kind === "must" ? state.mustTags : state.niceTags;
    if (!target.some((t) => t.toLowerCase() === val.toLowerCase())) {
      target.push(val);
      input.value = "";
      renderProfile();
      renderKpiStrip();
      renderResults();
      showToast(`Добавлен тег: «${val}» (match_score пересчитан)`);
    }
  }

  // ---------- Event Binding ----------

  function bindEvents() {
    // Переключение сценариев
    const scenariosGrid = document.getElementById("scenarios-grid");
    if (scenariosGrid) {
      scenariosGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-scenario-id]");
        if (!btn) return;
        const id = btn.getAttribute("data-scenario-id");
        if (id && id !== state.scenarioId) {
          loadScenario(id, false);
          showToast(`Загружен сценарий: ${getScenario().shortTitle}`);
        }
      });
    }

    // Быстрые чипсы
    const quickChips = document.getElementById("quick-chips");
    if (quickChips) {
      quickChips.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-chip-idx]");
        if (!btn) return;
        const idx = Number(btn.getAttribute("data-chip-idx"));
        const scenario = getScenario();
        const chip = scenario && scenario.quickChips[idx];
        if (!chip || !chip.action) return;

        const a = chip.action;
        if (a.minRating != null) state.minRating = a.minRating;
        if (a.hideFakeStars != null) state.hideFakeStars = a.hideFakeStars;
        if (a.firstLineOnly != null) state.firstLineOnly = a.firstLineOnly;
        if (a.hideFailedMust != null) state.hideFailedMust = a.hideFailedMust;
        if (a.currency) state.currency = a.currency;
        if (a.sortBy) state.sortBy = a.sortBy;

        syncFilterInputs();
        renderProfile();
        renderKpiStrip();
        renderResults();
        showToast(`Применено уточнение: ${chip.label}`);
      });
    }

    // NL-парсер и демо голоса
    const parseBtn = document.getElementById("parse-prompt-btn");
    if (parseBtn) {
      parseBtn.addEventListener("click", () => {
        const promptInput = document.getElementById("prompt-input");
        applyNaturalPrompt(promptInput ? promptInput.value : "");
      });
    }

    const restoreBtn = document.getElementById("restore-prompt-btn");
    if (restoreBtn) {
      restoreBtn.addEventListener("click", () => {
        const scenario = getScenario();
        const promptInput = document.getElementById("prompt-input");
        if (promptInput && scenario) promptInput.value = scenario.promptText;
        resetFilters();
      });
    }

    const voiceBtn = document.getElementById("voice-demo-btn");
    if (voiceBtn) {
      voiceBtn.addEventListener("click", () => {
        const scenario = getScenario();
        const notice = document.getElementById("voice-notice");
        const promptInput = document.getElementById("prompt-input");
        if (!scenario) return;
        if (notice) {
          notice.textContent = `Groq Whisper (mock transcript, 0.4s): «${scenario.voiceTranscript}»`;
          notice.classList.add("is-visible");
        }
        if (promptInput) promptInput.value = scenario.voiceTranscript;
        showToast("Голосовой запрос расшифрован (offline Whisper mock)");
      });
    }

    // Теги анкеты
    document.addEventListener("click", (e) => {
      const rem = e.target.closest("[data-remove-tag]");
      if (rem) {
        const kind = rem.getAttribute("data-remove-tag");
        const idx = Number(rem.getAttribute("data-tag-idx"));
        const arr = kind === "must" ? state.mustTags : state.niceTags;
        if (idx >= 0 && idx < arr.length) {
          arr.splice(idx, 1);
          renderProfile();
          renderKpiStrip();
          renderResults();
        }
      }
    });

    const mustAdd = document.getElementById("must-tag-add");
    const niceAdd = document.getElementById("nice-tag-add");
    const mustIn = document.getElementById("must-tag-input");
    const niceIn = document.getElementById("nice-tag-input");
    if (mustAdd) mustAdd.addEventListener("click", () => addCustomTag("must"));
    if (niceAdd) niceAdd.addEventListener("click", () => addCustomTag("nice"));
    if (mustIn) {
      mustIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addCustomTag("must");
        }
      });
    }
    if (niceIn) {
      niceIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addCustomTag("nice");
        }
      });
    }

    // Симуляция SSE
    const runSseBtn = document.getElementById("run-sse-btn");
    const skipStreamBtn = document.getElementById("skip-stream-btn");
    if (runSseBtn) runSseBtn.addEventListener("click", startStreamSimulation);
    if (skipStreamBtn) skipStreamBtn.addEventListener("click", skipStreamSimulation);

    // Фильтры
    const bindInput = (id, eventName, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(eventName, handler);
    };

    bindInput("filter-search", "input", (e) => {
      state.searchQuery = e.target.value;
      renderKpiStrip();
      renderResults();
    });
    bindInput("filter-currency", "change", (e) => {
      state.currency = e.target.value;
      renderProfile();
      renderKpiStrip();
      renderResults();
    });
    bindInput("filter-stars", "change", (e) => {
      state.starsFilter = e.target.value;
      renderProfile();
      renderKpiStrip();
      renderResults();
    });
    bindInput("filter-rating", "change", (e) => {
      state.minRating = parseFloat(e.target.value) || 0;
      renderProfile();
      renderKpiStrip();
      renderResults();
    });
    bindInput("filter-sort", "change", (e) => {
      state.sortBy = e.target.value;
      renderResults();
    });
    bindInput("toggle-hide-low-rating", "change", (e) => {
      state.hideLowRating = e.target.checked;
      renderProfile();
      renderKpiStrip();
      renderResults();
    });
    bindInput("toggle-hide-fake", "change", (e) => {
      state.hideFakeStars = e.target.checked;
      renderKpiStrip();
      renderResults();
    });
    bindInput("toggle-first-line", "change", (e) => {
      state.firstLineOnly = e.target.checked;
      renderKpiStrip();
      renderResults();
    });
    bindInput("toggle-no-failed-must", "change", (e) => {
      state.hideFailedMust = e.target.checked;
      renderKpiStrip();
      renderResults();
    });

    const resetBtn = document.getElementById("reset-filters-btn");
    if (resetBtn) resetBtn.addEventListener("click", resetFilters);

    // Клики внутри карточек и дока сравнения
    document.addEventListener("click", (e) => {
      const srcBtn = e.target.closest("[data-open-sources]");
      if (srcBtn) {
        openSourcesModal(srcBtn.getAttribute("data-open-sources"));
        return;
      }

      const briefBtn = e.target.closest("[data-copy-brief]");
      if (briefBtn) {
        copyHotelBrief(briefBtn.getAttribute("data-copy-brief"));
        return;
      }

      const cmpBtn = e.target.closest("[data-toggle-compare]");
      if (cmpBtn) {
        toggleCompare(cmpBtn.getAttribute("data-toggle-compare"));
        return;
      }

      const expBtn = e.target.closest(".export-trigger");
      if (expBtn) {
        const format = expBtn.getAttribute("data-export-format");
        const scope = expBtn.getAttribute("data-export-scope") || "filtered";
        openExportModal(format, scope);
        return;
      }

      const closeBtn = e.target.closest(".modal-close");
      if (closeBtn) {
        closeModal(closeBtn.getAttribute("data-close"));
        return;
      }

      if (e.target.classList && e.target.classList.contains("modal-overlay")) {
        e.target.classList.remove("is-open");
      }
    });

    // Шапка и док сравнения
    const traceBtn = document.getElementById("open-trace-btn");
    if (traceBtn) traceBtn.addEventListener("click", openTraceModal);

    const compareTopBtn = document.getElementById("compare-top-btn");
    if (compareTopBtn) {
      compareTopBtn.addEventListener("click", () => {
        const top3 = getFilteredHotels().slice(0, 3);
        state.compareIds = top3.map((h) => h.id);
        renderResults();
        renderCompareDock();
        openCompareModal();
      });
    }

    const compareOpenBtn = document.getElementById("compare-open-btn");
    if (compareOpenBtn) compareOpenBtn.addEventListener("click", openCompareModal);

    const compareClearBtn = document.getElementById("compare-clear-btn");
    if (compareClearBtn) {
      compareClearBtn.addEventListener("click", () => {
        state.compareIds = [];
        renderResults();
        renderCompareDock();
      });
    }

    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }

    // Экспорт (копирование и скачивание)
    const expCopyBtn = document.getElementById("export-copy-btn");
    if (expCopyBtn) {
      expCopyBtn.addEventListener("click", () => {
        if (!state.lastExport) return;
        copyTextToClipboard(state.lastExport.content).then(() => {
          showToast(`Содержимое ${state.lastExport.filename} скопировано в буфер`);
        });
      });
    }

    const expDlBtn = document.getElementById("export-download-btn");
    if (expDlBtn) expDlBtn.addEventListener("click", triggerExportDownload);

    // Escape закрывает модальные окна
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
  }

  // ---------- Init ----------

  function init() {
    let savedTheme = "dark";
    try {
      const stored = localStorage.getItem("tourscout-demo-theme");
      if (stored === "light" || stored === "dark") savedTheme = stored;
    } catch (_err) {
      // Игнорируем
    }
    applyTheme(savedTheme);
    bindEvents();
    if (SCENARIOS.length > 0) {
      loadScenario(SCENARIOS[0].id, false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
