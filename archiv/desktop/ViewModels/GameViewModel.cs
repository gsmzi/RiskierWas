using System;
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;
using System.Linq;
using Avalonia.Threading;
using RiskierWas.Models;

namespace RiskierWas.ViewModels
{
    public class GameViewModel : INotifyPropertyChanged
    {
        private readonly MainViewModel _main;
        private int _questionIndex = -1;
        private int _nextPoints = 50;
        private readonly Random _rng = new();
        private int _baseNextPoints = 50;
        private readonly DispatcherTimer _decayTimer;
        private readonly DispatcherTimer _decayProgressTimer;
        private DateTime _decayStartTime;
        private double _decayProgress;
        private bool _decayPaused;

        private const double MinFontScale = 0.8;
        private const double MaxFontScale = 1.6;
        private const double FontScaleStep = 0.1;
        private double _fontScale = 1.0;

        private Question? _currentQuestion;
        public Question? CurrentQuestion
        {
            get => _currentQuestion;
            set
            {
                if (_currentQuestion == value) return;
                _currentQuestion = value;
                OnPropertyChanged(nameof(CurrentQuestion));
                OnPropertyChanged(nameof(IsQuestionFinished));
                OnPropertyChanged(nameof(InfoLine));
                OnPropertyChanged(nameof(RemainingCorrectCount));
                OnPropertyChanged(nameof(RemainingWrongCount));
            }
        }

        private ObservableCollection<Answer> _currentAnswers = new();
        /// <summary>
        /// Antworten der aktuellen Frage für dieses Spiel: gemischte Kopien,
        /// damit Aufdecken und Mischen die Fragenliste selbst nicht verändern.
        /// </summary>
        public ObservableCollection<Answer> CurrentAnswers
        {
            get => _currentAnswers;
            private set { _currentAnswers = value; OnPropertyChanged(nameof(CurrentAnswers)); }
        }

        /// <summary>
        /// true, sobald alle Antworten der aktuellen Frage aufgedeckt sind.
        /// </summary>
        public bool IsQuestionFinished => CurrentQuestion == null || CurrentAnswers.All(a => a.Revealed);

        public ObservableCollection<Team> Teams => _main.Teams;
        public Team? CurrentTeam => (_main.Teams != null && _main.CurrentTeamIndex >= 0 && _main.CurrentTeamIndex < _main.Teams.Count) ? _main.Teams[_main.CurrentTeamIndex] : null;

        /// <summary>
        /// Punkte der aktuellen Runde des aktiven Teams (werden nur bei Weitergeben gutgeschrieben).
        /// </summary>
        public int CurrentRoundPoints => CurrentTeam?.PendingScore ?? 0;

        public int NextPoints
        {
            get => _nextPoints;
            set { if (_nextPoints != value) { _nextPoints = value; OnPropertyChanged(nameof(NextPoints)); OnPropertyChanged(nameof(InfoLine)); } }
        }

        public int RemainingCorrectCount => CurrentAnswers.Count(a => a.Correct && !a.Revealed);
        public int RemainingWrongCount => CurrentAnswers.Count(a => !a.Correct && !a.Revealed);

        public string InfoLine
        {
            get
            {
                if (CurrentQuestion == null) return string.Empty;
                int correctTotal = CurrentAnswers.Count(a => a.Correct);
                int revealedCorrect = CurrentAnswers.Count(a => a.Correct && a.Revealed);
                int revealedWrong = CurrentAnswers.Count(a => !a.Correct && a.Revealed);
                return $"Richtig {revealedCorrect}/{correctTotal} | Falsch {revealedWrong} | Runde: {CurrentRoundPoints} | Aktuelle Antwort wert: {NextPoints}";
            }
        }

        public RelayCommand RevealAnswerCommand { get; }
        public RelayCommand NextQuestionCommand { get; }
        public RelayCommand PassTurnCommand { get; }
        public RelayCommand BackToStartCommand { get; }
        public RelayCommand ToggleDecayPauseCommand { get; }
        public RelayCommand IncreaseFontScaleCommand { get; }
        public RelayCommand DecreaseFontScaleCommand { get; }

        public bool EnablePointDecay => _main.EnablePointDecay;

        public double DecayProgress
        {
            get => _decayProgress;
            private set
            {
                if (Math.Abs(_decayProgress - value) > 0.0001)
                {
                    _decayProgress = value;
                    OnPropertyChanged(nameof(DecayProgress));
                }
            }
        }

        public bool DecayPaused
        {
            get => _decayPaused;
            private set
            {
                if (_decayPaused != value)
                {
                    _decayPaused = value;
                    OnPropertyChanged(nameof(DecayPaused));
                    OnPropertyChanged(nameof(PauseButtonText));
                }
            }
        }

        public string PauseButtonText => DecayPaused ? "Fortsetzen" : "Pause";

        public double FontScale
        {
            get => _fontScale;
            private set
            {
                var clamped = Math.Clamp(Math.Round(value, 2), MinFontScale, MaxFontScale);
                if (Math.Abs(_fontScale - clamped) > 0.0001)
                {
                    _fontScale = clamped;
                    OnPropertyChanged(nameof(FontScale));
                }
            }
        }

        public GameViewModel(MainViewModel main)
        {
            _main = main;
            var decaySeconds = _main.PointDecaySeconds < 1 ? 10 : _main.PointDecaySeconds;
            _decayTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(decaySeconds) };
            _decayProgressTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
            SubscribeTeamEvents();

            _decayTimer.Tick += (_, _) =>
            {
                NextPoints = Math.Max(1, (int)Math.Ceiling(NextPoints * 0.9));
                _decayStartTime = DateTime.Now;
                DecayProgress = 0;
            };
            _decayProgressTimer.Tick += (_, _) =>
            {
                var elapsed = DateTime.Now - _decayStartTime;
                if (_decayTimer.Interval.TotalMilliseconds > 0)
                {
                    DecayProgress = Math.Min(1.0, elapsed.TotalMilliseconds / _decayTimer.Interval.TotalMilliseconds);
                }
            };

            RevealAnswerCommand = new RelayCommand(RevealAnswer, _ => CurrentQuestion != null);
            NextQuestionCommand = new RelayCommand(_ => NextQuestion());
            PassTurnCommand = new RelayCommand(_ => PassTurn(), _ => !IsQuestionFinished);
            BackToStartCommand = new RelayCommand(_ => BackToStart());
            ToggleDecayPauseCommand = new RelayCommand(_ => ToggleDecayPause());
            IncreaseFontScaleCommand = new RelayCommand(_ => ChangeFontScale(FontScaleStep), _ => FontScale < MaxFontScale);
            DecreaseFontScaleCommand = new RelayCommand(_ => ChangeFontScale(-FontScaleStep), _ => FontScale > MinFontScale);

            NextQuestion();
            UpdateActiveTeam();
        }

        private void UpdateActiveTeam()
        {
            for (int i = 0; i < Teams.Count; i++)
            {
                Teams[i].IsActive = (i == _main.CurrentTeamIndex);
            }
        }

        private void StartDecayTimer()
        {
            if (_main.EnablePointDecay && !DecayPaused)
            {
                _decayStartTime = DateTime.Now;
                DecayProgress = 0;
                _decayTimer.Stop();
                _decayProgressTimer.Stop();
                _decayTimer.Start();
                _decayProgressTimer.Start();
            }
        }

        private void StopDecayTimer()
        {
            _decayTimer.Stop();
            _decayProgressTimer.Stop();
            DecayProgress = 0;
        }

        private void ToggleDecayPause()
        {
            if (DecayPaused)
            {
                DecayPaused = false;
                StartDecayTimer();
            }
            else
            {
                DecayPaused = true;
                StopDecayTimer();
            }
        }

        private void ChangeFontScale(double delta)
        {
            FontScale = FontScale + delta;
            IncreaseFontScaleCommand.RaiseCanExecuteChanged();
            DecreaseFontScaleCommand.RaiseCanExecuteChanged();
        }

        private void RevealAnswer(object? param)
        {
            if (CurrentQuestion == null) return;
            if (param is not Answer answer || answer.Revealed) return;

            StopDecayTimer();

            answer.Revealed = true;
            if (answer.Correct)
            {
                if (CurrentTeam != null)
                {
                    CurrentTeam.PendingScore += NextPoints;
                    OnPropertyChanged(nameof(CurrentRoundPoints));
                }
                _baseNextPoints += 50;
                NextPoints = _baseNextPoints;
            }
            else
            {
                // Falsche Antwort: Rundenpunkte verfallen, Zugwechsel
                if (CurrentTeam != null)
                {
                    CurrentTeam.PendingScore = 0;
                    OnPropertyChanged(nameof(CurrentRoundPoints));
                }
                NextPoints = _baseNextPoints;
                PassTurn();
            }

            AutoRevealIfDone();
            OnPropertyChanged(nameof(InfoLine));
            OnPropertyChanged(nameof(RemainingCorrectCount));
            OnPropertyChanged(nameof(RemainingWrongCount));
            OnPropertyChanged(nameof(IsQuestionFinished));
            PassTurnCommand.RaiseCanExecuteChanged();

            // Ist die Frage fertig aufgedeckt, läuft kein Punkteverfall mehr.
            if (IsQuestionFinished)
                StopDecayTimer();
            else
                StartDecayTimer();
        }

        private void AutoRevealIfDone()
        {
            if (CurrentQuestion == null) return;
            bool noCorrectLeft = CurrentAnswers.All(a => !a.Correct || a.Revealed);
            bool noWrongLeft = CurrentAnswers.All(a => a.Correct || a.Revealed);
            if (noCorrectLeft || noWrongLeft)
            {
                foreach (var a in CurrentAnswers)
                    a.Revealed = true;
            }
        }

        private void PassTurn()
        {
            if (CurrentQuestion == null) return;

            StopDecayTimer();

            BankCurrentTeamScore();

            // Zum nächsten Team wechseln
            if (_main.Teams.Count > 0)
            {
                _main.CurrentTeamIndex = (_main.CurrentTeamIndex + 1) % _main.Teams.Count;
                UpdateActiveTeam();
                OnPropertyChanged(nameof(CurrentTeam));
                OnPropertyChanged(nameof(CurrentRoundPoints));
            }

            NextPoints = _baseNextPoints;

            OnPropertyChanged(nameof(InfoLine));
            StartDecayTimer();
        }

        private void BackToStart()
        {
            StopDecayTimer();
            UnsubscribeTeamEvents();
            _main.NavigateToStart();
        }

        private void NextQuestion()
        {
            StopDecayTimer();

            BankCurrentTeamScore();

            var selected = _main.Questions.Where(q => q.Selected).ToList();
            if (selected.Count == 0)
            {
                // Falls keine Frage ausgewählt ist, alle auswählen als Fallback
                foreach (var q in _main.Questions) q.Selected = true;
                selected = _main.Questions.ToList();
            }

            if (selected.Count == 0)
            {
                CurrentAnswers = new ObservableCollection<Answer>();
                CurrentQuestion = null;
                PassTurnCommand?.RaiseCanExecuteChanged();
                return;
            }

            _questionIndex = (_questionIndex + 1) % selected.Count;
            var question = selected[_questionIndex];

            // Antworten kopieren (nicht aufgedeckt) und mischen. Die Frage in der
            // Fragenliste bleibt unverändert, so dass sie in einem späteren Spiel
            // wieder verdeckt erscheint und der Editor die Reihenfolge behält.
            var shuffled = question.Answers
                .Select(a => new Answer { Text = a.Text, Correct = a.Correct, Comment = a.Comment, Revealed = false })
                .OrderBy(_ => _rng.Next())
                .ToList();
            CurrentAnswers = new ObservableCollection<Answer>(shuffled);
            CurrentQuestion = question;

            // Neue Frage -> Einsatz zurücksetzen
            _baseNextPoints = 50;
            NextPoints = _baseNextPoints;
            OnPropertyChanged(nameof(CurrentRoundPoints));
            OnPropertyChanged(nameof(InfoLine));
            OnPropertyChanged(nameof(RemainingCorrectCount));
            OnPropertyChanged(nameof(RemainingWrongCount));
            OnPropertyChanged(nameof(IsQuestionFinished));
            PassTurnCommand?.RaiseCanExecuteChanged();
            StartDecayTimer();
        }

        private void BankCurrentTeamScore()
        {
            if (CurrentTeam != null && CurrentTeam.PendingScore > 0)
            {
                CurrentTeam.Score += CurrentTeam.PendingScore;
                CurrentTeam.PendingScore = 0;
                OnPropertyChanged(nameof(CurrentRoundPoints));
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));

        private void SubscribeTeamEvents()
        {
            foreach (var t in _main.Teams)
            {
                t.PropertyChanged += OnTeamPropertyChanged;
            }
            _main.Teams.CollectionChanged += OnTeamsCollectionChanged;
        }

        /// <summary>
        /// Meldet dieses Spiel von den Teams ab, damit beendete Spiele nicht im Speicher bleiben.
        /// </summary>
        private void UnsubscribeTeamEvents()
        {
            foreach (var t in _main.Teams)
            {
                t.PropertyChanged -= OnTeamPropertyChanged;
            }
            _main.Teams.CollectionChanged -= OnTeamsCollectionChanged;
        }

        private void OnTeamsCollectionChanged(object? sender, NotifyCollectionChangedEventArgs e)
        {
            if (e.NewItems != null) foreach (Team t in e.NewItems) t.PropertyChanged += OnTeamPropertyChanged;
            if (e.OldItems != null) foreach (Team t in e.OldItems) t.PropertyChanged -= OnTeamPropertyChanged;
        }

        private void OnTeamPropertyChanged(object? sender, PropertyChangedEventArgs e)
        {
            if (e.PropertyName == nameof(Team.PendingScore))
            {
                if (ReferenceEquals(sender, CurrentTeam))
                    OnPropertyChanged(nameof(CurrentRoundPoints));
            }
        }
    }
}
