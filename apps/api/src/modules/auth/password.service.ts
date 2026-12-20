import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';
import bcrypt from 'bcrypt';
import { z } from 'zod';

export const passwordSchema = z.string().min(15).max(128).regex(/\S/);

@Injectable()
export class PasswordService {
  hashPassword(password: string) {
    return this.upgradePassword(passwordSchema.parse(password));
  }

  upgradePassword(password: string) {
    return hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  }

  async verifyPassword(password: string, digest: string) {
    if (digest.startsWith('$argon2id$')) return verify(digest, password);
    // bcrypt silently truncates after 72 UTF-8 bytes.
    return (
      digest.startsWith('$2') &&
      Buffer.byteLength(password) <= 72 &&
      bcrypt.compare(password, digest)
    );
  }
}
