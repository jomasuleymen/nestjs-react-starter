import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { useState } from 'react';

import { normalizeApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { customerMutations } from '../../api/customers.mutations';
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
  const mutation = useMutation(customerMutations.changeStatus(service));
  const dismiss = () => {
    setStatus(undefined);
    mutation.reset();
  };

  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-accent px-3 py-2 text-sm text-accent-foreground">
      <span className="mr-2 font-medium" role="status">
        Выбрано {ids.length}
      </span>
      <select
        aria-label="Изменить статус выбранных клиентов"
        className="field flex-1 @2xl/list:hidden"
        value=""
        onChange={(event) => setStatus(statuses.find((value) => value === event.target.value))}
      >
        <option value="" disabled>
          Статус
        </option>
        {statuses.map((value) => (
          <option key={value} value={value}>
            {statusLabels[value]}
          </option>
        ))}
      </select>
      {statuses.map((value) => (
        <Button
          key={value}
          variant="outline"
          className="hidden px-3 @2xl/list:inline-flex"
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
          onConfirm={() =>
            mutation.mutate(
              { ids, status },
              {
                onSuccess: () => {
                  toast.success('Статус обновлён');
                  clear();
                },
              },
            )
          }
        >
          Выбранные клиенты ({ids.length}) получат статус «{statusLabels[status]}».
        </ConfirmDialog>
      )}
    </div>
  );
}
