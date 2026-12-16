# One question

Your history with Claude Code, as a three-minute film with its own soundtrack. Made on your own computer, from your own sessions.

![Scenes from the films of four made-up people](docs/films.webp)

Every light is real: one for each slice of tokens you used. They arrive day by day, wind around a clock, gather into your projects, and rush past you on your biggest day. Every session you started is also a note in the music.

## No two are the same

The music has an arc. What happens inside it depends on you.

| | |
|---|---|
| ![](docs/maya.jpg) | ![](docs/tomas.jpg) |
| **Maya** works at night. Her film is called *After dark*, and it is blue. | **Tomás** started thirteen days ago, with his grandmother's recipes. His is in Spanish. |
| ![](docs/ingrid.jpg) | ![](docs/kenji.jpg) |
| **Ingrid** has one big project and 112 days in a row. She chose two moments of her own. | **Kenji** has eighteen projects and no plan to stop. |

The title, the colours, the soundtrack, the scenes and the words come from how you work. Then Claude asks you about the moments that mattered, and puts those in too.

## Make yours

You need [Claude Code](https://claude.com/claude-code) and [Node](https://nodejs.org) 20 or newer.

**With Claude.** Paste this into Claude Code:

```
Install the skill from https://github.com/A-rdit/one-question into ~/.claude/skills/one-question and make my film
```

After that, `/one-question` works in any new session. Claude asks three short questions: your language and name, the moments you want in it, and who will see it.

**Without Claude.**

```bash
git clone https://github.com/A-rdit/one-question
cd one-question
node bin/one-question.mjs
```

Curious first? `node bin/one-question.mjs --demo maya` makes the film of someone who does not exist.

## Your language

English, Swedish, Spanish, German, French and Albanian are built in:

```bash
node bin/one-question.mjs --lang es
```

For any other language, ask Claude, or copy [lang/en.json](lang/en.json), translate it and pass its path: `--lang my-language.json`. Pull requests with new languages are welcome.

## Your journey

Anything the data cannot know goes in a small file:

```json
{
  "name": "Ingrid",
  "title": "Lights on the coast",
  "moments": [
    { "date": "2026-02-14", "text": "The first lighthouse on the map" },
    { "date": "2026-06-20", "text": "We sailed the whole way with it" }
  ],
  "lines": { "started": ["It started with", "a map."] }
}
```

```bash
node bin/one-question.mjs --journey journey.json
```

You can also pick a `style` (director, owl, devotee, explorer, maker, newcomer) or a soundtrack: `--mood dawn`, `midnight` or `open`. `--help` lists the rest.

## Share it

Your own film shows your project names, and your session titles when you point at a light. For one that others can see:

```bash
node bin/one-question.mjs --share --hide "Acme=Secret Project" --video post
```

- `--share` turns project names into Project A, B, C, and leaves out session titles and your first words.
- `--hide` gives a project the name you choose. `--show` lets a real name through.
- `--video` films it as an MP4: `post` (4:5, for LinkedIn and Instagram), `wide`, `square` or `story`. This needs Chrome, [ffmpeg](https://ffmpeg.org) and Node 22, and takes 5 to 15 minutes.

Check it yourself before you post it. Your own words in a journey file are shown as you wrote them.

## Privacy

It reads `~/.claude/projects` and writes to `~/one-question`. It sends nothing anywhere, and neither does the finished film: font, music and data are all inside the one file. A copy of what it read is kept in `~/one-question/.history.json`, so that a second try is quick. It holds project paths, session titles and the first line of each session. Delete it whenever you like.

## Good to know

- Claude Code deletes sessions after 30 days unless you tell it not to. To keep more for next time, add `"cleanupPeriodDays": 400` to `~/.claude/settings.json`.
- It covers Claude Code on this computer. Chats on claude.ai are not included.
- Hours are wall-clock hours with at least one session going, counting up to ten minutes of reading after each stretch.
- "Top n%" is an estimate. Anthropic [publishes](https://code.claude.com/docs/en/costs) one figure for business users: about $13 per active day on average, and under $30 for 90% of them. The film fits a curve through that, and only says so if you are in the top 10%.

## How it is made

Plain JavaScript and WebGL, with no packages to install. `lib/` reads the history and picks the story, `film/` is the film itself, `tools/music.py` wrote the three soundtracks. Run the tests with `npm test`.

Made by [Contingo](https://contingo.se). MIT licence. The [Archivo](film/fonts/OFL.txt) typeface has its own open licence, and the Contingo name and logo are not covered by the MIT licence. This is an independent project, not made or endorsed by Anthropic.
