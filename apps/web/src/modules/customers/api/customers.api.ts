import {
  customersAssign,
  customersAssignees,
  customersChangeStatus,
  customersCreate,
  customersDetail,
  customersHistory,
  customersList,
  customersRemove,
  customersUpdate,
} from '@starter/api-client';

import { apiClient, ApiError, normalizeApiError, type Access } from '@api/http';
import type { CustomerInput, CustomerSearch, CustomerStatus } from '../model/customers.types';

function createService(access: Access) {
  const options = { client: apiClient, throwOnError: true } as const;
  function checkAccess() {
    if (!access.isCurrent()) throw new ApiError('Права доступа изменились', { kind: 'aborted' });
  }
  async function request<T>(send: () => Promise<{ data: T }>) {
    checkAccess();
    try {
      const { data } = await send();
      checkAccess();
      return data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  }
  return {
    scope: access.key,
    access,
    ownStatistics:
      access.user.effectiveActions['customers.statistics'] === 'OWN' &&
      access.user.effectiveActions['customers.view'] === 'ALL',
    list: (query: CustomerSearch, signal: AbortSignal) =>
      request(() =>
        customersList({
          ...options,
          query: { ...query, page: String(query.page), size: String(query.size) },
          signal,
        }),
      ),
    get: (id: string, signal: AbortSignal) =>
      request(() => customersDetail({ ...options, path: { id }, signal })),
    assignees: (purpose: 'filter' | 'assign', signal: AbortSignal) =>
      request(() => customersAssignees({ ...options, query: { purpose }, signal })),
    history: (id: string, page: number, signal: AbortSignal) =>
      request(() =>
        customersHistory({
          ...options,
          path: { id },
          query: { page: String(page), size: '10' },
          signal,
        }),
      ),
    save: ({ status, company, phone, notes, ...fields }: CustomerInput, id?: string) => {
      const body = {
        ...fields,
        company: company || null,
        phone: phone || null,
        notes: notes || null,
      };
      if (id) return request(() => customersUpdate({ ...options, path: { id }, body }));
      return request(async () => {
        const response = await customersCreate({ ...options, body: { ...body, status } });
        return { data: response.status === 204 ? undefined : response.data || undefined };
      });
    },
    changeStatus: (ids: string[], status: CustomerStatus) =>
      request(() => customersChangeStatus({ ...options, body: { ids, status } })),
    assign: (id: string, assigneeId: string) =>
      request(() => customersAssign({ ...options, path: { id }, body: { assigneeId } })),
    remove: (id: string) => request(() => customersRemove({ ...options, path: { id } })),
  };
}

export type CustomerService = ReturnType<typeof createService>;
const sessions = new WeakMap<object, CustomerService>();

export function customerService(session: { id: string }, access: Access): CustomerService {
  const current = sessions.get(session);
  if (current?.scope === access.key) return current;
  const service = createService(access);
  sessions.set(session, service);
  return service;
}
