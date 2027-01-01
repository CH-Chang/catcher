const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', ...options });
  return (date: Date) => formatter.format(date);
};

export const formatDay = format({ month: 'numeric', day: 'numeric' });
export const formatTime = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const formatMonth = format({ year: 'numeric', month: 'long' });

export const formatStampDay = (date: Date) => formatDay(date).replace('/', '.');

export function formatCountdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const clock = [3_600, 60, 1].map((unit, index) => Math.floor(seconds / unit) % (index ? 60 : 24));
  return { days: Math.floor(seconds / 86_400), clock: clock.map((value) => String(value).padStart(2, '0')).join(':') };
}

export function formatRemaining(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const pad = (value: number) => String(value).padStart(2, '0');
  if (seconds >= 86_400) return `還有 ${Math.floor(seconds / 86_400)} 天`;
  const clock = `${pad(Math.floor((seconds % 3_600) / 60))}:${pad(seconds % 60)}`;
  return seconds >= 3_600 ? `${Math.floor(seconds / 3_600)}:${clock}` : clock;
}
