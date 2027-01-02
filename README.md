# Photo Show

A 9:16 photo slideshow with music, built with HTML, CSS and JavaScript. Watch the photos, then pick your favourite.

## Features

- Fast slideshow with zoom effect, counter and music
- Pick screen, result message, replay and close
- Photo and video support
- Works on mobile and desktop

## Run

Unzip and open `index.html` in a browser, then click **START**. No installation needed.

## Structure

```
photo show/
├── index.html    Layout
├── style.css     Styling
├── script.js     Logic and settings
└── assets/       1.jpg … 20.jpg, audio/music.mp3
```

## Add photos or videos

Place files in `assets/`, numbered in order: `1.jpg`, `2.jpg`, `3.mp4` …

- Photos: `jpg`, `jpeg`, `png`, `webp`
- Videos: `mp4`, `webm`, `mov`, `m4v`
- Don't skip numbers; the show stops at the first gap.
- Use lowercase extensions.

## Customise

Edit `CONFIG` in `script.js`:

| Setting | Controls |
|---|---|
| `intro.text`, `pickTitle`, `pickedMessage` | Screen text |
| `timing.photoMs` | Time per photo (default 700 ms) |
| `timing.videoSpeed` | Video speed (default 2×) |
| `audio` | Music file (`''` for none) |
