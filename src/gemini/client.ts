import { readFileSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';

let client: GoogleGenAI | undefined;

export const gemini = () =>
  (client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY?.trim(),
    httpOptions: { apiVersion: 'v1beta' },
  }));

export const readPrompt = (path: string, from: string) => readFileSync(new URL(path, from), 'utf8').trim();

export const parseJson = (text = '') => JSON.parse(text.trim().replace(/^```(?:json)?|```$/g, ''));
