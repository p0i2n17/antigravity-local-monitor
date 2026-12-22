using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

namespace AntigravityMonitorLauncher
{
    internal static class Program
    {
        private const string MUTEX_NAME = "Local\\AntigravityLocalMonitor_SingleInstance_v1";

        private static string ProjectDir
        {
            get { return AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'); }
        }

        private static string ReadRuntimeUrl()
        {
            string urlFile = Path.Combine(ProjectDir, "runtime-url.txt");
            try
            {
                if (File.Exists(urlFile))
                {
                    string txt = File.ReadAllText(urlFile).Trim();
                    if (!string.IsNullOrEmpty(txt) && txt.StartsWith("http://127.0.0.1:"))
                    {
                        return txt;
                    }
                }
            }
            catch { }
            return "http://127.0.0.1:19488";
        }

        private static bool IsHealthy(string baseUrl)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(baseUrl + "/api/health");
                req.Method = "GET";
                req.Proxy = null; // Bypass Windows WPAD proxy discovery for 127.0.0.1
                req.Timeout = 800;
                req.ReadWriteTimeout = 800;
                using (HttpWebResponse res = (HttpWebResponse)req.GetResponse())
                {
                    return res.StatusCode == HttpStatusCode.OK;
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
                if (File.Exists(c)) return c;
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
                if (File.Exists(c)) return c;
            }
            return null;
        }

        private static void OpenStandaloneWindow(string url)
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

        private static Icon LoadAppIcon()
        {
            string[] candidates = new string[]
            {
                Path.Combine(ProjectDir, "assets", "icon.ico"),
                Path.Combine(ProjectDir, "antigravity.ico")
            };
            foreach (string icoPath in candidates)
            {
                try
                {
                    if (File.Exists(icoPath)) return new Icon(icoPath);
                }
                catch { }
            }
            return SystemIcons.Application;
        }

        [STAThread]
        private static void Main()
        {
            bool createdNew;
            using (Mutex mutex = new Mutex(true, MUTEX_NAME, out createdNew))
            {
                string url = ReadRuntimeUrl();

                // Already running: just pop open the standalone window and exit launcher copy
                if (!createdNew)
                {
                    if (IsHealthy(url))
                    {
                        OpenStandaloneWindow(url);
                        return;
                    }
                }

                string serverScript = Path.Combine(ProjectDir, "src", "server.mjs");
                if (!File.Exists(serverScript))
                {
                    MessageBox.Show(
                        "找不到伺服器檔案：\n" + serverScript,
                        "Antigravity 獨立監控面板",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                Process ownedServer = null;
                try
                {
                    if (!IsHealthy(url))
                    {
                        ProcessStartInfo nodePsi = new ProcessStartInfo
                        {
                            FileName = FindNodeExe(),
                            Arguments = "\"" + serverScript + "\"",
                            WorkingDirectory = ProjectDir,
                            UseShellExecute = false,
                            CreateNoWindow = true,
                            WindowStyle = ProcessWindowStyle.Hidden
                        };
                        ownedServer = Process.Start(nodePsi);

                        bool ready = false;
                        for (int i = 0; i < 40; i++)
                        {
                            Thread.Sleep(200);
                            url = ReadRuntimeUrl();
                            if (IsHealthy(url))
                            {
                                ready = true;
                                break;
                            }
                        }

                        if (!ready)
                        {
                            MessageBox.Show(
                                "本機監控伺服器啟動逾時，請確認電腦已安裝 Node.js。",
                                "Antigravity 獨立監控面板",
                                MessageBoxButtons.OK,
                                MessageBoxIcon.Warning
                            );
                            return;
                        }
                    }

                    // Open the standalone desktop window immediately
                    OpenStandaloneWindow(url);

                    // Run clean Windows tray host so user can reopen anytime or exit cleanly
                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);

                    NotifyIcon tray = new NotifyIcon();
                    tray.Icon = LoadAppIcon();
                    tray.Text = "Antigravity 獨立監控面板（純本機）";
                    tray.Visible = true;

                    ContextMenuStrip menu = new ContextMenuStrip();
                    ToolStripMenuItem openItem = new ToolStripMenuItem("開啟監控視窗");
                    openItem.Click += (s, e) => OpenStandaloneWindow(ReadRuntimeUrl());

                    ToolStripMenuItem exitItem = new ToolStripMenuItem("結束監控程式");
                    exitItem.Click += (s, e) =>
                    {
                        tray.Visible = false;
                        tray.Dispose();
                        Application.Exit();
                    };

                    menu.Items.Add(openItem);
                    menu.Items.Add(new ToolStripSeparator());
                    menu.Items.Add(exitItem);
                    tray.ContextMenuStrip = menu;
                    tray.DoubleClick += (s, e) => OpenStandaloneWindow(ReadRuntimeUrl());

                    Application.Run();
                }
                catch (Exception ex)
                {
                    MessageBox.Show(
                        "啟動失敗：" + ex.Message,
                        "Antigravity 獨立監控面板",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                }
                finally
                {
                    if (ownedServer != null)
                    {
                        try
                        {
                            if (!ownedServer.HasExited) ownedServer.Kill();
                        }
                        catch { }
                        try { ownedServer.Dispose(); } catch { }
                    }
                }
            }
        }
    }
}
