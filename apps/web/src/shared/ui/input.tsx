import type { ComponentProps } from 'react';

import { cn } from '@shared/lib/css.utils';

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-lg border border-input bg-background px-3.5 text-base shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring disabled:opacity-60 aria-invalid:border-destructive md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
