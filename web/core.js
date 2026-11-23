(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.RiskierWasCore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function property(raw, pascalName, camelName) {
    if (Object.prototype.hasOwnProperty.call(raw, pascalName)) return raw[pascalName];
    return raw[camelName];
  }

  function normalizeQuestions(payload) {
    const source = Array.isArray(payload) ? payload : payload && Array.isArray(payload.questions) ? payload.questions : null;
    if (!source) throw new Error('Die JSON-Datei muss ein Array von Fragen enthalten.');

    return source.map((rawQuestion, questionIndex) => {
      if (!rawQuestion || typeof rawQuestion !== 'object') {
        throw new Error(`Frage ${questionIndex + 1} ist kein gültiges Objekt.`);
      }

      const text = property(rawQuestion, 'Text', 'text');
      const selectedValue = property(rawQuestion, 'Selected', 'selected');
      const rawAnswers = property(rawQuestion, 'Answers', 'answers');

      if (typeof text !== 'string' || !text.trim()) {
        throw new Error(`Frage ${questionIndex + 1} hat keinen Fragetext.`);
      }
      if (!Array.isArray(rawAnswers) || rawAnswers.length < 1 || rawAnswers.length > 16) {
        throw new Error(`Frage ${questionIndex + 1} muss zwischen 1 und 16 Antworten enthalten.`);
      }

      const answers = rawAnswers.map((rawAnswer, answerIndex) => {
        if (!rawAnswer || typeof rawAnswer !== 'object') {
          throw new Error(`Antwort ${answerIndex + 1} in Frage ${questionIndex + 1} ist ungültig.`);
        }

        const answerText = property(rawAnswer, 'Text', 'text');
        const correct = property(rawAnswer, 'Correct', 'correct');
        const comment = property(rawAnswer, 'Comment', 'comment');

        if (typeof answerText !== 'string' || !answerText.trim()) {
          throw new Error(`Antwort ${answerIndex + 1} in Frage ${questionIndex + 1} hat keinen Text.`);
        }
        if (typeof correct !== 'boolean') {
          throw new Error(`Antwort ${answerIndex + 1} in Frage ${questionIndex + 1} benötigt correct: true oder false.`);
        }

        return {
          Text: answerText,
          Correct: correct,
          Comment: typeof comment === 'string' && comment.length > 0 ? comment : null,
          Revealed: false
        };
      });

      if (!answers.some(answer => answer.Correct)) {
        throw new Error(`Frage ${questionIndex + 1} benötigt mindestens eine richtige Antwort.`);
      }
      if (!answers.some(answer => !answer.Correct)) {
        throw new Error(`Frage ${questionIndex + 1} benötigt mindestens eine falsche Antwort.`);
      }

      return {
        Text: text,
        Selected: typeof selectedValue === 'boolean' ? selectedValue : true,
        Answers: answers
      };
    });
  }

  function serializeQuestions(questions) {
    return questions.map(question => ({
      text: question.Text,
      selected: question.Selected !== false,
      answers: question.Answers.map(answer => ({
        text: answer.Text,
        correct: answer.Correct,
        comment: answer.Comment || null
      }))
    }));
  }

  function createGameQuestion(source, random = Math.random) {
    const question = {
      Text: source.Text,
      Selected: source.Selected,
      Answers: source.Answers.map(answer => ({
        Text: answer.Text,
        Correct: answer.Correct,
        Comment: answer.Comment,
        Revealed: false
      }))
    };

    for (let index = question.Answers.length - 1; index > 0; index--) {
      const target = Math.floor(random() * (index + 1));
      [question.Answers[index], question.Answers[target]] = [question.Answers[target], question.Answers[index]];
    }
    return question;
  }

  function isCompleted(question) {
    const noCorrectLeft = question.Answers.every(answer => !answer.Correct || answer.Revealed);
    const noWrongLeft = question.Answers.every(answer => answer.Correct || answer.Revealed);
    return noCorrectLeft || noWrongLeft;
  }

  function autoRevealIfDone(question) {
    if (!isCompleted(question)) return false;
    question.Answers.forEach(answer => { answer.Revealed = true; });
    return true;
  }

  function resolveAnswer(question, answerIndex, currentTeam, nextPoints, baseNextPoints) {
    const answer = question.Answers[answerIndex];
    if (!answer || answer.Revealed) return null;

    answer.Revealed = true;
    let shouldPassTurn = false;

    if (answer.Correct) {
      if (currentTeam) currentTeam.pendingScore += nextPoints;
      baseNextPoints += 50;
      nextPoints = baseNextPoints;
    } else {
      if (currentTeam) currentTeam.pendingScore = 0;
      shouldPassTurn = true;
    }

    const questionCompleted = autoRevealIfDone(question);
    return { correct: answer.Correct, shouldPassTurn, questionCompleted, nextPoints, baseNextPoints };
  }

  return { normalizeQuestions, serializeQuestions, createGameQuestion, isCompleted, autoRevealIfDone, resolveAnswer };
});
