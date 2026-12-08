/**
 * Riskier was! - Browser Version (Vanilla JS)
 * Version 2.1 – 08.12.2026
 */

(function () {
  'use strict';

  // ==================== STATE ====================
  const state = {
    currentView: 'start', // 'start' | 'game' | 'editor' | 'end'
    questions: [],
    questionSource: null, // 'default' | 'saved' | 'file'
    teams: [
      { name: 'Team 1', score: 0, pendingScore: 0 },
      { name: 'Team 2', score: 0, pendingScore: 0 },
      { name: 'Team 3', score: 0, pendingScore: 0 },
      { name: 'Team 4', score: 0, pendingScore: 0 }
    ],
    teamCount: 2,
    activeTeamIndex: 0,
    
    // Decay Settings
    enablePointDecay: false,
    pointDecaySeconds: 10,
    decayPaused: false,
    decayStartTime: null,
    decayIntervalId: null,
    decayAnimFrameId: null,
    
    // Active Game State
    activeQuestionList: [],
    questionIndex: -1,
    currentQuestion: null,
    nextPoints: 50,
    baseNextPoints: 50,
    gameFinished: false,
    undoStack: [],
    markedAnswer: null, // markierte, noch nicht aufgedeckte Antwort (Spannungsmodus)
    
    // Zoom
    fontScale: 1.0,
    minFontScale: 0.8,
    maxFontScale: 1.6,
    
    // Editor State
    editorFilterSelected: false,
    editorFilterIssues: false,
    editorSearchQuery: '',
    selectedEditorQuestion: null,
    editorDirty: false,
    editorSnapshot: null
  };

  // ==================== DOM ELEMENTS ====================
  const dom = {
    // Views
    startView: document.getElementById('start-view'),
    gameView: document.getElementById('game-view'),
    editorView: document.getElementById('editor-view'),
    endView: document.getElementById('end-view'),

    // Start View
    teamCountSelect: document.getElementById('team-count-select'),
    teamsInputsContainer: document.getElementById('teams-inputs-container'),
    pointDecayCheckbox: document.getElementById('point-decay-checkbox'),
    pointDecaySeconds: document.getElementById('point-decay-seconds'),
    startGameBtn: document.getElementById('start-game-btn'),
    shuffleQuestionsCheckbox: document.getElementById('shuffle-questions-checkbox'),
    resumeGameBtn: document.getElementById('resume-game-btn'),
    resumeGameInfo: document.getElementById('resume-game-info'),
    questionsStatus: document.getElementById('questions-status'),
    loadQuestionsInput: document.getElementById('load-questions-input'),
    openEditorBtn: document.getElementById('open-editor-btn'),
    restoreDefaultsBtn: document.getElementById('restore-defaults-btn'),
    ageSelection: document.getElementById('age-selection'),
    ageCheckboxes: Array.from(document.querySelectorAll('.age-checkbox')),
    ageCounts: Array.from(document.querySelectorAll('.age-count')),
    questionCountInput: document.getElementById('question-count-input'),
    questionCountAll: document.getElementById('question-count-all'),
    selectionSummary: document.getElementById('selection-summary'),
    useEditorSelectionCheckbox: document.getElementById('use-editor-selection-checkbox'),
    moreOptions: document.getElementById('more-options'),
    categorySelection: document.getElementById('category-selection'),
    categoryOptions: document.getElementById('category-options'),
    categoryAllBtn: document.getElementById('category-all-btn'),
    confirmRevealCheckbox: document.getElementById('confirm-reveal-checkbox'),
    soundCheckbox: document.getElementById('sound-checkbox'),

    // Game View
    gameTeamsContainer: document.getElementById('game-teams-container'),
    nextPointsDisplay: document.getElementById('next-points-display'),
    decayProgressBarContainer: document.getElementById('decay-progress-bar-container'),
    decayProgressBar: document.getElementById('decay-progress-bar'),
    roundPointsDisplay: document.getElementById('round-points-display'),
    remainingCorrectDisplay: document.getElementById('remaining-correct-display'),
    remainingWrongDisplay: document.getElementById('remaining-wrong-display'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    soundBtn: document.getElementById('sound-btn'),
    fullscreenBtn: document.getElementById('fullscreen-btn'),
    questionTextDisplay: document.getElementById('question-text-display'),
    questionProgress: document.getElementById('question-progress'),
    undoBtn: document.getElementById('undo-btn'),
    answersGrid: document.getElementById('answers-grid'),
    infoLineText: document.getElementById('info-line-text'),
    infoRoundPoints: document.getElementById('info-round-points'),
    decayPauseBtn: document.getElementById('decay-pause-btn'),
    passTurnBtn: document.getElementById('pass-turn-btn'),
    nextQuestionBtn: document.getElementById('next-question-btn'),
    backToStartBtn: document.getElementById('back-to-start-btn'),

    // End View
    endWinner: document.getElementById('end-winner'),
    endRanking: document.getElementById('end-ranking'),
    endUndoBtn: document.getElementById('end-undo-btn'),
    endNewGameBtn: document.getElementById('end-new-game-btn'),

    // Editor View
    editorBackBtn: document.getElementById('editor-back-btn'),
    editorDeselectAllBtn: document.getElementById('editor-deselect-all-btn'),
    editorRandom20Btn: document.getElementById('editor-random-20-btn'),
    editorFilterSelected: document.getElementById('editor-filter-selected'),
    editorSaveBtn: document.getElementById('editor-save-btn'),
    editorExportBtn: document.getElementById('editor-export-btn'),
    editorAddQuestionBtn: document.getElementById('editor-add-question-btn'),
    editorSearchInput: document.getElementById('editor-search-input'),
    editorQuestionsList: document.getElementById('editor-questions-list'),
    editorSelectedCount: document.getElementById('editor-selected-count'),
    editQuestionText: document.getElementById('edit-question-text'),
    editQuestionAge: document.getElementById('edit-question-age'),
    editQuestionCategory: document.getElementById('edit-question-category'),
    editQuestionIssues: document.getElementById('edit-question-issues'),
    editorFilterIssues: document.getElementById('editor-filter-issues'),
    editAnswersList: document.getElementById('edit-answers-list'),
    editAddAnswerBtn: document.getElementById('edit-add-answer-btn'),

    // Modal & Toast
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalMessage: document.getElementById('modal-message'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    modalOkBtn: document.getElementById('modal-ok-btn'),
    modalAltBtn: document.getElementById('modal-alt-btn'),
    toast: document.getElementById('toast')
  };

  // ==================== INITIALIZATION ====================
  function init() {
    loadSettings();
    loadQuestionsInitial();
    applySettingsToStartView();
    renderStartTeamInputs();
    setupEventListeners();
    updateFontScale(1.0);
    updateResumeButton();
    registerServiceWorker();
  }

  // Offline-Nutzung und Installation als App (nur über http/https, nicht per Doppelklick)
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service Worker nicht registriert', err));
    });
  }

  const STORAGE_KEY = 'riskierwas_questions';
  const GAME_STORAGE_KEY = 'riskierwas_game';
  const MAX_UNDO = 100;
  const SETTINGS_KEY = 'riskierwas_settings';
  // Alte Liste der bekannten Standardfragen (Fragetexte, bis Version 1.9)
  const KNOWN_DEFAULTS_KEY = 'riskierwas_known_defaults';
  // IDs der Standardfragen, die der gespeicherte eigene Stand schon „kennt“ (ab Version 2.0)
  const KNOWN_DEFAULT_IDS_KEY = 'riskierwas_known_default_ids';

  function rememberKnownDefaults() {
    try {
      const ids = (window.DEFAULT_QUESTIONS || []).map(q => pick(q, 'Id')).filter(Boolean);
      localStorage.setItem(KNOWN_DEFAULT_IDS_KEY, JSON.stringify(ids));
      localStorage.removeItem(KNOWN_DEFAULTS_KEY);
    } catch (e) { /* ignorieren */ }
  }

  // FNV-1a über UTF-16-Codeeinheiten; muss zu tools/fragen_aktualisieren.py passen.
  function fnv1a(str, basis) {
    let h = basis >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
  }

  // Fingerabdruck aus Fragetext und Antworten (ohne Auswahl, Altersstufe, Kategorie)
  function questionHash(q) {
    const parts = [String(q.Text || '').trim()];
    (q.Answers || []).forEach(a => {
      parts.push([String(a.Text || '').trim(), a.Correct === true ? '1' : '0', String(a.Comment || '').trim()].join('\u0002'));
    });
    const s = parts.join('\u0001');
    const hex = n => n.toString(16).padStart(8, '0');
    return hex(fnv1a(s, 0x811C9DC5)) + hex(fnv1a(s, 0x01000193));
  }

  // Gleicht einen im Browser gespeicherten Stand mit den mitgelieferten Standardfragen ab:
  // - Standardfragen, die nie selbst bearbeitet wurden, werden durch ihre neue Fassung ersetzt
  //   (die Häkchen-Auswahl bleibt erhalten).
  // - Unveränderte Fragen, die aus dem Katalog entfernt wurden, verschwinden.
  // - Neue Standardfragen werden ergänzt. Selbst gelöschte kommen nicht zurück.
  // - Selbst bearbeitete Fragen bleiben unverändert.
  function syncDefaultQuestions() {
    const result = { updated: 0, added: 0, removed: 0 };
    const defaults = normalizeQuestions(window.DEFAULT_QUESTIONS || []).filter(d => d.Id);
    if (defaults.length === 0) return result;
    const byId = new Map(defaults.map(d => [d.Id, d]));
    const history = window.DEFAULT_QUESTION_HISTORY || {};
    const histHashes = history.hashes || {};
    const histTexts = history.texts || {};
    const retiredTexts = new Set(history.retired || []);
    const currentHashes = new Map(defaults.map(d => [questionHash(d), d.Id]));

    const before = JSON.stringify(state.questions);
    const unmodifiedSeen = new Set();
    const list = [];
    state.questions.forEach(q => {
      const h = questionHash(q);
      const id = currentHashes.get(h) || histHashes[h];
      // Aus dem Katalog entfernte Standardfrage (unverändert oder am alten Fragetext erkannt)
      if (id === '-' || (!q.Id && !id && retiredTexts.has(String(q.Text || '').trim()))) {
        result.removed++;
        return;
      }
      if (id && byId.has(id)) {
        // Unveränderte Fassung einer Standardfrage. Doppelte (z. B. alte und neue Fassung
        // nebeneinander nach früheren Updates) werden zusammengeführt.
        if (unmodifiedSeen.has(id)) return;
        unmodifiedSeen.add(id);
        const d = byId.get(id);
        if (currentHashes.get(h) === id) {
          list.push({ ...q, Id: id, Category: q.Category || d.Category });
        } else {
          list.push({ ...d, Answers: d.Answers.map(a => ({ ...a })), Selected: q.Selected });
          result.updated++;
        }
      } else {
        if (!q.Id) {
          const tid = histTexts[String(q.Text || '').trim()];
          if (tid && byId.has(tid)) q.Id = tid; // selbst bearbeitete Standardfrage
        }
        list.push(q);
      }
    });

    let known = null;
    try { known = JSON.parse(localStorage.getItem(KNOWN_DEFAULT_IDS_KEY) || 'null'); } catch (e) { known = null; }
    if (!Array.isArray(known)) {
      let legacyTexts = null;
      try { legacyTexts = JSON.parse(localStorage.getItem(KNOWN_DEFAULTS_KEY) || 'null'); } catch (e) { legacyTexts = null; }
      known = Array.isArray(legacyTexts) ? legacyTexts.map(t => histTexts[String(t).trim()]).filter(Boolean) : [];
    }
    const knownSet = new Set(known);
    const present = new Set(list.map(q => q.Id).filter(Boolean));
    defaults.forEach(d => {
      if (!present.has(d.Id) && !knownSet.has(d.Id)) {
        list.push({ ...d, Answers: d.Answers.map(a => ({ ...a })) });
        result.added++;
      }
    });

    state.questions = list;
    if (JSON.stringify(list) !== before) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* ignorieren */ }
    }
    rememberKnownDefaults();
    return result;
  }

  // Fächer (müssen zu CATEGORIES in tools/fragen_aktualisieren.py passen)
  const CATEGORIES = [
    'Geografie',
    'Geschichte & Politik',
    'Natur & Tiere',
    'Wissenschaft & Technik',
    'Sprache & Literatur',
    'Musik, Film & Kunst',
    'Religion',
    'Sport & Spiele'
  ];
  const OTHER_CATEGORY = 'Sonstiges';
  // Frühere Fächernamen
  const RENAMED_CATEGORIES = { 'Religion & Mythen': 'Religion' };

  function normalizeCategory(value) {
    const v = String(value ?? '').trim();
    return CATEGORIES.includes(v) ? v : null;
  }

  function categoryOf(q) {
    return q.Category || OTHER_CATEGORY;
  }

  // Altersstufen: Mindestalter der Spielenden
  const AGE_LEVELS = [10, 13, 16];
  const AGE_LABELS = { 10: 'Unterstufe', 13: 'Mittelstufe', 16: 'Oberstufe' };
  const DEFAULT_AGE = 16;

  function normalizeAge(value) {
    const n = parseInt(value, 10);
    return AGE_LEVELS.includes(n) ? n : null;
  }

  // Altersstufen der mitgelieferten Fragen, nach Fragetext
  function defaultAgeByText() {
    const map = new Map();
    (window.DEFAULT_QUESTIONS || []).forEach(q => {
      const age = normalizeAge(pick(q, 'Age'));
      if (age) map.set(String(pick(q, 'Text') ?? '').trim(), age);
    });
    return map;
  }

  // Kategorien der mitgelieferten Fragen, nach ID und nach Fragetext
  function defaultCategoryLookup() {
    const byId = new Map();
    const byText = new Map();
    (window.DEFAULT_QUESTIONS || []).forEach(q => {
      const cat = normalizeCategory(pick(q, 'Category'));
      if (!cat) return;
      const id = pick(q, 'Id');
      if (id) byId.set(id, cat);
      byText.set(String(pick(q, 'Text') ?? '').trim(), cat);
    });
    return { byId, byText };
  }

  // ==================== EINSTELLUNGEN (Startbildschirm) ====================
  const settings = {
    ages: [10, 13, 16],
    excludedCategories: [],
    questionCount: 20,
    allQuestions: false,
    shuffle: true,
    useEditorSelection: false,
    teamCount: 2,
    teamNames: ['Team 1', 'Team 2', 'Team 3', 'Team 4'],
    enablePointDecay: false,
    pointDecaySeconds: 10,
    confirmReveal: false,
    sound: true
  };

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (saved && typeof saved === 'object') Object.assign(settings, saved);
    } catch (e) { /* ignorieren */ }
    settings.ages = (Array.isArray(settings.ages) ? settings.ages : []).map(normalizeAge).filter(Boolean);
    settings.excludedCategories = Array.isArray(settings.excludedCategories) ? settings.excludedCategories.map(c => RENAMED_CATEGORIES[c] || String(c)) : [];
    settings.teamNames.forEach((n, i) => { if (state.teams[i] && n) state.teams[i].name = n; });
    state.teamCount = Math.min(4, Math.max(2, parseInt(settings.teamCount, 10) || 2));
  }

  function saveSettings() {
    settings.teamCount = state.teamCount;
    settings.teamNames = state.teams.map(t => t.name);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) { /* ignorieren */ }
  }

  function applySettingsToStartView() {
    dom.ageCheckboxes.forEach(cb => { cb.checked = settings.ages.includes(parseInt(cb.value, 10)); });
    dom.questionCountInput.value = settings.questionCount;
    dom.questionCountAll.checked = settings.allQuestions;
    dom.shuffleQuestionsCheckbox.checked = settings.shuffle;
    dom.useEditorSelectionCheckbox.checked = settings.useEditorSelection;
    dom.teamCountSelect.value = String(state.teamCount);
    dom.pointDecayCheckbox.checked = settings.enablePointDecay;
    dom.pointDecaySeconds.value = settings.pointDecaySeconds;
    dom.confirmRevealCheckbox.checked = settings.confirmReveal;
    dom.soundCheckbox.checked = settings.sound;
    if (settings.useEditorSelection) dom.moreOptions.open = true;
    updateSelectionSummary();
  }

  function readStartViewSettings() {
    settings.ages = dom.ageCheckboxes.filter(cb => cb.checked).map(cb => parseInt(cb.value, 10));
    settings.questionCount = Math.max(1, parseInt(dom.questionCountInput.value, 10) || 20);
    settings.allQuestions = dom.questionCountAll.checked;
    settings.shuffle = dom.shuffleQuestionsCheckbox.checked;
    settings.useEditorSelection = dom.useEditorSelectionCheckbox.checked;
    settings.enablePointDecay = dom.pointDecayCheckbox.checked;
    settings.pointDecaySeconds = Math.max(1, parseInt(dom.pointDecaySeconds.value, 10) || 10);
    settings.confirmReveal = dom.confirmRevealCheckbox.checked;
    settings.sound = dom.soundCheckbox.checked;
    saveSettings();
    updateSelectionSummary();
  }

  // Fragen, aus denen gezogen wird (nach Altersstufe oder Editor-Häkchen)
  function getQuestionPool() {
    if (settings.useEditorSelection) {
      return state.questions.filter(q => q.Selected !== false);
    }
    return state.questions.filter(q => settings.ages.includes(q.Age || DEFAULT_AGE) &&
      !settings.excludedCategories.includes(categoryOf(q)));
  }

  // Fächer-Auswahl: Schaltflächen mit Anzahl der Fragen in den gewählten Altersstufen
  function renderCategoryOptions() {
    if (!dom.categoryOptions) return;
    const inAges = state.questions.filter(q => settings.ages.includes(q.Age || DEFAULT_AGE));
    const cats = CATEGORIES.slice();
    if (state.questions.some(q => !q.Category)) cats.push(OTHER_CATEGORY);
    dom.categoryOptions.innerHTML = '';
    cats.forEach(cat => {
      const n = inAges.filter(q => categoryOf(q) === cat).length;
      const label = document.createElement('label');
      label.className = 'category-chip' + (n === 0 ? ' empty' : '');
      label.innerHTML = `<input type="checkbox" ${settings.excludedCategories.includes(cat) ? '' : 'checked'}>
        <span>${escapeHtml(cat)}</span><span class="category-count">${n}</span>`;
      label.querySelector('input').addEventListener('change', (e) => {
        const set = new Set(settings.excludedCategories);
        if (e.target.checked) set.delete(cat); else set.add(cat);
        settings.excludedCategories = Array.from(set);
        saveSettings();
        updateSelectionSummary();
      });
      dom.categoryOptions.appendChild(label);
    });
    const allOn = cats.every(c => !settings.excludedCategories.includes(c));
    dom.categoryAllBtn.textContent = allOn ? 'keine' : 'alle';
  }

  function toggleAllCategories() {
    const cats = CATEGORIES.concat([OTHER_CATEGORY]);
    const allOn = cats.every(c => !settings.excludedCategories.includes(c));
    settings.excludedCategories = allOn ? cats : [];
    saveSettings();
    updateSelectionSummary();
  }

  function buildGameQuestionList() {
    const pool = getQuestionPool();
    const count = settings.allQuestions ? pool.length : Math.min(settings.questionCount, pool.length);
    let list;
    if (count < pool.length) {
      // Zufällige Teilmenge, auf Wunsch in Katalog-Reihenfolge
      list = shuffleArray(pool.slice()).slice(0, count);
      if (!settings.shuffle) list.sort((a, b) => state.questions.indexOf(a) - state.questions.indexOf(b));
    } else {
      list = settings.shuffle ? shuffleArray(pool.slice()) : pool.slice();
    }
    return list;
  }

  function updateSelectionSummary() {
    if (!dom.selectionSummary) return;
    AGE_LEVELS.forEach(age => {
      const n = state.questions.filter(q => (q.Age || DEFAULT_AGE) === age).length;
      const el = dom.ageCounts.find(e => parseInt(e.dataset.age, 10) === age);
      if (el) el.textContent = `${n} ${n === 1 ? 'Frage' : 'Fragen'}`;
    });
    dom.ageSelection.classList.toggle('disabled', settings.useEditorSelection);
    dom.categorySelection.classList.toggle('disabled', settings.useEditorSelection);
    renderCategoryOptions();
    dom.questionCountInput.disabled = settings.allQuestions;

    const pool = getQuestionPool();
    const count = settings.allQuestions ? pool.length : Math.min(settings.questionCount, pool.length);
    let text;
    if (pool.length === 0) {
      text = settings.useEditorSelection
        ? '⚠ Im Frageneditor ist keine Frage angehakt.'
        : '⚠ Bitte mindestens eine Altersstufe und ein Fach auswählen.';
    } else {
      const source = settings.useEditorSelection ? 'im Editor angehakten' : 'passenden';
      text = count < pool.length
        ? `✔ ${count} von ${pool.length} ${source} Fragen werden zufällig ausgewählt.`
        : `✔ Alle ${pool.length} ${source} Fragen werden gespielt.`;
    }
    dom.selectionSummary.textContent = text;
    dom.selectionSummary.classList.toggle('warn', pool.length === 0);
    dom.startGameBtn.disabled = pool.length === 0;
  }

  // Liest einen Wert unabhängig von der Schreibweise des Schlüssels (Text/text).
  function pick(obj, key) {
    if (!obj || typeof obj !== 'object') return undefined;
    if (key in obj) return obj[key];
    const lower = key.toLowerCase();
    const found = Object.keys(obj).find(k => k.toLowerCase() === lower);
    return found !== undefined ? obj[found] : undefined;
  }

  // Bringt Fragen in die einheitliche Form { Text, Selected, Answers: [{ Text, Correct, Comment }] },
  // egal ob die Datei Schlüssel groß (wie die Desktop-App) oder klein schreibt.
  function normalizeQuestions(list) {
    if (!Array.isArray(list)) return [];
    const knownAges = defaultAgeByText();
    const knownCats = defaultCategoryLookup();
    return list.map(q => {
      const answers = pick(q, 'Answers');
      const text = String(pick(q, 'Text') ?? '');
      const id = pick(q, 'Id') ? String(pick(q, 'Id')) : null;
      return {
        Id: id,
        Text: text,
        Selected: pick(q, 'Selected') !== false,
        Age: normalizeAge(pick(q, 'Age')) || knownAges.get(text.trim()) || DEFAULT_AGE,
        Category: normalizeCategory(pick(q, 'Category')) || (id && knownCats.byId.get(id)) || knownCats.byText.get(text.trim()) ||
          normalizeCategory(RENAMED_CATEGORIES[String(pick(q, 'Category') ?? '').trim()]) || null,
        Answers: (Array.isArray(answers) ? answers : []).map(a => ({
          Text: String(pick(a, 'Text') ?? ''),
          Correct: pick(a, 'Correct') === true,
          Comment: pick(a, 'Comment') ?? null
        }))
      };
    });
  }

  function loadDefaultQuestions() {
    // 1. Try window.DEFAULT_QUESTIONS (pre-bundled script)
    if (window.DEFAULT_QUESTIONS && Array.isArray(window.DEFAULT_QUESTIONS) && window.DEFAULT_QUESTIONS.length > 0) {
      state.questions = normalizeQuestions(window.DEFAULT_QUESTIONS);
      state.questionSource = 'default';
      updateQuestionsStatus();
      return;
    }

    // 2. Fallback: fetch questions.json
    fetch('questions.json')
      .then(res => res.json())
      .then(data => {
        state.questions = normalizeQuestions(data);
        state.questionSource = 'default';
        updateQuestionsStatus();
      })
      .catch(err => {
        console.warn('Could not fetch questions.json (may be offline / local file without bundle)', err);
        updateQuestionsStatus();
      });
  }

  function loadQuestionsInitial() {
    // 1. Eigener, im Browser gespeicherter Stand hat Vorrang
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        state.questions = normalizeQuestions(JSON.parse(saved));
        state.questionSource = 'saved';
        const { updated, added, removed } = syncDefaultQuestions();
        updateQuestionsStatus();
        const parts = [];
        if (updated > 0) parts.push(`${updated} Standardfragen aktualisiert`);
        if (added > 0) parts.push(`${added} neue ergänzt`);
        if (removed > 0) parts.push(`${removed} veraltete entfernt`);
        if (parts.length) setTimeout(() => showToast(parts.join(', ') + '.'), 300);
        return;
      } catch (e) {
        console.error('Error loading questions from localStorage', e);
      }
    }

    // 2. Sonst die mitgelieferten Standardfragen
    loadDefaultQuestions();
  }

  function restoreDefaultQuestions() {
    showConfirm('Standardfragen laden',
      'Die mitgelieferten Standardfragen laden? Der im Browser gespeicherte eigene Stand wird dabei gelöscht.',
      () => {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(KNOWN_DEFAULT_IDS_KEY);
        localStorage.removeItem(KNOWN_DEFAULTS_KEY);
        loadDefaultQuestions();
        showToast('Standardfragen geladen.');
      });
  }

  function updateQuestionsStatus() {
    const count = state.questions.length;
    const sourceText = {
      saved: ' (eigener, im Browser gespeicherter Stand)',
      default: ' (Standardfragen)',
      file: ' (aus Datei, im Editor speichern, um sie zu behalten)'
    }[state.questionSource] || '';
    if (dom.restoreDefaultsBtn) {
      dom.restoreDefaultsBtn.disabled = state.questionSource === 'default';
    }
    if (count > 0) {
      dom.questionsStatus.textContent = `✔ ${count} Fragen geladen${sourceText}`;
      dom.questionsStatus.style.color = '#22C55E';
      dom.openEditorBtn.disabled = false;
    } else {
      dom.questionsStatus.textContent = '⚠ Keine Fragen geladen';
      dom.questionsStatus.style.color = '#F87171';
      dom.startGameBtn.disabled = true;
      dom.openEditorBtn.disabled = true;
    }
    updateSelectionSummary();
  }

  // ==================== NAVIGATION ====================
  function switchView(viewName) {
    state.currentView = viewName;
    dom.startView.classList.toggle('active', viewName === 'start');
    dom.gameView.classList.toggle('active', viewName === 'game');
    dom.editorView.classList.toggle('active', viewName === 'editor');
    dom.endView.classList.toggle('active', viewName === 'end');

    if (viewName === 'editor') {
      renderEditor();
    }
    if (viewName === 'start') {
      updateResumeButton();
      updateSelectionSummary();
    }
  }

  // ==================== START VIEW LOGIC ====================
  function renderStartTeamInputs() {
    dom.teamsInputsContainer.innerHTML = '';
    const count = state.teamCount;
    for (let i = 0; i < count; i++) {
      const row = document.createElement('div');
      row.className = 'team-input-row';
      row.innerHTML = `
        <span class="team-label">Name:</span>
        <input type="text" class="team-name-input" data-index="${i}" value="${escapeHtml(state.teams[i].name)}">
      `;
      const input = row.querySelector('input');
      input.addEventListener('input', (e) => {
        state.teams[i].name = e.target.value || `Team ${i + 1}`;
        saveSettings();
      });
      dom.teamsInputsContainer.appendChild(row);
    }
  }

  function startGame() {
    const saved = loadSavedGame();
    if (saved && !saved.gameFinished) {
      showConfirm('Neues Spiel starten',
        'Es gibt ein laufendes Spiel, das noch nicht beendet ist. Wenn du ein neues Spiel startest, wird es verworfen.',
        startNewGame);
      return;
    }
    startNewGame();
  }

  function startNewGame() {
    // Collect team count & names
    readStartViewSettings();
    state.teamCount = parseInt(dom.teamCountSelect.value, 10);
    state.enablePointDecay = settings.enablePointDecay;
    state.pointDecaySeconds = settings.pointDecaySeconds;
    state.decayPaused = false;

    // Rebuild active teams
    const activeTeams = [];
    for (let i = 0; i < state.teamCount; i++) {
      const nameInput = dom.teamsInputsContainer.querySelectorAll('.team-name-input')[i];
      const name = nameInput && nameInput.value.trim() ? nameInput.value.trim() : `Team ${i + 1}`;
      state.teams[i].name = name;
      activeTeams.push({
        name: name,
        score: 0,
        pendingScore: 0
      });
    }
    state.activeTeams = activeTeams;
    state.activeTeamIndex = 0;

    const list = buildGameQuestionList();
    if (list.length === 0) {
      showModal('Keine Fragen', 'Für die aktuelle Auswahl gibt es keine Fragen. Bitte eine Altersstufe auswählen.');
      return;
    }
    saveSettings();
    state.activeQuestionList = list;
    state.questionIndex = -1;
    state.gameFinished = false;
    state.undoStack = [];

    switchView('game');
    nextQuestion();
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ==================== SPIELSTAND: RÜCKGÄNGIG & SPEICHERN ====================
  // Alles, was sich während eines Spiels ändert (ohne die Fragenliste selbst).
  function captureGameState() {
    return JSON.stringify({
      activeTeams: state.activeTeams,
      activeTeamIndex: state.activeTeamIndex,
      questionIndex: state.questionIndex,
      currentQuestion: state.currentQuestion,
      nextPoints: state.nextPoints,
      baseNextPoints: state.baseNextPoints,
      gameFinished: state.gameFinished
    });
  }

  function applyGameState(json) {
    const g = JSON.parse(json);
    state.activeTeams = g.activeTeams;
    state.activeTeamIndex = g.activeTeamIndex;
    state.questionIndex = g.questionIndex;
    state.currentQuestion = g.currentQuestion;
    state.nextPoints = g.nextPoints;
    state.baseNextPoints = g.baseNextPoints;
    state.gameFinished = g.gameFinished;
  }

  function pushUndo() {
    state.undoStack.push(captureGameState());
    if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
  }

  function undo() {
    if (state.undoStack.length === 0) {
      showToast('Nichts mehr rückgängig zu machen.');
      return;
    }
    stopDecayTimer();
    state.markedAnswer = null;
    applyGameState(state.undoStack.pop());
    if (state.currentView !== 'game') switchView('game');
    if (!isQuestionFinished()) startDecayTimer();
    renderGameUI();
    persistGame();
    showToast('Rückgängig gemacht.');
  }

  function persistGame() {
    try {
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify({
        savedAt: new Date().toISOString(),
        activeQuestionList: state.activeQuestionList,
        enablePointDecay: state.enablePointDecay,
        pointDecaySeconds: state.pointDecaySeconds,
        game: JSON.parse(captureGameState())
      }));
    } catch (e) {
      console.warn('Spielstand konnte nicht gespeichert werden', e);
    }
  }

  function loadSavedGame() {
    try {
      const raw = localStorage.getItem(GAME_STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.game || !Array.isArray(data.activeQuestionList) || !Array.isArray(data.game.activeTeams)) return null;
      return { ...data, gameFinished: data.game.gameFinished === true };
    } catch (e) {
      return null;
    }
  }

  function updateResumeButton() {
    const saved = loadSavedGame();
    const show = !!saved && !saved.gameFinished;
    dom.resumeGameBtn.classList.toggle('hidden', !show);
    dom.resumeGameInfo.classList.toggle('hidden', !show);
    if (!show) return;
    const g = saved.game;
    const scores = g.activeTeams.map(t => `${t.name} ${t.score + (t.pendingScore || 0)}`).join(' : ');
    const when = new Date(saved.savedAt);
    const whenText = isNaN(when) ? '' : `, gespeichert ${when.toLocaleDateString('de-DE')} ${when.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
    dom.resumeGameInfo.textContent = `Laufendes Spiel: Frage ${g.questionIndex + 1} von ${saved.activeQuestionList.length} – ${scores}${whenText}`;
  }

  function resumeGame() {
    const saved = loadSavedGame();
    if (!saved || saved.gameFinished) return;
    state.activeQuestionList = saved.activeQuestionList;
    state.enablePointDecay = saved.enablePointDecay === true;
    state.pointDecaySeconds = saved.pointDecaySeconds || 10;
    state.decayPaused = false;
    state.undoStack = [];
    applyGameState(JSON.stringify(saved.game));
    switchView('game');
    if (!isQuestionFinished()) startDecayTimer();
    renderGameUI();
  }

  function leaveGame() {
    showConfirm('Zum Startbildschirm',
      'Das Spiel wird unterbrochen. Der Spielstand bleibt gespeichert und kann auf dem Startbildschirm mit „Spiel fortsetzen“ weitergespielt werden.',
      () => {
        stopDecayTimer();
        persistGame();
        switchView('start');
      });
  }

  // ==================== SPIELENDE ====================
  function finishGame() {
    stopDecayTimer();
    bankCurrentTeamScore();
    state.gameFinished = true;
    state.markedAnswer = null;
    persistGame();
    playSound('finish');
    renderEndView();
    switchView('end');
  }

  function renderEndView() {
    const ranked = state.activeTeams
      .map((t, i) => ({ name: t.name, score: t.score, order: i }))
      .sort((a, b) => b.score - a.score || a.order - b.order);
    const best = ranked.length ? ranked[0].score : 0;
    const winners = ranked.filter(t => t.score === best);

    if (winners.length === 1) {
      dom.endWinner.textContent = `🏆 ${winners[0].name} gewinnt!`;
    } else {
      dom.endWinner.textContent = `🤝 Unentschieden: ${winners.map(w => w.name).join(' & ')}`;
    }

    dom.endRanking.innerHTML = '';
    let place = 0;
    ranked.forEach((t, i) => {
      if (i === 0 || t.score !== ranked[i - 1].score) place = i + 1;
      const li = document.createElement('li');
      if (t.score === best) li.className = 'winner';
      li.innerHTML = `
        <span class="rank-place">${place}.</span>
        <span class="rank-name">${escapeHtml(t.name)}</span>
        <span class="rank-score">${t.score}</span>
      `;
      dom.endRanking.appendChild(li);
    });
    dom.endUndoBtn.disabled = state.undoStack.length === 0;
  }

  // ==================== GAME VIEW LOGIC ====================
  function renderGameUI() {
    renderGameTeams();
    renderQuestionAndAnswers();
    renderGameInfoLine();

    dom.nextPointsDisplay.textContent = state.nextPoints;
    const currentTeam = state.activeTeams[state.activeTeamIndex];
    dom.roundPointsDisplay.textContent = currentTeam ? currentTeam.pendingScore : 0;
    dom.infoRoundPoints.textContent = currentTeam ? currentTeam.pendingScore : 0;

    // Counters
    if (state.currentQuestion && state.currentQuestion.Answers) {
      const remainingCorrect = state.currentQuestion.Answers.filter(a => a.Correct && !a.Revealed).length;
      const remainingWrong = state.currentQuestion.Answers.filter(a => !a.Correct && !a.Revealed).length;
      dom.remainingCorrectDisplay.textContent = remainingCorrect;
      dom.remainingWrongDisplay.textContent = remainingWrong;
    } else {
      dom.remainingCorrectDisplay.textContent = '0';
      dom.remainingWrongDisplay.textContent = '0';
    }

    // Decay elements
    dom.decayProgressBarContainer.style.display = state.enablePointDecay ? 'block' : 'none';
    dom.decayPauseBtn.style.display = state.enablePointDecay ? 'inline-flex' : 'none';
    dom.decayPauseBtn.textContent = state.decayPaused ? 'Fortsetzen' : 'Pause';

    // Weitergeben nur, solange die Frage noch nicht fertig aufgedeckt ist
    dom.passTurnBtn.disabled = isQuestionFinished();

    // Fortschritt & Spielende
    const total = state.activeQuestionList.length;
    dom.questionProgress.textContent = total ? `Frage ${state.questionIndex + 1} von ${total}` : '';
    const isLast = state.questionIndex >= total - 1;
    dom.nextQuestionBtn.textContent = isLast ? 'Spiel beenden 🏁' : 'Nächste Frage';
    dom.undoBtn.disabled = state.undoStack.length === 0;
    updateSoundButton();
  }

  function renderGameTeams() {
    dom.gameTeamsContainer.innerHTML = '';
    state.activeTeams.forEach((team, idx) => {
      const isActive = (idx === state.activeTeamIndex);
      const card = document.createElement('div');
      card.className = `team-card ${isActive ? 'active' : ''}`;
      card.innerHTML = `
        <div class="team-card-name">${escapeHtml(team.name)}</div>
        <div class="team-card-score-row">
          <button class="score-adjust-btn" data-delta="-50" title="50 Punkte abziehen (mit Umschalt: 10)">−</button>
          <div class="team-card-score">${team.score}</div>
          <button class="score-adjust-btn" data-delta="50" title="50 Punkte gutschreiben (mit Umschalt: 10)">+</button>
        </div>
      `;
      card.querySelectorAll('.score-adjust-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const sign = parseInt(btn.dataset.delta, 10) < 0 ? -1 : 1;
          adjustScore(idx, sign * (e.shiftKey ? 10 : 50));
          btn.blur();
        });
      });
      dom.gameTeamsContainer.appendChild(card);
    });
  }

  function renderQuestionAndAnswers() {
    if (!state.currentQuestion) {
      dom.questionTextDisplay.textContent = 'Keine Fragen verfügbar.';
      dom.answersGrid.innerHTML = '';
      return;
    }

    dom.questionTextDisplay.textContent = state.currentQuestion.Text || '';
    dom.answersGrid.innerHTML = '';

    const answers = state.currentQuestion.Answers || [];
    answers.forEach((ans, idx) => {
      const btn = document.createElement('button');
      btn.className = `answer-btn ${ans.Revealed ? 'revealed ' + (ans.Correct ? 'correct' : 'wrong') : ''}`;
      
      const symbol = ans.Correct ? '✔' : '✖';
      const text = ans.Correct ? 'Richtig' : 'Falsch';
      const comment = ans.Comment ? `<div class="answer-comment">${escapeHtml(ans.Comment)}</div>` : '';

      btn.innerHTML = `
        <div class="answer-main-text">${escapeHtml(ans.Text || '')}</div>
        <div class="answer-status-tag">
          <span>${symbol}</span>
          <span>${text}</span>
        </div>
        ${comment}
      `;

      if (state.markedAnswer === idx && !ans.Revealed) btn.classList.add('marked');
      btn.addEventListener('click', () => answerClicked(idx));
      dom.answersGrid.appendChild(btn);
    });
  }

  function renderGameInfoLine() {
    if (!state.currentQuestion || !state.currentQuestion.Answers) {
      dom.infoLineText.textContent = '';
      return;
    }
    const answers = state.currentQuestion.Answers;
    const correctTotal = answers.filter(a => a.Correct).length;
    const revealedCorrect = answers.filter(a => a.Correct && a.Revealed).length;
    const revealedWrong = answers.filter(a => !a.Correct && a.Revealed).length;
    const currentTeam = state.activeTeams[state.activeTeamIndex];
    const roundScore = currentTeam ? currentTeam.pendingScore : 0;

    dom.infoLineText.textContent = `Richtig ${revealedCorrect}/${correctTotal} | Falsch ${revealedWrong} | Runde: ${roundScore} | Aktuelle Antwort wert: ${state.nextPoints}`;
  }

  // Punkte von Hand korrigieren (z. B. Sonderregeln oder Fehler); rückgängig machbar
  function adjustScore(teamIndex, delta) {
    const team = state.activeTeams[teamIndex];
    if (!team) return;
    pushUndo();
    team.score += delta;
    renderGameUI();
    persistGame();
    showToast(`${team.name}: ${delta > 0 ? '+' : '−'}${Math.abs(delta)} Punkte`);
  }

  // Spannungsmodus: erster Klick markiert, zweiter Klick (oder Enter) deckt auf
  function answerClicked(index) {
    const answer = state.currentQuestion && state.currentQuestion.Answers && state.currentQuestion.Answers[index];
    if (!answer || answer.Revealed) return;
    if (settings.confirmReveal && state.markedAnswer !== index) {
      state.markedAnswer = index;
      playSound('mark');
      renderQuestionAndAnswers();
      return;
    }
    revealAnswer(index);
  }

  function unmarkAnswer() {
    if (state.markedAnswer === null) return false;
    state.markedAnswer = null;
    renderQuestionAndAnswers();
    return true;
  }

  function revealAnswer(index) {
    if (!state.currentQuestion || !state.currentQuestion.Answers) return;
    const answer = state.currentQuestion.Answers[index];
    if (!answer || answer.Revealed) return;

    pushUndo();
    stopDecayTimer();

    state.markedAnswer = null;
    answer.Revealed = true;
    playSound(answer.Correct ? 'correct' : 'wrong');
    const currentTeam = state.activeTeams[state.activeTeamIndex];

    if (answer.Correct) {
      if (currentTeam) {
        currentTeam.pendingScore += state.nextPoints;
      }
      state.baseNextPoints += 50;
      state.nextPoints = state.baseNextPoints;
    } else {
      // Falsch: Rundenpunkte verfallen, Zugwechsel
      if (currentTeam) {
        currentTeam.pendingScore = 0;
      }
      state.nextPoints = state.baseNextPoints;
      passTurn();
    }

    autoRevealIfDone();

    // Ist die Frage fertig aufgedeckt, läuft kein Punkteverfall mehr.
    if (isQuestionFinished()) {
      stopDecayTimer();
    } else {
      startDecayTimer();
    }
    renderGameUI();
    persistGame();
  }

  function isQuestionFinished() {
    const q = state.currentQuestion;
    if (!q || !q.Answers) return true;
    return q.Answers.every(a => a.Revealed);
  }

  function autoRevealIfDone() {
    if (!state.currentQuestion || !state.currentQuestion.Answers) return;
    const answers = state.currentQuestion.Answers;
    const noCorrectLeft = answers.every(a => !a.Correct || a.Revealed);
    const noWrongLeft = answers.every(a => a.Correct || a.Revealed);

    if (noCorrectLeft || noWrongLeft) {
      answers.forEach(a => a.Revealed = true);
    }
  }

  // Vom Spieler ausgelöste Aktionen (mit Rückgängig-Schritt und Speichern)
  function passTurnAction() {
    if (state.currentView !== 'game' || isQuestionFinished()) return;
    pushUndo();
    passTurn();
    persistGame();
  }

  function nextQuestionAction() {
    if (state.currentView !== 'game') return;
    pushUndo();
    nextQuestion();
  }

  function passTurn() {
    if (!state.currentQuestion) return;
    stopDecayTimer();
    bankCurrentTeamScore();
    state.markedAnswer = null;

    if (state.activeTeams.length > 0) {
      state.activeTeamIndex = (state.activeTeamIndex + 1) % state.activeTeams.length;
    }
    state.nextPoints = state.baseNextPoints;

    startDecayTimer();
    renderGameUI();
  }

  function nextQuestion() {
    stopDecayTimer();
    bankCurrentTeamScore();

    if (state.activeQuestionList.length === 0) {
      state.currentQuestion = null;
      renderGameUI();
      return;
    }

    if (state.questionIndex + 1 >= state.activeQuestionList.length) {
      finishGame();
      return;
    }
    state.questionIndex += 1;
    const sourceQ = state.activeQuestionList[state.questionIndex];
    
    // Deep clone question so in-game reveals don't alter master list permanently
    state.currentQuestion = {
      Text: sourceQ.Text,
      Selected: sourceQ.Selected,
      Answers: (sourceQ.Answers || []).map(a => ({
        Text: a.Text,
        Correct: a.Correct,
        Comment: a.Comment,
        Revealed: false
      }))
    };

    // Shuffle answers (Fisher-Yates)
    for (let i = state.currentQuestion.Answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = state.currentQuestion.Answers[i];
      state.currentQuestion.Answers[i] = state.currentQuestion.Answers[j];
      state.currentQuestion.Answers[j] = temp;
    }

    state.baseNextPoints = 50;
    state.nextPoints = 50;
    state.markedAnswer = null;

    startDecayTimer();
    renderGameUI();
    persistGame();
  }

  function bankCurrentTeamScore() {
    const currentTeam = state.activeTeams[state.activeTeamIndex];
    if (currentTeam && currentTeam.pendingScore > 0) {
      currentTeam.score += currentTeam.pendingScore;
      currentTeam.pendingScore = 0;
    }
  }

  // ==================== DECAY TIMER ====================
  function startDecayTimer() {
    if (!state.enablePointDecay || state.decayPaused) return;

    stopDecayTimer();
    state.decayStartTime = Date.now();
    dom.decayProgressBar.style.width = '100%';

    const intervalMs = state.pointDecaySeconds * 1000;

    state.decayIntervalId = setInterval(() => {
      state.nextPoints = Math.max(1, Math.ceil(state.nextPoints * 0.9));
      state.decayStartTime = Date.now();
      renderGameUI();
    }, intervalMs);

    function updateProgress() {
      if (!state.decayStartTime || state.decayPaused) return;
      const elapsed = Date.now() - state.decayStartTime;
      const remainingPct = Math.max(0, 100 - (elapsed / intervalMs) * 100);
      dom.decayProgressBar.style.width = `${remainingPct}%`;
      state.decayAnimFrameId = requestAnimationFrame(updateProgress);
    }
    state.decayAnimFrameId = requestAnimationFrame(updateProgress);
  }

  function stopDecayTimer() {
    if (state.decayIntervalId) {
      clearInterval(state.decayIntervalId);
      state.decayIntervalId = null;
    }
    if (state.decayAnimFrameId) {
      cancelAnimationFrame(state.decayAnimFrameId);
      state.decayAnimFrameId = null;
    }
    dom.decayProgressBar.style.width = '0%';
  }

  function toggleDecayPause() {
    if (state.decayPaused) {
      state.decayPaused = false;
      startDecayTimer();
    } else {
      state.decayPaused = true;
      stopDecayTimer();
    }
    renderGameUI();
  }

  // ==================== TÖNE ====================
  // Kurze, im Browser erzeugte Töne (keine Audiodateien nötig)
  let audioCtx = null;

  function playSound(kind) {
    if (!settings.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime;
      const tone = (freq, start, dur, type = 'sine', vol = 0.18, freqEnd = null) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0 + start);
        if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + start + dur);
        gain.gain.setValueAtTime(0.0001, t0 + start);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t0 + start);
        osc.stop(t0 + start + dur + 0.05);
      };
      if (kind === 'correct') {
        tone(660, 0, 0.15, 'triangle');
        tone(880, 0.12, 0.3, 'triangle');
      } else if (kind === 'wrong') {
        tone(220, 0, 0.45, 'sawtooth', 0.12, 110);
      } else if (kind === 'mark') {
        tone(520, 0, 0.08, 'sine', 0.08);
      } else if (kind === 'finish') {
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, i === 3 ? 0.6 : 0.18, 'triangle'));
      }
    } catch (e) { /* Ton ist nicht wichtig */ }
  }

  function toggleSound() {
    settings.sound = !settings.sound;
    dom.soundCheckbox.checked = settings.sound;
    saveSettings();
    updateSoundButton();
    showToast(settings.sound ? 'Töne an' : 'Töne aus');
  }

  function updateSoundButton() {
    dom.soundBtn.textContent = settings.sound ? '🔊' : '🔇';
    dom.soundBtn.title = settings.sound ? 'Töne ausschalten (M)' : 'Töne einschalten (M)';
  }

  // ==================== ZOOM ====================
  function updateFontScale(scale) {
    state.fontScale = Math.min(state.maxFontScale, Math.max(state.minFontScale, Math.round(scale * 10) / 10));
    document.documentElement.style.setProperty('--font-scale', state.fontScale);
    dom.zoomOutBtn.disabled = state.fontScale <= state.minFontScale;
    dom.zoomInBtn.disabled = state.fontScale >= state.maxFontScale;
  }

  // ==================== EDITOR LOGIC ====================
  function renderEditor() {
    renderEditorQuestionList();
    renderEditorDetail();
  }

  // Hinweise auf Probleme einer Frage (für den Editor)
  function questionIssues(q) {
    const issues = [];
    const answers = q.Answers || [];
    const texts = answers.map(a => String(a.Text || '').trim());
    if (!String(q.Text || '').trim()) issues.push('Fragetext fehlt');
    if (answers.length !== 16) issues.push(`${answers.length} statt 16 Antworten`);
    if (texts.some(t => !t)) issues.push('leere Antwort');
    const lower = texts.filter(Boolean).map(t => t.toLowerCase());
    const dups = Array.from(new Set(lower.filter((t, i) => lower.indexOf(t) !== i)));
    if (dups.length) issues.push(`doppelte Antwort: ${dups.join(', ')}`);
    if (answers.length && !answers.some(a => a.Correct)) issues.push('keine richtige Antwort');
    if (answers.length && answers.every(a => a.Correct)) issues.push('keine falsche Antwort');
    const sameText = state.questions.filter(o => String(o.Text || '').trim().toLowerCase() === String(q.Text || '').trim().toLowerCase());
    if (sameText.length > 1) issues.push('Frage kommt mehrfach vor');
    return issues;
  }

  function renderQuestionIssues() {
    const q = state.selectedEditorQuestion;
    const issues = q ? questionIssues(q) : [];
    dom.editQuestionIssues.classList.toggle('hidden', issues.length === 0);
    dom.editQuestionIssues.textContent = issues.length ? '⚠ ' + issues.join(' · ') : '';
  }

  function getVisibleEditorQuestions() {
    const query = state.editorSearchQuery.toLowerCase().trim();
    let visible = state.questions;
    if (state.editorFilterSelected) {
      visible = visible.filter(q => q.Selected !== false);
    }
    if (state.editorFilterIssues) {
      visible = visible.filter(q => questionIssues(q).length > 0);
    }
    if (query) {
      visible = visible.filter(q => (q.Text || '').toLowerCase().includes(query));
    }
    return visible;
  }

  // Wer im Editor Häkchen setzt, will vermutlich genau diese Fragen spielen.
  function markSelectionChanged() {
    markEditorDirty();
    if (!settings.useEditorSelection) {
      settings.useEditorSelection = true;
      dom.useEditorSelectionCheckbox.checked = true;
      dom.moreOptions.open = true;
      saveSettings();
      updateSelectionSummary();
      showToast('Im Spiel werden jetzt die angehakten Fragen verwendet.');
    }
  }

  function markEditorDirty() {
    state.editorDirty = true;
    updateEditorDirtyUI();
  }

  function updateEditorDirtyUI() {
    dom.editorSaveBtn.classList.toggle('unsaved', state.editorDirty);
    dom.editorSaveBtn.textContent = state.editorDirty ? 'Speichern •' : 'Speichern';
    dom.editorSaveBtn.title = state.editorDirty ? 'Es gibt ungespeicherte Änderungen (Strg+S)' : 'Alles gespeichert (Strg+S)';
  }

  function openEditor() {
    state.editorSnapshot = JSON.stringify(state.questions);
    state.editorDirty = false;
    updateEditorDirtyUI();
    state.selectedEditorQuestion = state.questions[0] || null;
    switchView('editor');
  }

  function leaveEditor() {
    if (!state.editorDirty) {
      switchView('start');
      return;
    }
    showDialog({
      title: 'Ungespeicherte Änderungen',
      message: 'Du hast Fragen oder die Auswahl geändert, aber noch nicht gespeichert. Ohne Speichern gehen die Änderungen beim Schließen des Browsers verloren.',
      okText: 'Speichern',
      altText: 'Verwerfen',
      cancelText: 'Im Editor bleiben',
      onOk: () => {
        if (saveQuestionsToStorage()) switchView('start');
      },
      onAlt: () => {
        state.questions = normalizeQuestions(JSON.parse(state.editorSnapshot));
        state.selectedEditorQuestion = null;
        state.editorDirty = false;
        updateEditorDirtyUI();
        updateQuestionsStatus();
        switchView('start');
        showToast('Änderungen verworfen.');
      }
    });
  }

  function renderEditorQuestionList() {
    dom.editorQuestionsList.innerHTML = '';
    const selectedCount = state.questions.filter(q => q.Selected !== false).length;
    const issueCount = state.questions.filter(q => questionIssues(q).length > 0).length;
    dom.editorSelectedCount.textContent = `– ${selectedCount} von ${state.questions.length} ausgewählt` +
      (issueCount ? ` · ⚠ ${issueCount} mit Hinweisen` : '');

    const visibleQuestions = getVisibleEditorQuestions();

    visibleQuestions.forEach((q) => {
      const isSelected = (state.selectedEditorQuestion === q);
      const issues = questionIssues(q);

      const item = document.createElement('div');
      item.className = `question-list-item ${isSelected ? 'selected-item' : ''}`;
      item.innerHTML = `
        <input type="checkbox" class="q-select-checkbox" ${q.Selected !== false ? 'checked' : ''} title="Im Spiel verwenden">
        <button class="btn btn-secondary q-order-btn q-up-btn" title="Nach oben">↑</button>
        <button class="btn btn-secondary q-order-btn q-down-btn" title="Nach unten">↓</button>
        <span class="q-text-preview">${escapeHtml(q.Text || 'Ohne Titel')}</span>
        ${issues.length ? `<span class="issue-badge" title="${escapeHtml(issues.join(' · '))}">⚠</span>` : ''}
        <span class="age-badge" title="Altersstufe">ab ${q.Age || DEFAULT_AGE}</span>
        <button class="btn btn-secondary q-delete-btn" title="Löschen">✕</button>
      `;

      // Select row
      item.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
        state.selectedEditorQuestion = q;
        renderEditor();
      });

      // Checkbox
      item.querySelector('.q-select-checkbox').addEventListener('change', (e) => {
        q.Selected = e.target.checked;
        markSelectionChanged();
        renderEditorQuestionList();
      });

      // Move Up
      item.querySelector('.q-up-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        moveQuestion(q, -1);
      });

      // Move Down
      item.querySelector('.q-down-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        moveQuestion(q, 1);
      });

      // Delete
      item.querySelector('.q-delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        showConfirm('Löschen bestätigen', 'Diese Frage wirklich löschen?', () => {
          const idx = state.questions.indexOf(q);
          if (idx < 0) return;
          state.questions.splice(idx, 1);
          markEditorDirty();
          if (state.selectedEditorQuestion === q) {
            state.selectedEditorQuestion = state.questions[Math.min(idx, state.questions.length - 1)] || null;
          }
          renderEditor();
          updateQuestionsStatus();
        });
      });

      dom.editorQuestionsList.appendChild(item);
    });
  }

  // Tauscht die Frage mit ihrem sichtbaren Nachbarn (berücksichtigt Filter und Suche).
  function moveQuestion(q, delta) {
    const visible = getVisibleEditorQuestions();
    const visIndex = visible.indexOf(q);
    const neighbour = visible[visIndex + delta];
    if (visIndex < 0 || !neighbour) return;
    const i = state.questions.indexOf(q);
    const j = state.questions.indexOf(neighbour);
    state.questions[i] = neighbour;
    state.questions[j] = q;
    markEditorDirty();
    renderEditorQuestionList();
  }

  function renderEditorDetail() {
    const q = state.selectedEditorQuestion;
    if (!q) {
      dom.editQuestionText.value = '';
      dom.editQuestionText.disabled = true;
      dom.editQuestionAge.disabled = true;
      dom.editQuestionCategory.disabled = true;
      renderQuestionIssues();
      dom.editAnswersList.innerHTML = '<p class="hint-text">Wähle links eine Frage aus oder erstelle eine neue.</p>';
      dom.editAddAnswerBtn.disabled = true;
      return;
    }

    dom.editQuestionText.disabled = false;
    dom.editQuestionAge.disabled = false;
    dom.editQuestionAge.value = String(q.Age || DEFAULT_AGE);
    dom.editQuestionCategory.disabled = false;
    dom.editQuestionCategory.value = q.Category || '';
    renderQuestionIssues();
    dom.editAddAnswerBtn.disabled = (q.Answers && q.Answers.length >= 16);
    dom.editQuestionText.value = q.Text || '';

    // Answers
    dom.editAnswersList.innerHTML = '';
    if (!q.Answers) q.Answers = [];

    q.Answers.forEach((ans, idx) => {
      const row = document.createElement('div');
      row.className = 'edit-answer-row';
      row.innerHTML = `
        <div class="edit-answer-inputs">
          <input type="text" class="custom-input ans-text-input" placeholder="Antworttext" value="${escapeHtml(ans.Text || '')}">
          <input type="text" class="custom-input ans-comment-input" placeholder="Kommentar (optional)" value="${escapeHtml(ans.Comment || '')}">
        </div>
        <label class="checkbox-label">
          <input type="checkbox" class="ans-correct-checkbox" ${ans.Correct ? 'checked' : ''}>
          <span>richtig</span>
        </label>
        <button class="btn btn-secondary q-delete-btn ans-delete-btn" title="Antwort löschen">✕</button>
      `;

      // Handlers
      row.querySelector('.ans-text-input').addEventListener('input', (e) => {
        ans.Text = e.target.value;
        markEditorDirty();
        refreshIssuesSoon();
      });
      row.querySelector('.ans-comment-input').addEventListener('input', (e) => {
        ans.Comment = e.target.value || null;
        markEditorDirty();
      });
      row.querySelector('.ans-correct-checkbox').addEventListener('change', (e) => {
        ans.Correct = e.target.checked;
        markEditorDirty();
        refreshIssuesSoon();
      });
      row.querySelector('.ans-delete-btn').addEventListener('click', () => {
        q.Answers.splice(idx, 1);
        markEditorDirty();
        renderEditor();
      });

      dom.editAnswersList.appendChild(row);
    });
  }

  // Hinweise nach Eingaben verzögert aktualisieren (Liste neu zeichnen kostet Zeit)
  let issuesTimer = null;
  function refreshIssuesSoon() {
    renderQuestionIssues();
    clearTimeout(issuesTimer);
    issuesTimer = setTimeout(() => {
      const scroll = dom.editorQuestionsList.scrollTop;
      renderEditorQuestionList();
      dom.editorQuestionsList.scrollTop = scroll;
    }, 600);
  }

  function addQuestion() {
    const newQ = {
      Id: null,
      Text: 'Neue Frage',
      Selected: true,
      Age: DEFAULT_AGE,
      Category: null,
      Answers: [
        { Text: 'Antwort 1', Correct: true, Comment: null },
        { Text: 'Antwort 2', Correct: false, Comment: null }
      ]
    };
    state.questions.unshift(newQ);
    state.selectedEditorQuestion = newQ;
    markEditorDirty();
    renderEditor();
  }

  function addAnswerToSelected() {
    if (!state.selectedEditorQuestion) return;
    if (!state.selectedEditorQuestion.Answers) state.selectedEditorQuestion.Answers = [];
    if (state.selectedEditorQuestion.Answers.length >= 16) return;

    state.selectedEditorQuestion.Answers.push({
      Text: 'Neue Antwort',
      Correct: false,
      Comment: null
    });
    markEditorDirty();
    renderEditor();
  }

  function saveQuestionsToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.questions));
      rememberKnownDefaults();
      state.questionSource = 'saved';
      state.editorSnapshot = JSON.stringify(state.questions);
      state.editorDirty = false;
      updateEditorDirtyUI();
      showToast('Fragen erfolgreich im Browser gespeichert!');
      updateQuestionsStatus();
      return true;
    } catch (e) {
      showModal('Fehler', 'Fehler beim Speichern im Browser: ' + e.message);
      return false;
    }
  }

  function exportQuestionsToJson() {
    const jsonStr = JSON.stringify(state.questions, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'questions.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Datei heruntergeladen: questions.json');
  }

  function selectRandom20() {
    if (state.questions.length === 0) return;
    state.questions.forEach(q => q.Selected = false);

    const take = Math.min(20, state.questions.length);
    const indices = Array.from({ length: state.questions.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (let k = 0; k < take; k++) {
      state.questions[indices[k]].Selected = true;
    }
    markSelectionChanged();
    renderEditorQuestionList();
    showToast('20 zufällige Fragen ausgewählt.');
  }

  function deselectAll() {
    state.questions.forEach(q => q.Selected = false);
    markSelectionChanged();
    renderEditorQuestionList();
    showToast('Alle Fragen abgewählt.');
  }

  // ==================== MODAL & TOAST ====================
  let modalConfirmCallback = null;
  let modalAltCallback = null;

  function showDialog({ title, message, okText = 'OK', cancelText = 'Abbrechen', altText = null, showCancel = true, onOk = null, onAlt = null }) {
    stopDecayTimer();
    dom.modalTitle.textContent = title;
    dom.modalMessage.textContent = message;
    dom.modalOkBtn.textContent = okText;
    dom.modalCancelBtn.textContent = cancelText;
    dom.modalCancelBtn.style.display = showCancel ? 'inline-flex' : 'none';
    dom.modalAltBtn.textContent = altText || '';
    dom.modalAltBtn.classList.toggle('hidden', !altText);
    dom.modalBackdrop.classList.remove('hidden');
    modalConfirmCallback = onOk;
    modalAltCallback = onAlt;
  }

  function showConfirm(title, message, onOk) {
    showDialog({ title, message, onOk });
  }

  function showModal(title, message) {
    showDialog({ title, message, showCancel: false });
  }

  function isModalOpen() {
    return !dom.modalBackdrop.classList.contains('hidden');
  }

  function closeModal(callback) {
    dom.modalBackdrop.classList.add('hidden');
    modalConfirmCallback = null;
    modalAltCallback = null;
    if (typeof callback === 'function') callback();
    // Punkteverfall weiterlaufen lassen, falls das Spiel noch angezeigt wird
    if (state.currentView === 'game' && !isQuestionFinished() && !state.decayIntervalId) {
      startDecayTimer();
    }
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.remove('hidden');
    setTimeout(() => {
      dom.toast.classList.add('hidden');
    }, 2500);
  }

  // ==================== EVENT LISTENERS ====================
  function setupEventListeners() {
    // Start View
    dom.teamCountSelect.addEventListener('change', (e) => {
      state.teamCount = parseInt(e.target.value, 10);
      renderStartTeamInputs();
      saveSettings();
    });

    [...dom.ageCheckboxes, dom.questionCountAll, dom.shuffleQuestionsCheckbox,
      dom.useEditorSelectionCheckbox, dom.pointDecayCheckbox, dom.confirmRevealCheckbox,
      dom.soundCheckbox].forEach(el => {
      el.addEventListener('change', readStartViewSettings);
    });
    [dom.questionCountInput, dom.pointDecaySeconds].forEach(el => {
      el.addEventListener('input', readStartViewSettings);
    });

    dom.startGameBtn.addEventListener('click', startGame);
    dom.categoryAllBtn.addEventListener('click', toggleAllCategories);

    dom.openEditorBtn.addEventListener('click', openEditor);
    dom.resumeGameBtn.addEventListener('click', resumeGame);

    dom.loadQuestionsInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (Array.isArray(parsed)) {
            state.questions = normalizeQuestions(parsed);
            state.questionSource = 'file';
            updateQuestionsStatus();
            showToast(`Es wurden ${parsed.length} Fragen geladen!`);
          } else {
            showModal('Fehler', 'Die JSON-Datei muss ein Array von Fragen enthalten.');
          }
        } catch (err) {
          showModal('Fehler beim Laden', err.message);
        }
      };
      reader.readAsText(file);
      // Zurücksetzen, damit dieselbe Datei erneut geladen werden kann
      e.target.value = '';
    });

    if (dom.restoreDefaultsBtn) {
      dom.restoreDefaultsBtn.addEventListener('click', restoreDefaultQuestions);
    }

    // Game View
    dom.passTurnBtn.addEventListener('click', passTurnAction);
    dom.nextQuestionBtn.addEventListener('click', nextQuestionAction);
    dom.undoBtn.addEventListener('click', undo);
    dom.backToStartBtn.addEventListener('click', leaveGame);

    // End View
    dom.endUndoBtn.addEventListener('click', undo);
    dom.endNewGameBtn.addEventListener('click', () => switchView('start'));
    dom.decayPauseBtn.addEventListener('click', toggleDecayPause);

    dom.zoomOutBtn.addEventListener('click', () => updateFontScale(state.fontScale - 0.1));
    dom.zoomInBtn.addEventListener('click', () => updateFontScale(state.fontScale + 0.1));
    dom.soundBtn.addEventListener('click', () => { toggleSound(); dom.soundBtn.blur(); });
    dom.fullscreenBtn.addEventListener('click', () => { toggleFullscreen(); dom.fullscreenBtn.blur(); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, updateFullscreenButton));

    // Editor View
    dom.editorBackBtn.addEventListener('click', leaveEditor);
    dom.editorAddQuestionBtn.addEventListener('click', addQuestion);
    dom.editAddAnswerBtn.addEventListener('click', addAnswerToSelected);
    dom.editorSaveBtn.addEventListener('click', saveQuestionsToStorage);
    dom.editorExportBtn.addEventListener('click', exportQuestionsToJson);
    dom.editorRandom20Btn.addEventListener('click', selectRandom20);
    dom.editorDeselectAllBtn.addEventListener('click', deselectAll);

    dom.editorFilterSelected.addEventListener('change', (e) => {
      state.editorFilterSelected = e.target.checked;
      renderEditorQuestionList();
    });

    dom.editorFilterIssues.addEventListener('change', (e) => {
      state.editorFilterIssues = e.target.checked;
      renderEditorQuestionList();
    });

    dom.editQuestionCategory.addEventListener('change', (e) => {
      if (!state.selectedEditorQuestion) return;
      state.selectedEditorQuestion.Category = normalizeCategory(e.target.value);
      markEditorDirty();
    });

    dom.editorSearchInput.addEventListener('input', (e) => {
      state.editorSearchQuery = e.target.value;
      renderEditorQuestionList();
    });

    dom.editQuestionAge.addEventListener('change', (e) => {
      if (!state.selectedEditorQuestion) return;
      state.selectedEditorQuestion.Age = normalizeAge(e.target.value) || DEFAULT_AGE;
      markEditorDirty();
      renderEditorQuestionList();
    });

    dom.editQuestionText.addEventListener('input', (e) => {
      if (state.selectedEditorQuestion) {
        state.selectedEditorQuestion.Text = e.target.value;
        markEditorDirty();
        // update preview in left list
        const preview = dom.editorQuestionsList.querySelector('.selected-item .q-text-preview');
        if (preview) preview.textContent = e.target.value || 'Ohne Titel';
        refreshIssuesSoon();
      }
    });

    // Modal buttons
    dom.modalOkBtn.addEventListener('click', () => closeModal(modalConfirmCallback));
    dom.modalAltBtn.addEventListener('click', () => closeModal(modalAltCallback));
    dom.modalCancelBtn.addEventListener('click', () => closeModal(null));

    // Tastatur
    document.addEventListener('keydown', handleKeyDown);

    // Warnung beim Schließen des Tabs mit ungespeicherten Editor-Änderungen
    window.addEventListener('beforeunload', (e) => {
      if (state.currentView === 'editor' && state.editorDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  // ==================== TASTATUR ====================
  function toggleFullscreen() {
    const doc = document;
    const el = doc.documentElement;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  }

  function updateFullscreenButton() {
    const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    dom.fullscreenBtn.textContent = on ? '⤡' : '⛶';
    dom.fullscreenBtn.title = on ? 'Vollbild beenden (F)' : 'Vollbild (F)';
  }

  function handleKeyDown(e) {
    // Dialog offen: Enter = OK, Escape = Abbrechen
    if (isModalOpen()) {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Enter löst die markierte Schaltfläche aus (z. B. „Abbrechen“), sonst OK
        const focused = document.activeElement;
        if (focused === dom.modalCancelBtn) closeModal(null);
        else if (focused === dom.modalAltBtn) closeModal(modalAltCallback);
        else closeModal(modalConfirmCallback);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal(dom.modalCancelBtn.style.display === 'none' ? modalConfirmCallback : null);
      }
      return;
    }

    const key = e.key || '';
    const ctrl = e.ctrlKey || e.metaKey;

    // Editor: Strg+S speichert (auch während der Eingabe in Textfeldern)
    if (state.currentView === 'editor' && ctrl && key.toLowerCase() === 's') {
      e.preventDefault();
      saveQuestionsToStorage();
      return;
    }

    // Keine Kürzel während der Eingabe in Textfeldern
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.altKey) return;

    const isUndo = (ctrl && key.toLowerCase() === 'z') ||
      (!ctrl && (key === 'ArrowLeft' || key === 'PageUp' || key === 'Backspace'));

    if (state.currentView === 'end') {
      if (isUndo) { e.preventDefault(); undo(); }
      return;
    }
    if (state.currentView !== 'game') return;

    let handled = true;
    if (isUndo) {
      undo();
    } else if (ctrl) {
      handled = false;
    } else if (key === ' ' || key === 'Spacebar') {
      passTurnAction();
    } else if (key === 'ArrowRight' || key === 'PageDown') {
      nextQuestionAction();
    } else if (key.toLowerCase() === 'p') {
      if (state.enablePointDecay) toggleDecayPause();
    } else if (key.toLowerCase() === 'f') {
      toggleFullscreen();
    } else if (key.toLowerCase() === 'm') {
      toggleSound();
    } else if (key === 'Enter' && state.markedAnswer !== null) {
      revealAnswer(state.markedAnswer);
    } else if (key === 'Escape' && state.markedAnswer !== null) {
      unmarkAnswer();
    } else {
      handled = false;
    }

    if (handled) {
      e.preventDefault();
      // Fokus von Buttons nehmen, damit die Leertaste nicht zusätzlich einen Button auslöst
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
        document.activeElement.blur();
      }
    }
  }

  // ==================== UTILS ====================
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Run on page load
  document.addEventListener('DOMContentLoaded', init);

})();
