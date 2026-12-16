---
name: one-question
description: Makes a three-minute film of someone's own history with Claude Code, with music, in their language, about the moments that mattered to them. Use when someone types /one-question, or asks for their "year with Claude", a "Claude wrapped", a film or video of their Claude history, or wants to share how they work with Claude. Everything runs on their computer.
argument-hint: "[language] [anything the film should be about]"
---

# One question

The film is built from real history: one light for every slice of tokens, one soft note for every session. The music has a fixed arc. What happens inside it depends on the person, and the part you add is their own story. Do not skip it: it is the difference between a template and a film about them.

`<skill>` below is the folder this file is in. Needs Node 20 or newer. Nothing is uploaded, and you must not upload or paste the facts, the journey or the film anywhere either.

## 1. Read the facts

```bash
node "<skill>/bin/one-question.mjs" facts
```

It takes up to a minute or two on a large history. It prints their first words, projects with first and last days, biggest days with session titles, habits, and a suggested style.

## 2. Ask, once

Ask these together, in the language they write to you in. Give suggestions from the facts, so that answering is easy. Anything they already told you, leave out.

1. **Language and name.** Which language should the film speak, and what name should it end on?
2. **The moments.** "Which one to three moments from this time do you want in it?" Suggest three or four real ones from the biggest days and the projects' first and last days, each with its date. Their own words are best.
3. **Who will see it.** Just them, or others too? If others: which project names must not be shown, and what should they be called instead? Are their first words fine to show? Say what the first words are.

If they say "just make it", build it with the defaults and offer the questions afterwards.

## 3. Write the journey

Save as `journey.json` in their output folder (default `~/one-question/`). Every key is optional.

```json
{
  "language": "sv",
  "name": "Ingrid",
  "title": "Ljus längs kusten",
  "style": "devotee",
  "mood": "open",
  "moments": [
    { "date": "2026-02-14", "text": "Första fyren på kartan" },
    { "date": "2026-06-20", "text": "Vi seglade hela vägen med den" }
  ],
  "lines": { "started": ["Det började med", "en karta."] },
  "hide": { "Acme": "Secret Project" },
  "show": ["Fjordkart"],
  "share": true
}
```

- **title**: two to four words that could only be about them. Not "My year with Claude".
- **moments**: up to three. Each text is at most about 40 characters, in the film's language, in their voice. Only things they told you or agreed to. Never invent one.
- **lines**: replaces any text in `lang/en.json` by its key. Use it for two or three lines where you know something the data does not. Keep the number of lines and keep the `{blanks}`. Leave the rest.
- **style** sets colours and music together: `director` (many helpers at once), `owl` (nights), `devotee` (one big project), `explorer` (many projects), `maker` (commits), `newcomer` (a first few weeks). Take the suggested one unless the person sounds like another.
- **mood** changes only the music: `dawn` (wide, driving), `midnight` (darker, electronic), `open` (piano and strings).
- **hide** renames every project whose name starts with the key. **share** turns all other project names into Project A, B, C, and leaves out session titles and the first words. **show** lets a name through. With `share`, add `"first": "..."` if they agreed to show their first words.

**Another language.** Built in: en, sv, es, de, fr, sq. For any other, copy `<skill>/lang/en.json` to their folder, translate every value, set `_language` and `_locale`, keep the `{blanks}` and the number of lines, and pass its path with `--lang`. Short lines: they are set very large. Address the person the way the language does between friends.

## 4. Build it and look

```bash
node "<skill>/bin/one-question.mjs" --journey "<folder>/journey.json"
```

It opens in the browser. Tell them to turn the sound on and go full screen. After the film they can fly around in it and point at any light.

For a video: add `--video post` (4:5, for a feed), `wide`, `square` or `story`. It needs Chrome and ffmpeg and takes 5 to 15 minutes, so run it in the background.

## 5. Before they share it

- A film built without `share` holds their project names and session titles. Say so, and build a shared version for anyone else's eyes.
- Read the project names and moments in the shared version back to them once, and ask whether anything there belongs to a client or an employer.
- "Top n%" is an estimate from one figure Anthropic publishes for business users. If they quote it, they should say it is an estimate.
- Never post it for them.
