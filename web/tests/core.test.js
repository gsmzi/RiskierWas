const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../core.js');

function question() {
  return {
    Text: 'Testfrage',
    Selected: true,
    Answers: [
      { Text: 'Richtig', Correct: true, Comment: null, Revealed: false },
      { Text: 'Falsch', Correct: false, Comment: null, Revealed: false }
    ]
  };
}

test('normalizes camelCase and PascalCase question files', () => {
  const camel = [{ text: 'Frage', selected: true, answers: [{ text: 'Ja', correct: true }, { text: 'Nein', correct: false }] }];
  const pascal = [{ Text: 'Frage', Selected: true, Answers: [{ Text: 'Ja', Correct: true }, { Text: 'Nein', Correct: false }] }];
  assert.deepEqual(core.normalizeQuestions(camel), core.normalizeQuestions(pascal));
});

test('rejects questions without a wrong answer', () => {
  const invalid = [{ text: 'Frage', answers: [{ text: 'Ja', correct: true }] }];
  assert.throws(() => core.normalizeQuestions(invalid), /falsche Antwort/);
});

test('creates a fresh game question without leaked reveal state', () => {
  const source = question();
  source.Answers[0].Revealed = true;
  const clone = core.createGameQuestion(source, () => 0.5);
  assert.notEqual(clone, source);
  assert.equal(clone.Answers.every(answer => !answer.Revealed), true);
  assert.equal(source.Answers[0].Revealed, true);
});

test('wrong answer auto-reveals and keeps a decayed point value', () => {
  const currentQuestion = question();
  const team = { pendingScore: 150 };
  const result = core.resolveAnswer(currentQuestion, 1, team, 90, 100);
  assert.equal(result.shouldPassTurn, true);
  assert.equal(result.questionCompleted, true);
  assert.equal(result.nextPoints, 90);
  assert.equal(team.pendingScore, 0);
  assert.equal(currentQuestion.Answers.every(answer => answer.Revealed), true);
});
