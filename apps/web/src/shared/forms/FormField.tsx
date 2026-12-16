import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  children: (attributes: {
    'id': string;
    'required': boolean;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}

export function FormField({ id, label, required = false, error, children }: FormFieldProps) {
  const errorId = error ? id + '-error' : undefined;
  return (
    <div className="grid min-w-0 gap-2">
      <label className="text-sm font-medium" htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {' '}
            *
          </span>
        )}
      </label>
      {children({
        'id': id,
        'required': required,
        'aria-invalid': !!error,
        'aria-describedby': errorId,
      })}
      {error && (
        <p role="alert" id={errorId} className="text-sm text-destructive wrap-anywhere">
          {error}
        </p>
      )}
    </div>
  );
}
