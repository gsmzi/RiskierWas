using Avalonia.Controls;
using Avalonia.Interactivity;

namespace RiskierWas.Views
{
    public partial class DialogWindow : Window
    {
        public bool Result { get; private set; }

        public DialogWindow()
        {
            InitializeComponent();
            OkButton.Click += OnOkClick;
            CancelButton.Click += OnCancelClick;
        }

        public void Configure(string title, string message, bool isConfirmation, string okText = "OK", string cancelText = "Abbrechen")
        {
            Title = title;
            TitleText.Text = title;
            MessageText.Text = message;

            if (isConfirmation)
            {
                CancelButton.IsVisible = true;
                CancelButton.Content = cancelText;
                OkButton.Content = okText;
            }
            else
            {
                CancelButton.IsVisible = false;
                OkButton.Content = okText;
            }
        }

        private void OnOkClick(object? sender, RoutedEventArgs e)
        {
            Result = true;
            Close(true);
        }

        private void OnCancelClick(object? sender, RoutedEventArgs e)
        {
            Result = false;
            Close(false);
        }
    }
}
