using System;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public class MainViewModel : INotifyPropertyChanged
    {
        private object _currentViewModel = null!;
        public object CurrentViewModel
        {
            get => _currentViewModel;
            private set
            {
                if (ReferenceEquals(_currentViewModel, value)) return;
                if (_currentViewModel is IDisposable disposable) disposable.Dispose();
                _currentViewModel = value;
                OnPropertyChanged(nameof(CurrentViewModel));
            }
        }

        public IDialogService DialogService { get; }

        private ObservableCollection<Question> _questions = new();
        public ObservableCollection<Question> Questions
        {
            get => _questions;
            set
            {
                if (ReferenceEquals(_questions, value)) return;
                _questions = value;
                OnPropertyChanged(nameof(Questions));
            }
        }
        public ObservableCollection<Team> Teams { get; set; } = new();
        public int CurrentTeamIndex { get; set; } = 0;
        public int PointsPerCorrect => 50;
        public bool EnablePointDecay { get; set; } = false;
        public int PointDecaySeconds { get; set; } = 10;
        public string? QuestionLoadWarning { get; internal set; }

        public MainViewModel(IDialogService? dialogService = null, bool loadDefaultQuestions = true)
        {
            DialogService = dialogService ?? new DialogService();
            if (loadDefaultQuestions) TryLoadDefaultQuestions();
            CurrentViewModel = new StartViewModel(this);
        }

        public void NavigateToGame() => CurrentViewModel = new GameViewModel(this);
        public void NavigateToEditor() => CurrentViewModel = new EditorViewModel(this);
        public void NavigateToStart() => CurrentViewModel = new StartViewModel(this);

        private void TryLoadDefaultQuestions()
        {
            string? warning = null;

            if (File.Exists(AppDataPaths.UserQuestionsPath))
            {
                try
                {
                    Questions = QuestionService.LoadFromJson(AppDataPaths.UserQuestionsPath);
                    return;
                }
                catch (Exception ex)
                {
                    warning = $"Eigene Fragen konnten nicht geladen werden; Standardfragen werden verwendet. {ex.Message}";
                    Trace.TraceError($"Failed to load user questions from '{AppDataPaths.UserQuestionsPath}': {ex}");
                }
            }

            try
            {
                if (File.Exists(AppDataPaths.BundledQuestionsPath))
                {
                    Questions = QuestionService.LoadFromJson(AppDataPaths.BundledQuestionsPath);
                }
                else
                {
                    warning ??= "Die mitgelieferte Fragendatei wurde nicht gefunden.";
                }
            }
            catch (Exception ex)
            {
                warning = $"Die Standardfragen konnten nicht geladen werden. {ex.Message}";
                Trace.TraceError($"Failed to load bundled questions from '{AppDataPaths.BundledQuestionsPath}': {ex}");
            }

            QuestionLoadWarning = warning;
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
