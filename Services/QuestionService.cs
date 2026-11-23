using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.IO;
using System.Linq;
using System.Text.Json;
using RiskierWas.Models;

namespace RiskierWas.Services
{
    public static class QuestionService
    {
        private static readonly JsonSerializerOptions ReadOptions = new()
        {
            PropertyNameCaseInsensitive = true,
        };

        private static readonly JsonSerializerOptions WriteOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            WriteIndented = true,
        };

        public static ObservableCollection<Question> LoadFromJson(string path)
        {
            var json = File.ReadAllText(path);
            var data = JsonSerializer.Deserialize<List<Question>>(json, ReadOptions)
                ?? throw new InvalidDataException("Die JSON-Datei enthält keine Fragenliste.");

            foreach (var q in data)
            {
                if (q == null)
                {
                    throw new InvalidDataException("Die Fragenliste enthält einen leeren Eintrag.");
                }

                var items = q.Answers != null ? (IEnumerable<Answer>)q.Answers : Array.Empty<Answer>();
                q.Answers = new ObservableCollection<Answer>(items.Where(answer => answer != null));
            }

            Validate(data);
            return new ObservableCollection<Question>(data);
        }

        public static void SaveToJson(string path, IEnumerable<Question> questions)
        {
            var materialized = questions.ToList();
            Validate(materialized);

            var directory = Path.GetDirectoryName(path);
            if (!string.IsNullOrWhiteSpace(directory))
            {
                Directory.CreateDirectory(directory);
            }

            var json = JsonSerializer.Serialize(materialized, WriteOptions);
            var temporaryPath = path + ".tmp";

            try
            {
                File.WriteAllText(temporaryPath, json);
                File.Move(temporaryPath, path, overwrite: true);
            }
            finally
            {
                if (File.Exists(temporaryPath))
                {
                    File.Delete(temporaryPath);
                }
            }
        }

        public static void Validate(IReadOnlyList<Question> questions)
        {
            for (var questionIndex = 0; questionIndex < questions.Count; questionIndex++)
            {
                var question = questions[questionIndex];
                var displayIndex = questionIndex + 1;

                if (string.IsNullOrWhiteSpace(question.Text))
                {
                    throw new InvalidDataException($"Frage {displayIndex} hat keinen Fragetext.");
                }

                if (question.Answers.Count is < 1 or > 16)
                {
                    throw new InvalidDataException($"Frage {displayIndex} muss zwischen 1 und 16 Antworten enthalten.");
                }

                if (question.Answers.Any(answer => string.IsNullOrWhiteSpace(answer.Text)))
                {
                    throw new InvalidDataException($"Frage {displayIndex} enthält einen leeren Antworttext.");
                }

                if (!question.Answers.Any(answer => answer.Correct))
                {
                    throw new InvalidDataException($"Frage {displayIndex} benötigt mindestens eine richtige Antwort.");
                }

                if (!question.Answers.Any(answer => !answer.Correct))
                {
                    throw new InvalidDataException($"Frage {displayIndex} benötigt mindestens eine falsche Antwort.");
                }
            }
        }
    }
}
