// Cookie writes must finish in order, even when the UI already switched to login.
let pending = Promise.resolve();

export function runSessionOperation<T>(operation: () => Promise<T>): Promise<T> {
  if (navigator.locks) return navigator.locks.request('starter-session', operation);

  // Non-secure development origins may only coordinate within this tab.
  const result = pending.then(operation);
  pending = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
