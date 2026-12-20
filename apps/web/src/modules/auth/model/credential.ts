// Read once before the router can capture the fragment in history or Devtools.
function readLink() {
  const { pathname, hash, search } = window.location;
  if (pathname !== '/activate' && pathname !== '/reset-password') return;
  const token = new URLSearchParams(hash.slice(1)).get('token');
  if (hash) history.replaceState(history.state, '', pathname + search);
  return token ? { pathname, token } : undefined;
}

let link = readLink();

export function credentialToken(path: '/activate' | '/reset-password') {
  return link?.pathname === path ? link.token : undefined;
}

export function forgetCredential() {
  link = undefined;
}
