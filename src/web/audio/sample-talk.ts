import type { Conversation, Listener } from '../../gemini/voice/live/browser.ts';

const said = 'I really miss the egg tarts from the little shop next door.';

export function startSampleTalk(listener: Listener) {
  let open = true;
  let spokenAt = 0;

  async function speak(speaker: 'you' | 'gemini', line: string) {
    for (const word of line.split(' ')) {
      await new Promise((resolve) => setTimeout(resolve, 190 + word.length * 18));
      if (!open) return;
      spokenAt = performance.now();
      listener.onCaption(speaker, `${word} `);
    }
    await new Promise((resolve) => setTimeout(resolve, 900));
  }

  async function perform() {
    await speak('you', 'My mum went past her old school and said she misses the egg tarts from the shop next door.');
    if (!open) return;
    listener.onHunt({
      who: 'Mum',
      theirWords: said,
      thing: 'egg tarts',
      clues: ['The shop was next door to her old school'],
    });
    await speak('gemini', "I'm on it. What would it mean to her?");
    await speak('you', "She went there every day after class. I think she'd be ten years old again.");
  }
  void perform();

  const conversation: Conversation = {
    hear() {},
    started() {},
    progress() {},
    answer: () => void speak('gemini', "Found them. Leng's moved to Kenanga Market, and they're open until seven."),
    close: () => (open = false),
  };
  const level = () => {
    const quiet = (performance.now() - spokenAt) / 420;
    return Math.max(0, 1 - quiet) * (0.65 + 0.35 * Math.sin(spokenAt));
  };
  return { conversation, level };
}
