export function formatTime(clock: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(clock);
  if (!match) return clock;
  const hour = Number(match[1]);
  const minutes = match[2] === '00' ? '' : `.${match[2]}`;
  return `${hour % 12 || 12}${minutes}${hour % 24 < 12 ? 'am' : 'pm'}`;
}

export function formatDay(date: string) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `on ${new Date(date).toLocaleDateString('en', { weekday: 'long' })}`;
  return `on ${new Date(date).toLocaleDateString('en-SG', { day: 'numeric', month: 'long' })}`;
}

export const site = (url: string) => URL.parse(url)?.hostname.replace(/^www\./, '') ?? url;
export const safeLink = (url = '') => (/^https?:\/\//.test(url) ? url : undefined);

let zone = 'Asia/Singapore';
export const setZone = (timeZone: string) => (zone = timeZone);

export function clock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(date);
  const part = (type: string) => Number(parts.find((each) => each.type === type)?.value ?? 0);
  return part('hour') * 3600 + part('minute') * 60 + part('second');
}

export function secondsUntil(time: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 - clock() : undefined;
}

const dayOf = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: zone });
export const checkedToday = (date?: string) => Boolean(date) && dayOf(new Date(date!)) === dayOf(new Date());
