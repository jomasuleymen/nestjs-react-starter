import { ApiProperty } from '@nestjs/swagger';

export class HistoryEntryDto {
  id: string;
  createdAt: Date;
  action: string;
  @ApiProperty({ type: String, nullable: true })
  actor: string | null;
  @ApiProperty({ type: String, nullable: true })
  changes: string | null;
}
export class HistoryPageDto {
  items: HistoryEntryDto[];
  total: number;
}
