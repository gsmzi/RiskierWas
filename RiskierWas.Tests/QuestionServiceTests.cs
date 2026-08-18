using System.Collections.ObjectModel;
using System.Text.Json;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.Tests;

public class QuestionServiceTests
{
    [Fact]
    public void SaveAndLoad_UsesCanonicalCamelCaseAndRoundTrips()
    {
        var directory = Path.Combine(Path.GetTempPath(), $"riskierwas-tests-{Guid.NewGuid():N}");
        var path = Path.Combine(directory, "questions.json");
        Directory.CreateDirectory(directory);

        try
        {
            var questions = new[] { ValidQuestion() };
            QuestionService.SaveToJson(path, questions);

            var json = File.ReadAllText(path);
            Assert.Contains("\"text\"", json);
            Assert.DoesNotContain("\"Text\"", json);

            var loaded = QuestionService.LoadFromJson(path);
            Assert.Single(loaded);
            Assert.Equal("Testfrage", loaded[0].Text);
            Assert.Equal(2, loaded[0].Answers.Count);
        }
        finally
        {
            Directory.Delete(directory, recursive: true);
        }
    }

    [Fact]
    public void Load_AcceptsLegacyPascalCase()
    {
        var path = Path.GetTempFileName();
        try
        {
            File.WriteAllText(path, JsonSerializer.Serialize(new[] { ValidQuestion() }));
            var loaded = QuestionService.LoadFromJson(path);
            Assert.Equal("Testfrage", loaded.Single().Text);
        }
        finally
        {
            File.Delete(path);
        }
    }

    [Fact]
    public void Validate_RejectsQuestionWithoutWrongAnswer()
    {
        var question = ValidQuestion();
        foreach (var answer in question.Answers) answer.Correct = true;

        var exception = Assert.Throws<InvalidDataException>(() => QuestionService.Validate(new[] { question }));
        Assert.Contains("falsche Antwort", exception.Message);
    }

    private static Question ValidQuestion() => new()
    {
        Text = "Testfrage",
        Answers = new ObservableCollection<Answer>
        {
            new() { Text = "Ja", Correct = true },
            new() { Text = "Nein", Correct = false },
        },
    };
}
