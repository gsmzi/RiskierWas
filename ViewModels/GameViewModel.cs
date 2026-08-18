using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;
using System.Linq;
using Avalonia.Threading;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public class GameViewModel : INotifyPropertyChanged, IDisposable
    {
        private const double MinFontScale = 0.8;
        private const double MaxFontScale = 1.6;
        private const double FontScaleStep = 0.1;

        private readonly MainViewModel _main;
        private readonly Random _rng = new();
        private readonly List<Question> _gameQuestions;
        private readonly DispatcherTimer _decayProgressTimer;
        private readonly TimeSpan _decayInterval;
        private DateTimeOffset _decayResumeStartedAt;
        private TimeSpan _decayRemaining;
        private bool _decayTimerRunning;
        private bool _disposed;
        private int _questionIndex = -1;
        private int _nextPoints = 50;
        private int _baseNextPoints = 50;
        private double _decayProgress;
        private bool _decayPaused;
        private double _fontScale = 1.0;
        private Question? _currentQuestion;

        public GameViewModel(MainViewModel main)
        {
            _main = main;
            _decayInterval = TimeSpan.FromSeconds(Math.Max(1, _main.PointDecaySeconds));
            _decayRemaining = _decayInterval;
            _decayProgressTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
            _decayProgressTimer.Tick += OnDecayProgressTick;

            _gameQuestions = _main.Questions.Where(question => question.Selected).ToList();
            if (_gameQuestions.Count == 0)
                _gameQuestions = _main.Questions.ToList();

            SubscribeTeamEvents();

            RevealAnswerCommand = new RelayCommand(RevealAnswer, parameter => parameter is Answer { Revealed: false } && CurrentQuestion != null);
            NextQuestionCommand = new RelayCommand(_ => NextQuestion());
            PassTurnCommand = new RelayCommand(_ => PassTurn(), _ => CurrentQuestion != null);
            BackToStartCommand = new RelayCommand(_ => BackToStart());
            ToggleDecayPauseCommand = new RelayCommand(_ => ToggleDecayPause());
            IncreaseFontScaleCommand = new RelayCommand(_ => ChangeFontScale(FontScaleStep), _ => FontScale < MaxFontScale);
            DecreaseFontScaleCommand = new RelayCommand(_ => ChangeFontScale(-FontScaleStep), _ => FontScale > MinFontScale);

            NextQuestion();
            UpdateActiveTeam();
        }

        public ObservableCollection<Team> Teams => _main.Teams;

        public Team? CurrentTeam => _main.CurrentTeamIndex >= 0 && _main.CurrentTeamIndex < _main.Teams.Count
            ? _main.Teams[_main.CurrentTeamIndex]
            : null;

        public Question? CurrentQuestion
        {
            get => _currentQuestion;
            private set
            {
                if (ReferenceEquals(_currentQuestion, value)) return;
                _currentQuestion = value;
                OnPropertyChanged(nameof(CurrentQuestion));
                NotifyRoundStateChanged();
                RevealAnswerCommand.RaiseCanExecuteChanged();
            }
        }

        public int CurrentRoundPoints => CurrentTeam?.PendingScore ?? 0;

        public int NextPoints
        {
            get => _nextPoints;
            private set
            {
                if (_nextPoints == value) return;
                _nextPoints = value;
                OnPropertyChanged(nameof(NextPoints));
                OnPropertyChanged(nameof(InfoLine));
            }
        }

        public int RemainingCorrectCount => CurrentQuestion?.Answers.Count(answer => answer.Correct && !answer.Revealed) ?? 0;

        public int RemainingWrongCount => CurrentQuestion?.Answers.Count(answer => !answer.Correct && !answer.Revealed) ?? 0;

        public string InfoLine
        {
            get
            {
                if (CurrentQuestion == null) return string.Empty;
                var correctTotal = CurrentQuestion.Answers.Count(answer => answer.Correct);
                var revealedCorrect = CurrentQuestion.Answers.Count(answer => answer.Correct && answer.Revealed);
                var revealedWrong = CurrentQuestion.Answers.Count(answer => !answer.Correct && answer.Revealed);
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
                if (Math.Abs(_decayProgress - value) <= 0.0001) return;
                _decayProgress = value;
                OnPropertyChanged(nameof(DecayProgress));
            }
        }

        public bool DecayPaused
        {
            get => _decayPaused;
            private set
            {
                if (_decayPaused == value) return;
                _decayPaused = value;
                OnPropertyChanged(nameof(DecayPaused));
                OnPropertyChanged(nameof(PauseButtonText));
            }
        }

        public string PauseButtonText => DecayPaused ? "Fortsetzen" : "Pause";

        public double FontScale
        {
            get => _fontScale;
            private set
            {
                var clamped = Math.Clamp(Math.Round(value, 2), MinFontScale, MaxFontScale);
                if (Math.Abs(_fontScale - clamped) <= 0.0001) return;
                _fontScale = clamped;
                OnPropertyChanged(nameof(FontScale));
            }
        }

        private void RevealAnswer(object? parameter)
        {
            if (CurrentQuestion == null || parameter is not Answer answer || answer.Revealed) return;

            StopDecayTimer(reset: true);
            var resolution = GameRules.RevealAnswer(CurrentQuestion, answer, CurrentTeam, NextPoints, _baseNextPoints);
            NextPoints = resolution.NextPoints;
            _baseNextPoints = resolution.BaseNextPoints;
            NotifyRoundStateChanged();
            RevealAnswerCommand.RaiseCanExecuteChanged();

            if (resolution.ShouldPassTurn)
            {
                PassTurn(restartTimer: !resolution.QuestionCompleted);
            }
            else if (!resolution.QuestionCompleted)
            {
                StartDecayTimer(reset: true);
            }
        }

        private void PassTurn() => PassTurn(CurrentQuestion != null && !GameRules.IsCompleted(CurrentQuestion));

        private void PassTurn(bool restartTimer)
        {
            if (CurrentQuestion == null) return;

            StopDecayTimer(reset: true);
            BankCurrentTeamScore();

            if (_main.Teams.Count > 0)
            {
                _main.CurrentTeamIndex = (_main.CurrentTeamIndex + 1) % _main.Teams.Count;
                UpdateActiveTeam();
                OnPropertyChanged(nameof(CurrentTeam));
                OnPropertyChanged(nameof(CurrentRoundPoints));
            }

            OnPropertyChanged(nameof(InfoLine));
            if (restartTimer) StartDecayTimer(reset: true);
        }

        private void NextQuestion()
        {
            StopDecayTimer(reset: true);
            BankCurrentTeamScore();

            if (_gameQuestions.Count == 0)
            {
                CurrentQuestion = null;
                return;
            }

            _questionIndex = (_questionIndex + 1) % _gameQuestions.Count;
            CurrentQuestion = GameRules.CreateGameQuestion(_gameQuestions[_questionIndex], _rng);
            _baseNextPoints = 50;
            NextPoints = 50;
            NotifyRoundStateChanged();
            StartDecayTimer(reset: true);
        }

        private void BankCurrentTeamScore()
        {
            if (CurrentTeam == null || CurrentTeam.PendingScore <= 0) return;
            CurrentTeam.Score += CurrentTeam.PendingScore;
            CurrentTeam.PendingScore = 0;
            OnPropertyChanged(nameof(CurrentRoundPoints));
        }

        private void StartDecayTimer(bool reset)
        {
            if (reset)
            {
                _decayRemaining = _decayInterval;
                DecayProgress = 1;
            }

            if (!EnablePointDecay || DecayPaused || CurrentQuestion == null || GameRules.IsCompleted(CurrentQuestion)) return;

            _decayResumeStartedAt = DateTimeOffset.UtcNow;
            _decayTimerRunning = true;
            _decayProgressTimer.Start();
        }

        private void StopDecayTimer(bool reset)
        {
            CaptureRemainingTime();
            _decayTimerRunning = false;
            _decayProgressTimer.Stop();

            if (reset)
            {
                _decayRemaining = _decayInterval;
                DecayProgress = 0;
            }
        }

        private void ToggleDecayPause()
        {
            if (DecayPaused)
            {
                DecayPaused = false;
                StartDecayTimer(reset: false);
            }
            else
            {
                StopDecayTimer(reset: false);
                DecayPaused = true;
            }
        }

        private void OnDecayProgressTick(object? sender, EventArgs e)
        {
            if (!_decayTimerRunning) return;

            var remaining = CurrentRemainingTime();
            if (remaining <= TimeSpan.Zero)
            {
                NextPoints = Math.Max(1, (int)Math.Ceiling(NextPoints * 0.9));
                _decayRemaining = _decayInterval;
                _decayResumeStartedAt = DateTimeOffset.UtcNow;
                DecayProgress = 1;
                return;
            }

            DecayProgress = remaining.TotalMilliseconds / _decayInterval.TotalMilliseconds;
        }

        private TimeSpan CurrentRemainingTime()
        {
            if (!_decayTimerRunning) return _decayRemaining;
            return _decayRemaining - (DateTimeOffset.UtcNow - _decayResumeStartedAt);
        }

        private void CaptureRemainingTime()
        {
            if (!_decayTimerRunning) return;
            _decayRemaining = CurrentRemainingTime();
            if (_decayRemaining < TimeSpan.Zero) _decayRemaining = TimeSpan.Zero;
        }

        private void ChangeFontScale(double delta)
        {
            FontScale += delta;
            IncreaseFontScaleCommand.RaiseCanExecuteChanged();
            DecreaseFontScaleCommand.RaiseCanExecuteChanged();
        }

        private void BackToStart()
        {
            StopDecayTimer(reset: true);
            _main.NavigateToStart();
        }

        private void UpdateActiveTeam()
        {
            for (var index = 0; index < Teams.Count; index++)
                Teams[index].IsActive = index == _main.CurrentTeamIndex;
        }

        private void SubscribeTeamEvents()
        {
            foreach (var team in Teams)
                team.PropertyChanged += OnTeamPropertyChanged;
            Teams.CollectionChanged += OnTeamsCollectionChanged;
        }

        private void OnTeamsCollectionChanged(object? sender, NotifyCollectionChangedEventArgs e)
        {
            if (e.NewItems != null)
                foreach (Team team in e.NewItems) team.PropertyChanged += OnTeamPropertyChanged;
            if (e.OldItems != null)
                foreach (Team team in e.OldItems) team.PropertyChanged -= OnTeamPropertyChanged;
        }

        private void OnTeamPropertyChanged(object? sender, PropertyChangedEventArgs e)
        {
            if (e.PropertyName == nameof(Team.PendingScore) && ReferenceEquals(sender, CurrentTeam))
                OnPropertyChanged(nameof(CurrentRoundPoints));
        }

        private void NotifyRoundStateChanged()
        {
            OnPropertyChanged(nameof(CurrentRoundPoints));
            OnPropertyChanged(nameof(InfoLine));
            OnPropertyChanged(nameof(RemainingCorrectCount));
            OnPropertyChanged(nameof(RemainingWrongCount));
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            StopDecayTimer(reset: true);
            _decayProgressTimer.Tick -= OnDecayProgressTick;
            Teams.CollectionChanged -= OnTeamsCollectionChanged;
            foreach (var team in Teams)
                team.PropertyChanged -= OnTeamPropertyChanged;
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
