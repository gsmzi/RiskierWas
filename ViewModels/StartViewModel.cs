using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Threading.Tasks;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public class StartViewModel : INotifyPropertyChanged
    {
        private readonly MainViewModel _main;

        public int[] AvailableTeamCounts { get; } = new[] { 2, 3, 4 };
        public int TeamCount { get; set; } = 2;
        public ObservableCollection<Team> Teams { get; set; } = new()
        {
            new Team{ Name = "Team 1"},
            new Team{ Name = "Team 2"},
            new Team{ Name = "Team 3"},
            new Team{ Name = "Team 4"},
        };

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
        public AsyncRelayCommand LoadQuestionsCommand { get; }

        public bool HasQuestions => _main.Questions.Count > 0;
        public string LoadStatus => !string.IsNullOrWhiteSpace(_main.QuestionLoadWarning)
            ? $"⚠ {_main.QuestionLoadWarning}"
            : HasQuestions
                ? $"\u2714 {_main.Questions.Count} Fragen geladen"
                : "⚠ Keine Fragen geladen";

        public StartViewModel(MainViewModel main)
        {
            _main = main;
            StartGameCommand = new RelayCommand(_ => StartGame(), _ => HasQuestions && TeamCount >= 2 && TeamCount <= 4);
            OpenEditorCommand = new RelayCommand(_ => _main.NavigateToEditor(), _ => HasQuestions);
            LoadQuestionsCommand = new AsyncRelayCommand(_ => LoadQuestionsAsync());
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

            // _main.Teams neu aufbauen aus den ersten N Templates (this.Teams)
            _main.Teams.Clear();
            for (int i = 0; i < count; i++)
            {
                string name = (i < Teams.Count && !string.IsNullOrWhiteSpace(Teams[i].Name))
                                ? Teams[i].Name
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

        private async Task LoadQuestionsAsync()
        {
            var filePath = await _main.DialogService.OpenFileDialogAsync("Fragen laden", "JSON-Dateien", new[] { "json" });
            if (!string.IsNullOrEmpty(filePath))
            {
                try
                {
                    _main.Questions = QuestionService.LoadFromJson(filePath);
                    _main.QuestionLoadWarning = null;
                    OnPropertyChanged(nameof(HasQuestions));
                    OnPropertyChanged(nameof(LoadStatus));
                    StartGameCommand.RaiseCanExecuteChanged();
                    OpenEditorCommand.RaiseCanExecuteChanged();
                    await _main.DialogService.ShowInfoAsync("Erfolg", $"Es wurden {_main.Questions.Count} Fragen geladen.");
                }
                catch (System.Exception ex)
                {
                    await _main.DialogService.ShowErrorAsync("Fehler", $"Fehler beim Laden: {ex.Message}");
                }
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
