/**
 * Riskier was! - Browser Version (Vanilla JS)
 * Version 1.5 – 18.08.2026
 */

(function () {
  'use strict';

  // ==================== STATE ====================
  const state = {
    currentView: 'start', // 'start' | 'game' | 'editor'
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
    
    // Zoom
    fontScale: 1.0,
    minFontScale: 0.8,
    maxFontScale: 1.6,
    
    // Editor State
    editorFilterSelected: false,
    editorSearchQuery: '',
    selectedEditorQuestion: null
  };

  // ==================== DOM ELEMENTS ====================
  const dom = {
    // Views
    startView: document.getElementById('start-view'),
    gameView: document.getElementById('game-view'),
    editorView: document.getElementById('editor-view'),

    // Start View
    teamCountSelect: document.getElementById('team-count-select'),
    teamsInputsContainer: document.getElementById('teams-inputs-container'),
    pointDecayCheckbox: document.getElementById('point-decay-checkbox'),
    pointDecaySeconds: document.getElementById('point-decay-seconds'),
    startGameBtn: document.getElementById('start-game-btn'),
    questionsStatus: document.getElementById('questions-status'),
    loadQuestionsInput: document.getElementById('load-questions-input'),
    openEditorBtn: document.getElementById('open-editor-btn'),
    restoreDefaultsBtn: document.getElementById('restore-defaults-btn'),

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
    questionTextDisplay: document.getElementById('question-text-display'),
    answersGrid: document.getElementById('answers-grid'),
    infoLineText: document.getElementById('info-line-text'),
    infoRoundPoints: document.getElementById('info-round-points'),
    decayPauseBtn: document.getElementById('decay-pause-btn'),
    passTurnBtn: document.getElementById('pass-turn-btn'),
    nextQuestionBtn: document.getElementById('next-question-btn'),
    backToStartBtn: document.getElementById('back-to-start-btn'),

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
    editQuestionText: document.getElementById('edit-question-text'),
    editAnswersList: document.getElementById('edit-answers-list'),
    editAddAnswerBtn: document.getElementById('edit-add-answer-btn'),

    // Modal & Toast
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalMessage: document.getElementById('modal-message'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    modalOkBtn: document.getElementById('modal-ok-btn'),
    toast: document.getElementById('toast')
  };

  // ==================== INITIALIZATION ====================
  function init() {
    loadQuestionsInitial();
    renderStartTeamInputs();
    setupEventListeners();
    updateFontScale(1.0);
  }

  const STORAGE_KEY = 'riskierwas_questions';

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
    return list.map(q => {
      const answers = pick(q, 'Answers');
      return {
        Text: String(pick(q, 'Text') ?? ''),
        Selected: pick(q, 'Selected') !== false,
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
        updateQuestionsStatus();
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
      dom.startGameBtn.disabled = false;
      dom.openEditorBtn.disabled = false;
    } else {
      dom.questionsStatus.textContent = '⚠ Keine Fragen geladen';
      dom.questionsStatus.style.color = '#F87171';
      dom.startGameBtn.disabled = true;
      dom.openEditorBtn.disabled = true;
    }
  }

  // ==================== NAVIGATION ====================
  function switchView(viewName) {
    state.currentView = viewName;
    dom.startView.classList.toggle('active', viewName === 'start');
    dom.gameView.classList.toggle('active', viewName === 'game');
    dom.editorView.classList.toggle('active', viewName === 'editor');

    if (viewName === 'editor') {
      renderEditor();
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
      });
      dom.teamsInputsContainer.appendChild(row);
    }
  }

  function startGame() {
    // Collect team count & names
    state.teamCount = parseInt(dom.teamCountSelect.value, 10);
    state.enablePointDecay = dom.pointDecayCheckbox.checked;
    state.pointDecaySeconds = Math.max(1, parseInt(dom.pointDecaySeconds.value, 10) || 10);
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

    // Filter selected questions
    let selected = state.questions.filter(q => q.Selected !== false);
    if (selected.length === 0) {
      state.questions.forEach(q => q.Selected = true);
      selected = state.questions;
    }
    state.activeQuestionList = selected;
    state.questionIndex = -1;

    switchView('game');
    nextQuestion();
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
  }

  function renderGameTeams() {
    dom.gameTeamsContainer.innerHTML = '';
    state.activeTeams.forEach((team, idx) => {
      const isActive = (idx === state.activeTeamIndex);
      const card = document.createElement('div');
      card.className = `team-card ${isActive ? 'active' : ''}`;
      card.innerHTML = `
        <div class="team-card-name">${escapeHtml(team.name)}</div>
        <div class="team-card-score">${team.score}</div>
      `;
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

      btn.addEventListener('click', () => revealAnswer(idx));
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

  function revealAnswer(index) {
    if (!state.currentQuestion || !state.currentQuestion.Answers) return;
    const answer = state.currentQuestion.Answers[index];
    if (!answer || answer.Revealed) return;

    stopDecayTimer();

    answer.Revealed = true;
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

  function passTurn() {
    if (!state.currentQuestion) return;
    stopDecayTimer();
    bankCurrentTeamScore();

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

    state.questionIndex = (state.questionIndex + 1) % state.activeQuestionList.length;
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

    startDecayTimer();
    renderGameUI();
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

  function getVisibleEditorQuestions() {
    const query = state.editorSearchQuery.toLowerCase().trim();
    let visible = state.questions;
    if (state.editorFilterSelected) {
      visible = visible.filter(q => q.Selected !== false);
    }
    if (query) {
      visible = visible.filter(q => (q.Text || '').toLowerCase().includes(query));
    }
    return visible;
  }

  function renderEditorQuestionList() {
    dom.editorQuestionsList.innerHTML = '';

    const visibleQuestions = getVisibleEditorQuestions();

    visibleQuestions.forEach((q) => {
      const isSelected = (state.selectedEditorQuestion === q);

      const item = document.createElement('div');
      item.className = `question-list-item ${isSelected ? 'selected-item' : ''}`;
      item.innerHTML = `
        <input type="checkbox" class="q-select-checkbox" ${q.Selected !== false ? 'checked' : ''} title="Im Spiel verwenden">
        <button class="btn btn-secondary q-order-btn q-up-btn" title="Nach oben">↑</button>
        <button class="btn btn-secondary q-order-btn q-down-btn" title="Nach unten">↓</button>
        <span class="q-text-preview">${escapeHtml(q.Text || 'Ohne Titel')}</span>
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
        if (state.editorFilterSelected) {
          renderEditorQuestionList();
        }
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
    renderEditorQuestionList();
  }

  function renderEditorDetail() {
    const q = state.selectedEditorQuestion;
    if (!q) {
      dom.editQuestionText.value = '';
      dom.editQuestionText.disabled = true;
      dom.editAnswersList.innerHTML = '<p class="hint-text">Wähle links eine Frage aus oder erstelle eine neue.</p>';
      dom.editAddAnswerBtn.disabled = true;
      return;
    }

    dom.editQuestionText.disabled = false;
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
      });
      row.querySelector('.ans-comment-input').addEventListener('input', (e) => {
        ans.Comment = e.target.value || null;
      });
      row.querySelector('.ans-correct-checkbox').addEventListener('change', (e) => {
        ans.Correct = e.target.checked;
      });
      row.querySelector('.ans-delete-btn').addEventListener('click', () => {
        q.Answers.splice(idx, 1);
        renderEditorDetail();
      });

      dom.editAnswersList.appendChild(row);
    });
  }

  function addQuestion() {
    const newQ = {
      Text: 'Neue Frage',
      Selected: true,
      Answers: [
        { Text: 'Antwort 1', Correct: true, Comment: null },
        { Text: 'Antwort 2', Correct: false, Comment: null }
      ]
    };
    state.questions.unshift(newQ);
    state.selectedEditorQuestion = newQ;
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
    renderEditorDetail();
  }

  function saveQuestionsToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.questions));
      state.questionSource = 'saved';
      showToast('Fragen erfolgreich im Browser gespeichert!');
      updateQuestionsStatus();
    } catch (e) {
      showModal('Fehler', 'Fehler beim Speichern im Browser: ' + e.message);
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
    renderEditorQuestionList();
    showToast('20 zufällige Fragen ausgewählt.');
  }

  function deselectAll() {
    state.questions.forEach(q => q.Selected = false);
    renderEditorQuestionList();
    showToast('Alle Fragen abgewählt.');
  }

  // ==================== MODAL & TOAST ====================
  let modalConfirmCallback = null;

  function showConfirm(title, message, onOk) {
    dom.modalTitle.textContent = title;
    dom.modalMessage.textContent = message;
    dom.modalCancelBtn.style.display = 'inline-flex';
    dom.modalBackdrop.classList.remove('hidden');
    modalConfirmCallback = onOk;
  }

  function showModal(title, message) {
    dom.modalTitle.textContent = title;
    dom.modalMessage.textContent = message;
    dom.modalCancelBtn.style.display = 'none';
    dom.modalBackdrop.classList.remove('hidden');
    modalConfirmCallback = null;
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
    });

    dom.startGameBtn.addEventListener('click', startGame);

    dom.openEditorBtn.addEventListener('click', () => {
      state.selectedEditorQuestion = state.questions[0] || null;
      switchView('editor');
    });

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
    dom.passTurnBtn.addEventListener('click', () => {
      if (!isQuestionFinished()) passTurn();
    });
    dom.nextQuestionBtn.addEventListener('click', nextQuestion);
    dom.backToStartBtn.addEventListener('click', () => {
      stopDecayTimer();
      switchView('start');
    });
    dom.decayPauseBtn.addEventListener('click', toggleDecayPause);

    dom.zoomOutBtn.addEventListener('click', () => updateFontScale(state.fontScale - 0.1));
    dom.zoomInBtn.addEventListener('click', () => updateFontScale(state.fontScale + 0.1));

    // Editor View
    dom.editorBackBtn.addEventListener('click', () => switchView('start'));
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

    dom.editorSearchInput.addEventListener('input', (e) => {
      state.editorSearchQuery = e.target.value;
      renderEditorQuestionList();
    });

    dom.editQuestionText.addEventListener('input', (e) => {
      if (state.selectedEditorQuestion) {
        state.selectedEditorQuestion.Text = e.target.value;
        // update preview in left list
        const preview = dom.editorQuestionsList.querySelector('.selected-item .q-text-preview');
        if (preview) preview.textContent = e.target.value || 'Ohne Titel';
      }
    });

    // Modal buttons
    dom.modalOkBtn.addEventListener('click', () => {
      dom.modalBackdrop.classList.add('hidden');
      if (typeof modalConfirmCallback === 'function') {
        modalConfirmCallback();
      }
    });

    dom.modalCancelBtn.addEventListener('click', () => {
      dom.modalBackdrop.classList.add('hidden');
      modalConfirmCallback = null;
    });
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
