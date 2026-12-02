# Apple Music Wrapped

A personal, Spotify-Wrapped-style year in review for **Apple Music**, built from the listening history Apple gives you in its privacy data export.

**Live app:** https://rohantavargeri19-prog.github.io/apple-music-wrapped/

Apple Music has no API for your full listening history (MusicKit only exposes "recently played"), but Apple will send you everything you've ever played if you ask. This app reads that export **entirely in your browser** and turns it into stats and a shareable story.

![Dashboard](docs/dashboard.png)

<p>
  <img src="docs/wrapped-song.png" width="260" alt="Wrapped story: song of the year">
  <img src="docs/wrapped-share.png" width="260" alt="Wrapped share card">
</p>

## Features

- **Top 10** songs, artists, albums and genres, ranked by minutes listened
- **Totals:** minutes, plays, unique songs and artists, days with music
- **When you listen:** by month, by hour of day, by day of week
- **Longest listening streak** and your biggest single day
- **Listener type** based on your peak hour (Night Owl, Early Riser…)
- **Wrapped story:** tap-through slides, ending in a summary card you can save as a PNG
- **Year picker** to see any year in your history, or all time
- **Sample data** so you can try it before your export arrives
- **Private by design:** no server, no analytics, nothing is uploaded

## Getting your Apple Music data

1. Go to [privacy.apple.com](https://privacy.apple.com) and sign in with your Apple Account.
2. Choose **Request a copy of your data**.
3. Select **Apple Media Services information**, then continue and pick a file size.
4. Wait for Apple's email. It usually takes a few days.
5. Download the zip and drop it into the app. You don't need to unzip it.

The app looks inside the zip (Apple nests one zip inside another) and reads:

| File | What it's used for |
| --- | --- |
| `Apple Music Play Activity.csv` | Main source: every play with timestamp, song, artist, album, genre and duration |
| `Apple Music - Play History Daily Tracks.csv` | Fallback if Play Activity is missing: daily play counts per track |
| `Apple Music Library Tracks.json` | Fills in album and genre for the fallback file |

Plays shorter than 30 seconds are treated as skips and ignored. Timestamps are shifted into your local time using the UTC offset Apple records with each play.

## Running locally

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # parser, stats and loader tests (Vitest)
npm run build   # static build in dist/
```

## How it works

```
src/
  lib/
    parse.ts    CSV → normalized plays (handles both Apple export formats)
    load.ts     Reads dropped files, unzips nested zips with fflate
    stats.ts    Top lists, time buckets, streaks, listener type
    sample.ts   Seeded generator for a fictional year of listening
  components/
    Landing.tsx     Drop zone and export instructions
    Dashboard.tsx   Stat tiles, top lists and charts (Recharts)
    Wrapped.tsx     Story slides and the shareable card (html-to-image)
```

Built with Vite, React, TypeScript, PapaParse, fflate, Recharts and html-to-image. Deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml`.

## Disclaimer

This is an independent hobby project and isn't affiliated with or endorsed by Apple. Apple Music is a trademark of Apple Inc.
