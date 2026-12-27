<div align="center">

<img src="banner.svg" alt="YouTube ReVanced for Xbox" width="100%">

### ReVanced-style YouTube for Xbox Dev Mode
**No ads. SponsorBlock. No Shorts. One menu to control it all.**

<br>

[![Latest release](https://img.shields.io/github/v/release/destroyerlordares-dev/YouTube-uwp?style=for-the-badge&color=ff3b3b&logo=github&label=release)](../../releases/latest)
[![Downloads](https://img.shields.io/github/downloads/destroyerlordares-dev/YouTube-uwp/total?style=for-the-badge&color=2ea043&logo=xbox&logoColor=white)](../../releases)
[![Stars](https://img.shields.io/github/stars/destroyerlordares-dev/YouTube-uwp?style=for-the-badge&color=f0b429&logo=github)](../../stargazers)

![Platform](https://img.shields.io/badge/platform-Xbox%20Dev%20Mode-107c10?style=flat-square&logo=xbox&logoColor=white)
![Type](https://img.shields.io/badge/app-UWP-0078d4?style=flat-square&logo=windows&logoColor=white)
![Built on](https://img.shields.io/badge/built%20on-a%20phone-ff3b3b?style=flat-square&logo=android&logoColor=white)
![Status](https://img.shields.io/badge/status-unofficial%20fan%20project-555555?style=flat-square)
[![Support server](https://img.shields.io/badge/chat-support%20server-5865F2?style=flat-square&logo=discord&logoColor=white)](https://discord.gg/hcwQQN5zzj)

**[Download](../../releases/latest)** &nbsp;•&nbsp; **[Install](#-install)** &nbsp;•&nbsp; **[Controls](#-controls)** &nbsp;•&nbsp; **[The menu](#-the-revanced-menu)** &nbsp;•&nbsp; **[Roadmap](#-roadmap)** &nbsp;•&nbsp; **[Wiki](../../wiki)**

</div>

---

## ❤️ Support the dev

If this project helps you, you can support development with a PayPal donation:

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.me/RenTulu)

---

## ✨ Highlights

|  |  |
|---|---|
| 🚫 **Ad blocking**<br>Strips ad data before the player sees it and removes sponsored tiles from your feed. | ⏭️ **SponsorBlock**<br>Skips sponsors, self-promo and reminders, with optional intros, outros and more. |
| 🩳 **No Shorts**<br>Hides Shorts from the feed. | 🎛️ **ReVanced Menu**<br>One menu with a switch for everything. Your choices are saved. |
| 🎮 **Made for the couch**<br>Full controller support, plus a keyboard with real shortcuts. | ⚡ **Playback extras**<br>Default speed, loop, seek step and a sleep timer. |
| ⭐ **Favorites menu**<br>Save your favorite YouTubers, even with a playback speed for each. | 🕒 **Watch Later**<br>Save videos and pick up where you left off. |
| 🎨 **Look and feel**<br>Menu colors and size, a clock and a progress bar. | 📚 **Full wiki**<br>Step-by-step guides for every feature, plus troubleshooting. |

---

## 📸 Preview

<div align="center">
<img src="menu-preview.svg" alt="The ReVanced Menu" width="640">
<br>
<sub>The ReVanced Menu. Press <b>View</b> on the controller or <b>F2</b> on a keyboard.</sub>
</div>

---

## 🚀 Install

> [!NOTE]
> You need an Xbox with **Developer Mode** turned on, and a browser on the same network (a phone is fine) to reach the Xbox **Device Portal**.

1. **Download** `YouTubeReVanced-Xbox.zip` from the [latest release](../../releases/latest) and unzip it.
2. Inside the build folder you will find the main package (a file ending in `.msix`) and a `Dependencies` folder with an `x64` folder inside it full of `.appx` files.
3. Open the **Device Portal** for your Xbox and go to the **Add** (install app) section.
4. Choose the `.msix`, then add **every** `.appx` file from `Dependencies\x64` as dependencies. Don't skip any.
5. Start the install, wait for it to finish, and open **YouTube ReVanced** from your apps.
6. Sign in with the pairing code or QR code that YouTube shows.

<details>
<summary><b>🔄 Updating</b></summary>

<br>

Each release has a higher version number, so a new release installs as an update. If the install is refused (for example with an *access denied* message), **uninstall the old app first**, then install the new one. Removing the app also clears its saved settings.

</details>

---

## 🎮 Controls

<table>
<tr>
<td valign="top" width="50%">

**Controller**

| Button | Action |
|---|---|
| D-pad / left stick | Move |
| **A** | Select |
| **B** | Back |
| **View** | Open the menu |
| **Right stick click** | Open the Favorites menu |
| **LB / RB** | Seek back / forward *(optional)* |

</td>
<td valign="top" width="50%">

**Keyboard**

| Key | Action |
|---|---|
| <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Tab</kbd> <kbd>Enter</kbd> <kbd>Space</kbd> <kbd>Esc</kbd> <kbd>Backspace</kbd> | Move, select, back. The menu scrolls to keep the highlighted row on screen. |
| <kbd>F2</kbd> or <kbd>&#96;</kbd> | Open the menu |
| <kbd>F3</kbd> | Open the Favorites menu |
| <kbd>F10</kbd> | Open the Watch Later menu |
| <kbd>Space</kbd> or <kbd>K</kbd> | Play / pause while watching |
| <kbd>←</kbd> / <kbd>→</kbd> | Seek back / forward 5 seconds while watching |
| <kbd>J</kbd> / <kbd>L</kbd> | Seek back / forward 10 seconds while watching |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Volume up / down while watching |
| <kbd>M</kbd> | Mute |
| <kbd>F</kbd> | Fullscreen, if the player allows it |
| <kbd>C</kbd> | Captions, if the video has them |
| <kbd>I</kbd> / <kbd>T</kbd> | Show video info / time left |
| <kbd>&lt;</kbd> / <kbd>&gt;</kbd> | Slower / faster |
| <kbd>0</kbd> – <kbd>9</kbd> | Jump to that tenth of the video |
| <kbd>Esc</kbd> or <kbd>Backspace</kbd> | Back, including leaving the player |

</td>
</tr>
</table>

Typing in the search box is never affected by the shortcuts, and by default the video shortcuts only work while a video is open. Arrow keys still move around YouTube when a video is not playing. The keys and buttons that open the menus can be changed in the ReVanced Menu under **Keys and buttons**.

---

## 🧰 The ReVanced Menu

Open it with **View** or <kbd>F2</kbd>. Use up and down, or **Tab**, to choose, **Enter / Space / A** to change a setting, and **Back / Esc / Backspace** to close. The list scrolls so the highlighted row stays on screen.

<details open>
<summary><b>🚫 Ads and feed</b></summary>

<br>

| Setting | What it does |
|---|---|
| Block ads | Removes ad data and sponsored feed tiles. |
| Backup ad skipper | Skips or speeds through any ad that still appears. |
| Hide Shorts | Removes Shorts from the feed. |

</details>

<details>
<summary><b>⏭️ SponsorBlock</b></summary>

<br>

| Setting | What it does |
|---|---|
| Skip sponsors, self-promo and reminders | The main switch. On by default. |
| Skip intros | Off by default. |
| Skip outros / end cards | Off by default. |
| Skip previews and recaps | Off by default. |
| Skip non-music parts of music videos | Off by default. |
| Show a "Skipped" message | A short on-screen note when a segment is skipped. |

</details>

<details>
<summary><b>⚡ Playback</b></summary>

<br>

| Setting | What it does |
|---|---|
| Default playback speed | 1x, 1.25x, 1.5x, 1.75x or 2x for every new video. |
| Loop the current video | Replays the video when it ends. |
| Seek step | 5, 10, 15 or 30 seconds for J / L and LB / RB. |
| Controller: LB / RB seek | Off by default. |
| Sleep timer | Pauses the video after 15 to 120 minutes. Lasts for the current session. |

</details>

<details>
<summary><b>⭐ Favorites</b></summary>

<br>

| Setting | What it does |
|---|---|
| Open the Favorites menu | Opens your saved channels. |
| Channel route (experimental) | Picks the address style used to jump to a channel: A, B or C. |
| Show the current address | Shows the page's address on screen, to help confirm channel addresses. |

To save a channel, play one of its videos, open Favorites (**F3** or right stick click) and choose **Add**. Press **X** or **Delete** on a channel to remove it.

</details>

<details>
<summary><b>🕒 Watch Later</b></summary>

<br>

Press <kbd>F10</kbd>, then **Add** to save the video you are watching along with your place in it. Pick a saved video to play it and jump back to where you were. Press **X** or <kbd>Delete</kbd> to remove one.

</details>

<details>
<summary><b>🎨 Look and feel</b></summary>

<br>

| Setting | What it does |
|---|---|
| Menu highlight color | White, Red, Blue or Green. |
| Menu size | Small, Medium or Large. |
| Clock | A small on-screen clock in a corner. |
| Progress bar | A thin bar at the bottom showing how far through the video you are. |

</details>

<details>
<summary><b>🔧 Other</b></summary>

<br>

| Setting | What it does |
|---|---|
| Show the startup hint | The "press View for the menu" message. |
| Reset all settings to defaults | Puts everything back how it started. |

</details>

---

## 🧠 How it works

```mermaid
flowchart LR
    A["🎮 Xbox app<br/>UWP + WebView"] -->|loads| B["▶️ youtube.com/tv"]
    A -->|injects| C["📜 patcher.js"]
    C -->|removes ads and Shorts| B
    C -->|asks for segments| A
    A -->|looks up| D[("⏭️ SponsorBlock")]
    D -->|segments| A
```

- The app is a small UWP wrapper that loads the YouTube TV page with a smart-TV user agent.
- `Assets/patcher.js` runs before the page loads. It filters YouTube's data, handles the controller and keyboard, draws the menu and skips SponsorBlock segments.
- SponsorBlock lookups are made by the app itself and handed back to the script.

---

## 🗺️ Roadmap

A running list. Tick a box with `[x]` when something ships, and add a line whenever you think of something new.

<details open>
<summary><b>✅ Done</b></summary>

<br>

- [x] Controller and keyboard navigation
- [x] Ad blocking, plus a backup ad skipper
- [x] SponsorBlock with a switch for each category
- [x] Hide Shorts
- [x] ReVanced Menu with saved settings
- [x] Default playback speed, loop, seek step and sleep timer
- [x] Keyboard shortcuts (play/pause, seek, mute, speed, jump)
- [x] A GitHub Release on every build
- [x] Favorites menu, first version (add, remove and list favorite channels)
- [x] Controller shortcut for Favorites (click the right stick)
- [x] Choose your own keys and controller buttons for opening each menu
- [x] Watch Later list that remembers where you were in each video
- [x] Per-channel playback speed (in Favorites)
- [x] Menu colors and size, an on-screen clock and a progress bar
- [x] Search fix: shortcuts no longer interfere with typing
- [x] Update notice (checks your GitHub releases)
- [x] Support server QR code in the README and the menu
- [x] Menu scrolling fix, with page jumps for long lists
- [x] Sturdier code: one failing feature can no longer stop the rest
- [x] On-screen pointer turned off

</details>

<details open>
<summary><b>🛠️ Planned</b></summary>

<br>

- [ ] **Favorites: reliable jump to a channel** (the menu works; the channel address style is still being confirmed)
- [ ] Favorites: reorder, rename, and save videos and playlists too

</details>

<details>
<summary><b>💡 Ideas</b></summary>

<br>

- [ ] Per-channel SponsorBlock on or off
- [ ] Hide channels or keywords from the feed
- [ ] Video quality picker
- [ ] Export and import settings and favorites
- [ ] Custom menu colors beyond the four presets
- [ ] Confirm the "Are you still watching?" dismiss option on a real console

</details>

<details>
<summary><b>➕ Add your own</b></summary>

<br>

Copy this line, paste it under *Planned* or *Ideas*, and fill it in:

```md
- [ ] **Feature name**: what it does, and how you would open or use it
```

</details>

---

## 💬 Support

<div align="center">

<img src="support-qr.png" alt="QR code for the support server" width="220">

**[Join the support server](https://discord.gg/hcwQQN5zzj)**
<br>
<sub>Scan the code with your phone, or open it from the app: ReVanced Menu → Support server (QR code).</sub>

</div>

---

<div align="center">

Made with ❤️ on a phone &nbsp;•&nbsp; If this helps you, give it a ⭐

<sub>Unofficial fan project, not affiliated with YouTube or Google.</sub>

</div>
