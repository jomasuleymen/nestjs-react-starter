import { auditExportPage } from '@starter/api-client';
import { mutationOptions } from '@tanstack/react-query';
import { apiClient, type Access } from '@api/http';
import type { AuditSearch } from '../model/audit.search';
import { auditRoot, auditParams } from './audit.queries';

const exportKey = (key: string) => [...auditRoot(key), 'export'] as const;
export const auditMutations = {
  exportPage: (access: Access) =>
    mutationOptions({
      mutationKey: exportKey(access.key),
      mutationFn: async (search: AuditSearch) => {
        const { data } = await auditExportPage({
          client: apiClient,
          query: auditParams(search),
          throwOnError: true,
        });
        if (!access.isCurrent()) return;
        const href = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        );
        const link = document.createElement('a');
        link.href = href;
        link.download = 'audit-' + search.page + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      },
      meta: { invalidates: [auditRoot(access.key)] },
    }),
};
