export function getRequestPath(url: string): string {
  return url.split('?', 1)[0] ?? '';
}
