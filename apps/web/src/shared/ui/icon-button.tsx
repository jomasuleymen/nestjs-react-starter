import type { ComponentProps } from 'react';
import { Button } from './button';
import { Tooltip } from './tooltip';

type IconButtonProps = Omit<ComponentProps<typeof Button>, 'size' | 'aria-label'> & {
  label: string;
};

export function IconButton({ label, ...props }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <Button {...props} size="icon" aria-label={label} />
    </Tooltip>
  );
}
