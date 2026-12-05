import { Behavior, type FunctionDeclaration } from '@google/genai';

export const startHunt: FunctionDeclaration = {
  name: 'start_hunt',
  description: 'Start looking for the thing. Call once, as soon as you know who said it and what it is.',
  behavior: Behavior.NON_BLOCKING,
  parametersJsonSchema: {
    type: 'object',
    properties: {
      who: { type: 'string', description: 'What the person calls them, like Mum or Grandpa. Never a pronoun' },
      their_words: {
        type: 'string',
        description: 'The whole sentence they said, in their voice, like "I miss the egg tarts near my old school"',
      },
      thing: { type: 'string', description: 'The thing itself in two or three words, like egg tarts' },
      clues: { type: 'array', items: { type: 'string' } },
    },
    required: ['who', 'their_words', 'thing'],
  },
};
