export interface Identity {
  idNumber: string;
  birthday: string;
}

const letters = 'ABCDEFGHJKLMNPQRSTUVXYWZIO';
const weights = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];

export function isIdNumber(value: string) {
  if (!/^[A-Z][1289]\d{8}$/.test(value)) return false;
  const digits = `${letters.indexOf(value[0]) + 10}${value.slice(1)}`;
  return [...digits].reduce((sum, digit, index) => sum + Number(digit) * weights[index], 0) % 10 === 0;
}

export function isBirthday(value: string) {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && date.getTime() < Date.now();
}
