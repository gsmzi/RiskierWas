using System;
using System.Collections.ObjectModel;
using System.Linq;
using RiskierWas.Models;

namespace RiskierWas.Services
{
    public readonly record struct AnswerResolution(
        bool Correct,
        bool ShouldPassTurn,
        bool QuestionCompleted,
        int NextPoints,
        int BaseNextPoints);

    public static class GameRules
    {
        public static Question CreateGameQuestion(Question source, Random random)
        {
            ArgumentNullException.ThrowIfNull(source);
            ArgumentNullException.ThrowIfNull(random);

            var answers = source.Answers
                .Select(answer => new Answer
                {
                    Text = answer.Text,
                    Correct = answer.Correct,
                    Comment = answer.Comment,
                    Revealed = false,
                })
                .OrderBy(_ => random.Next())
                .ToList();

            return new Question
            {
                Text = source.Text,
                Selected = source.Selected,
                Answers = new ObservableCollection<Answer>(answers),
            };
        }

        public static AnswerResolution RevealAnswer(
            Question question,
            Answer answer,
            Team? currentTeam,
            int nextPoints,
            int baseNextPoints)
        {
            ArgumentNullException.ThrowIfNull(question);
            ArgumentNullException.ThrowIfNull(answer);

            if (answer.Revealed || !question.Answers.Contains(answer))
            {
                return new AnswerResolution(answer.Correct, false, IsCompleted(question), nextPoints, baseNextPoints);
            }

            answer.Revealed = true;
            var shouldPassTurn = false;

            if (answer.Correct)
            {
                if (currentTeam != null)
                {
                    currentTeam.PendingScore += nextPoints;
                }

                baseNextPoints += 50;
                nextPoints = baseNextPoints;
            }
            else
            {
                if (currentTeam != null)
                {
                    currentTeam.PendingScore = 0;
                }

                // Der gegebenenfalls bereits verfallene Punktewert bleibt bestehen.
                shouldPassTurn = true;
            }

            var completed = AutoRevealIfDone(question);
            return new AnswerResolution(answer.Correct, shouldPassTurn, completed, nextPoints, baseNextPoints);
        }

        public static bool AutoRevealIfDone(Question question)
        {
            ArgumentNullException.ThrowIfNull(question);

            if (!IsCompleted(question))
            {
                return false;
            }

            foreach (var answer in question.Answers)
            {
                answer.Revealed = true;
            }

            return true;
        }

        public static bool IsCompleted(Question question)
        {
            ArgumentNullException.ThrowIfNull(question);
            var noCorrectLeft = question.Answers.All(answer => !answer.Correct || answer.Revealed);
            var noWrongLeft = question.Answers.All(answer => answer.Correct || answer.Revealed);
            return noCorrectLeft || noWrongLeft;
        }
    }
}
