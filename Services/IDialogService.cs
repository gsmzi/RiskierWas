using System.Threading.Tasks;

namespace RiskierWas.Services
{
    public interface IDialogService
    {
        Task<string?> OpenFileDialogAsync(string title, string filterName, string[] extensions);
        Task<string?> SaveFileDialogAsync(string title, string defaultFileName, string filterName, string[] extensions);
        Task ShowInfoAsync(string title, string message);
        Task ShowErrorAsync(string title, string message);
        Task<bool> ShowConfirmAsync(string title, string message);
    }
}
