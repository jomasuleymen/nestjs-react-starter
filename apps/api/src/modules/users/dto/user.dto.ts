import { paginationSchema } from '@common/http/pagination.dto';
import { UserStatus } from '@generated/prisma/enums';
import { AccessRoleDto } from '@modules/auth/dto/auth-response.dto';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const userSearchSchema = paginationSchema.extend({
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['createdAt', 'login', 'name']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  status: z.enum(UserStatus).optional(),
  roleId: z.uuid().optional(),
});
export type UserSearchDto = z.infer<typeof userSearchSchema>;

const name = z.string().trim().min(1).max(100);
export const userProfileSchema = z
  .strictObject({
    login: z.string().trim().toLowerCase().min(3).max(50),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    firstName: name,
    lastName: name,
    middleName: name.nullish(),
    employeeNumber: z.string().trim().min(1).max(50).nullish(),
    phone: z.string().trim().min(1).max(30).nullish(),
  })
  .meta({ id: 'UserProfileDto' });
export type UserProfileDto = z.infer<typeof userProfileSchema>;

export const revokeSessionSchema = z
  .strictObject({ reason: z.string().trim().min(1).max(500).optional() })
  .default({})
  .meta({ id: 'RevokeSessionDto' });
export type RevokeSessionDto = z.infer<typeof revokeSessionSchema>;

export const userStatusSchema = z
  .strictObject({
    status: z.enum(UserStatus),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .meta({ id: 'UserStatusDto' });
export type UserStatusDto = z.infer<typeof userStatusSchema>;

export class UserDto {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  @ApiProperty({ type: String, nullable: true }) middleName: string | null;
  email: string;
  @ApiProperty({ type: String, nullable: true }) employeeNumber: string | null;
  @ApiProperty({ type: String, nullable: true }) phone: string | null;
  @ApiProperty({ enum: UserStatus, enumName: 'UserStatus' }) status: UserStatus;
  roles: AccessRoleDto[];
  createdAt: Date;
  updatedAt: Date;
  @ApiProperty({ type: Date, nullable: true }) lastLoginAt: Date | null;
}
export class UserPageDto {
  items: UserDto[];
  total: number;
}
export class CreatedUserDto {
  user: UserDto;
  link: string;
}
export class UserLinkDto {
  @ApiProperty({ type: String, nullable: true }) link: string | null;
}
