import type { QueryKey } from '@tanstack/react-query';

export interface AccessEditorProps {
  scope: string;
  users: QueryKey;
  onChanged: () => void;
}

export type Catalog = 'roles' | 'permissions';
