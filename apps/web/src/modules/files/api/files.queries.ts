import { queryOptions } from '@tanstack/react-query';
import type { Access } from '@api/http';

import type { FileSearch } from '../model/files.schemas';
import { listFiles } from './files.api';

const root = (scope: string) => ['files', scope] as const;
const lists = (scope: string) => [...root(scope), 'list'] as const;
export const fileKeys = {
  root,
  lists,
  list: (scope: string, search: FileSearch) => [...lists(scope), search] as const,
};

export const fileQueries = {
  list: (access: Access, search: FileSearch) =>
    queryOptions({
      queryKey: fileKeys.list(access.key, search),
      queryFn: async ({ signal }) => ({ ...(await listFiles(search, signal)), search }),
    }),
};
