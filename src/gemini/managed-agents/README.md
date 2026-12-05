# Managed Agents: the hunter

A saved Managed Agent does the finding. It runs in its own sandbox with Google Search, URL context and code, and keeps notes there between runs.

| File | Does |
|---|---|
| `agent.ts` | Saves the agent with the instructions and skill in `sandbox/.agents` |
| `hunt.ts` | Runs it, streams each search and page it reads, and collects `found.json` |
| `found.ts` | Checks every field of the answer it wrote |
| `schedule.ts` | A trigger that runs the same agent again at 6am in the same sandbox |
| `request.md`, `look-again.md` | What it's asked the first time, and every morning |

If the proof check rejects a claim, `src/server/run-hunt.ts` continues the same agent conversation with the reason, up to three times.
