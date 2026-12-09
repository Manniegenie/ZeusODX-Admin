// Lets non-React code (the axios interceptor) ask the admin for a 2FA code.
// <TwoFAPromptHost /> (mounted once in App) shows the prompt. Requests that
// need a code at the same time share one prompt.

type Listener = () => void;

let pending: { promise: Promise<string>; resolve: (code: string) => void; reject: (err: Error) => void } | null = null;
let listener: Listener | null = null;

export function requestTwoFACode(): Promise<string> {
  if (pending) return pending.promise;
  if (!listener) return Promise.reject(new Error('2FA prompt is not available'));
  let resolve!: (code: string) => void;
  let reject!: (err: Error) => void;
  const promise = new Promise<string>((res, rej) => { resolve = res; reject = rej; });
  pending = { promise, resolve, reject };
  listener();
  return promise;
}

export function resolveTwoFACode(code: string) {
  pending?.resolve(code);
  pending = null;
}

export function cancelTwoFACode() {
  pending?.reject(new Error('2FA cancelled'));
  pending = null;
}

export function onTwoFARequest(fn: Listener) {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
}
