import { z } from 'zod';

export const pageSizes = [10, 20, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export function paginationFields(defaultSize: PageSize) {
  return {
    page: z.int().positive().max(1_000_000).catch(1),
    size: z.literal(pageSizes).catch(defaultSize),
  };
}

export function pageCount(total: number, size: number) {
  return Math.max(1, Math.ceil(total / size));
}
