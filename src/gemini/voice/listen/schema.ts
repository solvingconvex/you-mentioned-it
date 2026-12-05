export type Heard = {
  quote: string;
  starts_at: string;
  thing: string;
  clues: string[];
  voice: string;
  lift: number;
};

export const schema = {
  type: 'object',
  properties: {
    moments: {
      type: 'array',
      maxItems: 3,
      description: 'Highest lift first',
      items: {
        type: 'object',
        properties: {
          quote: { type: 'string', description: 'Their exact words' },
          starts_at: { type: 'string', description: 'MM:SS' },
          thing: { type: 'string', description: 'The thing itself in two or three words, like egg tarts' },
          clues: { type: 'array', items: { type: 'string' } },
          voice: { type: 'string', description: 'How their voice changed, in a few plain words' },
          lift: { type: 'number', minimum: 0, maximum: 10 },
        },
        required: ['quote', 'starts_at', 'thing', 'clues', 'voice', 'lift'],
      },
    },
  },
  required: ['moments'],
};
