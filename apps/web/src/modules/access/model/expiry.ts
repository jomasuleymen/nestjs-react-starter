export function localDateTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

export function validExpiry(value: string) {
  return !value || (Date.parse(value) > Date.now() && localDateTime(value).startsWith(value));
}

export function expiry(value: string) {
  return value ? new Date(value).toISOString() : null;
}
