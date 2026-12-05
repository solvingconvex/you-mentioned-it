# You Mentioned It

Someone you love mentions a small thing once, and you forget. Tell this app in five seconds, or give it their voice note. It hunts for the exact thing, proves it's real and open, and tells you when today is the day.

They ask how you knew. "You mentioned it."

**Try it live:** https://you-mentioned-it-396565423638.asia-southeast1.run.app

## Run it

You need Node 22.15 or newer. Node 24 is what the container uses.

```
npm install
npm run build
npm start
```

Open http://localhost:8080. Without a Gemini API key, it runs on made-up examples so you can click through every screen. Add a key before showing it to anyone, because the examples are not real places.

To use the real Gemini, copy `.env.example` to `.env` and paste your key there.

## Core Gemini Workflows

All Gemini code is in [src/gemini](src/gemini/README.md), and a test keeps it there.

| Gemini product | Job | Open first |
|---|---|---|
| **Gemini Audio**: Gemini 4 Live | Talks with you while the search runs | [voice/live/browser.ts](src/gemini/voice/live/browser.ts) |
| **Gemini Audio**: Gemini 4 Hydrogen, Gemini 3.5 Transcribe | Hears what mattered in a voice note | [voice/listen/find-bright-moment.ts](src/gemini/voice/listen/find-bright-moment.ts) |
| **Gemini Audio**: speech generation | Voices Mum, Dad and Ah Ma's notes | [voice/speak/speak.ts](src/gemini/voice/speak/speak.ts) |
| **Managed Agents** | Finds the thing, and looks again each morning | [managed-agents/hunt.ts](src/gemini/managed-agents/hunt.ts) |
| Gemini 4 Hydrogen with URL context | Checks the agent's sources | [proof/check-proof.ts](src/gemini/proof/check-proof.ts) |

## How it looks, and what Gemini does at each step

One voice note from Mum, followed from start to finish. Every picture is the real app, and every answer in it came from a real search.

### 1. Home

![Home screen with the family](docs/images/home.jpg)

Play Mum's voice note, or tap "Tell us" and say what they mentioned. The family notes are voiced with **Gemini Audio speech generation**: `gemini-3.8-flash-tts` is called through `interactions.create` with a style note and a different voice for each person (Mum Sulafat, Dad Algenib, Ah Ma Gacrux). `npm run voice-notes` makes them. [speak.ts](src/gemini/voice/speak/speak.ts)

### 2. Listening to how they said it

![Listening screen](docs/images/listen.jpg)

**Gemini Audio** hears the sound itself, not a transcript. The recording goes as audio to `gemini-4-hydrogen`, which returns a JSON list of the moments where the voice lifted. [find-bright-moment.ts](src/gemini/voice/listen/find-bright-moment.ts)

### 3. What mattered

![The moment that mattered, highlighted](docs/images/found.jpg)

At the same time, `gemini-3.5-transcribe` writes the note out word for word with a time on every word. The app matches the bright moment to those words, so "Hear that moment" plays just those five seconds from Mum's real recording. You check it, and fix who said it if needed. [word-times.ts](src/gemini/voice/listen/word-times.ts)

### 4. Finding it

![The search, with its trail](docs/images/search.jpg)

A **Gemini Managed Agent** (`you-mentioned-it-hunter`, built on `antigravity-preview-09-2026`) does the search in its own sandbox. It follows its instructions and the `confirm-a-place` skill, then searches the web, reads pages and runs code. Each step streams into the trail you see. When it's done, it writes `found.json` and `ruled-out.md` in its workspace, and the app downloads them. [hunt.ts](src/gemini/managed-agents/hunt.ts) · [AGENTS.md](src/gemini/managed-agents/sandbox/.agents/AGENTS.md)

If it can't be done today, the agent sets a trigger for 6am each morning in your time zone. That trigger continues the same conversation in the same sandbox, so it remembers every dead end. It stops once the thing can be done. [schedule.ts](src/gemini/managed-agents/schedule.ts)

### 5. The answer

![The answer, with the time left today](docs/images/answer.jpg)

Where to go, what to ask for, the price, and how long it's still open today.

### 6. How we know

![Every claim with the sentence that proves it](docs/images/proof.jpg)

The agent does not mark its own work. A second call to `gemini-4-hydrogen` with the **URL context** tool opens every page the agent cited. A claim counts only if it copied the proving sentence and that page actually loaded. If anything is unproven, the agent is told what's wrong and tries again, up to three times. If it's still unproven, the app tells you to call first. [check-proof.ts](src/gemini/proof/check-proof.ts) · [run-hunt.ts](src/server/run-hunt.ts)

### 7. Just tell it

![Talking with Gemini while it searches](docs/images/live.jpg)

**Gemini Audio Live** (`gemini-4-live`) talks with you in the browser. The server gives the browser a single-use token with the prompt locked in, so the key never leaves the server. Live calls the `start_hunt` tool without blocking, so it keeps talking while the Managed Agent searches. Progress comes back silently, and the answer is spoken when it's ready. [browser.ts](src/gemini/voice/live/browser.ts) · [token.ts](src/gemini/voice/live/token.ts) · [tools.ts](src/gemini/voice/live/tools.ts)

### 8. Bring it

![Celebrating after bringing it](docs/images/bring.jpg)

"Take me there" opens the place in Google Maps. "I brought it" lets you record how they reacted, and then celebrates with you.

### Where the code is

```
src/gemini/
├── voice/              Gemini Audio
│   ├── live/           gemini-4-live: talks while it searches
│   ├── listen/         gemini-4-hydrogen + gemini-3.5-transcribe: hears what mattered
│   └── speak/          gemini-3.8-flash-tts: voices the family notes
├── managed-agents/     Managed Agent: searches, reads, looks again at 6am
│   └── sandbox/.agents/  its instructions and skill
└── proof/              gemini-4-hydrogen + URL context: checks every source
```

Two ideas: Gemini Audio hears and speaks, and Managed Agents go and find it. Only `src/gemini` imports the Gemini SDK, and [a test](tests/gemini-boundary.test.ts) makes sure of it.

## Commands

| Command | Does |
|---|---|
| `npm test` | Runs the tests. No key needed |
| `npm run check` | Checks the types |
| `npm run eval` | Measures the real Gemini and writes `docs/results.md`. Needs a key and spends credits |
| `npm run deploy` | Deploys to Cloud Run. Safe to run again |
| `npm run dev:server` and `npm run dev:web` | Run both while you change the code |

## Read more

[How we use Gemini](docs/how-we-use-gemini.md) · [Architecture](docs/architecture.md) · [Demo script](docs/demo-script.md) · [Full spec](SPEC.md)
