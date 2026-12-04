// Основная логика интерактивной викторины для 5 класса

(function () {
  "use strict";

  const STORAGE_KEYS = {
    QUIZ_DATA: "igra5_quiz_data_v6",
    GAME_STATE: "igra5_game_state_v6",
    SOUND_ENABLED: "igra5_sound_enabled_v1"
  };

  const TEAM_PALETTE = [
    "#3b82f6", // синий
    "#10b981", // изумрудный
    "#f59e0b", // оранжевый
    "#ec4899", // розовый
    "#8b5cf6", // фиолетовый
    "#06b6d4", // бирюзовый
    "#ef4444", // красный
    "#84cc16"  // лаймовый
  ];

  const CATEGORY_PALETTE = [
    "#3b82f6",
    "#10b981",
    "#8b5cf6",
    "#f59e0b",
    "#ec4899",
    "#06b6d4",
    "#ef4444"
  ];

  const POINT_VALUES = [100, 200, 300, 400, 500];

  // ==================== СОСТОЯНИЕ ====================

  let quizData = loadQuizData();
  let soundEnabled = loadSoundEnabled();
  window.quizAudio.setEnabled(soundEnabled);

  let gameState = {
    started: false,
    timerSeconds: quizData.timerSeconds || 60,
    teams: [],
    firstTeamId: null,
    answered: {}, // key: `${catIdx}-${qIdx}` => { teamId: number|null, teamName: string|null, points: number }
    history: []   // стек ходов для отмены
  };

  // Состояние колеса фортуны
  let wheelAngle = 0;
  let wheelSpinning = false;
  let wheelAnimId = null;
  let wheelSlices = [];
  let wheelLastSliceIdx = -1;
  let wheelPointerKickTimer = null;
  let wheelOffscreen = null;
  let lastRenderedTimeStr = "";

  // Временное состояние открытого вопроса
  let activeQuestion = null; // { catIdx, qIdx, category, question, key, revealed, timeExpired }
  let timerInterval = null;
  let timerRemainingMs = 60000;
  let timerTotalMs = 60000;
  let timerLastTickAt = 0;
  let timerPaused = false;
  let lastBeepSecond = null;

  // Временное состояние настроек команд
  let setupTeamNames = ["Команда 1", "Команда 2", "Команда 3"];
  let editingScoreTeamId = null;
  let draftQuizData = null;

  // ==================== DOM-ЭЛЕМЕНТЫ ====================

  const el = {
    splashScreen: document.getElementById("splashScreen"),
    splashTopicsPreview: document.getElementById("splashTopicsPreview"),
    splashStartBtn: document.getElementById("splashStartBtn"),
    scoreToast: document.getElementById("scoreToast"),

    setupScreen: document.getElementById("setupScreen"),
    gameScreen: document.getElementById("gameScreen"),
    setupQuizTitle: document.getElementById("setupQuizTitle"),
    resumeBanner: document.getElementById("resumeBanner"),
    resumeSummary: document.getElementById("resumeSummary"),
    resumeGameBtn: document.getElementById("resumeGameBtn"),

    teamCountMinus: document.getElementById("teamCountMinus"),
    teamCountPlus: document.getElementById("teamCountPlus"),
    teamCountInput: document.getElementById("teamCountInput"),
    teamInputsContainer: document.getElementById("teamInputsContainer"),
    timerSecondsInput: document.getElementById("timerSecondsInput"),
    presetBtns: Array.from(document.querySelectorAll(".preset-btn")),

    startGameBtn: document.getElementById("startGameBtn"),
    openEditorFromSetupBtn: document.getElementById("openEditorFromSetupBtn"),
    setupSoundBtn: document.getElementById("setupSoundBtn"),
    setupFullscreenBtn: document.getElementById("setupFullscreenBtn"),
    backToSplashBtn: document.getElementById("backToSplashBtn"),

    boardTitle: document.getElementById("boardTitle"),
    progressPill: document.getElementById("progressPill"),
    openWheelBtn: document.getElementById("openWheelBtn"),
    undoBtn: document.getElementById("undoBtn"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    fullscreenBtn: document.getElementById("fullscreenBtn"),
    openEditorBtn: document.getElementById("openEditorBtn"),
    finishGameBtn: document.getElementById("finishGameBtn"),
    backToSetupBtn: document.getElementById("backToSetupBtn"),

    quizBoard: document.getElementById("quizBoard"),
    scoreboard: document.getElementById("scoreboard"),

    // Модалка вопроса
    questionModal: document.getElementById("questionModal"),
    questionDialog: document.querySelector(".question-dialog"),
    questionVisual: document.getElementById("questionVisual"),
    modalCategoryBadge: document.getElementById("modalCategoryBadge"),
    modalPointsBadge: document.getElementById("modalPointsBadge"),
    modalSoundBtn: document.getElementById("modalSoundBtn"),
    cancelQuestionBtn: document.getElementById("cancelQuestionBtn"),
    timerSection: document.getElementById("timerSection"),
    timerDisplay: document.getElementById("timerDisplay"),
    timerBarFill: document.getElementById("timerBarFill"),
    pauseTimerBtn: document.getElementById("pauseTimerBtn"),
    addTimeBtn: document.getElementById("addTimeBtn"),
    timeUpBanner: document.getElementById("timeUpBanner"),
    modalQuestionText: document.getElementById("modalQuestionText"),
    preRevealControls: document.getElementById("preRevealControls"),
    revealAnswerBtn: document.getElementById("revealAnswerBtn"),
    answerSection: document.getElementById("answerSection"),
    modalAnswerText: document.getElementById("modalAnswerText"),
    decisionPrompt: document.getElementById("decisionPrompt"),
    awardButtonsContainer: document.getElementById("awardButtonsContainer"),
    noPointsBtn: document.getElementById("noPointsBtn"),

    // Модалка колеса фортуны
    wheelModal: document.getElementById("wheelModal"),
    wheelCanvas: document.getElementById("wheelCanvas"),
    wheelPointer: document.getElementById("wheelPointer"),
    wheelResultBanner: document.getElementById("wheelResultBanner"),
    wheelWinnerName: document.getElementById("wheelWinnerName"),
    spinWheelBtn: document.getElementById("spinWheelBtn"),
    confirmWheelWinnerBtn: document.getElementById("confirmWheelWinnerBtn"),
    skipWheelBtn: document.getElementById("skipWheelBtn"),
    closeWheelBtn: document.getElementById("closeWheelBtn"),

    // Модалка правки счёта
    scoreEditModal: document.getElementById("scoreEditModal"),
    scoreEditTeamName: document.getElementById("scoreEditTeamName"),
    scoreEditInput: document.getElementById("scoreEditInput"),
    closeScoreEditBtn: document.getElementById("closeScoreEditBtn"),
    saveScoreEditBtn: document.getElementById("saveScoreEditBtn"),
    scoreDeltaBtns: Array.from(document.querySelectorAll(".score-delta-btn")),

    // Модалка итогов
    resultsModal: document.getElementById("resultsModal"),
    resultsSubtitle: document.getElementById("resultsSubtitle"),
    podiumContainer: document.getElementById("podiumContainer"),
    otherTeamsList: document.getElementById("otherTeamsList"),
    closeResultsBtn: document.getElementById("closeResultsBtn"),
    newGameFromResultsBtn: document.getElementById("newGameFromResultsBtn"),

    // Редактор вопросов
    editorModal: document.getElementById("editorModal"),
    closeEditorBtn: document.getElementById("closeEditorBtn"),
    editorQuizTitle: document.getElementById("editorQuizTitle"),
    addCategoryBtn: document.getElementById("addCategoryBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    resetDefaultQuestionsBtn: document.getElementById("resetDefaultQuestionsBtn"),
    editorCategoriesList: document.getElementById("editorCategoriesList"),
    saveEditorBtn: document.getElementById("saveEditorBtn"),

    confettiCanvas: document.getElementById("confettiCanvas")
  };

  // ==================== ХРАНИЛИЩЕ ====================

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadQuizData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.QUIZ_DATA);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Ошибка загрузки вопросов из localStorage:", e);
    }
    return cloneData(window.DEFAULT_QUIZ_DATA);
  }

  function saveQuizData(data) {
    quizData = cloneData(data);
    try {
      localStorage.setItem(STORAGE_KEYS.QUIZ_DATA, JSON.stringify(quizData));
    } catch (e) {
      console.warn("Не удалось сохранить вопросы:", e);
    }
  }

  function loadSoundEnabled() {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
      return val === null ? true : val === "true";
    } catch {
      return true;
    }
  }

  function saveGameState() {
    try {
      localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(gameState));
    } catch (e) {
      console.warn("Не удалось сохранить состояние игры:", e);
    }
  }

  function loadSavedGameState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.GAME_STATE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.started && Array.isArray(parsed.teams) && parsed.teams.length > 0) {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  function clearSavedGameState() {
    try {
      localStorage.removeItem(STORAGE_KEYS.GAME_STATE);
    } catch {}
  }

  // ==================== ВСПОМОГАТЕЛЬНЫЕ ====================

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getTotalQuestionsCount() {
    return quizData.categories.reduce((sum, cat) => sum + cat.questions.length, 0);
  }

  function getAnsweredCount() {
    return Object.keys(gameState.answered).length;
  }

  function updateSoundUI() {
    window.quizAudio.setEnabled(soundEnabled);
    try {
      localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(soundEnabled));
    } catch {}
    el.setupSoundBtn.textContent = soundEnabled ? "🔊 Звук: Вкл" : "🔇 Звук: Выкл";
    el.soundToggleBtn.textContent = soundEnabled ? "🔊 Звук" : "🔇 Без звука";
    el.modalSoundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  }

  function enterFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function updateFullscreenButtons() {
    const isFs = Boolean(document.fullscreenElement);
    el.fullscreenBtn.textContent = isFs ? "🗗 Свернуть" : "⛶ Экран";
    el.setupFullscreenBtn.textContent = isFs ? "🗗 Выйти из полного экрана" : "⛶ На весь экран";
  }

  function showScoreToast(text, color) {
    if (!el.scoreToast) return;
    el.scoreToast.classList.add("hidden");
    el.scoreToast.textContent = text;
    if (color) {
      el.scoreToast.style.background = `linear-gradient(135deg, ${color}, #059669)`;
    }
    // Перезапуск CSS-анимации
    void el.scoreToast.offsetWidth;
    el.scoreToast.classList.remove("hidden");
    clearTimeout(showScoreToast._timer);
    showScoreToast._timer = setTimeout(() => {
      el.scoreToast.classList.add("hidden");
    }, 1400);
  }

  // ==================== СТАРТОВЫЙ ЭКРАН (SPLASH) ====================

  function renderSplashScreen() {
    el.splashTopicsPreview.innerHTML = "";
    quizData.categories.forEach((cat, idx) => {
      const chip = document.createElement("span");
      chip.className = "splash-topic-chip";
      chip.style.setProperty("--chip-color", cat.color || CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length]);
      chip.style.animationDelay = `${120 + idx * 80}ms`;
      chip.textContent = cat.name;
      el.splashTopicsPreview.appendChild(chip);
    });
  }

  function showSplashScreen() {
    stopTimer();
    closeQuestionModalUI();
    el.gameScreen.classList.add("hidden");
    el.setupScreen.classList.add("hidden");
    el.splashScreen.classList.remove("hidden");
    el.splashScreen.classList.remove("screen-enter");
    void el.splashScreen.offsetWidth;
    el.splashScreen.classList.add("screen-enter");
    window.geoBg?.setMode("hero");
    renderSplashScreen();
  }

  function handleSplashStart() {
    enterFullscreen();
    window.quizAudio.playCardOpen();
    window.blackHoleBg?.triggerWarp();
    showSetupScreen();
  }

  // ==================== ЭКРАН НАСТРОЙКИ ====================

  function renderSetupScreen() {
    el.setupQuizTitle.textContent = quizData.title || "Интерактивная викторина • 5 класс";
    el.timerSecondsInput.value = gameState.timerSeconds || quizData.timerSeconds || 60;
    syncTimerPresetButtons(Number(el.timerSecondsInput.value));

    const saved = loadSavedGameState();
    if (saved) {
      const answeredCount = Object.keys(saved.answered || {}).length;
      const total = getTotalQuestionsCount();
      const teamNames = saved.teams.map((t) => `${t.name} (${t.score})`).join(", ");
      el.resumeSummary.textContent = `Пройдено вопросов: ${answeredCount} из ${total}. Счёт: ${teamNames}`;
      el.resumeBanner.classList.remove("hidden");
    } else {
      el.resumeBanner.classList.add("hidden");
    }

    renderTeamNameInputs();
  }

  function syncTeamCount(newCount) {
    const count = clamp(parseInt(newCount, 10) || 1, 1, 8);
    el.teamCountInput.value = count;

    while (setupTeamNames.length < count) {
      setupTeamNames.push(`Команда ${setupTeamNames.length + 1}`);
    }
    renderTeamNameInputs(count);
  }

  function renderTeamNameInputs(countOverride) {
    const count = countOverride ?? clamp(parseInt(el.teamCountInput.value, 10) || 3, 1, 8);
    el.teamInputsContainer.innerHTML = "";

    for (let i = 0; i < count; i++) {
      const row = document.createElement("div");
      row.className = "team-input-row";

      const dot = document.createElement("span");
      dot.className = "team-color-dot";
      dot.style.backgroundColor = TEAM_PALETTE[i % TEAM_PALETTE.length];
      dot.style.color = TEAM_PALETTE[i % TEAM_PALETTE.length];

      const input = document.createElement("input");
      input.type = "text";
      input.className = "team-name-input";
      input.maxLength = 28;
      input.value = setupTeamNames[i] || `Команда ${i + 1}`;
      input.placeholder = `Команда ${i + 1}`;
      input.addEventListener("input", () => {
        setupTeamNames[i] = input.value;
      });

      row.appendChild(dot);
      row.appendChild(input);
      el.teamInputsContainer.appendChild(row);
    }
  }

  function syncTimerPresetButtons(seconds) {
    el.presetBtns.forEach((btn) => {
      const preset = Number(btn.dataset.seconds);
      btn.classList.toggle("active", preset === seconds);
    });
  }

  function startNewGame() {
    const count = clamp(parseInt(el.teamCountInput.value, 10) || 2, 1, 8);
    const seconds = clamp(parseInt(el.timerSecondsInput.value, 10) || 60, 10, 300);

    const teams = [];
    for (let i = 0; i < count; i++) {
      const rawName = (setupTeamNames[i] || "").trim();
      teams.push({
        id: i + 1,
        name: rawName || `Команда ${i + 1}`,
        color: TEAM_PALETTE[i % TEAM_PALETTE.length],
        score: 0
      });
    }

    gameState = {
      started: true,
      timerSeconds: seconds,
      teams,
      firstTeamId: null,
      answered: {},
      history: []
    };

    saveGameState();
    enterFullscreen();
    showGameScreen(true);

    // Если команд 2 и больше — сразу запускаем Колесо фортуны для выбора первой команды
    if (teams.length >= 2) {
      setTimeout(() => {
        openWheelModal(true);
      }, 420);
    }
  }

  function resumeSavedGame() {
    const saved = loadSavedGameState();
    if (!saved) return;
    gameState = saved;
    enterFullscreen();
    showGameScreen(true);
  }

  function showSetupScreen() {
    stopTimer();
    closeQuestionModalUI();
    el.splashScreen.classList.add("hidden");
    el.gameScreen.classList.add("hidden");
    el.setupScreen.classList.remove("hidden");
    el.setupScreen.classList.remove("screen-enter");
    void el.setupScreen.offsetWidth;
    el.setupScreen.classList.add("screen-enter");
    window.geoBg?.setMode("board");
    renderSetupScreen();
  }

  function showGameScreen(animateCards = false) {
    el.splashScreen.classList.add("hidden");
    el.setupScreen.classList.add("hidden");
    el.gameScreen.classList.remove("hidden");
    el.gameScreen.classList.remove("screen-enter");
    void el.gameScreen.offsetWidth;
    el.gameScreen.classList.add("screen-enter");
    window.geoBg?.setMode("board");
    renderBoard(animateCards);
    renderScoreboard();
  }

  // ==================== ИГРОВОЕ ПОЛЕ ====================

  function renderBoard(animateCards = false) {
    el.boardTitle.textContent = quizData.title || "Интерактивная викторина • 5 класс";

    const total = getTotalQuestionsCount();
    const answeredCount = getAnsweredCount();
    const left = Math.max(0, total - answeredCount);
    el.progressPill.textContent = `Осталось: ${left} / ${total}`;
    el.undoBtn.disabled = !gameState.history || gameState.history.length === 0;

    el.quizBoard.innerHTML = "";
    el.quizBoard.classList.toggle("board-animate", Boolean(animateCards));
    el.quizBoard.style.gridTemplateRows = `repeat(${quizData.categories.length}, minmax(0, 1fr))`;

    quizData.categories.forEach((cat, catIdx) => {
      const row = document.createElement("div");
      row.className = "board-row";
      row.style.setProperty("--cat-color", cat.color || CATEGORY_PALETTE[catIdx % CATEGORY_PALETTE.length]);

      const catCell = document.createElement("div");
      catCell.className = "category-cell";
      if (animateCards) {
        catCell.style.setProperty("--enter-delay", `${catIdx * 55}ms`);
      }
      catCell.textContent = cat.name;
      row.appendChild(catCell);

      cat.questions.forEach((q, qIdx) => {
        const key = `${catIdx}-${qIdx}`;
        const result = gameState.answered[key];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "point-card" + (result ? " answered" : "");
        btn.dataset.catIdx = String(catIdx);
        btn.dataset.qIdx = String(qIdx);
        if (animateCards) {
          btn.style.setProperty("--enter-delay", `${catIdx * 55 + (qIdx + 1) * 40}ms`);
        }

        if (result) {
          btn.disabled = true;
          const ptsSpan = document.createElement("span");
          ptsSpan.textContent = String(q.points);
          btn.appendChild(ptsSpan);

          const tag = document.createElement("span");
          tag.className = "card-result-tag";
          if (result.teamId !== null) {
            const team = gameState.teams.find((t) => t.id === result.teamId);
            tag.textContent = `✓ ${team ? team.name : result.teamName}`;
            if (team) {
              tag.style.backgroundColor = team.color;
            }
          } else {
            tag.textContent = "—";
          }
          btn.appendChild(tag);
        } else {
          btn.textContent = String(q.points);
          btn.addEventListener("click", () => openQuestion(catIdx, qIdx));
        }

        row.appendChild(btn);
      });

      el.quizBoard.appendChild(row);
    });
  }

  function animateScoreCounter(node, fromVal, toVal) {
    const start = performance.now();
    const duration = 520;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = String(Math.round(fromVal + (toVal - fromVal) * eased));
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        node.textContent = String(toVal);
      }
    }
    requestAnimationFrame(step);
  }

  function renderScoreboard(animatedTeamId = null, prevScore = null) {
    el.scoreboard.innerHTML = "";
    const maxScore = Math.max(...gameState.teams.map((t) => t.score), 0);

    gameState.teams.forEach((team) => {
      const card = document.createElement("div");
      const isLeader = maxScore > 0 && team.score === maxScore;
      const isFirstTurn = gameState.firstTeamId === team.id && getAnsweredCount() === 0;
      card.className = "team-score-card" + (isLeader ? " leader" : "") + (isFirstTurn ? " first-turn" : "");
      card.style.setProperty("--team-color", team.color);
      card.title = "Нажмите, чтобы скорректировать баллы вручную";

      const info = document.createElement("div");
      info.className = "team-score-info";

      const dot = document.createElement("span");
      dot.className = "team-color-dot";
      dot.style.backgroundColor = team.color;
      dot.style.color = team.color;

      const name = document.createElement("span");
      name.className = "team-score-name";
      if (isLeader) {
        name.innerHTML = `<span class="crown-icon">👑</span> ${escapeHtml(team.name)}`;
      } else {
        name.textContent = team.name;
      }

      info.appendChild(dot);
      info.appendChild(name);

      if (isFirstTurn) {
        const badge = document.createElement("span");
        badge.className = "first-turn-pill";
        badge.textContent = "🎯 1-й ход";
        info.appendChild(badge);
      }

      const score = document.createElement("span");
      score.className = "team-score-value" + (animatedTeamId === team.id ? " score-pop" : "");
      if (animatedTeamId === team.id && prevScore !== null && prevScore !== team.score) {
        animateScoreCounter(score, prevScore, team.score);
      } else {
        score.textContent = String(team.score);
      }

      card.appendChild(info);
      card.appendChild(score);

      card.addEventListener("click", () => openScoreEditModal(team.id));
      el.scoreboard.appendChild(card);
    });
  }

  // ==================== ОКНО ВОПРОСА И ТАЙМЕР ====================

  function openQuestion(catIdx, qIdx) {
    const category = quizData.categories[catIdx];
    const question = category?.questions[qIdx];
    if (!category || !question) return;

    window.quizAudio.playCardOpen();

    activeQuestion = {
      catIdx,
      qIdx,
      category,
      question,
      key: `${catIdx}-${qIdx}`,
      revealed: false,
      timeExpired: false
    };

    // Шапка вопроса
    el.modalCategoryBadge.textContent = category.name;
    el.modalCategoryBadge.style.setProperty("--cat-color", category.color || "#3b82f6");
    el.modalPointsBadge.textContent = `${question.points} баллов`;
    el.modalQuestionText.innerHTML = formatMathHtml(question.question);
    el.modalAnswerText.innerHTML = formatMathHtml(question.answer);

    // Наглядная фигура (если задана для вопроса)
    const visualMarkup =
      typeof window.renderGeometryVisual === "function" && question.visual
        ? window.renderGeometryVisual(question.visual)
        : "";
    if (visualMarkup) {
      el.questionVisual.innerHTML = visualMarkup;
      el.questionVisual.classList.remove("hidden");
    } else {
      el.questionVisual.innerHTML = "";
      el.questionVisual.classList.add("hidden");
    }

    // Сброс визуальных блоков
    el.questionDialog.classList.remove("is-revealed", "urgent-pulse");
    el.timeUpBanner.classList.add("hidden");
    el.timerSection.classList.remove("hidden");
    el.preRevealControls.classList.remove("hidden");
    el.answerSection.classList.add("hidden");

    // Подготовка кнопок начисления баллов командам
    renderAwardButtons(question.points);

    // Показ модального окна и запуск таймера (по умолчанию 60 сек)
    el.questionModal.classList.remove("hidden");
    startTimer(gameState.timerSeconds || 60);
  }

  function renderAwardButtons(points) {
    el.decisionPrompt.textContent =
      gameState.teams.length === 1
        ? `Ответ верный? Начислить +${points} баллов?`
        : `Если ответ верный — выберите команду (+${points} баллов):`;

    el.awardButtonsContainer.innerHTML = "";
    gameState.teams.forEach((team) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "award-team-btn";
      btn.style.setProperty("--team-color", team.color);
      btn.textContent = `✅ +${points} — ${team.name}`;
      btn.addEventListener("click", () => resolveQuestion(team.id));
      el.awardButtonsContainer.appendChild(btn);
    });
  }

  function startTimer(seconds) {
    stopTimer();
    timerTotalMs = seconds * 1000;
    timerRemainingMs = timerTotalMs;
    timerPaused = false;
    lastBeepSecond = null;
    lastRenderedTimeStr = "";
    el.pauseTimerBtn.textContent = "⏸ Пауза";

    updateTimerVisual();
    timerLastTickAt = Date.now();

    timerInterval = setInterval(() => {
      if (timerPaused) return;
      const now = Date.now();
      const delta = now - timerLastTickAt;
      timerLastTickAt = now;

      timerRemainingMs = Math.max(0, timerRemainingMs - delta);
      updateTimerVisual();

      const secLeft = Math.ceil(timerRemainingMs / 1000);
      if (secLeft > 0 && secLeft <= 10 && secLeft !== lastBeepSecond) {
        lastBeepSecond = secLeft;
        window.quizAudio.playTick(secLeft <= 3);
      }

      if (timerRemainingMs <= 0) {
        handleTimeExpired();
      }
    }, 100);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerVisual() {
    const secLeft = timerRemainingMs / 1000;
    const ratio = timerTotalMs > 0 ? clamp(timerRemainingMs / timerTotalMs, 0, 1) : 0;

    const formatted = formatTime(secLeft);
    if (formatted !== lastRenderedTimeStr) {
      lastRenderedTimeStr = formatted;
      el.timerDisplay.textContent = formatted;
    }
    el.timerBarFill.style.width = `${(ratio * 100).toFixed(1)}%`;

    el.timerDisplay.classList.remove("warning", "danger");
    el.timerBarFill.classList.remove("warning", "danger");

    if (secLeft <= 10) {
      el.timerDisplay.classList.add("danger");
      el.timerBarFill.classList.add("danger");
      if (activeQuestion && !activeQuestion.revealed && secLeft > 0) {
        el.questionDialog.classList.add("urgent-pulse");
      }
    } else if (secLeft <= 20) {
      el.timerDisplay.classList.add("warning");
      el.timerBarFill.classList.add("warning");
      el.questionDialog.classList.remove("urgent-pulse");
    } else {
      el.questionDialog.classList.remove("urgent-pulse");
    }
  }

  function togglePauseTimer() {
    if (!activeQuestion || activeQuestion.revealed) return;
    timerPaused = !timerPaused;
    if (!timerPaused) {
      timerLastTickAt = Date.now();
      el.pauseTimerBtn.textContent = "⏸ Пауза";
    } else {
      el.pauseTimerBtn.textContent = "▶ Продолжить";
    }
  }

  function addExtraTime(extraSeconds = 15) {
    if (!activeQuestion || activeQuestion.revealed) return;
    timerRemainingMs += extraSeconds * 1000;
    timerTotalMs = Math.max(timerTotalMs, timerRemainingMs);
    updateTimerVisual();
  }

  function handleTimeExpired() {
    stopTimer();
    if (!activeQuestion || activeQuestion.revealed) return;

    activeQuestion.timeExpired = true;
    activeQuestion.revealed = true;

    window.quizAudio.playTimeUp();

    el.questionDialog.classList.remove("urgent-pulse");
    el.questionDialog.classList.add("is-revealed");
    el.timeUpBanner.classList.remove("hidden");
    el.preRevealControls.classList.add("hidden");
    el.answerSection.classList.remove("hidden");
  }

  function revealAnswerManually() {
    if (!activeQuestion || activeQuestion.revealed) return;
    stopTimer();
    activeQuestion.revealed = true;

    window.quizAudio.playReveal();

    el.questionDialog.classList.remove("urgent-pulse");
    el.questionDialog.classList.add("is-revealed");
    el.preRevealControls.classList.add("hidden");
    el.answerSection.classList.remove("hidden");
  }

  function resolveQuestion(teamId) {
    if (!activeQuestion) return;
    stopTimer();

    const { key, question } = activeQuestion;
    const points = Number(question.points) || 0;
    let winningTeam = null;
    let prevScore = null;

    if (teamId !== null) {
      winningTeam = gameState.teams.find((t) => t.id === teamId) || null;
      if (winningTeam) {
        prevScore = winningTeam.score;
        winningTeam.score += points;
        showScoreToast(`+${points} — ${winningTeam.name}!`, winningTeam.color);
      }
      window.quizAudio.playSuccess();
      launchConfetti(105);
    } else {
      window.quizAudio.playNoPoints();
    }

    gameState.answered[key] = {
      teamId: winningTeam ? winningTeam.id : null,
      teamName: winningTeam ? winningTeam.name : null,
      points
    };

    gameState.history.push({
      key,
      teamId: winningTeam ? winningTeam.id : null,
      points
    });

    saveGameState();
    closeQuestionModalUI();
    renderBoard(false);
    renderScoreboard(winningTeam ? winningTeam.id : null, prevScore);

    // Если все карточки открыты — показать итоги через небольшую паузу
    if (getAnsweredCount() >= getTotalQuestionsCount() && getTotalQuestionsCount() > 0) {
      setTimeout(() => {
        showResultsModal();
      }, 950);
    }
  }

  function closeQuestionModalUI() {
    stopTimer();
    activeQuestion = null;
    el.questionDialog.classList.remove("urgent-pulse");
    el.questionModal.classList.add("hidden");
  }

  function undoLastMove() {
    if (!gameState.history || gameState.history.length === 0) return;
    const last = gameState.history.pop();
    delete gameState.answered[last.key];

    if (last.teamId !== null) {
      const team = gameState.teams.find((t) => t.id === last.teamId);
      if (team) {
        team.score = Math.max(0, team.score - last.points);
      }
    }

    saveGameState();
    renderBoard();
    renderScoreboard();
  }

  // ==================== КОЛЕСО ФОРТУНЫ ====================

  function buildWheelSlices() {
    const teams = gameState.teams || [];
    if (teams.length === 0) return [];
    // При 2–3 командах дублируем сектора (4 или 6 секторов), чтобы колесо было зрелищнее,
    // при этом шансы каждой команды остаются абсолютно равными.
    const repeats = teams.length <= 3 ? 2 : 1;
    const slices = [];
    for (let r = 0; r < repeats; r++) {
      teams.forEach((t) => slices.push(t));
    }
    return slices;
  }

  function getSliceIndexAtPointer(angle, totalSlices) {
    if (totalSlices <= 0) return 0;
    const arc = (Math.PI * 2) / totalSlices;
    const pointerAngle = (Math.PI * 1.5 - angle) % (Math.PI * 2);
    const normalized = (pointerAngle + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / arc) % totalSlices;
  }

  function prerenderWheelCache() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const size = 440;
    const off = document.createElement("canvas");
    off.width = Math.round(size * dpr);
    off.height = Math.round(size * dpr);
    const ctx = off.getContext("2d");
    if (!ctx) return null;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 12;
    const wheelR = outerR - 18;
    const slices = wheelSlices;
    const count = slices.length;
    if (count === 0) return off;

    const arc = (Math.PI * 2) / count;

    // Внешний золотой обод
    const rimGrad = ctx.createRadialGradient(cx, cy, wheelR - 4, cx, cy, outerR);
    rimGrad.addColorStop(0, "#b45309");
    rimGrad.addColorStop(0.55, "#fbbf24");
    rimGrad.addColorStop(1, "#78350f");
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // Сектора команд (рисуются один раз!)
    for (let i = 0; i < count; i++) {
      const team = slices[i];
      const startA = i * arc;
      const endA = startA + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, wheelR, startA, endA);
      ctx.closePath();

      ctx.fillStyle = team.color || TEAM_PALETTE[i % TEAM_PALETTE.length];
      ctx.fill();

      const segGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, wheelR);
      segGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      segGrad.addColorStop(0.75, "rgba(0, 0, 0, 0)");
      segGrad.addColorStop(1, "rgba(0, 0, 0, 0.28)");
      ctx.fillStyle = segGrad;
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startA + arc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 5;
      const fontSize = count >= 7 ? 17 : count >= 5 ? 20 : 23;
      ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
      const label = team.name.length > 15 ? team.name.slice(0, 14) + "…" : team.name;
      ctx.fillText(label, wheelR - 22, 0);
      ctx.restore();
    }

    // Центральный золотой медальон
    const hubGrad = ctx.createRadialGradient(cx - 6, cy - 6, 4, cx, cy, 38);
    hubGrad.addColorStop(0, "#fef08a");
    hubGrad.addColorStop(0.55, "#f59e0b");
    hubGrad.addColorStop(1, "#92400e");
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.fillStyle = "#0b1126";
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", cx, cy + 1);

    return off;
  }

  function drawWheel(angle, bulbPhase = 0) {
    const canvas = el.wheelCanvas;
    if (!canvas || !wheelOffscreen) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const size = 440;
    const targetW = Math.round(size * dpr);
    if (canvas.width !== targetW) {
      canvas.width = targetW;
      canvas.height = targetW;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const wheelR = size / 2 - 30;

    // 1 быстрый GPU-блит предрендеренного колеса с поворотом
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.drawImage(wheelOffscreen, -cx, -cy, size, size);
    ctx.restore();

    // Лёгкие мигающие лампочки по ободу
    const bulbCount = Math.max(12, wheelSlices.length * 3);
    const phaseInt = Math.floor(bulbPhase);
    for (let i = 0; i < bulbCount; i++) {
      const a = angle + (i * Math.PI * 2) / bulbCount;
      const bx = cx + Math.cos(a) * (wheelR + 9);
      const by = cy + Math.sin(a) * (wheelR + 9);
      ctx.fillStyle = (i + phaseInt) % 2 === 0 ? "#fef08a" : "#78350f";
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function kickWheelPointer() {
    if (!el.wheelPointer) return;
    el.wheelPointer.classList.add("tick-kick");
    clearTimeout(wheelPointerKickTimer);
    wheelPointerKickTimer = setTimeout(() => {
      el.wheelPointer.classList.remove("tick-kick");
    }, 65);
  }

  function openWheelModal(isAutoStart = false) {
    if (!gameState.teams || gameState.teams.length === 0) return;
    stopWheelAnimation();

    wheelSlices = buildWheelSlices();
    wheelOffscreen = prerenderWheelCache();
    wheelLastSliceIdx = getSliceIndexAtPointer(wheelAngle, wheelSlices.length);

    el.wheelResultBanner.classList.add("hidden");
    el.confirmWheelWinnerBtn.classList.add("hidden");
    el.spinWheelBtn.classList.remove("hidden");
    el.spinWheelBtn.disabled = false;
    el.spinWheelBtn.textContent = "🎡 КРУТИТЬ КОЛЕСО!";
    el.skipWheelBtn.textContent = isAutoStart ? "Пропустить →" : "Закрыть";
    el.skipWheelBtn.classList.remove("hidden");

    el.wheelModal.classList.remove("hidden");
    drawWheel(wheelAngle, 0);
  }

  function stopWheelAnimation() {
    if (wheelAnimId) {
      cancelAnimationFrame(wheelAnimId);
      wheelAnimId = null;
    }
    wheelSpinning = false;
  }

  function closeWheelModal() {
    stopWheelAnimation();
    el.wheelModal.classList.add("hidden");
  }

  function spinWheel() {
    if (wheelSpinning || wheelSlices.length === 0) return;
    wheelSpinning = true;

    el.spinWheelBtn.disabled = true;
    el.wheelResultBanner.classList.add("hidden");
    el.confirmWheelWinnerBtn.classList.add("hidden");

    const count = wheelSlices.length;
    const arc = (Math.PI * 2) / count;

    // Выбираем случайный сектор и случайную точку внутри него (18%..82%), чтобы стрелка не встала на границу
    const targetSlice = Math.floor(Math.random() * count);
    const innerOffset = (0.18 + Math.random() * 0.64) * arc;
    const desiredNormalized = targetSlice * arc + innerOffset;

    // Нужно чтобы (1.5*PI - finalAngle) mod 2*PI === desiredNormalized
    const baseFinalAngle = ((Math.PI * 1.5 - desiredNormalized) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const currentMod = ((wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let deltaToTarget = baseFinalAngle - currentMod;
    if (deltaToTarget < 0) deltaToTarget += Math.PI * 2;

    const fullSpins = 6 + Math.floor(Math.random() * 3); // 6–8 полных оборотов
    const totalRotation = fullSpins * Math.PI * 2 + deltaToTarget;
    const startAngle = wheelAngle;
    const duration = 4500;
    const startTime = performance.now();

    wheelLastSliceIdx = getSliceIndexAtPointer(wheelAngle, count);

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Плавное замедление (easeOutQuint)
      const eased = 1 - Math.pow(1 - t, 5);
      wheelAngle = startAngle + totalRotation * eased;

      const currentIdx = getSliceIndexAtPointer(wheelAngle, count);
      if (currentIdx !== wheelLastSliceIdx) {
        wheelLastSliceIdx = currentIdx;
        window.quizAudio.playWheelTick();
        kickWheelPointer();
      }

      drawWheel(wheelAngle, elapsed / 140);

      if (t < 1) {
        wheelAnimId = requestAnimationFrame(step);
      } else {
        wheelSpinning = false;
        wheelAnimId = null;

        const winIdx = getSliceIndexAtPointer(wheelAngle, count);
        const winner = wheelSlices[winIdx];
        if (winner) {
          gameState.firstTeamId = winner.id;
          saveGameState();
          renderScoreboard();

          el.wheelWinnerName.textContent = winner.name;
          el.wheelResultBanner.style.borderColor = winner.color;
          el.wheelResultBanner.classList.remove("hidden");
          el.spinWheelBtn.disabled = false;
          el.spinWheelBtn.textContent = "🔄 Крутить ещё раз";
          el.confirmWheelWinnerBtn.classList.remove("hidden");
          el.skipWheelBtn.classList.add("hidden");

          window.quizAudio.playVictory();
          launchConfetti(120);
        }
      }
    }

    wheelAnimId = requestAnimationFrame(step);
  }

  // ==================== РУЧНАЯ ПРАВКА СЧЁТА ====================

  function openScoreEditModal(teamId) {
    const team = gameState.teams.find((t) => t.id === teamId);
    if (!team) return;
    editingScoreTeamId = teamId;
    el.scoreEditTeamName.textContent = team.name;
    el.scoreEditInput.value = String(team.score);
    el.scoreEditModal.classList.remove("hidden");
  }

  function closeScoreEditModal() {
    editingScoreTeamId = null;
    el.scoreEditModal.classList.add("hidden");
  }

  function saveScoreEdit() {
    if (editingScoreTeamId === null) return;
    const team = gameState.teams.find((t) => t.id === editingScoreTeamId);
    if (team) {
      const newScore = parseInt(el.scoreEditInput.value, 10);
      if (!Number.isNaN(newScore)) {
        team.score = newScore;
        saveGameState();
        renderScoreboard(team.id);
      }
    }
    closeScoreEditModal();
  }

  // ==================== ИТОГИ И ПОБЕДИТЕЛИ ====================

  function showResultsModal() {
    const sorted = [...gameState.teams].sort((a, b) => b.score - a.score);
    el.podiumContainer.innerHTML = "";
    el.otherTeamsList.innerHTML = "";

    const topScore = sorted[0]?.score ?? 0;
    const winners = sorted.filter((t) => t.score === topScore);
    if (topScore === 0) {
      el.resultsSubtitle.textContent = "Пока никто не набрал баллов — всё ещё впереди!";
    } else if (winners.length > 1) {
      el.resultsSubtitle.textContent = `Ничья! Лидеры: ${winners.map((w) => w.name).join(" и ")} (${topScore} баллов)`;
    } else {
      el.resultsSubtitle.textContent = `Победитель — ${winners[0].name} с результатом ${topScore} баллов!`;
    }

    // Пьедестал: порядок визуально 2 — 1 — 3
    const top3 = sorted.slice(0, 3);
    const visualOrder =
      top3.length === 3
        ? [
            { team: top3[1], place: 2, medal: "🥈" },
            { team: top3[0], place: 1, medal: "🥇" },
            { team: top3[2], place: 3, medal: "🥉" }
          ]
        : top3.map((team, idx) => ({
            team,
            place: idx + 1,
            medal: idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉"
          }));

    visualOrder.forEach(({ team, place, medal }) => {
      const col = document.createElement("div");
      col.className = `podium-place place-${place}`;

      const medalEl = document.createElement("div");
      medalEl.className = "podium-medal";
      medalEl.textContent = medal;

      const nameEl = document.createElement("div");
      nameEl.className = "podium-name";
      nameEl.textContent = team.name;

      const barEl = document.createElement("div");
      barEl.className = "podium-bar";
      barEl.textContent = `${team.score}`;

      col.appendChild(medalEl);
      col.appendChild(nameEl);
      col.appendChild(barEl);
      el.podiumContainer.appendChild(col);
    });

    // Остальные команды (4+ место)
    sorted.slice(3).forEach((team, idx) => {
      const row = document.createElement("div");
      row.className = "other-team-row";
      row.innerHTML = `<span>${idx + 4} место — ${escapeHtml(team.name)}</span><span>${team.score} баллов</span>`;
      el.otherTeamsList.appendChild(row);
    });

    el.resultsModal.classList.remove("hidden");
    window.quizAudio.playVictory();
    launchConfetti(140);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Преобразует обычные дроби вида 13/15 и смешанные числа (1 целая 4/7)
  // в настоящие школьные дроби с числителем, горизонтальной чертой и знаменателем
  function formatMathHtml(rawText) {
    let html = escapeHtml(rawText);

    // 1. Смешанные числа: «1 целая 4/7» или «2 целых 3/5»
    html = html.replace(
      /(\d+)\s+цел(?:ая|ых|ые)?\s+(\d+)\s*\/\s*(\d+)/gi,
      (_, whole, num, den) =>
        `<span class="math-mixed"><span class="math-whole">${whole}</span><span class="math-frac"><span class="math-num">${num}</span><span class="math-den">${den}</span></span></span>`
    );

    // 2. Обыкновенные дроби: «13/15», «3/11»
    html = html.replace(
      /(\d+)\s*\/\s*(\d+)/g,
      (_, num, den) =>
        `<span class="math-frac"><span class="math-num">${num}</span><span class="math-den">${den}</span></span>`
    );

    // 3. Подсветка знаков действий между дробями (+, −, ×)
    html = html.replace(
      /(<\/span>)\s*([+−×])\s*(<span class="math-)/g,
      '$1 <span class="math-op">$2</span> $3'
    );

    return html;
  }

  // ==================== РЕДАКТОР ТЕМ И ВОПРОСОВ ====================

  function openEditorModal() {
    draftQuizData = cloneData(quizData);
    renderEditor();
    el.editorModal.classList.remove("hidden");
  }

  function closeEditorModal() {
    draftQuizData = null;
    el.editorModal.classList.add("hidden");
  }

  function renderEditor() {
    if (!draftQuizData) return;
    el.editorQuizTitle.value = draftQuizData.title || "";
    el.editorCategoriesList.innerHTML = "";

    draftQuizData.categories.forEach((cat, catIdx) => {
      const card = document.createElement("div");
      card.className = "editor-category-card";

      const header = document.createElement("div");
      header.className = "editor-cat-header";

      const colorInput = document.createElement("input");
      colorInput.type = "color";
      colorInput.className = "color-picker";
      colorInput.value = cat.color || CATEGORY_PALETTE[catIdx % CATEGORY_PALETTE.length];
      colorInput.addEventListener("input", () => {
        cat.color = colorInput.value;
      });

      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "text-input";
      nameInput.value = cat.name;
      nameInput.placeholder = "Название темы (например: Геометрия)";
      nameInput.addEventListener("input", () => {
        cat.name = nameInput.value;
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "🗑 Удалить тему";
      delBtn.disabled = draftQuizData.categories.length <= 1;
      delBtn.addEventListener("click", () => {
        draftQuizData.categories.splice(catIdx, 1);
        renderEditor();
      });

      header.appendChild(colorInput);
      header.appendChild(nameInput);
      header.appendChild(delBtn);
      card.appendChild(header);

      const qGrid = document.createElement("div");
      qGrid.className = "editor-questions-grid";

      cat.questions.forEach((q) => {
        const qRow = document.createElement("div");
        qRow.className = "editor-question-row";

        const pts = document.createElement("div");
        pts.className = "editor-points-label";
        pts.textContent = String(q.points);

        const qInput = document.createElement("textarea");
        qInput.className = "textarea-input";
        qInput.rows = 2;
        qInput.value = q.question;
        qInput.placeholder = `Текст вопроса за ${q.points} баллов`;
        qInput.addEventListener("input", () => {
          q.question = qInput.value;
        });

        const aInput = document.createElement("textarea");
        aInput.className = "textarea-input";
        aInput.rows = 2;
        aInput.value = q.answer;
        aInput.placeholder = "Правильный ответ";
        aInput.addEventListener("input", () => {
          q.answer = aInput.value;
        });

        qRow.appendChild(pts);
        qRow.appendChild(qInput);
        qRow.appendChild(aInput);
        qGrid.appendChild(qRow);
      });

      card.appendChild(qGrid);
      el.editorCategoriesList.appendChild(card);
    });
  }

  function addEditorCategory() {
    if (!draftQuizData) return;
    const idx = draftQuizData.categories.length;
    draftQuizData.categories.push({
      id: `cat_${Date.now()}`,
      name: `Новая тема ${idx + 1}`,
      color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
      questions: POINT_VALUES.map((pts) => ({
        points: pts,
        question: `Вопрос за ${pts} баллов`,
        answer: "Ответ"
      }))
    });
    renderEditor();
    el.editorCategoriesList.scrollTop = el.editorCategoriesList.scrollHeight;
  }

  function saveEditorChanges() {
    if (!draftQuizData) return;
    draftQuizData.title = el.editorQuizTitle.value.trim() || "Интерактивная викторина • 5 класс";
    saveQuizData(draftQuizData);
    closeEditorModal();

    if (gameState.started && !el.gameScreen.classList.contains("hidden")) {
      renderBoard();
    } else {
      renderSetupScreen();
    }
  }

  function exportQuizJson() {
    if (!draftQuizData) return;
    draftQuizData.title = el.editorQuizTitle.value.trim() || quizData.title;
    const blob = new Blob([JSON.stringify(draftQuizData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "viktorina-5-klass.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function importQuizJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.categories) || parsed.categories.length === 0) {
          alert("Файл не похож на файл викторины.");
          return;
        }
        draftQuizData = parsed;
        renderEditor();
      } catch {
        alert("Не удалось прочитать JSON-файл.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function resetToDefaultQuestions() {
    if (!confirm("Вернуть стандартные темы и вопросы из файла questions.js?")) return;
    draftQuizData = cloneData(window.DEFAULT_QUIZ_DATA);
    renderEditor();
  }

  // ==================== КОНФЕТТИ ====================

  let confettiPieces = [];
  let confettiAnimId = null;

  function launchConfetti(count = 80) {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#fde047", "#34d399", "#60a5fa", "#f472b6", "#fb923c", "#a78bfa", "#ffffff"];
    const shapes = ["rect", "triangle", "diamond", "circle"];

    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 160,
        w: 9 + Math.random() * 9,
        h: 7 + Math.random() * 11,
        vx: (Math.random() - 0.5) * 7,
        vy: 3.2 + Math.random() * 5.8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[i % shapes.length],
        alpha: 1
      });
    }

    if (!confettiAnimId) {
      animateConfetti();
    }
  }

  function animateConfetti() {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    confettiPieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vRot;
      if (p.y > canvas.height * 0.8) {
        p.alpha -= 0.024;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === "triangle") {
        ctx.beginPath();
        ctx.moveTo(0, -p.h * 0.65);
        ctx.lineTo(p.w * 0.65, p.h * 0.55);
        ctx.lineTo(-p.w * 0.65, p.h * 0.55);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === "diamond") {
        ctx.beginPath();
        ctx.moveTo(0, -p.h * 0.7);
        ctx.lineTo(p.w * 0.55, 0);
        ctx.lineTo(0, p.h * 0.7);
        ctx.lineTo(-p.w * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    });

    confettiPieces = confettiPieces.filter((p) => p.alpha > 0 && p.y < canvas.height + 40);

    if (confettiPieces.length > 0) {
      confettiAnimId = requestAnimationFrame(animateConfetti);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiAnimId = null;
    }
  }

  // ==================== ОБРАБОТЧИКИ СОБЫТИЙ ====================

  function bindEvents() {
    // Стартовый экран
    el.splashStartBtn.addEventListener("click", handleSplashStart);
    el.backToSplashBtn.addEventListener("click", showSplashScreen);
    document.addEventListener("fullscreenchange", updateFullscreenButtons);

    // Настройка команд
    el.teamCountMinus.addEventListener("click", () => {
      syncTeamCount((parseInt(el.teamCountInput.value, 10) || 1) - 1);
    });
    el.teamCountPlus.addEventListener("click", () => {
      syncTeamCount((parseInt(el.teamCountInput.value, 10) || 1) + 1);
    });
    el.teamCountInput.addEventListener("change", () => {
      syncTeamCount(el.teamCountInput.value);
    });

    // Настройка таймера
    el.presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const secs = Number(btn.dataset.seconds);
        el.timerSecondsInput.value = secs;
        syncTimerPresetButtons(secs);
      });
    });
    el.timerSecondsInput.addEventListener("input", () => {
      syncTimerPresetButtons(Number(el.timerSecondsInput.value));
    });

    // Кнопки старта
    el.startGameBtn.addEventListener("click", startNewGame);
    el.resumeGameBtn.addEventListener("click", resumeSavedGame);

    // Звук и полный экран
    const handleSoundToggle = () => {
      soundEnabled = !soundEnabled;
      updateSoundUI();
    };
    el.setupSoundBtn.addEventListener("click", handleSoundToggle);
    el.soundToggleBtn.addEventListener("click", handleSoundToggle);
    el.modalSoundBtn.addEventListener("click", handleSoundToggle);

    el.setupFullscreenBtn.addEventListener("click", toggleFullscreen);
    el.fullscreenBtn.addEventListener("click", toggleFullscreen);

    // Верхняя панель поля
    el.openWheelBtn.addEventListener("click", () => openWheelModal(false));
    el.undoBtn.addEventListener("click", undoLastMove);
    el.finishGameBtn.addEventListener("click", showResultsModal);
    el.backToSetupBtn.addEventListener("click", showSetupScreen);

    // Колесо фортуны
    el.spinWheelBtn.addEventListener("click", spinWheel);
    el.confirmWheelWinnerBtn.addEventListener("click", closeWheelModal);
    el.skipWheelBtn.addEventListener("click", closeWheelModal);
    el.closeWheelBtn.addEventListener("click", closeWheelModal);

    // Модалка вопроса
    el.pauseTimerBtn.addEventListener("click", togglePauseTimer);
    el.addTimeBtn.addEventListener("click", () => addExtraTime(15));
    el.revealAnswerBtn.addEventListener("click", revealAnswerManually);
    el.noPointsBtn.addEventListener("click", () => resolveQuestion(null));
    el.cancelQuestionBtn.addEventListener("click", closeQuestionModalUI);

    // Правка счёта
    el.closeScoreEditBtn.addEventListener("click", closeScoreEditModal);
    el.saveScoreEditBtn.addEventListener("click", saveScoreEdit);
    el.scoreDeltaBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = Number(btn.dataset.delta) || 0;
        const current = parseInt(el.scoreEditInput.value, 10) || 0;
        el.scoreEditInput.value = String(current + delta);
      });
    });

    // Итоги
    el.closeResultsBtn.addEventListener("click", () => {
      el.resultsModal.classList.add("hidden");
    });
    el.newGameFromResultsBtn.addEventListener("click", () => {
      el.resultsModal.classList.add("hidden");
      clearSavedGameState();
      showSetupScreen();
    });

    // Редактор
    el.openEditorFromSetupBtn.addEventListener("click", openEditorModal);
    el.openEditorBtn.addEventListener("click", openEditorModal);
    el.closeEditorBtn.addEventListener("click", closeEditorModal);
    el.addCategoryBtn.addEventListener("click", addEditorCategory);
    el.saveEditorBtn.addEventListener("click", saveEditorChanges);
    el.exportJsonBtn.addEventListener("click", exportQuizJson);
    el.importJsonInput.addEventListener("change", (e) => {
      importQuizJson(e.target.files?.[0]);
      e.target.value = "";
    });
    el.resetDefaultQuestionsBtn.addEventListener("click", resetToDefaultQuestions);

    // Клавиатурные шорткаты (удобно для кликера или клавиатуры учителя)
    document.addEventListener("keydown", (e) => {
      if (!activeQuestion) return;
      if (e.code === "Space" && !activeQuestion.revealed) {
        e.preventDefault();
        revealAnswerManually();
      } else if (e.code === "Escape") {
        e.preventDefault();
        closeQuestionModalUI();
      }
    });
  }

  // ==================== ИНИЦИАЛИЗАЦИЯ ====================

  updateSoundUI();
  updateFullscreenButtons();
  bindEvents();
  showSplashScreen();
})();
