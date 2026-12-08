using System;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.IO;
using System.Linq;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public enum QuestionSource
    {
        None,
        Default,
        UserSaved,
        File
    }

    public class MainViewModel : INotifyPropertyChanged
    {
        private object _currentViewModel = null!;
        public object CurrentViewModel
        {
            get => _currentViewModel;
            set { _currentViewModel = value; OnPropertyChanged(nameof(CurrentViewModel)); }
        }

        public IDialogService DialogService { get; } = new DialogService();
        public ObservableCollection<Question> Questions { get; set; } = new();
        public QuestionSource QuestionSource { get; set; } = QuestionSource.None;
        public ObservableCollection<Team> Teams { get; set; } = new();
        public int CurrentTeamIndex { get; set; } = 0;
        public int PointsPerCorrect => 50;
        public bool EnablePointDecay { get; set; } = false;
        public int PointDecaySeconds { get; set; } = 10;

        // Einstellungen des Startbildschirms, damit sie beim Zurückkehren erhalten bleiben.
        public int TeamCount { get; set; } = 2;
        public ObservableCollection<Team> TeamTemplates { get; } = new()
        {
            new Team { Name = "Team 1" },
            new Team { Name = "Team 2" },
            new Team { Name = "Team 3" },
            new Team { Name = "Team 4" },
        };

        /// <summary>
        /// Mitgelieferte Standardfragen neben der Programmdatei (nur lesen).
        /// </summary>
        public static string DefaultQuestionsPath => Path.Combine(AppContext.BaseDirectory, "Data", "questions.json");

        /// <summary>
        /// Eigener gespeicherter Fragenstand im Benutzerordner. Bleibt bei Updates der App erhalten
        /// und ist auch beschreibbar, wenn der Programmordner schreibgeschützt ist.
        /// </summary>
        public static string UserQuestionsPath => Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "RiskierWas", "questions.json");

        public MainViewModel()
        {
            TryLoadInitialQuestions();
            CurrentViewModel = new StartViewModel(this);
        }

        public void NavigateToGame() => CurrentViewModel = new GameViewModel(this);
        public void NavigateToEditor() => CurrentViewModel = new EditorViewModel(this);
        public void NavigateToStart() => CurrentViewModel = new StartViewModel(this);

        private void TryLoadInitialQuestions()
        {
            try
            {
                if (File.Exists(UserQuestionsPath))
                {
                    Questions = QuestionService.LoadFromJson(UserQuestionsPath);
                    QuestionSource = QuestionSource.UserSaved;
                    return;
                }
            }
            catch { }

            LoadDefaultQuestions();
        }

        /// <summary>
        /// Lädt die mitgelieferten Standardfragen. Gibt false zurück, wenn keine gefunden wurden.
        /// </summary>
        public bool LoadDefaultQuestions()
        {
            try
            {
                if (File.Exists(DefaultQuestionsPath))
                {
                    Questions = QuestionService.LoadFromJson(DefaultQuestionsPath);
                    QuestionSource = QuestionSource.Default;
                    return true;
                }
            }
            catch { }
            return false;
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
