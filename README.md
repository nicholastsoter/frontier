<p align="center">
  <img src="docs/images/icon.png" width="120" alt="Frontier app icon: an explorer in a straw hat">
</p>

<h1 align="center">Frontier</h1>

<p align="center">
  A top-down exploration adventure for iPhone, in the spirit of the classic Zelda games.<br>
  Every tree, creature and wave is drawn in code. The game ships with no image files.
</p>

<p align="center">
  <img src="docs/images/title.jpg" width="260" alt="Title screen: the explorer and his campfire in a meadow, with snowy mountains and floating islands behind">
  <img src="docs/images/mirror-court-phone.jpg" width="260" alt="The Mirror Court puzzle on a phone: a beam of light bouncing between mirrors">
  <img src="docs/images/bag-armor.jpg" width="260" alt="The Bag screen showing the explorer wearing the armor found so far">
</p>

## What it is

You are an explorer for hire. A job in a canyon goes wrong, and you wake in a small camp at the
edge of a wild land. Five Humming Stones kept this land safe, and now something is wrong with them.

You walk out from the camp in any direction and find your own way: across a forest, a desert, a
marsh, a drowned coast, a mountain you have to climb, and islands in the sky. Each land has a
Stone, a dungeon beneath it, a tool that opens new paths, and a boss.

## What the project is for

Frontier is a complete, hand-built game made to answer one question: how far can a 2D adventure
go with nothing but plain HTML, CSS and JavaScript?

- **No engine and no build step.** The game is ordinary script files. Edit one, reload, and play.
- **No art files.** All of the art is painted on a canvas by code when the game starts.
- **One game, two homes.** It runs in a browser, and the same files run inside a small native
  iPhone app.

## A walk through the world

| | |
|---|---|
| ![The camp: a small village with a farm, tents, a pond and villagers](docs/images/village.jpg) | ![A forest pond under a waterfall, with stone stairs leading up a cliff](docs/images/forest-waterfall.jpg) |
| **The camp.** A working village with named villagers, shops and favours to do. | **Upper and lower ground.** Cliffs, stairs, ladders and vines. Chests sit on the high ground. |
| ![A desert oasis with palms, a campfire and sandstone mesas](docs/images/desert-oasis.jpg) | ![A walled court where a beam of light is bent by mirrors toward a crystal](docs/images/mirror-court.jpg) |
| **The desert.** Mesas, an oasis and buried things to dig up. | **The Mirror Court.** Turn the mirrors and push the mirror block to light the crystal. |
| ![A beach with palms, fishing huts and a whale skeleton](docs/images/coast.jpg) | ![Tide flats covered in coral, shells and tide pools beside the sea](docs/images/tide-flats.jpg) |
| **The Drowned Coast.** The tide rises and falls, opening and closing paths. | **The tide flats.** Waves roll in, break, and drain back across the sand. |
| ![A snowy summit with a frozen stream, a ladder and a sealed stone door](docs/images/mountain-summit.jpg) | ![A torch-lit dungeon room with mossy cobbles and stone doorways](docs/images/dungeon-rootways.jpg) |
| **The mountain.** A climb up seven terraces of cliffs to the summit. | **The Rootways.** The first of five dungeons, each with keys, a map and a boss. |

<p align="center">
  <img src="docs/images/dungeon-sunken-halls.jpg" width="640" alt="A sandstone dungeon room lit by torches, with four stone pedestals">
  <br><b>The Sunken Halls</b>, the dungeon under the desert.
</p>

## What you do

- **Explore.** Six lands and a prologue canyon on one large map, with caves, ruins and hidden chests.
- **Fight.** 48 kinds of creature, each with its own attack. Scorpions sting with a long tail, bone
  creatures throw bones, and sea snakes spit.
- **Solve.** Block puzzles, the Mirror Court, a frozen pond, and five dungeons built around a tool:
  hatchet, blast, helm, ember and glider.
- **Collect.** Four pieces of armor, each from its own quest. One is found by following an old
  treasure map across the desert. The Bag shows your explorer wearing what you have found.
- **Follow the story.** Five guardians, five Stones, a theft, and a villain named Vane.

## Run it

**On an iPhone**

1. Open `Frontier.xcodeproj` in Xcode.
2. Click the blue Frontier project, then target Frontier, then Signing & Capabilities, and pick your Team.
   If the bundle ID is taken, change `com.nicksoter.frontier` to anything unique.
3. Plug in the iPhone, choose it in the device menu, and press Run.
   The first time, the phone may ask you to turn on Developer Mode (Settings > Privacy & Security).

**In a browser**

Open `Frontier/Web/index.html`. There is nothing to install.

## Controls

| | Phone | Keyboard |
|---|---|---|
| Move | On-screen stick | WASD or arrow keys |
| Attack | Sword button | J or Space |
| Dodge | Dash button | K or Shift |
| Talk, open, use | Hand button | E or Enter |

## How it is put together

```
Frontier/
  FrontierApp.swift     app entry: full screen, status bar hidden
  GameView.swift        the web view that hosts the game, plus haptics
  Assets.xcassets       app icon
  Web/
    index.html          loads the scripts in order
    style.css           menus, HUD and panels
    js/                 the game: about 17,000 lines across 32 files
```

A few files worth knowing in `Web/js/`:

| File | What it holds |
|---|---|
| `data.js` | Tunable tables: creatures, landmarks, armor, caves |
| `world.js` | Builds the map |
| `levels.js` | Upper and lower ground: cliffs, stairs, ladders, ledges |
| `dungeons.js`, `saga_labs.js` | The five dungeons |
| `art_*.js`, `style_*.js` | The drawing code for trees, rocks, creatures, water, sky and dungeons |
| `story_text.js` | Every line of dialogue |
| `quest_mirror.js` | The Mirror Court puzzle |

Later files extend earlier ones by wrapping their functions, so each feature lives in its own file.

## Status

The game is playable from the opening to the final fight. Still to do:

- A full playthrough on a real iPhone, checking speed in the busiest areas.
- Wind and swaying trees are built but switched off until speed on the phone is confirmed.

Saves are stored on the device inside the app. Deleting the app deletes the save.
