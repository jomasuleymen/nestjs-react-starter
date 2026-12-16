import type { LinkProps } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';

export interface WorkspaceTemplate {
  to: NonNullable<LinkProps['to']>;
  title: string;
  description: string;
  icon: LucideIcon;
}
