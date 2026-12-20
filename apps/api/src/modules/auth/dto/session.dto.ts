import { ApiProperty } from '@nestjs/swagger';
export class SessionDto {
  id: string;
  current: boolean;
  lastSeenAt: Date;
  createdAt: Date;
  expiresAt: Date;
  idleExpiresAt: Date;
  @ApiProperty({ type: String, nullable: true })
  userAgent: string | null;
  @ApiProperty({ type: String, nullable: true })
  ipAddress: string | null;
}
