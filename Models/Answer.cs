using System.ComponentModel;
using System.Text.Json.Serialization;

namespace RiskierWas.Models
{
    public class Answer : INotifyPropertyChanged
    {
        private string _text = string.Empty;
        private bool _correct;
        private string? _comment;
        private bool _revealed;

        public string Text { get => _text; set { value ??= string.Empty; if (_text != value) { _text = value; OnPropertyChanged(nameof(Text)); } } }
        public bool Correct { get => _correct; set { if (_correct != value) { _correct = value; OnPropertyChanged(nameof(Correct)); } } }
        public string? Comment { get => _comment; set { if (_comment != value) { _comment = value; OnPropertyChanged(nameof(Comment)); } } }
        [JsonIgnore]
        public bool Revealed { get => _revealed; set { if (_revealed != value) { _revealed = value; OnPropertyChanged(nameof(Revealed)); } } }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged(string name) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
