using System;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;
using Windows.Data.Json;
using Windows.Storage;
using Windows.UI.Core;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

namespace YouTubeTV
{
    public sealed partial class MainPage : Page
    {
        // If YouTube shows "Something went wrong", try a different TV user agent here.
        private const string UserAgent =
            "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36";

        private const string StartUrl = "https://www.youtube.com/tv";

        // The GitHub repository the app checks for newer releases (owner/name).
        // Release tags are v1.0.<build>, matching package version 1.0.<build>.0.
        private const string UpdateRepo = "RenTulu/YouTube-uwp";

        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(8) };
        private static readonly string[] SbCategories = { "sponsor", "selfpromo", "interaction", "intro", "outro", "preview", "music_offtopic" };

        public MainPage()
        {
            InitializeComponent();

            // Controller B button = back (handled in patcher.js as Escape).
            SystemNavigationManager.GetForCurrentView().BackRequested += async (s, a) =>
            {
                a.Handled = true;
                try
                {
                    if (Web.CoreWebView2 != null)
                        await Web.CoreWebView2.ExecuteScriptAsync("window.__ytBack && window.__ytBack()");
                }
                catch { }
            };

            Loaded += async (s, e) =>
            {
                HideCursor();
                SetupKeys();
                try { Window.Current.Activated += (s2, a2) => HideCursor(); } catch { }
                await InitializeWebView();
            };
        }

        // The app never needs a mouse pointer: turn off the Xbox pointer and any cursor.
        private void HideCursor()
        {
            // "Auto" is what makes the Xbox draw its pointer over web content, so use "WhenRequested"
            // and make sure no control asks for it.
            try { Application.Current.RequiresPointerMode = ApplicationRequiresPointerMode.WhenRequested; } catch { }
            try { RequiresPointer = Windows.UI.Xaml.Controls.RequiresPointer.Never; } catch { }
            try { Web.RequiresPointer = Windows.UI.Xaml.Controls.RequiresPointer.Never; } catch { }
            try { Window.Current.CoreWindow.PointerCursor = null; } catch { }
        }

        // F2 / controller View button also reach the page through the app, in case the page
        // does not have keyboard focus.
        private void SetupKeys()
        {
            try
            {
                Window.Current.CoreWindow.KeyDown += async (s, a) =>
                {
                    string name = null;
                    string nav = null;
                    switch (a.VirtualKey)
                    {
                        case Windows.System.VirtualKey.GamepadView: name = "View"; break;
                        case Windows.System.VirtualKey.GamepadMenu: name = "Menu"; break;
                        case Windows.System.VirtualKey.Up: nav = "ArrowUp"; break;
                        case Windows.System.VirtualKey.Down: nav = "ArrowDown"; break;
                        case Windows.System.VirtualKey.Left: nav = "ArrowLeft"; break;
                        case Windows.System.VirtualKey.Right: nav = "ArrowRight"; break;
                        case Windows.System.VirtualKey.Enter: nav = "Enter"; break;
                        case Windows.System.VirtualKey.Space: nav = " "; break;
                        case Windows.System.VirtualKey.Escape: nav = "Escape"; break;
                        case Windows.System.VirtualKey.Back: nav = "Backspace"; break;
                        case Windows.System.VirtualKey.Tab: nav = "Tab"; break;
                        case Windows.System.VirtualKey.PageUp: nav = "PageUp"; break;
                        case Windows.System.VirtualKey.PageDown: nav = "PageDown"; break;
                        case Windows.System.VirtualKey.Home: nav = "Home"; break;
                        case Windows.System.VirtualKey.End: nav = "End"; break;
                        case Windows.System.VirtualKey.K: nav = "k"; break;
                        case Windows.System.VirtualKey.J: nav = "j"; break;
                        case Windows.System.VirtualKey.L: nav = "l"; break;
                        case Windows.System.VirtualKey.M: nav = "m"; break;
                        case Windows.System.VirtualKey.F: nav = "f"; break;
                        case Windows.System.VirtualKey.C: nav = "c"; break;
                        default:
                            if (a.VirtualKey >= Windows.System.VirtualKey.F1 && a.VirtualKey <= Windows.System.VirtualKey.F12)
                                name = "F" + ((int)a.VirtualKey - (int)Windows.System.VirtualKey.F1 + 1);
                            break;
                    }

                    if (name != null || nav != null)
                    {
                        try
                        {
                            if (Web.CoreWebView2 != null)
                            {
                                if (name != null)
                                    await Web.CoreWebView2.ExecuteScriptAsync("window.__ytKeyName && window.__ytKeyName('" + name + "')");
                                if (nav != null)
                                {
                                    bool shift = Window.Current.CoreWindow.GetKeyState(Windows.System.VirtualKey.Shift).HasFlag(CoreVirtualKeyStates.Down);
                                    string keyJs = nav == " " ? " " : nav;
                                    await Web.CoreWebView2.ExecuteScriptAsync("window.__ytNavKey && window.__ytNavKey('" + keyJs + "'," + (shift ? "true" : "false") + ")");
                                }
                            }
                        }
                        catch { }
                    }
                };
            }
            catch { }
        }

        private async System.Threading.Tasks.Task InitializeWebView()
        {
            try
            {
                await Web.EnsureCoreWebView2Async();
                var core = Web.CoreWebView2;

                core.Settings.UserAgent = UserAgent;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.WebMessageReceived += OnWebMessage;

                var file = await StorageFile.GetFileFromApplicationUriAsync(new Uri("ms-appx:///Assets/patcher.js"));
                var js = await FileIO.ReadTextAsync(file);
                await core.AddScriptToExecuteOnDocumentCreatedAsync(js);

                core.NavigationCompleted += (sender, args) =>
                {
                    Status.Text = args.IsSuccess ? "" : "Load failed: " + args.WebErrorStatus;
                    Web.Focus(FocusState.Programmatic);   // give the page keyboard focus
                    HideCursor();
                };

                core.Navigate(StartUrl);
            }
            catch (Exception ex)
            {
                Status.Text = "Failed to start WebView2: " + ex.Message;
            }
        }

        // Update notice: compare this app's version with the newest GitHub release and tell the page.
        private async System.Threading.Tasks.Task CheckForUpdate()
        {
            string reply;
            try
            {
                var v = Windows.ApplicationModel.Package.Current.Id.Version;
                var cur = v.Major + "." + v.Minor + "." + v.Build;

                var req = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/repos/" + UpdateRepo + "/releases/latest");
                req.Headers.UserAgent.ParseAdd("YouTubeReVanced-UpdateCheck");
                req.Headers.Accept.ParseAdd("application/vnd.github+json");
                var resp = await Http.SendAsync(req);
                // Unauthenticated GitHub calls are rate-limited. Treat that, and any other
                // failed response, as "could not check" so the app keeps running offline.
                if ((int)resp.StatusCode == 403 || (int)resp.StatusCode == 429)
                {
                    reply = "{\"t\":\"upd\",\"error\":true,\"reason\":\"rate\"}";
                }
                else if (!resp.IsSuccessStatusCode)
                {
                    reply = "{\"t\":\"upd\",\"error\":true,\"reason\":\"http\"}";
                }
                else
                {
                    var obj = JsonObject.Parse(await resp.Content.ReadAsStringAsync());
                    var tag = obj.GetNamedString("tag_name", "");
                    var m = Regex.Match(tag, @"^v?(\d+)\.(\d+)\.(\d+)");
                    if (!m.Success) throw new Exception("tag");

                    int a = int.Parse(m.Groups[1].Value), b = int.Parse(m.Groups[2].Value), c = int.Parse(m.Groups[3].Value);
                    // Package version is 1.0.<build>.0 and the release tag is v1.0.<build>.
                    bool newer = a > v.Major || (a == v.Major && (b > v.Minor || (b == v.Minor && c > v.Build)));
                    string page = obj.GetNamedString("html_url", "https://github.com/" + UpdateRepo + "/releases/tag/" + tag);
                    string zip = "https://github.com/" + UpdateRepo + "/releases/download/" + tag + "/YouTubeReVanced-Xbox.zip";
                    if (obj.ContainsKey("assets"))
                    {
                        foreach (var asset in obj.GetNamedArray("assets"))
                        {
                            var item = asset.GetObject();
                            if (item.GetNamedString("name", "") == "YouTubeReVanced-Xbox.zip")
                                zip = item.GetNamedString("browser_download_url", zip);
                        }
                    }
                    reply = "{\"t\":\"upd\",\"tag\":\"v" + a + "." + b + "." + c + "\",\"cur\":\"" + cur +
                            "\",\"newer\":" + (newer ? "true" : "false") +
                            ",\"page\":\"" + page.Replace("\"", "") +
                            "\",\"zip\":\"" + zip.Replace("\"", "") + "\"}";
                }
            }
            catch
            {
                reply = "{\"t\":\"upd\",\"error\":true,\"reason\":\"offline\"}";
            }

            try { Web.CoreWebView2.PostWebMessageAsJson(reply); } catch { }
        }

        // SponsorBlock: the page asks for segments, the app fetches them and sends them back.
        private async void OnWebMessage(CoreWebView2 sender, CoreWebView2WebMessageReceivedEventArgs a)
        {
            try
            {
                var msg = JsonObject.Parse(a.WebMessageAsJson);
                var kind = msg.GetNamedString("t", "");
                if (kind == "upd") { await CheckForUpdate(); return; }
                if (kind != "sb") return;

                var id = msg.GetNamedString("id", "");
                if (!Regex.IsMatch(id, "^[A-Za-z0-9_-]{11}$")) return;

                var cats = msg.GetNamedString("cats", "")
                              .Split(',')
                              .Where(c => SbCategories.Contains(c))
                              .ToArray();
                if (cats.Length == 0) return;

                string prefix;
                using (var sha = SHA256.Create())
                {
                    var hash = sha.ComputeHash(Encoding.UTF8.GetBytes(id));
                    prefix = BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant().Substring(0, 4);
                }

                var catJson = "[" + string.Join(",", cats.Select(c => "\"" + c + "\"")) + "]";
                var url = "https://sponsor.ajay.app/api/skipSegments/" + prefix +
                          "?categories=" + Uri.EscapeDataString(catJson) +
                          "&actionTypes=" + Uri.EscapeDataString("[\"skip\"]");

                var body = "[]";
                var resp = await Http.GetAsync(url);
                if (resp.IsSuccessStatusCode)
                {
                    var text = (await resp.Content.ReadAsStringAsync()).Trim();
                    if (text.StartsWith("[")) body = text;
                }

                Web.CoreWebView2.PostWebMessageAsJson("{\"t\":\"sb\",\"id\":\"" + id + "\",\"data\":" + body + "}");
            }
            catch { }
        }
    }
}
