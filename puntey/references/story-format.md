# story.json

```json
{ "title": "Working title", "size": "16:9", "fps": 24, "scenes": [ { "dur": 4, "mood": "worried" } ] }
```

`size` is `16:9`, `9:16` or `1:1`. Films have no end card unless the user wants one: `"endCard": { "text": "MY CHANNEL", "tagline": "Optional line" }` at the top level adds 4 seconds on white with their own name. For 9:16, top-level `"floor": 0.72, "captionY": 0.795` keeps feet and captions above the Shorts and Reels buttons. Scenes play in order with a cut between them. Only `mood` really matters; everything else has a default.

| Key in a scene | Meaning |
|---|---|
| `dur` | Seconds. Default 3 |
| `mood` | See below. Sets face, pose, tangle and world |
| `tangle` | 0 neat to 1 fully wrapped. Overrides the mood. The thread starts to fall past 0.5 |
| `pose` | Overrides the mood's pose |
| `world` | `black` or `white`. Leave out to follow the mood |
| `x`, `scale` | Where Puntey stands (0 left, 1 right; default 0.5) and their size (default 1) |
| `age` | `any` (default), `young` (smaller, for the viewer's younger self or a child), `adult` (taller), `older` (greying thread, slight stoop). Same face and sweater at every age |
| `cane` | `true` gives Puntey a walking stick; suits `older` |
| `shoes`, `shoeSize`, `shoeWrap` | Sneakers on Puntey's feet: `shoes` 1 (one foot) or 2; `shoeSize` above 1 makes them look heavy; `shoeWrap` 0 to 1 coils the thread round the ankles |
| `hide` | `true` leaves Puntey out of the shot, for an empty-room ending |
| `glyphs`, `glyphAt`, `glyphOver` | A flood of thoughts made of Puntey's own thread, popping out of the hair one by one: `"?"`, `"!"`, `"sad"`, `"broken"` (broken heart) or any short text such as `"what if?"`. They appear from `glyphAt` across `glyphOver` (fractions of the scene); `glyphAt` -1 shows them all at once. Up to 12 |
| `typing` | With `pose` phone, Puntey's thumbs tap the screen. Pair with a `chat` item's `type` |
| `dim` | Darkens the shot like night falling, 0 to about 0.6; `[from, to]` fades it. Use with `window` `night: true` and a `clock`, then fade back to 0 for morning |
| `message` | The film's message, centred and larger than a caption (`messageSize` scales it). Use for the last line |
| `id` | A name for the scene; sound scripts use it to find timings |
| `sit`, `walk`, `run` | `true` to sit (put a `chair` or `bed` behind Puntey, same `x`, `s` 1.25 to 1.3; add `floor: true` to sit right down on the ground, legs out, as after a fall) or walk on the spot (pair with `to.x`). `run` is a faster, longer stride; `to: { "run": false }` brings Puntey to a stop |
| `lookX`, `lookY` | Eyes, -1 to 1. Point them at the item that matters |
| `bg` | Background items, drawn behind Puntey in list order |
| `words` | Up to 4 short stray thoughts floating behind Puntey, alternating left and right. `""` skips a spot |
| `caption` | One short line under Puntey's feet, in white (dark on white). Puntey's own words |
| `voice` | The dark inner voice: red italic text beside Puntey, on the side away from them (above them in 9:16 and 1:1). Fades in. `voiceX`, `voiceY` (0 to 1) move it |
| `counter` | Top-left label. A string (`"DAY 1"`) or `{ "text": "DAY {n}", "from": 1, "to": 43, "at": 0, "over": 1, "red": false, "right": false, "size": 1 }`: `{n}` counts from `from` to `to` between `at` and `over` (fractions of the scene). `red: true` pulses red, for a reset to 0 |
| `reach` | The thread reaching from Puntey's hair into the room: a list of `{ "x": 0.85, "y": -160, "sag": 0.25, "draw": 1, "red": false, "knot": true }`. `x` is across the frame; `y` is height above the floor in item units (a `door` handle sits at `y` -160, about 0.03 right of the door's `x`; a standing `person`'s hand about -120). `sag` 0 tight to 1 slack; `draw` 0 to 1 is how much of it is drawn. Either can be `[from, to]` to change over the scene. Several entries make puppet strings |
| `title` | Big line at the top, for title cards and thumbnails. Hair is tallest when tangled, so keep `scale` at 0.85 or less with it, or stand Puntey to one side |
| `titleSize` | Multiplies the title's size. 1.5 suits a thumbnail; add it to short titles only |
| `zoom` | `[1, 1.08]` slow push in, or `[1.14, 1]` to pull back. Above 1.15 the edges start to crop. Never below 1 |
| `pan`, `panEase` | Moves the camera sideways: a number or `[from, to]` in frame widths (0.3 shows what is 0.3 to the right). Puntey and every item move with the world, so keep Puntey's `x` minus `pan` between about 0.15 and 0.85. `panEase: "linear"` for a steady tracking shot, such as following Puntey at a run |
| `wipe`, `wipeFrom` | Spreads a `to` world change in stages: `wipe: [0, 0.3]` opens the new world only to 30% this scene, and the next scene continues with `[0.3, 0.6]` from the same `wipeFrom: [x, y]` (frame fractions; default Puntey). Use it for a world that turns white bit by bit across several scenes, or black from one object such as the departure board |
| `pj` | 1 puts Puntey in pale pyjamas; `to: { "pj": 0 }` changes into the mustard sweater |
| `lying` | 1 shows Puntey asleep in bed under the blanket. Put a `bed` at the same `x`, `s` 1.25, and use `mood` asleep |
| `tilt` | Leans the head, in radians (0.13 towards the right) |
| `light` | Warm light that falls on Puntey and the room: a list of `{ "x": 0.6, "y": -285, "a": 1, "r": 430, "flicker": 0.05 }`. `a` can be `[from, to]`, timed by `at` and `over` (fractions of the scene) |
| `warm`, `warmX` | Morning warmth behind everything, 0 to 1, or `[from, to]` to let it drain away |
| `capFade` | `[from, to]` fades the caption in, as fractions of the scene |
| `captionY`, `floorY` | Height of the caption and the floor as fractions of the frame. For Puntey on the floor in 16:9 use `floorY` 0.75, `captionY` 0.955 and `scale` 0.94 so they do not touch |
| `headline` | Thumbnail text in stacked lines: `{ "lines": ["NO ONE", "REMEMBERED?"], "x": 0.035, "y": 0.2, "size": 0.112, "align": "left", "colors": ["#FFFFFF", "#EDB23E"] }` |
| `to` | What Puntey changes into during the scene, such as `{ "mood": "relieved" }` or `{ "x": 0.7 }` |
| `at`, `over` | When the change starts and how long it takes, in seconds |

When `to` changes the world, the new world opens out from Puntey in a circle. Save that for the turning point; once per film is strongest.

**White moods:** calm, happy, relieved, proud, hopeful (a tiny, waiting smile), asleep.
**Black moods:** letdown (quiet disappointment, no tears), blow (blowing out a candle), neutral, thinking, worried, anxious, panic, sad, angry, tired.
**Poses:** match (holding a lit match; `lit` 0 to 1), cup (a cupcake in both hands), mug, sketch (drawing in an open sketchbook), palms (looking down at empty open hands), stand, drop (arms hang, head low), hug, chest (hand on heart), hips, think, phone, note, head (hands on head), open, cheer, wave, reach, comb (pulls at their hair).

## Background items

Each takes `prop`, `x`, and optionally `s` (size), `y` (up is negative), `alpha`, `flip`, `sx` (width stretch), and changes during the scene: `toX`, `toY`, `alphaTo`, `sxTo`, `growTo`, `sTo` (size). `move: [from, to]` (fractions of the scene) says when those changes and any `[from, to]` values inside the item happen; `moveEase` is `in` (speeds up, for a train leaving), `out` (slows down, for a train arriving), `linear` (steady, for one passing) or smooth by default.

A room can turn into another place: fade the room's items with `alphaTo: 0`, stretch the `bed` with `sxTo: 4`, and grow the new place's items from `grow: 0` to `growTo: 1` (`station`, `platform`, `board`).

| `prop` | Extra |
|---|---|
| `window` | Moon in the black world, sun in the white. `night: true` shows the moon in either world |
| `bed`, `desk`, `chair`, `lamp`, `plant` | |
| `door` | `open: true`; `knock: true` shows knocking ripples |
| `shoes` | The pair by the door, from the side. `grow`/`growTo` size, `wrap` 0 to 1 coils Puntey's thread round them, `worn: true` scuffs them |
| `phone_down` | A phone lying on the floor |
| `heart` | A small rainbow heart that floats and gently beats. `lift` is its height, `grow`/`growTo` its size |
| `envelope` | A small envelope on the floor; slide it in with `toX` |
| `card` | A hand drawing of two figures with messy hair; `text` is the handwriting (default "Miss you."), `tilt`, `heart: true` adds a small rainbow heart |
| `clock` | `fast: true` spins the hands. `time`: `"10:30"` or `["10:30", "12:15"]` moves them to real times |
| `alarm_clock` | `text: "3:17"` |
| `frame` | `tilt` in degrees; 0 is straight |
| `tv` | `text: "yesterday"` |
| `chat` | `lines`: up to 5. Start Puntey's own messages with `me:`. About 20 characters each. `title` names the contact at the top ("Best friend"). `type`: `{ "text": "I need to tell you", "from": 0.1, "to": 0.7, "erase": false }` types a message letter by letter with a cursor (or deletes it with `erase: true`) between those fractions of the scene |
| `smoke_alarm` | Flashes red in the black world. Put it to one side of Puntey's hair |
| `monster` | Worry made of the same thread. `grow` size, `growTo` to swell during the scene. Keep to 1.05 or less in 16:9 and stand it beside Puntey (Puntey 0.42, monster 0.74) |
| `person` | Someone else, in grey, with their own tangle: `mood`, `pose`, `tangle`, `seed`, `age`, `cane`, `cap` (red cap), `walk`, `run`, `sit`, `floor`, `lookX`, `lookY` |
| `bedside` | A small bedside table with its lamp on. Part of Puntey's room with `window`, `plant`, `bed`, `frame` and `clock` |
| `feed` | A big social feed beside Puntey, like `chat`: posts scroll past. `cards`: milestone pictures (`rings`, `house`, `cap`, `brief`, `plane`, `couple`, `keys`, `camera`, `wave`, `people`); `scroll`: `[from, to]` in posts; `like`: which post gets a red heart, `likeAt`: when (0 to 1); `grow` its size |
| `station` | The great hall: glass roof, pillars, hanging lamps, filling the frame. Put it at `x` 0.5 and first in `bg`. `grow` 0 to 1 raises it out of a room |
| `platform` | The platform edge with its yellow safety line and two tracks behind Puntey, full width. Second in `bg`. `grow` 0 to 1 spreads it from the middle |
| `train` | A side view: the nose is at `x`, carriages trail behind. `dir` 1 runs right, -1 left. `dest`: sign text such as `MARRIAGE` or `YOUR TURN`; `cars` (3); `win`: milestone pictures in the lit windows; `doors` 0 to 1 or `[from, to]` (with `doorsAt: [a, b]` to time them on their own); `blur` 0 to 1 speed streaks; `stripe` a hex colour. Near track: `y` -30, `s` 0.82. Far track: `y` -64, `s` 0.6. Leaving: `toX` 3 or more with `moveEase` `in`. Trains stay greyish so Puntey leads |
| `passenger` | A plain grey silhouette, simpler than `person`, for crowds: `walk`, `bag`, `wave`, `seed`. Use `s` 0.5 to 0.6 and `alphaTo: 0` to board a train |
| `board` | The hanging departure board in amber letters. `seq`: `[{ "at": 0, "rows": ["09:12  MARRIAGE", ...] }, { "at": 0.5, "big": "PUNTEY —\nSTILL HERE?", "red": true }]` flips to each entry with a split-flap scramble (up to 4 rows; `big` is one or two large lines, `red` makes them red). `flicker`, `shake`, `grow`. With Puntey at `scale` 0.72 to 0.8 use `y` -70, `s` 0.85 so the hair stays clear |
| `footprints` | Puntey's trail along the floor, glowing warm on black and plum on white. The item's `x` is the newest step; `len` units back (2600 crosses the frame twice). `show` 0 to 1 reveals it from the front backwards with a sparkle per step; `end` `[from, to]` adds new steps ahead as Puntey walks (66 units a step); `glow` |
| `memory` | A small illustrated memory card floating above the trail, with Puntey drawn inside in the white world. `kind`: `help` (helping someone up), `getup` (getting back up), `goal` (a small goal reached, with a flag), `share` (a happy moment with the friend in the red cap), `rain` (a hard day, still walking). `show` `[0, 1]` pops it in; `lift` its height |
| `phone` | The big, readable phone (prefer it to `chat`). In 16:9 use `x` 0.74 to 0.8, `s` 1; in 9:16 put it above Puntey with `x` 0.5, `y` -290, `s` 0.96 and Puntey at `scale` 0.78. `on` screen brightness, `buzz` `[from, to]` shakes it, `wrap` 0 to 1 winds Puntey's thread round it. `screen`: **lock** with `time`, `date`, `empty` and `notes` `[{ "icon", "title", "text", "at", "tint" }]`; **chat** with `title`, `who` (Mum, Dad, Sis, Bro, Friend; leave out for a group), `fs` text size, `msgs` `[{ "from", "text", "at", "me", "solo", "photo", "heart" }]` and `type` `[[from, to, "text", erase], ...]`; **gallery** with `scroll` |
| `small_phone` | A phone nearby: `y` -118 stands it on a `table`, `on` glow, `flat` lying down, `cake` a tiny birthday reminder |
| `calendar` | Today circled in gold with a star; `star` 0 to 1 draws the star |
| `curtains` | Over a `window` at the same `x` and `y`: `open`, `rays` (sunlight into the room), `dir` |
| `sweater_chair` | A chair with the mustard sweater on it; `sweater` `[1, 0]` takes it away |
| `table`, `breakfast` | A small table (top 118 high; `wide`). `breakfast` at `y` -118 times its `s`: toast and a mug; `pour` `[from, to]` pours coffee |
| `cupcake` | On a plate; `candle`, `lit` 0 to 1, `smoke` 0 to 1 |
| `cake_thought` | A cake Puntey only imagines, in a bubble: `show`, `lit`, `gutter` (failing flame), `candles`, `lift`, `dir` |
| `photo` | An old birthday photograph with a younger Puntey: `kind` `cake`, `friends` (with the red cap) or `family`; `tilt`, `lift` |
| `fridge` | `open` 0 to 1 lights the inside; `take`: when the cupcake leaves |
| `counter_top`, `shelf_wall`, `matchbox`, `keys`, `laptop`, `backpack` | Kitchen, home and desk pieces |
| `chart`, `groceries`, `cart`, `car` | Other people's busy days. `car` takes `dir`, `col`, `colW` and a `driver` |
| `city` | A big window on a peaceful night: stars, moon, far lit windows |
| `friend` | The one who stays: a small grey figure in a red cap (a `person` with `age` young). Same `mood`, `pose`, `seed` options. Optional: one in the background can become the ending |

In 16:9, items at `x` 0.15 to 0.28 and 0.72 to 0.85 sit clear of Puntey. In 9:16 there is little room at the sides: use one item, smaller, at 0.15 or 0.85, or raise it with `y`.
Words and items share the side space, so in one scene use mostly one or the other.
