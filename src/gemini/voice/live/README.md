# Gemini 4 Live: the conversation

`start_hunt` is a non-blocking tool, so Gemini keeps talking while the search runs. Progress goes back as `SILENT` responses, and the answer as `WHEN_IDLE`.

`token.ts` locks the prompt, voice and tools into a token that works for one conversation.
