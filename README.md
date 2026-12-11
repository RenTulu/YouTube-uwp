YouTube ReVanced for Xbox (unofficial)

A small Xbox Dev Mode (UWP) app that opens the YouTube TV interface and adds ReVanced-style extras: ad blocking, SponsorBlock, hiding Shorts, a settings menu, and more. It is built entirely on GitHub, so you can make and update it from a phone.

This is an unofficial project. It is not made by, or connected to, YouTube, Google, Microsoft, the ReVanced project or SponsorBlock.

Features

Feature	What it does
Ad blocking	Removes ad data from YouTube's responses before the player sees it, and removes sponsored tiles from the feed.
Backup ad skipper	If an ad still gets through, it clicks Skip, mutes and speeds the ad up. Can be switched off separately.
SponsorBlock	Skips sponsor, self-promo and reminder segments. Optional: intros, outros / end cards, previews and recaps, and non-music parts of music videos.
Hide Shorts	Removes Shorts from the feed (best effort).
Default playback speed	1x, 1.25x, 1.5x, 1.75x or 2x for every new video.
Loop	Replays the current video when it ends.
Seek step	Sets how far J / L and LB / RB jump (5, 10, 15 or 30 seconds).
Sleep timer	Pauses the video after 15 to 120 minutes.
Controller + keyboard support	Full navigation with an Xbox controller or a keyboard, plus shortcuts.
ReVanced Menu	One in-app menu to turn every feature on or off. Settings are saved.

Requirements

• An Xbox One or Xbox Series X|S with Developer Mode turned on
• A way to open the Xbox Device Portal (a browser on your phone or PC on the same network)
• A GitHub account if you want to build it yourself

You do not need a PC. Everything can be done from a phone.

Install

1. Open the Releases page of this repository and download YouTubeReVanced-Xbox.zip from the latest release.
2. Unzip it. Inside the build folder you will find:
   ◦ the main package: a file ending in .msix
   ◦ a Dependencies folder, with an x64 folder inside it containing several .appx files
3. On the Xbox, open Dev Home and note the console's address. In a browser on the same network, open the Device Portal for it.
4. In the Device Portal, go to the Add (install app) section.
5. Choose the .msix file, then add every .appx file from Dependencies\x64 as dependencies. Do not skip any.
6. Start the install and wait for it to finish.
7. Launch YouTube ReVanced from your apps list.
8. Sign in with the TV pairing code or QR code that YouTube shows.

Updating

Each release has a higher version number, so a new release is installed as an update. If the install is refused (for example with an access denied message), uninstall the old app first and then install the new one. Your saved settings are kept by the app, but removing the app clears them.

Controls

Controller

Button	Action
D-pad / left stick	Move around
A	Select
B	Back
View	Open the ReVanced Menu
LB / RB	Seek back / forward (only if "Controller: LB / RB seek" is on)

Keyboard

Key	Action
Arrow keys, Enter, Esc	Move, select, back
F2 or ` (backtick)	Open the ReVanced Menu
Space or K	Play / pause
J / L	Seek back / forward by the seek step
M	Mute / unmute
< / >	Slower / faster playback
0 to 9	Jump to that tenth of the video
Backspace	Back

Typing in the search box is not affected by the shortcuts.

The ReVanced Menu

Open it with View on the controller or F2 on a keyboard. Use Up / Down to choose, Enter / A to change a setting, and Back / Esc to close.

Ads and feed

• Block ads: removes ad data and sponsored feed tiles.
• Backup ad skipper: skips or speeds through ads that still appear.
• Hide Shorts: removes Shorts from the feed.

SponsorBlock

• Skip sponsors, self-promo and reminders: the main switch.
• Skip intros, Skip outros / end cards, Skip previews and recaps, Skip non-music parts of music videos: extra categories, all off by default.
• Show a "Skipped" message: shows a short on-screen message when a segment is skipped.

Playback

• Default playback speed: applied when each new video starts.
• Loop the current video
• Seek step: 5, 10, 15 or 30 seconds.
• Controller: LB / RB seek: off by default.
• Sleep timer: pauses the video when the time is up. It only lasts for the current session.

Other

• Show the startup hint: the "press View for the menu" message.
• Reset all settings to defaults

How it works

• The app is a small UWP wrapper around a WebView that loads youtube.com/tv with a smart-TV user agent.
• A script (Assets/patcher.js) runs before the page loads. It filters YouTube's data to remove ads and Shorts, adds controller and keyboard handling, shows the menu, and handles SponsorBlock skipping.
• SponsorBlock lookups are made by the app itself (not the page) and sent back to the script.

Roadmap

A running list of what is done, what is planned, and ideas. Tick a box with [x] when something ships, and add new lines whenever you think of something.

Done

• ☑︎ Controller and keyboard navigation
• ☑︎ Ad blocking, plus a backup ad skipper
• ☑︎ SponsorBlock with a switch for each category
• ☑︎ Hide Shorts
• ☑︎ ReVanced Menu with saved settings
• ☑︎ Default playback speed, loop, seek step and sleep timer
• ☑︎ Keyboard shortcuts (play/pause, seek, mute, speed, jump to a point in the video)
• ☑︎ A GitHub Release is published on every build

Planned

• ☐ Favorites menu: a dedicated keyboard key (for example F3) opens a menu of your favorite YouTubers. Pick one to jump straight to that channel. Add and remove favorites from inside the app, and keep them saved.
• ☐ Controller shortcut for the Favorites menu (a button combo, since the buttons are already used)
• ☐ Choose your own keys for opening each menu

Ideas

• ☐ Watch Later / quick playlist key
• ☐ Per-channel settings (playback speed, SponsorBlock on or off)
• ☐ Hide channels or keywords from the feed
• ☐ Video quality picker
• ☐ Export and import settings and favorites
• ☐ Menu size and color options
• ☐ Automatically dismiss "Are you still watching?" prompts
