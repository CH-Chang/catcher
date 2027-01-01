import { describe, expect, it, vi } from 'vitest';
import { createGoogleVisionReader, createWorkersAiReader } from '../src/code-readers';

const image = 'data:image/png;base64,aW1hZ2U=';

describe('code readers', () => {
  it('reads digits with Workers AI', async () => {
    const run = vi.fn().mockResolvedValue({ choices: [{ message: { content: '1 2 3 4\n' } }] });
    expect(await createWorkersAiReader({ run })(image)).toBe('1234');
    expect(JSON.stringify(run.mock.calls[0])).toContain(image);
    run.mockResolvedValue({ choices: [{ message: { content: null } }] });
    expect(await createWorkersAiReader({ run })(image)).toBe('');
  });

  it('reads digits with Google Vision', async () => {
    const request = vi.fn<typeof fetch>(async () =>
      Response.json({ responses: [{ textAnnotations: [{ description: '12 34\n' }, { description: '12' }] }] }),
    );
    expect(await createGoogleVisionReader('key', request)(image)).toBe('1234');
    const [, init] = request.mock.calls[0];
    expect(JSON.parse(String(init?.body)).requests[0].image.content).toBe('aW1hZ2U=');
    expect(new Headers(init?.headers).get('X-Goog-Api-Key')).toBe('key');
  });

  it('reports Google Vision failures', async () => {
    const denied = createGoogleVisionReader('key', async () => new Response('', { status: 403 }));
    await expect(denied(image)).rejects.toMatchObject({ code: 'unreachable' });
    const failed = createGoogleVisionReader('key', async () => Response.json({ responses: [{ error: { code: 3 } }] }));
    await expect(failed(image)).rejects.toMatchObject({ code: 'unreachable' });
    const blank = createGoogleVisionReader('key', async () => Response.json({ responses: [{}] }));
    expect(await blank(image)).toBe('');
  });
});
