using System.Collections.ObjectModel;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.Tests;

public class GameRulesTests
{
    [Fact]
    public void CreateGameQuestion_ClonesAndResetsRuntimeState()
    {
        var source = CreateQuestion();
        source.Answers[0].Revealed = true;

        var gameQuestion = GameRules.CreateGameQuestion(source, new Random(42));

        Assert.NotSame(source, gameQuestion);
        Assert.All(gameQuestion.Answers, answer => Assert.False(answer.Revealed));
        Assert.True(source.Answers[0].Revealed);
        gameQuestion.Answers[0].Text = "Geändert";
        Assert.DoesNotContain(source.Answers, answer => answer.Text == "Geändert");
    }

    [Fact]
    public void WrongAnswer_AutoRevealsAndPreservesDecayedValue()
    {
        var question = CreateQuestion();
        var team = new Team { PendingScore = 150 };
        var wrongAnswer = question.Answers.Single(answer => !answer.Correct);

        var result = GameRules.RevealAnswer(question, wrongAnswer, team, nextPoints: 90, baseNextPoints: 100);

        Assert.True(result.ShouldPassTurn);
        Assert.True(result.QuestionCompleted);
        Assert.Equal(90, result.NextPoints);
        Assert.Equal(0, team.PendingScore);
        Assert.All(question.Answers, answer => Assert.True(answer.Revealed));
    }

    [Fact]
    public void CorrectAnswer_ScoresCurrentValueAndIncreasesBaseValue()
    {
        var question = CreateQuestion(twoCorrectAnswers: true);
        var team = new Team();
        var correctAnswer = question.Answers.First(answer => answer.Correct);

        var result = GameRules.RevealAnswer(question, correctAnswer, team, nextPoints: 45, baseNextPoints: 50);

        Assert.False(result.ShouldPassTurn);
        Assert.False(result.QuestionCompleted);
        Assert.Equal(45, team.PendingScore);
        Assert.Equal(100, result.NextPoints);
        Assert.Equal(100, result.BaseNextPoints);
    }

    private static Question CreateQuestion(bool twoCorrectAnswers = false)
    {
        var answers = new ObservableCollection<Answer>
        {
            new() { Text = "Richtig 1", Correct = true },
            new() { Text = "Falsch", Correct = false },
        };
        if (twoCorrectAnswers) answers.Add(new Answer { Text = "Richtig 2", Correct = true });

        return new Question { Text = "Testfrage", Answers = answers };
    }
}
