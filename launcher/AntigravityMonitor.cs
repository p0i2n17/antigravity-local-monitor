using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Antigravity Local Monitor")]
[assembly: AssemblyDescription("Zero-injection read-only local desktop monitor for Google Antigravity.")]
[assembly: AssemblyConfiguration("Release")]
[assembly: AssemblyCompany("p0i2n17 Open Source")]
[assembly: AssemblyProduct("Antigravity Local Monitor")]
[assembly: AssemblyCopyright("Copyright (c) 2026 p0i2n17 (MIT License)")]
[assembly: AssemblyTrademark("")]
[assembly: AssemblyVersion("1.2.2.0")]
[assembly: AssemblyFileVersion("1.2.2.0")]

namespace AntigravityMonitorLauncher
{
    internal sealed class MonitorTrayContext : ApplicationContext
    {
        private readonly string _projectDir;
        private readonly NotifyIcon _trayIcon;
        private readonly Process _ownedServer;

        public MonitorTrayContext(string projectDir, Process ownedServer)
        {
            _projectDir = projectDir;
            _ownedServer = ownedServer;

            ContextMenuStrip menu = new ContextMenuStrip();

            ToolStripMenuItem openItem = new ToolStripMenuItem("Open Monitor Window");
            openItem.Click += OnOpenClick;

            ToolStripMenuItem exitItem = new ToolStripMenuItem("Exit Monitor");
            exitItem.Click += OnExitClick;

            menu.Items.Add(openItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(exitItem);

            _trayIcon = new NotifyIcon
            {
                Icon = Program.LoadAppIcon(_projectDir),
                Text = "Antigravity Local Monitor",
                ContextMenuStrip = menu,
                Visible = true
            };
            _trayIcon.DoubleClick += OnOpenClick;
        }

        private void OnOpenClick(object sender, EventArgs e)
        {
            string url = Program.ReadRuntimeUrl(_projectDir);
            Program.OpenStandaloneWindow(url);
        }

        private void OnExitClick(object sender, EventArgs e)
        {
            ExitThread();
        }

        protected override void ExitThreadCore()
        {
            try
            {
                _trayIcon.Visible = false;
                _trayIcon.Dispose();
            }
            catch
            {
            }

            if (_ownedServer != null)
            {
                try
                {
                    if (!_ownedServer.HasExited)
                    {
                        _ownedServer.Kill();
                    }
                }
                catch
                {
                }
                try
                {
                    _ownedServer.Dispose();
                }
                catch
                {
                }
            }

            base.ExitThreadCore();
        }
    }

    internal static class Program
    {
        private const string MutexName = "Local\\AntigravityLocalMonitor_SingleInstance_v1";

        internal static string ReadRuntimeUrl(string projectDir)
        {
            string urlFile = Path.Combine(projectDir, "runtime-url.txt");
            try
            {
                if (File.Exists(urlFile))
                {
                    string[] lines = File.ReadAllLines(urlFile);
                    if (lines.Length > 0)
                    {
                        string txt = lines[0].Trim();
                        if (txt.StartsWith("http://127.0.0.1:", StringComparison.Ordinal))
                        {
                            return txt;
                        }
                    }
                }
            }
            catch
            {
            }
            return "http://127.0.0.1:19488";
        }

        private static bool IsRecordedServerRunning(string projectDir)
        {
            string urlFile = Path.Combine(projectDir, "runtime-url.txt");
            try
            {
                if (!File.Exists(urlFile))
                {
                    return false;
                }
                string[] lines = File.ReadAllLines(urlFile);
                if (lines.Length < 2)
                {
                    return false;
                }
                int pid;
                if (!int.TryParse(lines[1].Trim(), out pid) || pid <= 0)
                {
                    return false;
                }
                using (Process p = Process.GetProcessById(pid))
                {
                    return !p.HasExited && string.Equals(p.ProcessName, "node", StringComparison.OrdinalIgnoreCase);
                }
            }
            catch
            {
                return false;
            }
        }

        private static string FindNodeExe()
        {
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string[] candidates = new string[]
            {
                Path.Combine(pf, "nodejs", "node.exe"),
                Path.Combine(pf86, "nodejs", "node.exe")
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c))
                {
                    return c;
                }
            }
            return "node.exe";
        }

        private static string FindAppHostBrowser()
        {
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] candidates = new string[]
            {
                Path.Combine(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(localApp, "Google", "Chrome", "Application", "chrome.exe")
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c))
                {
                    return c;
                }
            }
            return null;
        }

        internal static void OpenStandaloneWindow(string url)
        {
            string hostBrowser = FindAppHostBrowser();
            if (!string.IsNullOrEmpty(hostBrowser))
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AntigravityLocalMonitor",
                    "AppProfile"
                );
                Directory.CreateDirectory(profileDir);

                ProcessStartInfo appPsi = new ProcessStartInfo
                {
                    FileName = hostBrowser,
                    Arguments = string.Format(
                        "--app={0} --user-data-dir=\"{1}\" --window-size=1280,860 --no-first-run --no-default-browser-check",
                        url,
                        profileDir
                    ),
                    UseShellExecute = false
                };
                Process.Start(appPsi);
            }
            else
            {
                Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            }
        }

        internal static Icon LoadAppIcon(string projectDir)
        {
            string[] candidates = new string[]
            {
                Path.Combine(projectDir, "assets", "icon.ico"),
                Path.Combine(projectDir, "antigravity.ico")
            };
            foreach (string icoPath in candidates)
            {
                try
                {
                    if (File.Exists(icoPath))
                    {
                        return new Icon(icoPath);
                    }
                }
                catch
                {
                }
            }
            return SystemIcons.Application;
        }

        [STAThread]
        private static void Main()
        {
            string projectDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            bool createdNew;
            using (Mutex mutex = new Mutex(true, MutexName, out createdNew))
            {
                if (!createdNew && IsRecordedServerRunning(projectDir))
                {
                    OpenStandaloneWindow(ReadRuntimeUrl(projectDir));
                    return;
                }

                string serverScript = Path.Combine(projectDir, "src", "server.mjs");
                if (!File.Exists(serverScript))
                {
                    MessageBox.Show(
                        "Cannot find server entry file:\n" + serverScript,
                        "Antigravity Local Monitor",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                Process ownedServer = null;
                try
                {
                    if (!IsRecordedServerRunning(projectDir))
                    {
                        string urlFile = Path.Combine(projectDir, "runtime-url.txt");
                        try { if (File.Exists(urlFile)) File.Delete(urlFile); } catch { }

                        ProcessStartInfo nodePsi = new ProcessStartInfo
                        {
                            FileName = FindNodeExe(),
                            Arguments = "\"" + serverScript + "\"",
                            WorkingDirectory = projectDir,
                            UseShellExecute = false,
                            CreateNoWindow = true
                        };
                        ownedServer = Process.Start(nodePsi);

                        bool ready = false;
                        for (int i = 0; i < 40; i++)
                        {
                            Thread.Sleep(200);
                            if (IsRecordedServerRunning(projectDir))
                            {
                                ready = true;
                                break;
                            }
                        }

                        if (!ready)
                        {
                            MessageBox.Show(
                                "Local monitor server timed out during startup. Please ensure Node.js >= 22 is installed.",
                                "Antigravity Local Monitor",
                                MessageBoxButtons.OK,
                                MessageBoxIcon.Warning
                            );
                            return;
                        }
                    }

                    OpenStandaloneWindow(ReadRuntimeUrl(projectDir));

                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);
                    Application.Run(new MonitorTrayContext(projectDir, ownedServer));
                }
                catch (Exception ex)
                {
                    if (ownedServer != null)
                    {
                        try { if (!ownedServer.HasExited) ownedServer.Kill(); } catch { }
                    }
                    MessageBox.Show(
                        "Failed to start monitor: " + ex.Message,
                        "Antigravity Local Monitor",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                }
            }
        }
    }
}
