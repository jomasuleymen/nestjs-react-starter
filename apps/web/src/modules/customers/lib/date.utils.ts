const formatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' });

export function formatDate(value: string) {
  return formatter.format(new Date(value));
}
