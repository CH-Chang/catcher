import type { Opening } from '@catcher/core';

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', ...options });
  return (date: Date) => formatter.format(date);
};

export const formatDay = format({ month: 'numeric', day: 'numeric' });
export const formatTime = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const formatLocalTime = (date: Date) =>
  new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);

export const formatSeconds = format({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
export const formatMonth = format({ year: 'numeric', month: 'long' });

export const formatStampDay = (date: Date) => formatDay(date).replace('/', '.');

export function formatCountdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const pad = (value: number) => String(value).padStart(2, '0');
  const days = Math.floor(seconds / 86_400);
  return [
    ...(days ? [{ label: '天', value: pad(days) }] : []),
    { label: '時', value: pad(Math.floor(seconds / 3_600) % 24) },
    { label: '分', value: pad(Math.floor(seconds / 60) % 60) },
    { label: '秒', value: pad(seconds % 60) },
  ];
}

export const formatClock = (date: Date) =>
  formatSeconds(date)
    .split(':')
    .map((value, index) => ({ label: ['時', '分', '秒'][index], value }));

export function formatOpening(opening: Opening) {
  if (opening.type === 'always') return '隨時可登錄';
  const day = opening.type === 'monthly' ? `每月 ${opening.days.join('、')} 日` : opening.date.slice(5).replace('-', '/');
  return `${day} ${opening.time}`;
}

export function formatRemaining(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const pad = (value: number) => String(value).padStart(2, '0');
  if (seconds >= 86_400) return `還有 ${Math.floor(seconds / 86_400)} 天`;
  const clock = `${pad(Math.floor((seconds % 3_600) / 60))}:${pad(seconds % 60)}`;
  return seconds >= 3_600 ? `${Math.floor(seconds / 3_600)}:${clock}` : clock;
}
