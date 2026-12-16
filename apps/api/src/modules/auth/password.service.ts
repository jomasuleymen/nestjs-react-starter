import { Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { z } from 'zod';

// bcrypt truncates its input after 72 UTF-8 bytes.
export const passwordSchema = z
  .string()
  .regex(/\S/)
  .refine((value) => Buffer.byteLength(value) <= 72);

@Injectable()
export class PasswordService {
  private readonly saltRounds = 12;

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(passwordSchema.parse(password), this.saltRounds);
  }

  async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    if (!passwordSchema.safeParse(password).success) return false;
    return bcrypt.compare(password, hashedPassword);
  }
}
