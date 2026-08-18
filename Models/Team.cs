using System.ComponentModel;

namespace RiskierWas.Models
{
    public class Team : INotifyPropertyChanged
    {
        private string _name = string.Empty;
        private int _score;
        // Punkte der aktuellen Runde. Gehen bei falscher Antwort verloren.
        // Erst bei "Weitergeben" werden sie dauerhaft gutgeschrieben.
        private int _pendingScore;
        public int PendingScore
        {
            get => _pendingScore;
            set { if (_pendingScore != value) { _pendingScore = value; OnPropertyChanged(nameof(PendingScore)); } }
        }

        private bool _isActive;
        public bool IsActive
        {
            get => _isActive;
            set { if (_isActive != value) { _isActive = value; OnPropertyChanged(nameof(IsActive)); } }
        }

        public string Name { get => _name; set { value ??= string.Empty; if (_name != value) { _name = value; OnPropertyChanged(nameof(Name)); } } }
        public int Score { get => _score; set { if (_score != value) { _score = value; OnPropertyChanged(nameof(Score)); } } }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
