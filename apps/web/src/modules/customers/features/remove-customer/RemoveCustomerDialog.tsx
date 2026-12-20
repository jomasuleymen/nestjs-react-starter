import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';

import { normalizeApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';

import { customerMutations } from '../../api/customers.mutations';
import type { CustomerService } from '../../api/customers.api';
import type { Customer } from '../../model/customers.types';

interface RemoveCustomerDialogProps {
  customer: Customer;
  service: CustomerService;
  onRemoved: () => void;
  onDismiss: () => void;
}

export function RemoveCustomerDialog({
  service,
  customer,
  onDismiss,
  onRemoved,
}: RemoveCustomerDialogProps) {
  const remove = useMutation(customerMutations.remove(service));
  return (
    <ConfirmDialog
      title="Удалить клиента?"
      confirmLabel="Удалить"
      destructive
      onDismiss={onDismiss}
      busy={remove.isPending}
      error={remove.error ? normalizeApiError(remove.error).message : undefined}
      onConfirm={() =>
        remove.mutate(customer.id, {
          onSuccess: () => {
            if (!service.access.isCurrent()) return;
            toast.success('Клиент удалён');
            onRemoved();
          },
        })
      }
    >
      Карточка «{customer.name}» и заметка будут удалены. Отменить это действие нельзя.
    </ConfirmDialog>
  );
}
