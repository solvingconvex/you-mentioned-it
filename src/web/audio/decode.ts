const RATE = 16_000;

export async function decode(audio: Blob) {
  try {
    const context = new OfflineAudioContext(1, 1, RATE);
    const sound = await context.decodeAudioData(await audio.arrayBuffer());
    return { samples: sound.getChannelData(0), rate: RATE };
  } catch {
    return undefined;
  }
}

export type Sound = NonNullable<Awaited<ReturnType<typeof decode>>>;
