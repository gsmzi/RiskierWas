using System;
using System.IO;

namespace RiskierWas.Services
{
    public static class AppDataPaths
    {
        private const string ApplicationDirectoryName = "RiskierWas";

        public static string UserDataDirectory
        {
            get
            {
                var root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                if (string.IsNullOrWhiteSpace(root))
                {
                    root = AppContext.BaseDirectory;
                }

                return Path.Combine(root, ApplicationDirectoryName);
            }
        }

        public static string UserQuestionsPath => Path.Combine(UserDataDirectory, "questions.json");

        public static string BundledQuestionsPath => Path.Combine(AppContext.BaseDirectory, "Data", "questions.json");

        public static string CrashLogPath => Path.Combine(UserDataDirectory, "crash.log");

        public static void EnsureUserDataDirectory() => Directory.CreateDirectory(UserDataDirectory);
    }
}
