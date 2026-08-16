using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Platform.Storage;
using RiskierWas.Views;

namespace RiskierWas.Services
{
    public class DialogService : IDialogService
    {
        private static Window? GetMainWindow()
        {
            if (Application.Current?.ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
            {
                return desktop.MainWindow;
            }
            return null;
        }

        public async Task<string?> OpenFileDialogAsync(string title, string filterName, string[] extensions)
        {
            var window = GetMainWindow();
            if (window == null) return null;

            var patterns = extensions.Select(ext => $"*.{ext.TrimStart('.')}").ToList();
            var files = await window.StorageProvider.OpenFilePickerAsync(new FilePickerOpenOptions
            {
                Title = title,
                AllowMultiple = false,
                FileTypeFilter = new List<FilePickerFileType>
                {
                    new(filterName) { Patterns = patterns }
                }
            });

            if (files.Count > 0)
            {
                return files[0].TryGetLocalPath();
            }
            return null;
        }

        public async Task<string?> SaveFileDialogAsync(string title, string defaultFileName, string filterName, string[] extensions)
        {
            var window = GetMainWindow();
            if (window == null) return null;

            var patterns = extensions.Select(ext => $"*.{ext.TrimStart('.')}").ToList();
            var file = await window.StorageProvider.SaveFilePickerAsync(new FilePickerSaveOptions
            {
                Title = title,
                SuggestedFileName = defaultFileName,
                DefaultExtension = extensions.FirstOrDefault()?.TrimStart('.'),
                FileTypeChoices = new List<FilePickerFileType>
                {
                    new(filterName) { Patterns = patterns }
                }
            });

            return file?.TryGetLocalPath();
        }

        public async Task ShowInfoAsync(string title, string message)
        {
            var window = GetMainWindow();
            var dialog = new DialogWindow();
            dialog.Configure(title, message, isConfirmation: false, okText: "OK");
            if (window != null)
                await dialog.ShowDialog(window);
            else
                dialog.Show();
        }

        public async Task ShowErrorAsync(string title, string message)
        {
            var window = GetMainWindow();
            var dialog = new DialogWindow();
            dialog.Configure(title, message, isConfirmation: false, okText: "OK");
            if (window != null)
                await dialog.ShowDialog(window);
            else
                dialog.Show();
        }

        public async Task<bool> ShowConfirmAsync(string title, string message)
        {
            var window = GetMainWindow();
            var dialog = new DialogWindow();
            dialog.Configure(title, message, isConfirmation: true, okText: "Ja", cancelText: "Nein");
            if (window != null)
            {
                var result = await dialog.ShowDialog<bool>(window);
                return result;
            }
            return false;
        }
    }
}
