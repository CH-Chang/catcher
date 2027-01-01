import { CatcherError } from '@catcher/core';
import { jwtVerify, SignJWT } from 'jose';
import type { User } from './google-identity';

export const sessionLifetime = 60 * 60 * 24 * 30;

export function createSessions(secret: string) {
  const key = new TextEncoder().encode(secret);
  return {
    issue: ({ id, ...profile }: User) =>
      new SignJWT(profile)
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(id)
        .setAudience('catcher-session')
        .setExpirationTime(`${sessionLifetime}s`)
        .sign(key),
    async read(token = ''): Promise<User> {
      try {
        const { payload } = await jwtVerify<Omit<User, 'id'>>(token, key, { audience: 'catcher-session' });
        return { id: payload.sub!, name: payload.name, email: payload.email, picture: payload.picture };
      } catch {
        throw new CatcherError('signed-out', '請先登入');
      }
    },
  };
}
