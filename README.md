ReVanced-style YouTube for Xbox Dev Mode

No ads. SponsorBlock. No Shorts. One menu to control it all.

Download  •  Install  •  Controls  •  The menu  •  Roadmap

✨ Highlights

🚫 Ad blocking Strips ad data before the player sees it and removes sponsored tiles from your feed.	⏭️ SponsorBlock Skips sponsors, self-promo and reminders, with optional intros, outros and more.
🩳 No Shorts Hides Shorts from the feed.	🎛️ ReVanced Menu One menu with a switch for everything. Your choices are saved.
🎮 Made for the couch Full controller support, plus a keyboard with real shortcuts.	⚡ Playback extras Default speed, loop, seek step and a sleep timer.

📸 Preview

The ReVanced Menu. Press View on the controller or F2 on a keyboard.

🚀 Install

[!NOTE]
You need an Xbox with Developer Mode turned on, and a browser on the same network (a phone is fine) to reach the Xbox Device Portal.

1. Download YouTubeReVanced-Xbox.zip from the latest release and unzip it.
2. Inside the build folder you will find the main package (a file ending in .msix) and a Dependencies folder with an x64 folder inside it full of .appx files.
3. Open the Device Portal for your Xbox and go to the Add (install app) section.
4. Choose the .msix, then add every .appx file from Dependencies\x64 as dependencies. Don't skip any.
5. Start the install, wait for it to finish, and open YouTube ReVanced from your apps.
6. Sign in with the pairing code or QR code that YouTube shows.
🔄 Updating

Each release has a higher version number, so a new release installs as an update. If the install is refused (for example with an access denied message), uninstall the old app first, then install the new one. Removing the app also clears its saved settings.

🎮 Controls

Controller

Button	Action
D-pad / left stick	Move
A	Select
B	Back
View	Open the menu
LB / RB	Seek back / forward (optional)

Keyboard

Key	Action
↑ ↓ ← → Enter Esc	Move, select, back
F2 or `	Open the menu
Space or K	Play / pause
J / L	Seek back / forward
M	Mute
< / >	Slower / faster
0 – 9	Jump to that tenth of the video
Backspace	Back

Typing in the search box is never affected by the shortcuts.

🧰 The ReVanced Menu

Open it with View or F2. Use up and down to choose, Enter / A to change a setting, and Back / Esc to close.

🚫 Ads and feed
Setting	What it does
Block ads	Removes ad data and sponsored feed tiles.
Backup ad skipper	Skips or speeds through any ad that still appears.
Hide Shorts	Removes Shorts from the feed.
⏭️ SponsorBlock
Setting	What it does
Skip sponsors, self-promo and reminders	The main switch. On by default.
Skip intros	Off by default.
Skip outros / end cards	Off by default.
Skip previews and recaps	Off by default.
Skip non-music parts of music videos	Off by default.
Show a "Skipped" message	A short on-screen note when a segment is skipped.
⚡ Playback
Setting	What it does
Default playback speed	1x, 1.25x, 1.5x, 1.75x or 2x for every new video.
Loop the current video	Replays the video when it ends.
Seek step	5, 10, 15 or 30 seconds for J / L and LB / RB.
Controller: LB / RB seek	Off by default.
Sleep timer	Pauses the video after 15 to 120 minutes. Lasts for the current session.
🔧 Other
Setting	What it does
Show the startup hint	The "press View for the menu" message.
Reset all settings to defaults	Puts everything back how it started.

🧠 How it works

flowchart LR
    A["🎮 Xbox app<br/>UWP + WebView"] -->|loads| B["▶️ youtube.com/tv"]
    A -->|injects| C["📜 patcher.js"]
    C -->|removes ads and Shorts| B
    C -->|asks for segments| A
    A -->|looks up| D[("⏭️ SponsorBlock")]
    D -->|segments| A
• The app is a small UWP wrapper that loads the YouTube TV page with a smart-TV user agent.
• Assets/patcher.js runs before the page loads. It filters YouTube's data, handles the controller and keyboard, draws the menu and skips SponsorBlock segments.
• SponsorBlock lookups are made by the app itself and handed back to the script.

🗺️ Roadmap

A running list. Tick a box with [x] when something ships, and add a line whenever you think of something new.

✅ Done
• ☑︎ Controller and keyboard navigation
• ☑︎ Ad blocking, plus a backup ad skipper
• ☑︎ SponsorBlock with a switch for each category
• ☑︎ Hide Shorts
• ☑︎ ReVanced Menu with saved settings
• ☑︎ Default playback speed, loop, seek step and sleep timer
• ☑︎ Keyboard shortcuts (play/pause, seek, mute, speed, jump)
• ☑︎ A GitHub Release on every build
🛠️ Planned
• ☐ Favorites menu: a dedicated keyboard key (for example F3) opens a menu of your favorite YouTubers. Pick one to jump straight to that channel. Add and remove favorites inside the app and keep them saved.
• ☐ Controller shortcut for the Favorites menu (a button combo)
• ☐ Choose your own keys for opening each menu
💡 Ideas
• ☐ Watch Later / quick playlist key
• ☐ Per-channel settings (speed, SponsorBlock on or off)
• ☐ Hide channels or keywords from the feed
• ☐ Video quality picker
• ☐ Export and import settings and favorites
• ☐ Menu size and color options
• ☐ Automatically dismiss "Are you still watching?" prompts
➕ Add your own

Copy this line, paste it under Planned or Ideas, and fill it in:

- [ ] **Feature name**: what it does, and how you would open or use it

Made with ❤️ on a phone  •  If this helps you, give it a ⭐

Unofficial fan project, not affiliated with YouTube or Google.
