const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', ...options });
  return (date: Date) => formatter.format(date);
};

export const formatDay = format({ month: 'numeric', day: 'numeric' });
export const formatTime = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const formatMonth = format({ year: 'numeric', month: 'long' });

export function formatRemaining(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1_000));
  const pad = (value: number) => String(value).padStart(2, '0');
  if (seconds >= 86_400) return `還有 ${Math.floor(seconds / 86_400)} 天`;
  const clock = `${pad(Math.floor((seconds % 3_600) / 60))}:${pad(seconds % 60)}`;
  return seconds >= 3_600 ? `${Math.floor(seconds / 3_600)}:${clock}` : clock;
}
