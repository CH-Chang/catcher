export const createCode = (length: number) =>
  Array.from(crypto.getRandomValues(new Uint32Array(length)), (value) => value % 10).join('');

export const drawCode = (code: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${32 + code.length * 32} 56"><rect width="100%" height="56" fill="#e9eef1"/><path d="M0 34Q40 6 80 30T160 20T240 30" fill="none" stroke="#9aaab3" stroke-width="2"/>${[...code]
      .map(
        (digit, index) =>
          `<text x="${24 + index * 32}" y="39" font-family="monospace" font-size="32" fill="#25343c" transform="rotate(${index % 2 ? 9 : -8} ${24 + index * 32} 32)">${digit}</text>`,
      )
      .join('')}</svg>`,
  )}`;
