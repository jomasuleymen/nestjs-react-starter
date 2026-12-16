import { ApiError } from '@api/http';

import type { CustomerService } from '../customers.api';
import { fixtures } from './customers.fixtures';

const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function delay(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted();
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, 250);
    function abort() {
      clearTimeout(timer);
      reject(new ApiError('Запрос отменён', { kind: 'aborted' }));
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export function createMockService(): CustomerService {
  const records = new Map(fixtures.map((customer) => [customer.id, customer]));

  function find(id: string) {
    const customer = records.get(id);
    if (!customer) throw new ApiError('Клиент не найден', { kind: 'http', status: 404 });
    return customer;
  }

  return {
    scope: crypto.randomUUID(),
    async list({ page, size, q, sort, order, status }, signal) {
      await delay(signal);
      const term = q.toLowerCase();
      const counts = { all: 0, active: 0, lead: 0, archived: 0 };
      const filtered = [...records.values()].filter((customer) => {
        const { name, email, company, phone } = customer;
        if (
          term &&
          ![name, email, company, phone].some((value) => value.toLowerCase().includes(term))
        )
          return false;
        counts.all++;
        counts[customer.status]++;
        return status === 'all' || customer.status === status;
      });
      filtered.sort((a, b) => {
        const diff = collator.compare(a[sort], b[sort]);
        return (order === 'asc' ? diff : -diff) || collator.compare(a.id, b.id);
      });
      const offset = (page - 1) * size;
      return { items: filtered.slice(offset, offset + size), total: filtered.length, counts };
    },
    async get(id, signal) {
      await delay(signal);
      return find(id);
    },
    async save(input, id) {
      await delay();
      const previous = id === undefined ? undefined : find(id);
      if ([...records.values()].some((row) => row.id !== id && row.email === input.email)) {
        const message = 'Клиент с такой почтой уже есть';
        throw ApiError.fromResponse(400, {
          errorCode: 'VALIDATION_FAILED',
          message,
          validationErrors: [{ field: 'email', message }],
        });
      }
      const customer = {
        ...input,
        id: previous?.id ?? crypto.randomUUID(),
        createdAt: previous?.createdAt ?? new Date().toISOString(),
      };
      records.set(customer.id, customer);
      return customer;
    },
    async changeStatus(ids, status) {
      await delay();
      const updated = ids.map((id) => ({ ...find(id), status }));
      for (const customer of updated) records.set(customer.id, customer);
      return updated;
    },
    async remove(id) {
      await delay();
      find(id);
      records.delete(id);
    },
  };
}
