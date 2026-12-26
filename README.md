# Frontier for iPhone

A small native shell (SwiftUI + WKWebView) around the Frontier web game. The game itself lives in
`Frontier/Web/` as plain HTML, CSS and JavaScript. Edit those files and press Run; there is no build step.

## Run it on your iPhone
1. Open `Frontier.xcodeproj` in Xcode.
2. Click the blue Frontier project > target Frontier > Signing & Capabilities, and pick your Team.
   If the bundle ID is taken, change `com.nicksoter.frontier` to anything unique.
3. Plug in the iPhone (or use Wi-Fi pairing), choose it in the device menu, and press Run.
   The first time, the phone may ask you to turn on Developer Mode (Settings > Privacy & Security).

## Files
- `Frontier/FrontierApp.swift`: app entry, full screen, status bar hidden.
- `Frontier/GameView.swift`: the web view, the bundled-file loader, and haptics.
- `Frontier/Web/`: the game. `js/data.js` holds the tunable tables (creatures, upgrades, landmarks).
- `Frontier/Assets.xcassets`: app icon and accent color.

Saves are stored on the device inside the app. Deleting the app deletes the save.
