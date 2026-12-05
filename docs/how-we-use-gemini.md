# How we use Gemini

**Gemini 4 Live talks with you.** The search is a background tool, so the conversation carries on while it runs. Progress arrives silently. The answer is spoken when there's a gap. The prompt is locked into a short-lived token, so the browser never sees the API key and can't change the instructions. See [voice/live](../src/gemini/voice/live).

**Gemini 4 Hydrogen hears what mattered.** It listens to the audio, not a transcript, and picks the moment where the voice lifts. Gemini 3.5 Transcribe gives the exact time of each word, so we play that moment from the original recording. See [voice/listen](../src/gemini/voice/listen).

**Gemini speech gives the family their voices.** Mum, Dad and Ah Ma's voice notes are spoken by Gemini voices, each with one line said brightly. See [voice/speak](../src/gemini/voice/speak).

**A Managed Agent does the hunting.** It searches, reads pages and runs code in its own sandbox. It keeps a list of dead ends there, so each morning's search starts where the last one stopped. See [managed-agents](../src/gemini/managed-agents).

**A second Gemini checks the proof.** It opens every page the agent cited and copies the sentence that proves the claim. A claim counts only if the page was really opened and a sentence came back. See [proof](../src/gemini/proof).
