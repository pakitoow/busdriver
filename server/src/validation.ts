import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';

import { HttpError } from './errors.ts';

/** zValidator that answers 400 with the first French error message. */
export const validate = <T extends ZodType, Target extends keyof ValidationTargets>(
  target: Target,
  schema: T
) =>
  zValidator(target, schema, (result) => {
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new HttpError(400, 'invalid_request', issue?.message ?? 'Requête invalide.');
    }
  });
