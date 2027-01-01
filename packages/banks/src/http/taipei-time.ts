const pad = (value: string | number) => String(value).padStart(2, '0');

export const taipeiTime = (year: string | number, month: string, day: string, time = '00:00') =>
  new Date(`${year}-${pad(month)}-${pad(day)}T${time}:00+08:00`);
