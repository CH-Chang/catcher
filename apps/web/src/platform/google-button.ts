interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | undefined;

const loadGoogle = () =>
  (loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => resolve(window.google!.accounts.id);
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('Google sign-in is unavailable'));
    };
    document.head.append(script);
  }));

export async function renderGoogleButton(
  element: HTMLElement,
  clientId: string,
  onCredential: (credential: string) => void,
) {
  const google = await loadGoogle();
  google.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
  google.renderButton(element, { theme: 'outline', size: 'large', shape: 'rectangular', text: 'signin_with', width: 280 });
}
