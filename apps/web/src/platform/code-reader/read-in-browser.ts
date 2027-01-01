import type { OcrRequest } from './ocr.worker';

const height = 64;

const worker = new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' });

async function toGrayscale(image: string): Promise<OcrRequest> {
  const element = new Image();
  element.src = image;
  await element.decode();
  const width = Math.trunc((element.naturalWidth * height) / element.naturalHeight);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'white';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(element, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const pixels = Float32Array.from(
    { length: width * height },
    (_, index) => (data[index * 4] * 0.299 + data[index * 4 + 1] * 0.587 + data[index * 4 + 2] * 0.114) / 255,
  );
  return { pixels, width, height };
}

export async function readInBrowser(image: string) {
  const request = await toGrayscale(image);
  const { port1, port2 } = new MessageChannel();
  return new Promise<string>((resolve) => {
    port1.onmessage = ({ data }) => {
      port1.close();
      resolve(data);
    };
    worker.postMessage(request, [request.pixels.buffer, port2]);
  });
}
