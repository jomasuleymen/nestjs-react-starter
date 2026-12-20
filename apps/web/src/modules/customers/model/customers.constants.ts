export const initialStatuses = ['active', 'lead'] as const;
export const statuses = [...initialStatuses, 'archived'] as const;

export const statusLabels = {
  active: 'Активный',
  lead: 'Потенциальный',
  archived: 'В архиве',
} satisfies Record<(typeof statuses)[number], string>;

export const pageSizes = [10, 20, 50] as const;
export const sortFields = ['createdAt', 'name', 'company'] as const;

export const defaultSearch = {
  q: '',
  status: 'all',
  sort: 'createdAt',
  order: 'desc',
  page: 1,
  size: 10,
} as const;

export const customerLimits = {
  name: 100,
  email: 254,
  phone: 30,
  company: 100,
  notes: 500,
  search: 100,
} as const;
