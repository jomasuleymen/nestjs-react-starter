import { cn } from '@shared/lib/css.utils';

const tones = [
  'bg-accent text-accent-foreground',
  'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200',
  'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200',
  'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
];

export function CustomerAvatar({ name, large }: { name: string; large?: boolean }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.slice(0, 1))
    .join('');
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-semibold uppercase',
        large ? 'size-16 text-xl' : 'size-10 text-sm',
        tones[name.charCodeAt(0) % tones.length],
      )}
    >
      {initials}
    </span>
  );
}
