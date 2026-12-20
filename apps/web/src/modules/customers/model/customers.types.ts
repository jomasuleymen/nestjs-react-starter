import type { CustomerDto, CustomerListDto } from '@starter/api-client';
import type { z } from 'zod';

import type { createCustomerInput } from './customer-input.schema';
import type { customerSearch } from './customers.schema.ts';

export type CustomerInput = z.infer<typeof createCustomerInput>;
export type Customer = CustomerDto;
export type CustomerStatus = `${Customer['status']}`;
export type CustomerList = CustomerListDto;
export type CustomerSearch = z.infer<typeof customerSearch>;
export type ChangeSearch = (changes: Partial<CustomerSearch>, replace?: boolean) => void;
