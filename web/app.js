/**
 * Riskier was! - Browser Version (Vanilla JS)
 * Version 1.6 – 18.08.2026
 */

(function () {
  'use strict';

  const core = window.RiskierWasCore;
  if (!core) throw new Error('RiskierWasCore konnte nicht geladen werden.');

  // ==================== STATE ====================
  const state = {
    currentView: 'start', // 'start' | 'game' | 'editor'
    questions: [],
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
    decayRemainingMs: null,
    decayRemainingAtResumeMs: null,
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
    selectedEditorQuestion: null,
    defaultQuestions: []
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
    resetQuestionsBtn: document.getElementById('reset-questions-btn'),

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

  function loadQuestionsInitial() {
    try {
      state.defaultQuestions = core.normalizeQuestions(window.DEFAULT_QUESTIONS || []);
    } catch (error) {
      console.error('Invalid bundled questions', error);
      state.defaultQuestions = [];
    }

    // 1. Try versioned LocalStorage, then migrate the legacy entry.
    let saved = null;
    try {
      saved = localStorage.getItem('riskierwas_questions_v2') || localStorage.getItem('riskierwas_questions');
    } catch (error) {
      console.warn('Browser storage is unavailable', error);
    }
    if (saved) {
      try {
        state.questions = core.normalizeQuestions(JSON.parse(saved));
        updateQuestionsStatus();
        return;
      } catch (e) {
        console.error('Error loading questions from localStorage', e);
      }
    }

    // 2. Use the bundled, offline-capable question catalog.
    if (state.defaultQuestions.length > 0) {
      state.questions = core.normalizeQuestions(core.serializeQuestions(state.defaultQuestions));
      updateQuestionsStatus();
    } else {
      updateQuestionsStatus();
    }
  }

  function updateQuestionsStatus() {
    const count = state.questions.length;
    if (count > 0) {
      dom.questionsStatus.textContent = `✔ ${count} Fragen geladen`;
      dom.questionsStatus.style.color = '#22C55E';
      dom.startGameBtn.disabled = false;
      dom.openEditorBtn.disabled = false;
    } else {
      dom.questionsStatus.textContent = '⚠ Keine Fragen geladen';
      dom.questionsStatus.style.color = '#F87171';
      dom.startGameBtn.disabled = true;
      dom.openEditorBtn.disabled = true;
    }
    dom.resetQuestionsBtn.disabled = state.defaultQuestions.length === 0;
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
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.id = `team-name-${i}`;
      input.type = 'text';
      input.className = 'team-name-input';
      input.dataset.index = String(i);
      input.value = state.teams[i].name;
      label.className = 'team-label';
      label.htmlFor = input.id;
      label.textContent = 'Name:';
      row.append(label, input);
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
      selected = [...state.questions];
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
      btn.disabled = Boolean(ans.Revealed);
      btn.setAttribute('aria-label', ans.Revealed ? `${ans.Text}: ${ans.Correct ? 'richtig' : 'falsch'}` : ans.Text);
      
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

    const currentTeam = state.activeTeams[state.activeTeamIndex];
    const result = core.resolveAnswer(state.currentQuestion, index, currentTeam, state.nextPoints, state.baseNextPoints);
    if (!result) return;
    state.nextPoints = result.nextPoints;
    state.baseNextPoints = result.baseNextPoints;

    if (result.shouldPassTurn) {
      passTurn(!result.questionCompleted);
      return;
    }
    if (!result.questionCompleted) startDecayTimer(true);
    renderGameUI();
  }

  function passTurn(restartTimer = state.currentQuestion && !core.isCompleted(state.currentQuestion)) {
    stopDecayTimer(true);
    bankCurrentTeamScore();

    if (state.activeTeams.length > 0) {
      state.activeTeamIndex = (state.activeTeamIndex + 1) % state.activeTeams.length;
    }
    if (restartTimer) startDecayTimer(true);
    renderGameUI();
  }

  function nextQuestion() {
    stopDecayTimer(true);
    bankCurrentTeamScore();

    if (state.activeQuestionList.length === 0) {
      state.currentQuestion = null;
      renderGameUI();
      return;
    }

    state.questionIndex = (state.questionIndex + 1) % state.activeQuestionList.length;
    const sourceQ = state.activeQuestionList[state.questionIndex];
    
    state.currentQuestion = core.createGameQuestion(sourceQ);

    state.baseNextPoints = 50;
    state.nextPoints = 50;

    startDecayTimer(true);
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
  function startDecayTimer(reset = true) {
    if (!state.enablePointDecay || state.decayPaused) return;

    clearDecayHandles();
    const intervalMs = state.pointDecaySeconds * 1000;
    if (reset || state.decayRemainingMs == null) state.decayRemainingMs = intervalMs;
    state.decayRemainingAtResumeMs = state.decayRemainingMs;
    state.decayStartTime = Date.now();
    dom.decayProgressBar.style.width = `${Math.max(0, state.decayRemainingMs / intervalMs * 100)}%`;

    state.decayIntervalId = setTimeout(() => {
      state.nextPoints = Math.max(1, Math.ceil(state.nextPoints * 0.9));
      state.decayRemainingMs = intervalMs;
      startDecayTimer(false);
      renderGameUI();
    }, state.decayRemainingMs);

    function updateProgress() {
      if (!state.decayStartTime || state.decayPaused) return;
      const elapsed = Date.now() - state.decayStartTime;
      const remaining = Math.max(0, state.decayRemainingAtResumeMs - elapsed);
      const remainingPct = remaining / intervalMs * 100;
      dom.decayProgressBar.style.width = `${remainingPct}%`;
      state.decayAnimFrameId = requestAnimationFrame(updateProgress);
    }
    state.decayAnimFrameId = requestAnimationFrame(updateProgress);
  }

  function clearDecayHandles() {
    if (state.decayIntervalId) {
      clearTimeout(state.decayIntervalId);
      state.decayIntervalId = null;
    }
    if (state.decayAnimFrameId) {
      cancelAnimationFrame(state.decayAnimFrameId);
      state.decayAnimFrameId = null;
    }
  }

  function stopDecayTimer(reset = true) {
    clearDecayHandles();
    if (reset) {
      state.decayRemainingMs = state.pointDecaySeconds * 1000;
      dom.decayProgressBar.style.width = '0%';
    }
  }

  function pauseDecayTimer() {
    if (state.decayStartTime != null && state.decayRemainingAtResumeMs != null) {
      state.decayRemainingMs = Math.max(0, state.decayRemainingAtResumeMs - (Date.now() - state.decayStartTime));
    }
    clearDecayHandles();
  }

  function toggleDecayPause() {
    if (state.decayPaused) {
      state.decayPaused = false;
      startDecayTimer(false);
    } else {
      pauseDecayTimer();
      state.decayPaused = true;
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

  function renderEditorQuestionList() {
    dom.editorQuestionsList.innerHTML = '';
    const filterSelected = state.editorFilterSelected;
    const query = state.editorSearchQuery.toLowerCase().trim();

    let visibleQuestions = state.questions;
    if (filterSelected) {
      visibleQuestions = visibleQuestions.filter(q => q.Selected !== false);
    }
    if (query) {
      visibleQuestions = visibleQuestions.filter(q => (q.Text || '').toLowerCase().includes(query));
    }

    visibleQuestions.forEach((q) => {
      const realIndex = state.questions.indexOf(q);
      const isSelected = (state.selectedEditorQuestion === q);

      const item = document.createElement('div');
      item.className = `question-list-item ${isSelected ? 'selected-item' : ''}`;
      item.tabIndex = 0;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(isSelected));
      item.innerHTML = `
        <input type="checkbox" class="q-select-checkbox" ${q.Selected !== false ? 'checked' : ''} title="Im Spiel verwenden">
        <button class="btn btn-secondary q-order-btn q-up-btn" title="Nach oben">↑</button>
        <button class="btn btn-secondary q-order-btn q-down-btn" title="Nach unten">↓</button>
        <span class="q-text-preview">${escapeHtml(q.Text || 'Ohne Titel')}</span>
        <button class="btn btn-secondary q-delete-btn" title="Löschen">✕</button>
      `;

      // Select row
      const selectItem = () => {
        state.selectedEditorQuestion = q;
        renderEditor();
      };
      item.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
        selectItem();
      });
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectItem();
        }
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
        moveQuestion(realIndex, -1);
      });

      // Move Down
      item.querySelector('.q-down-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        moveQuestion(realIndex, 1);
      });

      // Delete
      item.querySelector('.q-delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        showConfirm('Löschen bestätigen', 'Diese Frage wirklich löschen?', () => {
          state.questions.splice(realIndex, 1);
          if (state.selectedEditorQuestion === q) {
            state.selectedEditorQuestion = state.questions[Math.min(realIndex, state.questions.length - 1)] || null;
          }
          renderEditor();
        });
      });

      dom.editorQuestionsList.appendChild(item);
    });
  }

  function moveQuestion(index, delta) {
    const newIndex = index + delta;
    if (newIndex < 0 || newIndex >= state.questions.length) return;
    const temp = state.questions[index];
    state.questions[index] = state.questions[newIndex];
    state.questions[newIndex] = temp;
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
          <input type="text" class="custom-input ans-text-input" aria-label="Antwort ${idx + 1}" placeholder="Antworttext" value="${escapeHtml(ans.Text || '')}">
          <input type="text" class="custom-input ans-comment-input" aria-label="Kommentar zu Antwort ${idx + 1}" placeholder="Kommentar (optional)" value="${escapeHtml(ans.Comment || '')}">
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
      const normalized = core.normalizeQuestions(core.serializeQuestions(state.questions));
      localStorage.setItem('riskierwas_questions_v2', JSON.stringify({ schemaVersion: 1, questions: core.serializeQuestions(normalized) }));
      showToast('Fragen erfolgreich im Browser gespeichert!');
      updateQuestionsStatus();
    } catch (e) {
      showModal('Fehler', 'Fehler beim Speichern im Browser: ' + e.message);
    }
  }

  function exportQuestionsToJson() {
    try {
      const normalized = core.normalizeQuestions(core.serializeQuestions(state.questions));
      const jsonStr = JSON.stringify(core.serializeQuestions(normalized), null, 2);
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
    } catch (error) {
      showModal('Ungültige Fragen', error.message);
    }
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
  let modalPreviousFocus = null;

  function openModal() {
    modalPreviousFocus = document.activeElement;
    dom.modalBackdrop.classList.remove('hidden');
    dom.modalBackdrop.setAttribute('aria-hidden', 'false');
    dom.modalOkBtn.focus();
  }

  function closeModal() {
    dom.modalBackdrop.classList.add('hidden');
    dom.modalBackdrop.setAttribute('aria-hidden', 'true');
    modalConfirmCallback = null;
    if (modalPreviousFocus && typeof modalPreviousFocus.focus === 'function') modalPreviousFocus.focus();
  }

  function showConfirm(title, message, onOk) {
    dom.modalTitle.textContent = title;
    dom.modalMessage.textContent = message;
    dom.modalCancelBtn.style.display = 'inline-flex';
    modalConfirmCallback = onOk;
    openModal();
  }

  function showModal(title, message) {
    dom.modalTitle.textContent = title;
    dom.modalMessage.textContent = message;
    dom.modalCancelBtn.style.display = 'none';
    modalConfirmCallback = null;
    openModal();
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

    dom.pointDecayCheckbox.addEventListener('change', (event) => {
      dom.pointDecaySeconds.disabled = !event.target.checked;
    });
    dom.pointDecaySeconds.disabled = !dom.pointDecayCheckbox.checked;

    dom.startGameBtn.addEventListener('click', startGame);

    dom.openEditorBtn.addEventListener('click', () => {
      state.selectedEditorQuestion = state.questions[0] || null;
      switchView('editor');
    });

    dom.resetQuestionsBtn.addEventListener('click', () => {
      showConfirm('Standardfragen wiederherstellen', 'Eigene Änderungen im Browser werden durch die mitgelieferten Fragen ersetzt.', () => {
        try {
          state.questions = core.normalizeQuestions(core.serializeQuestions(state.defaultQuestions));
          localStorage.removeItem('riskierwas_questions_v2');
          localStorage.removeItem('riskierwas_questions');
          updateQuestionsStatus();
          showToast('Standardfragen wurden wiederhergestellt.');
        } catch (error) {
          showModal('Fehler', 'Die Browserdaten konnten nicht zurückgesetzt werden: ' + error.message);
        }
      });
    });

    dom.loadQuestionsInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          state.questions = core.normalizeQuestions(JSON.parse(event.target.result));
          updateQuestionsStatus();
          showToast(`Es wurden ${state.questions.length} Fragen geladen!`);
        } catch (err) {
          showModal('Fehler beim Laden', err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Game View
    dom.passTurnBtn.addEventListener('click', () => passTurn());
    dom.nextQuestionBtn.addEventListener('click', nextQuestion);
    dom.backToStartBtn.addEventListener('click', () => {
      stopDecayTimer(true);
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
      const callback = modalConfirmCallback;
      closeModal();
      if (typeof callback === 'function') callback();
    });

    dom.modalCancelBtn.addEventListener('click', () => {
      closeModal();
    });

    document.addEventListener('keydown', (event) => {
      if (dom.modalBackdrop.classList.contains('hidden')) return;
      if (event.key === 'Escape' && dom.modalCancelBtn.style.display !== 'none') closeModal();
      if (event.key === 'Tab') {
        const focusable = [dom.modalCancelBtn, dom.modalOkBtn].filter(button => button.style.display !== 'none');
        const currentIndex = focusable.indexOf(document.activeElement);
        const nextIndex = event.shiftKey ? (currentIndex - 1 + focusable.length) % focusable.length : (currentIndex + 1) % focusable.length;
        event.preventDefault();
        focusable[nextIndex].focus();
      }
    });
  }

  // ==================== UTILS ====================
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Run on page load
  document.addEventListener('DOMContentLoaded', init);

})();
