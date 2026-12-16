import { lazyRouteComponent } from '@tanstack/react-router';

export { customerService } from './api/customers.api';
export { customerListOptions, customerOptions } from './api/customers.queries';
export { defaultSearch } from './model/customers.constants';
export { customerSearch } from './model/customers.schemas';

export const CustomerDetailsPage = lazyRouteComponent(
  () => import('./pages/CustomerDetailsPage'),
  'CustomerDetailsPage',
);
export const CustomersPage = lazyRouteComponent(
  () => import('./pages/CustomersPage'),
  'CustomersPage',
);
