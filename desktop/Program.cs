using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Rubber Calib")]
[assembly: AssemblyProduct("Rubber Calib")]
[assembly: AssemblyVersion("0.8.0.0")]
[assembly: AssemblyFileVersion("0.8.0.0")]

internal static class Program {
    internal static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RubberCalib");
    internal static readonly string Run = Path.Combine(Home, "Sessions", Guid.NewGuid().ToString("N"));
    internal static bool Test;
    internal static int Result = 1;
    [STAThread]
    static int Main(string[] args) {
        Test = args.Length == 1 && args[0] == "--self-test";
        try {
            Directory.CreateDirectory(Run);
            using (var file = Assembly.GetExecutingAssembly().GetManifestResourceStream("package"))
            using (var zip = new ZipArchive(file, ZipArchiveMode.Read)) {
                zip.ExtractToDirectory(Run);
            }
            AppDomain.CurrentDomain.AssemblyResolve += delegate(object source, ResolveEventArgs e) {
                var name = new AssemblyName(e.Name).Name;
                if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
                return Assembly.Load(File.ReadAllBytes(Path.Combine(Run, name + ".dll")));
            };
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Launch();
        } catch (Exception e) { Fail(e); }
        finally {
            // Only the uniquely generated session directory belongs to this process.
            try { if (Directory.Exists(Run)) Directory.Delete(Run, true); }
            catch (IOException) {} catch (UnauthorizedAccessException) {}
        }
        return Result;
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Launch() {
        // Keep the native loader in a stable, content-addressed folder while it is mapped.
        string file = Path.Combine(Run, "WebView2Loader.dll");
        string loader;
        using (var sha = System.Security.Cryptography.SHA256.Create())
            loader = Path.Combine(Home, "Runtime", BitConverter.ToString(sha.ComputeHash(File.ReadAllBytes(file))).Replace("-", ""));
        Directory.CreateDirectory(loader);
        var native = Path.Combine(loader, "WebView2Loader.dll");
        try { File.Move(file, native); }
        catch (IOException) {
            if (!File.Exists(native) || !System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(native), File.ReadAllBytes(file))) throw;
        }
        CoreWebView2Environment.SetLoaderDllFolderPath(loader);
        Application.Run(new Workspace("https://rubbercalib.example/index.html"));
    }
    internal static void Fail(Exception error) {
        Result = 1;
        if (Test) File.WriteAllText(Path.Combine(Home,"self-test.log"), error.ToString());
        else MessageBox.Show("Rubber Calib could not start. Check that Microsoft Edge WebView2 Runtime is installed.\n\n" + error.Message,
                             "Rubber Calib", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

internal class Workspace : Form {
    readonly WebView2 view = new WebView2();
    readonly string start;
    readonly Timer timeout = new Timer { Interval = 45000 };
    const string Host = "rubbercalib.example";
    public Workspace(string url) {
        start = url;
        Text = "Rubber Calib";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        var screen = Screen.FromPoint(Cursor.Position).WorkingArea;
        Size = new Size(Math.Min(1540, screen.Width), Math.Min(1030, screen.Height));
        MinimumSize = new Size(680,480);
        if (Program.Test) {
            ShowInTaskbar = false;
            Opacity = 0;
            timeout.Tick += delegate { timeout.Stop(); Abort(new TimeoutException("App self-test exceeded 45 seconds.")); };
            timeout.Start();
        }
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        FormClosed += delegate { timeout.Dispose(); };
    }
    void Abort(Exception ex) { Program.Fail(ex); Close(); }
    static bool Local(Uri uri) { return uri.Scheme == "https" && uri.Host == Host && uri.IsDefaultPort; }
    static void External(Uri uri) {
        if (uri.Scheme != "https" && uri.Scheme != "http") return;
        try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
        catch (Exception e) { MessageBox.Show(e.Message, "Rubber Calib"); }
    }
    protected override async void OnShown(EventArgs e) {
        base.OnShown(e);
        try {
            var profile = Path.Combine(Program.Home, Program.Test ? "TestProfile" : "Profile");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            var web = view.CoreWebView2;
            web.SetVirtualHostNameToFolderMapping(Host,Path.Combine(Program.Run,"site"),CoreWebView2HostResourceAccessKind.Deny);
            web.Settings.AreHostObjectsAllowed = false;
            web.Settings.IsWebMessageEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            web.DocumentTitleChanged += delegate { Text = web.DocumentTitle; };
            web.NavigationStarting += (s,a) => {
                Uri u;
                if (!Uri.TryCreate(a.Uri,UriKind.Absolute,out u)) { a.Cancel=true; return; }
                if (Local(u) || u.Scheme == "blob") return;
                a.Cancel = true;
                if (a.IsUserInitiated) External(u);
            };
            web.NewWindowRequested += (s,a) => {
                a.Handled = true;
                Uri u;
                if (!Uri.TryCreate(a.Uri,UriKind.Absolute,out u)) return;
                if (Local(u)) new Workspace(u.AbsoluteUri).Show(this);
                else if (a.IsUserInitiated) External(u);
            };
            web.DownloadStarting += Download;
            if (Program.Test) web.NavigationCompleted += Check;
            else Program.Result = 0;
            web.Navigate(start);
        } catch (Exception ex) { if (!IsDisposed) Abort(ex); }
    }
    void Download(object sender, CoreWebView2DownloadStartingEventArgs e) {
        var wait = e.GetDeferral();
        e.Handled = true;
        BeginInvoke(new Action(delegate {
            try {
                if (Program.Test) {
                    e.ResultFilePath = Path.Combine(Program.Run,"verify.inp");
                    var op = e.DownloadOperation;
                    op.StateChanged += delegate {
                        if (op.State == CoreWebView2DownloadState.InProgress) return;
                        BeginInvoke(new Action(delegate {
                            try {
                                if (op.State != CoreWebView2DownloadState.Completed ||
                                    !File.ReadAllText(op.ResultFilePath).Contains("*HYPERELASTIC, YEOH"))
                                    throw new Exception("Unexpected exported material.");
                                File.WriteAllText(Path.Combine(Program.Home,"self-test.log"),"PASS: loaded, fitted all five laws and saved Yeoh material.");
                                Program.Result = 0;
                                Close();
                            } catch (Exception ex) { Abort(ex); }
                        }));
                    };
                } else {
                    using (var dialog = new SaveFileDialog { FileName = Path.GetFileName(e.ResultFilePath), OverwritePrompt = true }) {
                        if (dialog.ShowDialog(this) == DialogResult.OK) e.ResultFilePath = dialog.FileName;
                        else e.Cancel = true;
                    }
                }
            } catch (Exception ex) { e.Cancel = true; Abort(ex); }
            finally { wait.Complete(); }
        }));
    }
    async void Check(object sender, CoreWebView2NavigationCompletedEventArgs e) {
        try {
            if (!e.IsSuccess) throw new Exception(e.WebErrorStatus.ToString());
            string result = await view.CoreWebView2.ExecuteScriptAsync(@"(()=>{
                document.getElementById('run').click();
                if (Rubber.fit(Rubber.coupons(document.querySelector('#data').value)).filter(m=>!m.error).length!==5 ||
                    !document.querySelector('#card').textContent.includes('*HYPERELASTIC, YEOH') ||
                    !document.querySelector('.rcChart') || !document.querySelector('#navigation')) return false;
                const pick=document.querySelector('#activeModel');
                if (!pick || pick.options.length!==5 || !document.querySelector('#finder')) return false;
                for (const [id,law] of [['neo','NEO HOOKE'],['mr','MOONEY-RIVLIN'],['ogden','OGDEN, N=2'],['ab','ARRUDA-BOYCE'],['yeoh','YEOH']]) {
                    pick.value=id;
                    pick.dispatchEvent(new Event('change'));
                    if (!document.querySelector('#card').textContent.includes('*HYPERELASTIC, '+law)) return false;
                }
                document.querySelector('#download').click();
                return true;
            })()");
            if (!IsDisposed && result != "true") throw new Exception("Page self-test failed: "+result);
        } catch (Exception ex) { if (!IsDisposed) Abort(ex); }
    }
}
