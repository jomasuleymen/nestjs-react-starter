import { paginationSchema } from '@common/http/pagination.dto';
import { CustomerStatus } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const statuses = ['lead', 'active', 'archived'] as const;
export const dbStatus = {
  lead: CustomerStatus.LEAD,
  active: CustomerStatus.ACTIVE,
  archived: CustomerStatus.ARCHIVED,
};
export const publicStatus = {
  LEAD: 'lead',
  ACTIVE: 'active',
  ARCHIVED: 'archived',
} as const satisfies Record<CustomerStatus, (typeof statuses)[number]>;

export const customerSearchSchema = paginationSchema
  .extend({
    size: paginationSchema.shape.size.prefault('10'),
    q: z.string().trim().max(100).default(''),
    status: z.enum(['all', ...statuses]).default('all'),
    sort: z.enum(['createdAt', 'name', 'company']).default('createdAt'),
    order: z.enum(['asc', 'desc']).default('desc'),
    assigneeId: z.uuid().optional(),
    createdFrom: z.iso.datetime().optional(),
    createdBefore: z.iso.datetime().optional(),
  })
  .refine(
    ({ createdFrom, createdBefore }) =>
      !createdFrom || !createdBefore || Date.parse(createdFrom) < Date.parse(createdBefore),
    { path: ['createdBefore'], message: 'Конец диапазона должен быть позже начала' },
  );

export type CustomerSearchDto = z.infer<typeof customerSearchSchema>;

export const assigneeSearchSchema = z.strictObject({ purpose: z.enum(['filter', 'assign']) });
export type AssigneeSearchDto = z.infer<typeof assigneeSearchSchema>;

const profile = z.strictObject({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Укажите корректную почту')),
  company: z.string().trim().max(100).nullish(),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine(
      (value) =>
        !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
      'Укажите от 7 до 15 цифр',
    )
    .nullish(),
  notes: z.string().trim().max(500).nullish(),
});

export const createCustomerSchema = profile
  .extend({
    status: z.enum(['lead', 'active']).default('lead'),
  })
  .meta({ id: 'CreateCustomerDto' });

export const updateCustomerSchema = profile.meta({ id: 'UpdateCustomerDto' });

export const changeStatusSchema = z
  .strictObject({
    ids: z
      .array(z.uuid().toLowerCase())
      .min(1)
      .max(50)
      .refine((ids) => new Set(ids).size === ids.length, 'Клиенты не должны повторяться'),
    status: z.enum(statuses),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .meta({ id: 'ChangeCustomerStatusDto' });

export const assignCustomerSchema = z
  .strictObject({
    assigneeId: z.uuid().toLowerCase(),
  })
  .meta({ id: 'AssignCustomerDto' });

export type CreateCustomerDto = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerDto = z.infer<typeof updateCustomerSchema>;
export type ChangeCustomerStatusDto = z.infer<typeof changeStatusSchema>;
export type AssignCustomerDto = z.infer<typeof assignCustomerSchema>;

export class AssigneeDto {
  id: string;
  name: string;
}

export class CustomerDto {
  id: string;
  name: string;
  email: string;
  @ApiProperty({ type: String, nullable: true })
  company: string | null;
  @ApiProperty({ type: String, nullable: true })
  phone: string | null;
  @ApiProperty({ type: String, nullable: true })
  notes: string | null;
  @ApiProperty({ enum: statuses, enumName: 'CustomerStatus' })
  status: (typeof statuses)[number];
  assigneeId: string;
  assigneeName: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CustomerCountsDto {
  all: number;
  lead: number;
  active: number;
  archived: number;
}

export class CustomerListDto {
  items: CustomerDto[];
  total: number;
  @ApiProperty({ type: CustomerCountsDto, nullable: true })
  counts: CustomerCountsDto | null;
}
