# Local Wi-Fi Drop

[![Download APK](https://img.shields.io/badge/Download-Android_APK_(v1.0.0)-22C55E?style=for-the-badge&logo=android&logoColor=white)](https://github.com/ayushmdev07/local-wifi-drop/releases/latest/download/Local-WiFi-Drop-v1.0.0-arm64.apk)

**Local Wi-Fi Drop** is a fast, private, local-network (LAN) utility for transferring files, images, links, and clipboard text between your **Windows PC** and **Android phone** over Wi-Fi.

Everything stays on your local router—no cloud uploads, no cables, no file-size limits from messaging apps, and no internet connection required.

---

## Features

- **Instant QR Pairing:** Scan a QR code directly from the PC web deck (`http://localhost:5050`) or connect manually using the IP address and 6-digit session token.
- **Two-Way File Transfer:** Drag-and-drop files from Windows or pick files from Android with live upload progress bars and inline image previews.
- **Real-Time Clipboard & Text Sync:** Send links, notes, or copied text back and forth instantly via Socket.IO.
- **Synced History Clearing:** Clear transfer history from either device to keep both screens tidy.
- **Portable Windows Launchers:** Includes both a one-click `.bat` launcher (with automatic first-time dependency install) and a silent background `.vbs` launcher—no hardcoded paths.

---

## Tech Stack

- **PC Server (`localdrop-server/`):** Node.js, Express, Socket.IO, Multer, `qrcode`
- **Mobile App (`mobile/`):** React Native (Expo), `expo-camera`, `expo-clipboard`, `expo-document-picker`, `expo-build-properties`

---

## Project Structure

```text
local-wifi-drop/
├── localdrop-server/          # Node.js + Express + Socket.IO LAN server & PC Web Deck
├── mobile/                    # React Native (Expo) Android application
├── Start-LocalDrop.bat        # One-click Windows launcher (opens console + browser)
└── Start-LocalDrop-Silent.vbs # Silent background launcher (no console window)
```

---

## Prerequisites

1. **Windows PC** with **[Node.js (v18 or higher)](https://nodejs.org/)** installed.
2. **Android phone** (Android 8.0+).
3. Both devices connected to the **same Wi-Fi network** (or mobile hotspot).

---

## Setup & Installation

### Step 1: Get the PC Server
1. Download this repository as a ZIP (click **Code → Download ZIP**) and extract it anywhere on your PC, **or** clone it:
   ```powershell
   git clone [https://github.com/ayushmdev07/local-wifi-drop.git](https://github.com/ayushmdev07/local-wifi-drop.git)
   ```
2. You do **not** need to run `npm install` manually if you use `Start-LocalDrop.bat`—it handles first-time setup automatically.

### Step 2: Install the Android App
1. Download the latest Android APK directly: **[Local-WiFi-Drop-v1.0.0-arm64.apk](https://github.com/ayushmdev07/local-wifi-drop/releases/latest/download/Local-WiFi-Drop-v1.0.0-arm64.apk)** (or browse all versions on the **[Releases](https://github.com/ayushmdev07/local-wifi-drop/releases)** page).
2. Tap the downloaded `.apk` file on your Android phone and allow **Install from unknown sources** if prompted.

---

## How to Run the PC Server

You have two ways to start the server—both use relative paths so they work from any folder on your PC.

### Option A: One-Click Launcher (`Start-LocalDrop.bat`) — *Recommended*
1. Double-click **`Start-LocalDrop.bat`** in the root folder.
2. On the first run, it automatically installs `localdrop-server` dependencies (`npm install`).
3. A terminal window opens showing the server status, and your browser automatically opens **`http://localhost:5050`**.
4. **To stop the server:** Simply close the terminal window (or press `Ctrl + C`).

### Option B: Silent Background Launcher (`Start-LocalDrop-Silent.vbs`)
Use this if you want the server running invisibly with no terminal window on your taskbar.
1. *(First-time only)* Run `Start-LocalDrop.bat` once so dependencies are installed, then close it.
2. Double-click **`Start-LocalDrop-Silent.vbs`**. Nothing pops up—the server is now running silently in the background.
3. Open your browser and go to **`http://localhost:5050`** (bookmark it for quick access).
4. **Optional — Auto-Start with Windows:**
   - Right-click `Start-LocalDrop-Silent.vbs` → **Create shortcut**.
   - Press `Win + R`, type `shell:startup`, and press **Enter**.
   - Move the shortcut into the Startup folder.
5. **To stop the silent server:** Open **Task Manager (`Ctrl + Shift + Esc`)**, find **Node.js JavaScript Runtime**, right-click it, and select **End task**.

---

## How to Use

### 1. Pair Your Phone with Your PC
1. On your PC, open **`http://localhost:5050`**.
2. Click the **Show QR** button in the top-right header to reveal the pairing QR code.
3. Open **Local Wi-Fi Drop** on your Android phone and grant Camera permission.
4. Scan the QR code on your PC screen.
   - *Manual alternative:* Tap manual entry in the app and type the **IP address** (e.g., `http://192.168.1.5:5050`) and **6-digit Token** shown on the PC header.

### 2. Send Files & Text
- **PC → Phone:** Drag and drop any file into the drop zone at `http://localhost:5050` (or click to browse), or type/paste text in the input bar and click **Send**.
- **Phone → PC:** Pick a file or send clipboard text from the mobile app—it appears instantly in the PC web feed with a download/copy option.
- **Clear History:** Use the clear button to wipe the current session feed across both devices.

---

## Building the Mobile App from Source (Developers)

If you want to modify or build the Android APK yourself:

```powershell
cd mobile
npm install
npx expo install expo-build-properties expo-splash-screen
eas build -p android --profile preview
```

---

## Troubleshooting

- **Phone cannot connect / request times out:**
  1. Confirm both PC and phone are on the exact same Wi-Fi network.
  2. Allow **Node.js** (or TCP port **5050**) through **Windows Defender Firewall** for **Private** networks.
- **Connection stopped working after restarting PC or Wi-Fi:**
  Your router may have assigned a new local IP address. Restart the server, open `http://localhost:5050`, click **Show QR**, and re-scan.
- **Silent `.vbs` launcher didn't start:**
  Run `Start-LocalDrop.bat` once to verify `node_modules` are installed inside `localdrop-server/` and that no other app is using port `5050`.