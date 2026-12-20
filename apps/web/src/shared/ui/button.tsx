import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@shared/lib/css.utils';
import { Tooltip } from './tooltip';

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition-transform duration-150 ease-out enabled:active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-50 [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground enabled:hover:bg-primary/90',
        outline: 'border bg-card enabled:hover:bg-muted',
        ghost: 'enabled:hover:bg-foreground/7',
        destructive: 'bg-destructive text-primary-foreground enabled:hover:bg-destructive/90',
      },
      size: { default: 'min-h-11 px-4 py-2 sm:min-h-10', icon: 'size-11 sm:size-10' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export function Button({
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  const button = (
    <button
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
  return size === 'icon' && props['aria-label'] ? (
    <Tooltip label={props['aria-label']}>{button}</Tooltip>
  ) : (
    button
  );
}
