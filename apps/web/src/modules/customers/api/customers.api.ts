import type {
  Customer,
  CustomerInput,
  CustomerList,
  CustomerSearch,
  CustomerStatus,
} from '../model/customers.types';

export interface CustomerService {
  readonly scope: string;
  list: (search: CustomerSearch, signal: AbortSignal) => Promise<CustomerList>;
  get: (id: string, signal: AbortSignal) => Promise<Customer>;
  save: (input: CustomerInput, id?: string) => Promise<Customer>;
  changeStatus: (ids: string[], status: CustomerStatus) => Promise<Customer[]>;
  remove: (id: string) => Promise<void>;
}

// The scope survives profile updates and changes on each login.
const sessions = new WeakMap<object, CustomerService>();

export async function customerService(session: { id: string }): Promise<CustomerService> {
  const { createMockService } = await import('./mock/customers.mock');
  let service = sessions.get(session);
  if (!service) {
    service = createMockService();
    sessions.set(session, service);
  }
  return service;
}
