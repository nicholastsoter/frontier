# Frontier: App Store listing (draft)

Everything here is a draft for you to edit in App Store Connect. Character limits are Apple's.

## Basics

| Field | Draft |
|---|---|
| App name (30) | Frontier: The Humming Stones |
| Subtitle (30) | Explore. Discover. Set it right. |
| Primary category | Games > Adventure |
| Secondary category | Games > Action |
| Price | Free, no in-app purchases |
| Bundle ID | com.nicksoter.frontier |
| Version | 1.0 |

"Frontier" alone is almost certainly taken as an app name, so the draft adds a subtitle to the name. Check availability when you create the app record.

## Promotional text (170)

Five Humming Stones kept this land safe. Now something is wrong with them. Cross forest, desert, coast, mountain and sky to find out why.

## Description (4000)

Five Humming Stones kept this land safe. Now something is wrong with them.

Frontier is a hand-drawn adventure about walking into country nobody has mapped and working out what happened there. There are no quest markers telling you where to stand. You read the land, talk to the people who live in it, and find your own way.

EXPLORE FIVE LANDS
Start in the meadows and the Pinewood. Cross the canyon to the glass desert, wade the drowned coast at low tide, climb the northern mountains and find the stair to the islands in the sky. The map fills in only where you have walked.

FIVE DUNGEONS, FIVE TOOLS
Each land hides a dungeon with its own idea: roots to cut, a great hall of shifting sand, flooded halls, a frozen deep and a maze in the clouds. Each one gives you a tool that opens up the world behind you.

FIGHTS YOU HAVE TO LEARN
Every creature has its own attack and its own tell. Bosses cannot be beaten by standing still and swinging. Watch, dodge, and find the opening.

THINGS WORTH FINDING
Buried treasure from a stranger's map. A cloak sewn from a great eagle's feathers. Armour pieces that show on your explorer. Bells on a mountain that must be rung in the right order. A journal that records every creature you meet.

MADE FOR THE PHONE
One thumb to move, one to act. Play in portrait or landscape. Your progress saves by itself and the whole game works with no connection.

No ads. No purchases. No account. Nothing is collected.

## Keywords (100, comma separated, no spaces)

adventure,exploration,dungeon,puzzle,action,rpg,quest,offline,pixel,fantasy,open world,sword,boss

## What's New (first version)

First release.

## Support and marketing URLs

Apple requires a Support URL (a page where players can reach you) and a Privacy Policy URL. A single simple page covering both is enough. Not written yet.

## App Privacy answers

- Data collection: **No, we do not collect data from this app.**
- The app makes no network requests. The font that used to load from Google is now bundled inside the app.
- Tracking: none.

## Age rating questionnaire (expected answers)

- Cartoon or fantasy violence: **Infrequent/Mild** (sword fights with creatures, no blood)
- Everything else (realistic violence, sexual content, profanity, drugs, gambling, horror, mature themes): **None**
- Unrestricted web access: **No**
- Expected result: 9+ at most. Check what the current questionnaire returns.

## Export compliance

Uses no encryption (already declared in the project: ITSAppUsesNonExemptEncryption = NO).

## Review notes (for the reviewer)

Frontier is a self-contained game. All code and art are inside the app bundle; it loads nothing from the internet and works in Airplane Mode. No login is needed. To see the game quickly: tap "New expedition", follow the canyon north to the end of the prologue (about three minutes), then explore from the camp.

## Screenshots

In `screenshots/`, 1290 x 2796 (the 6.7"/6.9" iPhone size):

1. `01_title.png` title screen
2. `02_camp.png` Base Camp
3. `03_forest.png` the Pinewood
4. `04_coast.png` the Painted Reef at low tide
5. `05_mountain.png` the Northern Mountains
6. `06_sky.png` the Sky Islands

These are taken from a test browser, so they are slightly softer than a real phone. Retake the ones you like on your own iPhone for the sharpest result.

The project is also set up for iPad. If you keep iPad support you need a 13" iPad screenshot set as well; if you would rather ship iPhone-only first, change "Supported Destinations" in Xcode to iPhone.

## TestFlight, step by step

1. In Xcode choose the destination "Any iOS Device (arm64)", then Product > Archive.
2. In the Organizer window that opens: Distribute App > TestFlight & App Store > Upload.
3. In App Store Connect (appstoreconnect.apple.com): My Apps > "+" > New App, with the bundle ID above. The uploaded build appears under TestFlight after processing (usually under 30 minutes).
4. Add yourself as an internal tester, install TestFlight on your phone, and play.

What to look for on a real phone: stutter when walking into new areas, heat or battery drain after 20 minutes, the black pause when entering the sand dungeon, and whether your save is still there after force-quitting the app.

## Credits to include in the app or listing

Fredoka typeface by the Fredoka Project Authors, SIL Open Font License 1.1 (licence text in `FONT-LICENSE-Fredoka.txt`).
