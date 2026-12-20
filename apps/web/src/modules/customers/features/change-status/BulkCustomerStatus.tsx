import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { useState } from 'react';

import { normalizeApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { customerMutations } from '../../api/customers.mutations';
import type { CustomerService } from '../../api/customers.api';
import { allowedStatuses } from '../../model/customers.policy';
import { statusLabels } from '../../model/customers.constants';
import type { Customer, CustomerStatus } from '../../model/customers.types';

export function BulkCustomerStatus({
  service,
  customers,
  clear,
}: {
  service: CustomerService;
  customers: Customer[];
  clear?: () => void;
}) {
  const statuses = allowedStatuses(service.access, customers);
  const ids = customers.map((row) => row.id);
  const [status, setStatus] = useState<CustomerStatus>();
  const mutation = useMutation(customerMutations.changeStatus(service));
  const dismiss = () => {
    setStatus(undefined);
    mutation.reset();
  };

  if (!clear && !statuses.length) return null;
  return (
    <div
      className={
        clear
          ? 'sticky top-0 z-10 flex items-center gap-2 border-b bg-accent px-3 py-2 text-sm text-accent-foreground'
          : 'flex items-center gap-2'
      }
    >
      {clear && (
        <span className="mr-2 font-medium" role="status">
          Выбрано {ids.length}
        </span>
      )}
      {statuses.length ? (
        <select
          aria-label={clear ? 'Изменить статус выбранных клиентов' : 'Изменить статус клиента'}
          className="field min-w-0 flex-1 @2xl/list:hidden"
          value=""
          onChange={(event) => setStatus(statuses.find((value) => value === event.target.value))}
        >
          <option value="" disabled>
            Изменить статус
          </option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </select>
      ) : (
        <span>Нет общего статуса</span>
      )}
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
      {clear && (
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto"
          aria-label="Снять выделение"
          onClick={clear}
        >
          <X />
        </Button>
      )}
      {status && statuses.includes(status) && (
        <ConfirmDialog
          title="Изменить статус?"
          confirmLabel="Применить"
          onDismiss={dismiss}
          busy={mutation.isPending}
          error={mutation.error ? normalizeApiError(mutation.error).message : undefined}
          allowNote
          onConfirm={(reason) =>
            mutation.mutate(
              { ids, status, reason },
              {
                onSuccess: () => {
                  if (!service.access.isCurrent()) return;
                  toast.success('Статус обновлён');
                  dismiss();
                  clear?.();
                },
              },
            )
          }
        >
          Новый статус — «{statusLabels[status]}». Клиентов выбрано: {ids.length}.
        </ConfirmDialog>
      )}
    </div>
  );
}
