# Architecture

```
 Phone                      Cloud Run                       Gemini
 ─────                      ─────────                       ──────
 talk ───────────── live audio, short-lived token ────────▶ Gemini 4 Live
      ◀──────────── "I'm on it. What would it mean to her?"
 start_hunt ──────▶ run-hunt ─────────────────────────────▶ Managed Agent
      ◀── steps ───  (streams)                               search · read · code
                     check-proof ─────────────────────────▶ Gemini 4 Hydrogen
                       not proven? tell the agent why, retry (3 tries at most)
      ◀── "Today you can" ── saved to Cloud Storage
 voice note ──────▶ find-bright-moment ───────────────────▶ Gemini 4 Hydrogen
                                                             Gemini 3.5 Transcribe
 6am daily                                                   Managed Agent trigger
```

- Cloud Run hosts one instance, because progress events are kept in memory.
- Cloud Storage keeps wishes and recordings in a private bucket, mounted at `/data`.
- Secret Manager holds the API key.
- An answer from an earlier day is never shown as today's. Opening the app looks again first.
