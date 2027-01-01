import { CatcherError } from '@catcher/core';

export type ReadCode = (image: string) => Promise<string>;

export interface AiClient {
  run(model: string, input: unknown): Promise<unknown>;
}

const model = '@cf/qwen/qwen3.8-27b';
const visionUrl = 'https://vision.googleapis.com/v1/images:annotate';
const timeout = 20_000;

const onlyDigits = (text: string | null | undefined) => (text ?? '').replace(/\D/g, '');

export const createWorkersAiReader =
  (ai: AiClient): ReadCode =>
  async (image) => {
    const result = (await ai.run(model, {
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Transcribe the digits in this image from left to right. Reply with the digits only.' },
            { type: 'image_url', image_url: { url: image } },
          ],
        },
      ],
      reasoning_effort: 'low',
      temperature: 0,
      max_completion_tokens: 1_024,
    })) as { choices?: { message?: { content?: string | null } }[] };
    return onlyDigits(result.choices?.[0]?.message?.content);
  };

export const createGoogleVisionReader =
  (apiKey: string, request: typeof fetch = (url, init) => fetch(url, init)): ReadCode =>
  async (image) => {
    const response = await request(visionUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(timeout),
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
      body: JSON.stringify({
        requests: [
          {
            image: { content: image.slice(image.indexOf(',') + 1) },
            features: [{ type: 'TEXT_DETECTION' }],
            imageContext: { languageHints: ['en'] },
          },
        ],
      }),
    });
    if (!response.ok) throw new CatcherError('unreachable', `Google Vision 回應 ${response.status}`);
    const { responses } = (await response.json()) as {
      responses?: { textAnnotations?: { description?: string }[]; error?: { code?: number } }[];
    };
    const [result] = responses ?? [];
    if (result?.error) throw new CatcherError('unreachable', `Google Vision 無法辨識（${result.error.code}）`);
    return onlyDigits(result?.textAnnotations?.[0]?.description);
  };
