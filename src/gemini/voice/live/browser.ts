import { FunctionResponseScheduling, GoogleGenAI, type LiveServerMessage } from '@google/genai';
import type { LiveToken, NewWish } from '../../../shared/types.ts';

export type Listener = {
  onCaption(speaker: 'you' | 'gemini', text: string): void;
  onVoice(pcm: string): void;
  onInterrupted(): void;
  onHunt(wish: NewWish): void;
  onClose(problem?: string): void;
};

export type Conversation = {
  hear(pcm: string, sampleRate: number): void;
  started(): void;
  progress(text: string): void;
  answer(text: string): void;
  close(): void;
};

export async function startConversation({ token, model }: LiveToken, listener: Listener): Promise<Conversation> {
  const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1beta' } });
  let call: { id?: string; name?: string } | undefined;

  const onmessage = ({ serverContent, toolCall }: LiveServerMessage) => {
    if (serverContent?.interrupted) listener.onInterrupted();
    if (serverContent?.inputTranscription?.text) listener.onCaption('you', serverContent.inputTranscription.text);
    if (serverContent?.outputTranscription?.text) listener.onCaption('gemini', serverContent.outputTranscription.text);
    for (const part of serverContent?.modelTurn?.parts ?? [])
      if (part.inlineData?.data) listener.onVoice(part.inlineData.data);

    for (const { id, name, args = {} } of toolCall?.functionCalls ?? []) {
      if (name !== 'start_hunt' || call) continue;
      call = { id, name };
      listener.onHunt({
        who: String(args.who ?? ''),
        theirWords: String(args.their_words ?? ''),
        thing: String(args.thing ?? ''),
        clues: Array.isArray(args.clues) ? args.clues.map(String) : [],
      });
    }
  };

  const session = await ai.live.connect({
    model,
    config: {},
    callbacks: {
      onmessage,
      onerror: (event) => listener.onClose(event.message || 'The conversation dropped.'),
      onclose: () => listener.onClose(),
    },
  });

  const respond = (output: string, willContinue: boolean, scheduling: FunctionResponseScheduling) => {
    if (call)
      session.sendToolResponse({
        functionResponses: [{ ...call, response: { output, scheduling }, willContinue, scheduling }],
      });
  };

  return {
    hear: (data, sampleRate) =>
      session.sendRealtimeInput({ audio: { data, mimeType: `audio/pcm;rate=${sampleRate}` } }),
    started: () => respond('The search has started.', true, FunctionResponseScheduling.WHEN_IDLE),
    progress: (text) => respond(text, true, FunctionResponseScheduling.SILENT),
    answer: (text) => respond(text, false, FunctionResponseScheduling.WHEN_IDLE),
    close: () => session.close(),
  };
}
