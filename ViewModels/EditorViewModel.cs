using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using RiskierWas.Models;
using RiskierWas.Services;

namespace RiskierWas.ViewModels
{
    public class EditorViewModel : INotifyPropertyChanged, IDisposable
    {
        private readonly MainViewModel _main;
        private readonly Random _rng = new();

        public ObservableCollection<Question> Questions => _main.Questions;

        public IEnumerable<Question> FilteredQuestions
            => FilterSelectedOnly ? Questions.Where(x => x.Selected).ToList() : Questions;

        private bool _filterSelectedOnly;
        public bool FilterSelectedOnly
        {
            get => _filterSelectedOnly;
            set
            {
                if (_filterSelectedOnly == value) return;
                _filterSelectedOnly = value;
                OnPropertyChanged(nameof(FilterSelectedOnly));
                OnPropertyChanged(nameof(FilteredQuestions));
                MoveQuestionUpCommand.RaiseCanExecuteChanged();
                MoveQuestionDownCommand.RaiseCanExecuteChanged();
            }
        }

        private Question? _selectedQuestion;
        public Question? SelectedQuestion
        {
            get => _selectedQuestion;
            set
            {
                if (_selectedQuestion == value) return;
                _selectedQuestion = value;
                OnPropertyChanged(nameof(SelectedQuestion));
                RemoveQuestionCommand?.RaiseCanExecuteChanged();
                AddAnswerCommand?.RaiseCanExecuteChanged();
                RemoveAnswerCommand?.RaiseCanExecuteChanged();
            }
        }

        public RelayCommand BackCommand { get; }
        public AsyncRelayCommand SaveCommand { get; }
        public AsyncRelayCommand SaveAsCommand { get; }
        public RelayCommand AddQuestionCommand { get; }
        public AsyncRelayCommand RemoveQuestionCommand { get; }
        public AsyncRelayCommand RemoveQuestionItemCommand { get; }
        public RelayCommand MoveQuestionUpCommand { get; }
        public RelayCommand MoveQuestionDownCommand { get; }
        public RelayCommand AddAnswerCommand { get; }
        public RelayCommand RemoveAnswerCommand { get; }
        public RelayCommand DeselectAllCommand { get; }
        public RelayCommand SelectRandom20Command { get; }

        public EditorViewModel(MainViewModel main)
        {
            _main = main;

            foreach (var q in Questions)
                q.PropertyChanged += Question_PropertyChanged;
            Questions.CollectionChanged += Questions_CollectionChanged;

            BackCommand = new RelayCommand(_ => _main.NavigateToStart());
            SaveCommand = new AsyncRelayCommand(_ => SaveToDefaultAsync());
            SaveAsCommand = new AsyncRelayCommand(_ => SaveAsAsync());
            AddQuestionCommand = new RelayCommand(_ => AddQuestion());

            RemoveQuestionCommand = new AsyncRelayCommand(_ => RemoveQuestionAsync(SelectedQuestion), _ => SelectedQuestion != null);
            RemoveQuestionItemCommand = new AsyncRelayCommand(q => RemoveQuestionAsync(q as Question), q => q is Question);
            MoveQuestionUpCommand = new RelayCommand(q => MoveQuestion(q as Question, -1),
                                             q => CanMoveQuestion(q as Question, -1));
            MoveQuestionDownCommand = new RelayCommand(q => MoveQuestion(q as Question, 1),
                                             q => CanMoveQuestion(q as Question, 1));

            AddAnswerCommand = new RelayCommand(_ => AddAnswer(),
                                        _ => SelectedQuestion != null && SelectedQuestion.Answers.Count < 16);
            RemoveAnswerCommand = new RelayCommand(a => RemoveAnswer(a as Answer),
                                        a => SelectedQuestion != null && a is Answer);

            DeselectAllCommand = new RelayCommand(_ => DeselectAll());
            SelectRandom20Command = new RelayCommand(_ => SelectRandom20());

            SelectedQuestion = Questions.FirstOrDefault();
        }

        // ---------- Speichern ----------

        private async Task SaveToDefaultAsync()
        {
            AppDataPaths.EnsureUserDataDirectory();
            await SaveToAsync(AppDataPaths.UserQuestionsPath, showOkInfo: true);
        }

        private async Task SaveAsAsync()
        {
            var filePath = await _main.DialogService.SaveFileDialogAsync("Speichern unter…", "questions.json", "JSON-Dateien", new[] { "json" });
            if (!string.IsNullOrEmpty(filePath))
            {
                await SaveToAsync(filePath, showOkInfo: true);
            }
        }

        private async Task SaveToAsync(string path, bool showOkInfo)
        {
            try
            {
                var dir = Path.GetDirectoryName(path);
                if (!string.IsNullOrEmpty(dir))
                {
                    Directory.CreateDirectory(dir);
                }
                QuestionService.SaveToJson(path, Questions);
                if (showOkInfo)
                    await _main.DialogService.ShowInfoAsync("Speichern", $"Gespeichert: {path}");
            }
            catch (Exception ex)
            {
                await _main.DialogService.ShowErrorAsync("Fehler", $"Fehler beim Speichern: {ex.Message}");
            }
        }

        // ---------- Fragen & Antworten ----------

        private void AddQuestion()
        {
            var q = new Question
            {
                Text = "Neue Frage",
                Selected = true,
                Answers = new ObservableCollection<Answer>
                {
                    new() { Text = "Antwort 1", Correct = true },
                    new() { Text = "Antwort 2", Correct = false },
                },
            };
            Questions.Add(q);
            SelectedQuestion = q;
            OnPropertyChanged(nameof(FilteredQuestions));
            MoveQuestionUpCommand.RaiseCanExecuteChanged();
            MoveQuestionDownCommand.RaiseCanExecuteChanged();
        }

        private async Task RemoveQuestionAsync(Question? q)
        {
            if (q == null) return;

            var confirmed = await _main.DialogService.ShowConfirmAsync("Löschen bestätigen", "Diese Frage wirklich löschen?");
            if (!confirmed) return;

            var idx = Questions.IndexOf(q);
            Questions.Remove(q);

            if (ReferenceEquals(q, SelectedQuestion))
            {
                SelectedQuestion = Questions.Count == 0
                    ? null
                    : Questions[Math.Min(idx, Math.Max(0, Questions.Count - 1))];
            }

            OnPropertyChanged(nameof(FilteredQuestions));
            RemoveQuestionCommand.RaiseCanExecuteChanged();
            MoveQuestionUpCommand.RaiseCanExecuteChanged();
            MoveQuestionDownCommand.RaiseCanExecuteChanged();
        }

        private bool CanMoveQuestion(Question? q, int delta)
        {
            if (q == null) return false;
            IEnumerable<Question> list = FilterSelectedOnly ? Questions.Where(x => x.Selected) : Questions;
            var arr = list.ToList();
            int index = arr.IndexOf(q);
            if (index < 0) return false;
            int newIndex = index + delta;
            return newIndex >= 0 && newIndex < arr.Count;
        }

        private void MoveQuestion(Question? q, int delta)
        {
            if (q == null) return;
            if (FilterSelectedOnly)
            {
                var selected = Questions.Where(x => x.Selected).ToList();
                int index = selected.IndexOf(q);
                int targetIndex = index + delta;
                if (targetIndex < 0 || targetIndex >= selected.Count) return;
                var other = selected[targetIndex];
                int i = Questions.IndexOf(q);
                int j = Questions.IndexOf(other);
                Swap(i, j);
            }
            else
            {
                int oldIndex = Questions.IndexOf(q);
                int newIndex = oldIndex + delta;
                if (newIndex < 0 || newIndex >= Questions.Count) return;
                Questions.Move(oldIndex, newIndex);
            }
            OnPropertyChanged(nameof(FilteredQuestions));
            MoveQuestionUpCommand.RaiseCanExecuteChanged();
            MoveQuestionDownCommand.RaiseCanExecuteChanged();
        }

        private void Swap(int i, int j)
        {
            if (i == j) return;
            Questions.Move(i, j);
            Questions.Move(j > i ? j - 1 : j + 1, i);
        }

        private void AddAnswer()
        {
            if (SelectedQuestion == null) return;
            SelectedQuestion.Answers.Add(new Answer { Text = "Antwort", Correct = false });
            AddAnswerCommand.RaiseCanExecuteChanged();
            OnPropertyChanged(nameof(SelectedQuestion));
        }

        private void RemoveAnswer(Answer? a)
        {
            if (SelectedQuestion == null || a == null) return;
            SelectedQuestion.Answers.Remove(a);
            AddAnswerCommand.RaiseCanExecuteChanged();
            OnPropertyChanged(nameof(SelectedQuestion));
        }

        private void Questions_CollectionChanged(object? sender, NotifyCollectionChangedEventArgs e)
        {
            if (e.NewItems != null)
                foreach (Question q in e.NewItems)
                    q.PropertyChanged += Question_PropertyChanged;
            if (e.OldItems != null)
                foreach (Question q in e.OldItems)
                    q.PropertyChanged -= Question_PropertyChanged;
            OnPropertyChanged(nameof(FilteredQuestions));
            MoveQuestionUpCommand.RaiseCanExecuteChanged();
            MoveQuestionDownCommand.RaiseCanExecuteChanged();
        }

        private void Question_PropertyChanged(object? sender, PropertyChangedEventArgs e)
        {
            if (e.PropertyName == nameof(Question.Selected))
            {
                if (FilterSelectedOnly)
                    OnPropertyChanged(nameof(FilteredQuestions));
                MoveQuestionUpCommand.RaiseCanExecuteChanged();
                MoveQuestionDownCommand.RaiseCanExecuteChanged();
            }
        }

        // ---------- Auswahl-Tools ----------

        private void DeselectAll()
        {
            foreach (var q in Questions) q.Selected = false;
            OnPropertyChanged(nameof(Questions));
            OnPropertyChanged(nameof(FilteredQuestions));
        }

        private void SelectRandom20()
        {
            if (Questions.Count == 0) return;

            foreach (var q in Questions) q.Selected = false;

            int take = Math.Min(20, Questions.Count);
            var indices = Enumerable.Range(0, Questions.Count).ToArray();
            for (int i = indices.Length - 1; i > 0; i--)
            {
                int j = _rng.Next(i + 1);
                (indices[i], indices[j]) = (indices[j], indices[i]);
            }
            for (int k = 0; k < take; k++)
                Questions[indices[k]].Selected = true;

            OnPropertyChanged(nameof(Questions));
            OnPropertyChanged(nameof(FilteredQuestions));
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        private void OnPropertyChanged(string name)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));

        public void Dispose()
        {
            Questions.CollectionChanged -= Questions_CollectionChanged;
            foreach (var question in Questions)
                question.PropertyChanged -= Question_PropertyChanged;
        }
    }
}
