# Gemini Audio

Everything here works on sound, not text.

- **[live](live)**: Gemini 4 Live holds a spoken conversation. Its `start_hunt` tool is non-blocking, so it keeps talking while the managed agent searches, and speaks the answer when there's a gap.
- **[listen](listen)**: Gemini 4 Hydrogen listens to a voice note and hears where the voice lifted. Gemini 3.5 Transcribe times every word, so the app plays that exact moment from the original recording.
- **[speak](speak)**: Gemini speech generation voices the family notes in `src/web/public/voice-notes`, made with `npm run voice-notes`.
