using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public class StartViewModel : INotifyPropertyChanged
    {
        private readonly MainViewModel _main;

        public int[] AvailableTeamCounts { get; } = new[] { 2, 3, 4 };

        public int TeamCount
        {
            get => _main.TeamCount;
            set
            {
                if (_main.TeamCount == value) return;
                _main.TeamCount = value;
                OnPropertyChanged(nameof(TeamCount));
                OnPropertyChanged(nameof(VisibleTeams));
                StartGameCommand.RaiseCanExecuteChanged();
            }
        }

        /// <summary>
        /// Alle vier Namensvorlagen. Sie liegen im MainViewModel, damit die Namen
        /// beim Zurückkehren zum Startbildschirm erhalten bleiben.
        /// </summary>
        public ObservableCollection<Team> Teams => _main.TeamTemplates;

        /// <summary>
        /// Nur so viele Namensfelder, wie Teams ausgewählt sind.
        /// </summary>
        public IEnumerable<Team> VisibleTeams => Teams.Take(TeamCount).ToList();

        private bool _enablePointDecay;
        public bool EnablePointDecay
        {
            get => _enablePointDecay;
            set { if (_enablePointDecay != value) { _enablePointDecay = value; OnPropertyChanged(nameof(EnablePointDecay)); } }
        }

        private int _pointDecaySeconds = 10;
        public int PointDecaySeconds
        {
            get => _pointDecaySeconds;
            set
            {
                if (_pointDecaySeconds != value)
                {
                    _pointDecaySeconds = value;
                    OnPropertyChanged(nameof(PointDecaySeconds));
                }
            }
        }

        public RelayCommand StartGameCommand { get; }
        public RelayCommand OpenEditorCommand { get; }
        public RelayCommand LoadQuestionsCommand { get; }
        public RelayCommand RestoreDefaultQuestionsCommand { get; }

        public bool HasQuestions => _main.Questions.Count > 0;

        public string LoadStatus
        {
            get
            {
                if (!HasQuestions) return "⚠ Keine Fragen geladen";
                var source = _main.QuestionSource switch
                {
                    QuestionSource.UserSaved => " (eigener gespeicherter Stand)",
                    QuestionSource.Default => " (Standardfragen)",
                    QuestionSource.File => " (aus Datei, im Editor speichern, um sie zu behalten)",
                    _ => string.Empty
                };
                return $"✔ {_main.Questions.Count} Fragen geladen{source}";
            }
        }

        public bool CanRestoreDefaults => _main.QuestionSource != QuestionSource.Default;

        public StartViewModel(MainViewModel main)
        {
            _main = main;
            _enablePointDecay = _main.EnablePointDecay;
            _pointDecaySeconds = _main.PointDecaySeconds;

            StartGameCommand = new RelayCommand(_ => StartGame(), _ => HasQuestions && TeamCount >= 2 && TeamCount <= 4);
            OpenEditorCommand = new RelayCommand(_ => _main.NavigateToEditor(), _ => HasQuestions);
            LoadQuestionsCommand = new RelayCommand(async _ => await LoadQuestionsAsync());
            RestoreDefaultQuestionsCommand = new RelayCommand(async _ => await RestoreDefaultQuestionsAsync(), _ => CanRestoreDefaults);
        }

        private void StartGame()
        {
            // Teams passend zur Auswahl neu aufbauen
            RebuildTeams();

            _main.EnablePointDecay = EnablePointDecay;
            _main.PointDecaySeconds = PointDecaySeconds < 1 ? 1 : PointDecaySeconds;

            // los geht's
            _main.NavigateToGame();
        }

        private void RebuildTeams()
        {
            // TeamCount auf 2..4 begrenzen
            var count = TeamCount;
            if (count < 2) count = 2;
            if (count > 4) count = 4;

            // _main.Teams neu aufbauen aus den ersten N Vorlagen
            _main.Teams.Clear();
            for (int i = 0; i < count; i++)
            {
                string name = (i < Teams.Count && !string.IsNullOrWhiteSpace(Teams[i].Name))
                                ? Teams[i].Name.Trim()
                                : $"Team {i + 1}";

                _main.Teams.Add(new Team
                {
                    Name = name,
                    Score = 0,
                    PendingScore = 0
                });
            }

            // aktives Team auf Team 1 setzen
            _main.CurrentTeamIndex = 0;
        }

        private void RefreshQuestionState()
        {
            OnPropertyChanged(nameof(HasQuestions));
            OnPropertyChanged(nameof(LoadStatus));
            OnPropertyChanged(nameof(CanRestoreDefaults));
            StartGameCommand.RaiseCanExecuteChanged();
            OpenEditorCommand.RaiseCanExecuteChanged();
            RestoreDefaultQuestionsCommand.RaiseCanExecuteChanged();
        }

        private async Task LoadQuestionsAsync()
        {
            try
            {
                var filePath = await _main.DialogService.OpenFileDialogAsync("Fragen laden", "JSON-Dateien", new[] { "json" });
                if (string.IsNullOrEmpty(filePath)) return;

                _main.Questions = QuestionService.LoadFromJson(filePath);
                _main.QuestionSource = QuestionSource.File;
                RefreshQuestionState();
                await _main.DialogService.ShowInfoAsync("Erfolg", $"Es wurden {_main.Questions.Count} Fragen geladen.");
            }
            catch (System.Exception ex)
            {
                await _main.DialogService.ShowErrorAsync("Fehler", $"Fehler beim Laden: {ex.Message}");
            }
        }

        private async Task RestoreDefaultQuestionsAsync()
        {
            try
            {
                var confirmed = await _main.DialogService.ShowConfirmAsync(
                    "Standardfragen laden",
                    "Die mitgelieferten Standardfragen laden? Ein eigener gespeicherter Stand wird dabei gelöscht.");
                if (!confirmed) return;

                if (!_main.LoadDefaultQuestions())
                {
                    await _main.DialogService.ShowErrorAsync("Fehler", "Die Standardfragen wurden nicht gefunden.");
                    return;
                }

                if (File.Exists(MainViewModel.UserQuestionsPath))
                    File.Delete(MainViewModel.UserQuestionsPath);

                RefreshQuestionState();
            }
            catch (System.Exception ex)
            {
                await _main.DialogService.ShowErrorAsync("Fehler", $"Fehler beim Laden der Standardfragen: {ex.Message}");
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
