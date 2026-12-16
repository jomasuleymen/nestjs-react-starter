import { useMutation } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState } from 'react';

import { normalizeApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { changeStatusOptions } from '../../api/customers.mutations';
import type { CustomerService } from '../../api/customers.api';
import { statusLabels, statuses } from '../../model/customers.constants';
import type { CustomerStatus } from '../../model/customers.types';

export function BulkCustomerStatus({
  service,
  ids,
  clear,
}: {
  service: CustomerService;
  ids: string[];
  clear: () => void;
}) {
  const [status, setStatus] = useState<CustomerStatus>();
  const mutation = useMutation(changeStatusOptions(service));
  const dismiss = () => {
    setStatus(undefined);
    mutation.reset();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 bg-accent px-4 py-2 text-sm text-accent-foreground">
      <span className="mr-2 font-medium" role="status">
        Выбрано {ids.length}
      </span>
      {statuses.map((value) => (
        <Button
          key={value}
          variant="ghost"
          className="h-10 bg-background px-3"
          onClick={() => setStatus(value)}
        >
          {statusLabels[value]}
        </Button>
      ))}
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto"
        aria-label="Снять выделение"
        onClick={clear}
      >
        <X />
      </Button>
      {status && (
        <ConfirmDialog
          title="Изменить статус?"
          confirmLabel="Применить"
          onDismiss={dismiss}
          busy={mutation.isPending}
          error={mutation.error ? normalizeApiError(mutation.error).message : undefined}
          onConfirm={() => mutation.mutate({ ids, status }, { onSuccess: clear })}
        >
          Выбранные клиенты ({ids.length}) получат статус «{statusLabels[status]}».
        </ConfirmDialog>
      )}
    </div>
  );
}
