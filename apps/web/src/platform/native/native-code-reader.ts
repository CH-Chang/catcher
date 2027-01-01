import { registerPlugin } from '@capacitor/core';
import type { Platform } from '@catcher/client';
import { toReadable } from './to-png';

interface CodeReader {
  prepare(): Promise<void>;
  read(request: { image: string }): Promise<{ code: string }>;
}

const codeReader = registerPlugin<CodeReader>('CodeReader');

export const nativeCodeReader: Pick<Platform, 'prepareCodeReader' | 'readCode'> = {
  prepareCodeReader: () => codeReader.prepare(),
  readCode: async (image) => (await codeReader.read({ image: await toReadable(image) })).code,
};
