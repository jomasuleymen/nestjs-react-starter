import { useEffect, useEffectEvent } from 'react';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

import { normalizeApiError } from '@api/http';

export function applyApiFormErrors<T extends FieldValues>(
  reason: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
) {
  const failure = normalizeApiError(reason);
  const remaining = new Map<string, string>();
  for (const { field, message } of failure.validationErrors) {
    if (!remaining.has(field)) remaining.set(field, message);
  }

  let focused = false;
  for (const field of fields) {
    const message = remaining.get(field);
    if (!message) continue;
    setError(field, { type: 'server', message }, { shouldFocus: !focused });
    remaining.delete(field);
    focused = true;
  }
  if (!focused || remaining.size) setError('root', { type: 'server', message: failure.message });
}

// Apply each failure once, even when the caller passes inline field names.
export function useApiFormErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
) {
  const applyFailure = useEffectEvent((reason: unknown) => {
    applyApiFormErrors(reason, setError, fields);
  });

  // Wait for the pending fieldset to re-enable before requesting focus.
  useEffect(() => {
    if (error) applyFailure(error);
  }, [error]);
}
