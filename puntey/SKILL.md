---
name: "puntey"
description: Draw and animate Puntey, a cartoon character whose hair is one long thread that tangles when they overthink, on a black background when they struggle and a white one when they feel good. Use for any request that mentions Puntey, including pictures, scenes, storyboards, thumbnails, transparent cutouts and short MP4 films, with optional music.
---

# Puntey

Puntey wears a big mustard sweater, and their hair is one long thread. At peace it sits in neat loops; the more Puntey overthinks, the more it tangles, until it falls and coils round their body. A viewer should understand how Puntey feels with the sound off. Puntey has no gender (write "Puntey" or "they") and can be any age the story needs: see `age` in `references/story-format.md`.

Draw Puntey only with the engine in this folder, so Puntey is the same in every picture and film. Do not redraw Puntey by hand or describe them to an image generator unless the user asks; both drift. Look at `assets/moods.png` and `assets/ages.jpg` first. `SKILL` below means this folder's path.

## First: a few details from the user

The first time Puntey is used in a conversation, ask for these in one short message (use a question card if there is one). Ask only for what the user has not already said, and skip the setup for a single picture.

1. **Name**: your channel or creator name, if you want it shown. (Default: none)
2. **Topic and viewers**: what are your films about, and who are they for?
3. **Feeling**: how should a film leave people: hopeful, funny, calm, thoughtful? (Default: hopeful)
4. **Shape and length**: 16:9 for YouTube, 9:16 for Shorts and Reels, or both? How long? (Default: 16:9, 30 seconds)
5. **Sound**: music, your own voiceover file, or silent? (Default: music)
6. **End card**: should films end on your name, with or without a tagline? (Default: no end card)
7. **Anything to always do or avoid?** For example a language, a colour of caption, or a topic.

If the user says "just start", or nobody is there to answer, use the defaults and say which. Follow the answers for the rest of the conversation. Then give them back as a short block headed **My Puntey settings**, and say that pasting it at the start of a new chat, or into a Claude Project's instructions, saves answering again. If a message already holds such a block, use it and don't ask.

Never invent a channel name, and never put a name on a film that the user did not give.

## How Puntey looks

1. **Black world when Puntey struggles, white world when Puntey feels good.** Moods choose their own world, so leave `world` out unless the story needs an exception.
2. **Puntey is in front; background items are behind.** Keep items to the sides so they don't crowd the face.
3. **Shadows always.** The engine draws them.
4. **Red means one thing matters**: the inner voice, a counter that resets, the friend's cap, or one `reach` thread. One or two red things on screen at most.

On black the thread is lavender so it can be seen; on white it is dark plum.

## Workflow

1. **Settle what is wanted**: a picture, thumbnail, storyboard or film, plus the details above.
2. **Plan a film** as one problem, one picture of that problem, one small turn. `references/stories.md` has the shape and some starter ideas.
3. **Write `story.json`** using `references/story-format.md`. Start from `examples/just-a-text.json`.
4. **Render the storyboard and look at it.** Check that no text is cut off, nothing covers Puntey's face, and each scene reads without its caption. For a film longer than about 30 seconds, show the user before rendering, as changes are cheap here.
5. **Add sound** if wanted, **render the video**, pull two or three frames with ffmpeg to check them, and send the MP4.

For both shapes, keep the same scenes and write a second file for 9:16 with items moved and made smaller, `"floor": 0.72` and `"captionY": 0.795`. Render and check each one's storyboard.

## Commands

```
python3 SKILL/scripts/render.py board  story.json board.jpg
python3 SKILL/scripts/sound.py         story.json music.wav                    # music and effects from the story
python3 SKILL/scripts/render.py video  story.json film.mp4 --audio music.wav
python3 SKILL/scripts/render.py video  story.json film.mp4 --audio vo.mp3 --fit-audio --srt subs.srt
python3 SKILL/scripts/render.py still  story.json shot.png --time 4.5 --size 9:16
python3 SKILL/scripts/render.py split  split.png --good calm --bad anxious     # white half, black half
python3 SKILL/scripts/render.py cutout puntey.png --mood panic --world black   # transparent background
python3 SKILL/scripts/render.py sheet  moods.png                               # every mood
python3 SKILL/scripts/render.py props  props.png                               # every background item
```

Pictures need Python Playwright with Chromium. Video also needs ffmpeg, and sound needs numpy, scipy and ffmpeg. If one is missing, try to install it; if that fails, say which one. A 30-second 1080p film takes roughly half a minute on two processor cores.

## Storytelling devices

All are scene keys in `references/story-format.md`. Three or four are enough for one film.

- **Counter** (`counter`): a small label that tells the story without words, such as `DAY 1` to `DAY 43`. `red: true` marks a reset.
- **Inner voice** (`voice`): the dark thought in red italics, separate from the white `caption`.
- **Reaching thread** (`reach`): runs from Puntey's hair to something in the room. Let it go slack or vanish at the turn.
- **Friend** (`friend` item): a small grey figure in a red cap.
- **Same room at start and end**, changed by one detail.

The engine also has a bedroom, kitchen, desk, city window, railway station and phone screens. Reuse them rather than drawing new versions.

## Sound

`sound.py` reads the moods and items in `story.json` and writes soft piano and strings, with small effects such as typing, knocks and a ticking clock. It downloads the instrument recordings once from npm. If the download is blocked it uses a simple built-in tone and prints a note; pass that on.

When the real recordings are used, the user must credit them. Give them this line for the video description:

> Piano: Salamander Grand Piano by Alexander Holm. Strings: tonejs-instruments. Both CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), edited.

With a voiceover, set each scene's `dur` to match what is said. `--fit-audio` stretches all scenes evenly, so use it only for a small mismatch.

## Thumbnails

Use one scene with a `title` of one to three words, `titleSize` about 1.5, a strong mood and at most one item, then run `still`. Keep `scale` at 0.8 to 0.85 so the hair stays clear of the title.

## Changing Puntey

New moods, poses and items go in `MOODS`, `POSES` and `PROPS` in `engine/puntey.js`; follow the entries there. Afterwards render `sheet` or `props` and look. This folder may be read-only: copy it to the working folder and edit the copy.

## Licence

Puntey is shared under CC BY-NC 4.0: credit "Puntey", and no commercial use without permission. If the user plans to sell or earn money from a film, tell them this once.
