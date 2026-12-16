export const statuses = ['active', 'lead', 'archived'] as const;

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
