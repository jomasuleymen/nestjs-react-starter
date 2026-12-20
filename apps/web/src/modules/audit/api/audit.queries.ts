import { auditList } from '@starter/api-client';
import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';
import type { AuditSearch } from '../model/audit.search';

export const auditParams = (search: AuditSearch) => ({
  ...search,
  page: String(search.page),
  size: String(search.size),
});
export const auditRoot = (key: string) => ['audit', key] as const;
const listKey = (key: string, search: AuditSearch) => [...auditRoot(key), search] as const;
export const auditQueries = {
  list: (key: string, search: AuditSearch) =>
    queryOptions({
      queryKey: listKey(key, search),
      // Writes in any domain or another session can produce new events.
      staleTime: 0,
      queryFn: async ({ signal }) =>
        (
          await auditList({
            client: apiClient,
            signal,
            query: auditParams(search),
            throwOnError: true,
          })
        ).data,
    }),
};
