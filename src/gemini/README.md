# All the Gemini code

Two folders hold the two big ideas: **Gemini Audio** hears and speaks, and **Managed Agents** go and find the thing.

```
src/gemini/
├── voice/                 Gemini Audio
│   ├── live/              Gemini 4 Live: talks with you while the search runs
│   ├── listen/            Gemini 4 Hydrogen audio + Gemini 3.5 Transcribe: hears what mattered
│   └── speak/             Gemini speech: the voices in the family voice notes
├── managed-agents/        Managed Agent: searches, reads, retries each morning
│   └── sandbox/.agents/   Instructions and skill mounted in the agent's sandbox
└── proof/                 Gemini 4 Hydrogen with URL context: checks the agent's sources
```

| Folder | Gemini product | Job | Open first |
|---|---|---|---|
| [voice/live](voice/live) | Gemini 4 Live | Talks with you, and starts the search without stopping the conversation | `browser.ts` |
| [voice/listen](voice/listen) | Gemini 4 Hydrogen, Gemini 3.5 Transcribe | Hears the moment their voice lifted, and when each word was said | `find-bright-moment.ts` |
| [voice/speak](voice/speak) | Gemini speech generation | Gives Mum, Dad and Ah Ma their voices for the test notes | `speak.ts` |
| [managed-agents](managed-agents) | Managed Agent on Gemini 4 Hydrogen | Finds the thing, remembers dead ends, looks again at 6am | `hunt.ts` |
| [proof](proof) | Gemini 4 Hydrogen with URL context | Opens every source and copies the proving sentence | `check-proof.ts` |

Every model name is in [models.ts](models.ts). The rest of the app only uses [index.ts](index.ts), and a test makes sure nothing outside this folder imports the Gemini SDK.
