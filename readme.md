# Spinel’s tower

My personal website: a 3D art deco skyscraper you visit by scrolling. The camera flies in through the windows, and Spinel, a small round robot, is waiting on every floor.

- Four moods that follow the time of day: orange sunrise, clear day, golden sunset and rainy night
- Rooms with things to touch, like a record player that really plays
- Wind, rain, a crackling fire and small effects, all made in the browser without sound files
- One floor that is not on the lift panel
- Plain HTML, CSS and JavaScript with [three.js](https://threejs.org), no build step
- A simple text version for browsers without 3D

## Running it

Serve the folder with any static server and open `index.html` through it.

| Address | What it does |
|---|---|
| `?scene=sunrise`, `day`, `sunset`, `night` | Opens in that mood |
| `?quality=low` | Lighter graphics, the default on phones |

## Where things are

| Path | What is inside |
|---|---|
| `js/content.js` | All the words on the site |
| `js/scene/` | Tower, city, sky, weather, light and camera |
| `js/rooms/` | One file per room |
| `js/robot.js` | Spinel |
| `js/audio.js` | Record player and sounds |
| `404.html` | The floor that doesn’t exist |

Textures, fonts and libraries are listed in [CREDITS.md](CREDITS.md).
