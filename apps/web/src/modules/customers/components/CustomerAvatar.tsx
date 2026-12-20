import { cn } from '@shared/lib/css.utils';

const graphemes = new Intl.Segmenter();

export function CustomerAvatar({ name, large }: { name: string; large?: boolean }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter((_, index, words) => index === 0 || index === words.length - 1)
    .map((word) => graphemes.segment(word).containing(0)?.segment)
    .join('');
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-semibold uppercase',
        large
          ? 'size-16 bg-primary text-xl text-primary-foreground'
          : 'size-9 bg-muted text-xs text-primary',
      )}
    >
      {initials}
    </span>
  );
}
