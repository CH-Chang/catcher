import { CatcherError, type Gateway, type GatewayGroup } from '@catcher/core';

const timeout = 75_000;

export async function callApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const signal = AbortSignal.timeout(timeout);
  const response = await fetch(`/api/${path}`, {
    ...init,
    signal,
    headers: { 'Content-Type': 'application/json' },
  }).catch(() => {
    throw signal.aborted
      ? new CatcherError('timeout', '伺服器沒有在時間內回應')
      : new CatcherError('unreachable', '目前連不上伺服器，請檢查網路');
  });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new CatcherError(body?.code ?? 'unexpected', body?.message ?? '系統發生錯誤，請稍後再試');
  return body;
}

const createGroup = <Group extends GatewayGroup>(group: Group) =>
  new Proxy({} as Gateway[Group], {
    get:
      (_target, method: string) =>
      (...args: unknown[]) =>
        callApi(`${group}/${method}`, { method: 'POST', body: JSON.stringify(args) }),
  });

export const serverGateway: Gateway = {
  clock: createGroup('clock'),
  banks: createGroup('banks'),
  plans: createGroup('plans'),
  records: createGroup('records'),
  devices: createGroup('devices'),
  registration: createGroup('registration'),
};
