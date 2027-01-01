type HostEvent =
  | { type: 'run'; planId: string; opensAt: number }
  | { type: 'cancel'; planId: string }
  | { type: 'settle'; id: number; value?: unknown; error?: string };

declare const background: {
  postMessage(message: string): void;
  onmessage: (event: MessageEvent<string>) => void;
};

type Run = (planId: string, opensAt: Date, signal: AbortSignal) => Promise<void>;

const waiting = new Map<number, PromiseWithResolvers<never>>();
const runs = new Map<string, AbortController>();
let lastId = 0;

export function tellHost(method: string, data: object = {}) {
  lastId += 1;
  background.postMessage(JSON.stringify({ id: lastId, method, data }));
  return lastId;
}

export function askHost<T>(method: string, data: object, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) return Promise.reject(signal.reason);
  const answer = Promise.withResolvers<never>();
  const id = tellHost(method, data);
  waiting.set(id, answer);
  signal?.addEventListener('abort', () => answer.reject(signal.reason), { once: true });
  return answer.promise.finally(() => waiting.delete(id));
}

export function followBackground(run: Run) {
  background.onmessage = ({ data }) => {
    const event: HostEvent = JSON.parse(data);
    if (event.type === 'settle') {
      const answer = waiting.get(event.id);
      if (event.error === undefined) answer?.resolve(event.value as never);
      else answer?.reject(new Error(event.error));
    } else if (event.type === 'cancel') {
      runs.get(event.planId)?.abort();
    } else {
      runs.get(event.planId)?.abort();
      const controller = new AbortController();
      runs.set(event.planId, controller);
      void run(event.planId, new Date(event.opensAt), controller.signal);
    }
  };
  tellHost('ready');
}
