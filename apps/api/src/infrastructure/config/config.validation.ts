import bytes from 'bytes';
import { z } from 'zod';

export const port = z.coerce.number().int().min(1).max(65_535);
export const booleanSetting = z
  .string()
  .trim()
  .pipe(z.stringbool({ truthy: ['1', 'true'], falsy: ['0', 'false'] }));

// bytes.parse falls back to parseInt for unrecognized suffixes.
export const byteSize = z
  .string()
  .trim()
  .regex(/^\d+(?:kb|mb|gb)?$/i)
  .transform((value) => bytes.parse(value))
  .pipe(z.number().int().positive().max(2_147_483_647));

export const credential = z.string().regex(/\S/);

export function validate<T>(schema: z.ZodType<T>, env: NodeJS.ProcessEnv): T {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Never include environment values in startup errors.
    const errors = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.code === 'custom' ? issue.message : issue.code}`,
    );
    throw new Error(`Environment validation failed: ${errors.join(', ')}`);
  }
  return result.data;
}
