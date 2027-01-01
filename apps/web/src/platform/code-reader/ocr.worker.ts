import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm';
import { decodeDigits } from './decode-digits';
import { loadModel } from './load-model';

export interface OcrRequest {
  pixels: Float32Array<ArrayBuffer>;
  width: number;
  height: number;
}

env.wasm.numThreads = 1;
env.wasm.wasmPaths = { wasm: wasmUrl };

const loading = loadModel().then((model) => InferenceSession.create(model, { logSeverityLevel: 3 }));

async function recognize({ pixels, width, height }: OcrRequest) {
  const session = await loading;
  const input = new Tensor('float32', pixels, [1, 1, height, width]);
  const output = (await session.run({ [session.inputNames[0]]: input }))[session.outputNames[0]];
  return decodeDigits(output.data as Float32Array, output.dims.at(-1)!);
}

self.onmessage = async ({ data, ports: [port] }: MessageEvent<OcrRequest>) => {
  try {
    port.postMessage(await recognize(data));
  } catch (error) {
    console.error(error);
    port.postMessage('');
  }
};
