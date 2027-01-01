import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export type VerifyGoogle = (credential: string) => Promise<User>;

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export const createGoogleVerifier =
  (audience: string): VerifyGoogle =>
  async (credential) => {
    const { payload } = await jwtVerify<{ name?: string; email?: string; picture?: string }>(credential, keys, {
      audience,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      requiredClaims: ['sub'],
    });
    return {
      id: payload.sub!,
      name: payload.name ?? '',
      email: payload.email ?? '',
      picture: payload.picture ?? '',
    };
  };
