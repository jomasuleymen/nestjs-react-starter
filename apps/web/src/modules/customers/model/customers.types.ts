import type { z } from 'zod/mini';

import type { customerInput } from './customer-input.schema';
import type { customerSearch } from './customers.schemas';

export type CustomerInput = z.infer<typeof customerInput>;
export type CustomerStatus = CustomerInput['status'];

export interface Customer extends CustomerInput {
  id: string;
  createdAt: string;
}

export interface CustomerList {
  items: Customer[];
  total: number;
  counts: Record<CustomerStatus | 'all', number>;
}

export type CustomerSearch = z.infer<typeof customerSearch>;
export type ChangeSearch = (changes: Partial<CustomerSearch>, replace?: boolean) => void;
