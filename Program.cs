using System;
using System.IO;
using Avalonia;
using RiskierWas.Services;

namespace RiskierWas
{
    internal sealed class Program
    {
        [STAThread]
        public static void Main(string[] args)
        {
            AppDomain.CurrentDomain.UnhandledException += (s, e) =>
            {
                try
                {
                    AppDataPaths.EnsureUserDataDirectory();
                    File.WriteAllText(AppDataPaths.CrashLogPath, e.ExceptionObject?.ToString() ?? "Unknown crash");
                }
                catch { }
            };

            BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);
        }

        public static AppBuilder BuildAvaloniaApp()
            => AppBuilder.Configure<App>()
                .UsePlatformDetect()
                .WithInterFont()
                .LogToTrace();
    }
}
