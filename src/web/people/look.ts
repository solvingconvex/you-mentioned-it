export type Style = 'short' | 'bob' | 'long' | 'bun' | 'pony' | 'side' | 'spiky';

export type Look = {
  style: Style;
  hair: string;
  skin: string;
  shirt: string;
  pants: string;
  glasses: boolean;
  mustache: boolean;
};

const shirts = ['#ff6b57', '#3a7bfd', '#34c77b', '#af52de', '#ff9f0a', '#30b0c7', '#ff4f8b'];
const skins = ['#f7d7c0', '#f0c4a3', '#e5b28d', '#cf9670'];
const hairs = ['#2b2124', '#4a3328', '#1c1c22', '#6b4a35'];
const styles: Style[] = ['short', 'bob', 'pony', 'spiky', 'long'];
const grey = '#d3d3da';

const rules: [RegExp, Partial<Look>][] = [
  [/grand ?(ma|mother|mum)|\bah ?ma\b|\bnai ?nai\b|\bpo ?po\b|\bwai ?po\b|\bgranny\b|\bnana\b/, { style: 'bun', hair: grey, glasses: true, shirt: '#af52de' }],
  [/grand ?(pa|father|dad)|\bah ?(gong|kong)\b|\bye ?ye\b|\bgong ?gong\b|\bgrandad\b|\bgramps\b/, { style: 'side', hair: grey, glasses: true, mustache: true, shirt: '#30b0c7' }],
  [/\b(mum|mom|mother|mummy|mommy|mama|wife|aunt|auntie)\b/, { style: 'bob', shirt: '#ff6b57' }],
  [/\b(dad|father|daddy|papa|pa|baba|husband|uncle)\b/, { style: 'short', shirt: '#3a7bfd' }],
  [/\b(sister|daughter|niece|jie ?jie|mei ?mei|girlfriend)\b/, { style: 'pony', shirt: '#ff4f8b' }],
  [/\b(brother|son|nephew|gor ?gor|di ?di|boyfriend)\b/, { style: 'spiky', shirt: '#34c77b' }],
];

const pick = <T,>(list: T[], text: string) =>
  list[[...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1e9, 7) % list.length];

export function lookOf(who: string): Look {
  const name = who.toLowerCase().trim();
  const rule = rules.find(([test]) => test.test(name))?.[1];
  return {
    style: pick(styles, name),
    hair: pick(hairs, `${name}.hair`),
    skin: pick(skins, `${name}.skin`),
    shirt: pick(shirts, name),
    pants: '#2f3446',
    glasses: false,
    mustache: false,
    ...rule,
  };
}
