import modelUrl from './model/ddddocr.onnx?url';

async function readStored() {
  const cache = await caches.open('ocr-model');
  const stored = await cache.match(modelUrl);
  if (stored) return stored;
  await Promise.all((await cache.keys()).map((outdated) => cache.delete(outdated)));
  await cache.add(modelUrl);
  return (await cache.match(modelUrl))!;
}

export async function loadModel() {
  const response = await readStored().catch(() => fetch(modelUrl));
  return new Uint8Array(await response.arrayBuffer());
}
