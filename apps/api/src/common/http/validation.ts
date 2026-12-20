import { BadRequestException } from '@nestjs/common';

export function fieldError(field: string, message: string) {
  return new BadRequestException({ validationErrors: [{ field, message }] });
}
