import { CreateCustomerDtoSchema } from '@starter/api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useBlocker } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useBoolean } from 'usehooks-ts';
import { useForm } from 'react-hook-form';

import { isApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Dialog } from '@shared/ui/dialog';

import { customerMutations } from '../../api/customers.mutations';
import type { CustomerService } from '../../api/customers.api';
import { createCustomerInput, updateCustomerInput } from '../../model/customer-input.schema';
import type { Customer, CustomerInput } from '../../model/customers.types';
import { CustomerForm } from './CustomerForm';

interface CustomerEditorDialogProps {
  service: CustomerService;
  customer?: Customer;
  focusNotes?: boolean;
  onSaved: (customer?: Customer) => void;
  onDismiss: () => void;
}

const empty: CustomerInput = {
  name: '',
  company: '',
  email: '',
  phone: '',
  status: CreateCustomerDtoSchema.properties.status.default,
  notes: '',
};

export default function CustomerEditorDialog({
  service,
  customer,
  focusNotes,
  onSaved,
  onDismiss,
}: CustomerEditorDialogProps) {
  const save = useMutation(customerMutations.save(service, customer?.id));
  const discard = useBoolean();
  const form = useForm<CustomerInput>({
    resolver: zodResolver(customer ? updateCustomerInput : createCustomerInput),
    defaultValues: customer
      ? {
          name: customer.name,
          email: customer.email,
          phone: customer.phone ?? '',
          company: customer.company ?? '',
          notes: customer.notes ?? '',
        }
      : empty,
  });

  const {
    setError,
    formState: { isDirty },
  } = form;

  // A successful create pushes the detail route. Session redirects must always win.
  const blocker = useBlocker({
    disabled: !isDirty || save.isPending,
    shouldBlockFn: ({ action, next }) =>
      next.pathname !== '/login' && (action === 'BACK' || action === 'FORWARD' || action === 'GO'),
    withResolver: true,
    // A login in another tab reloads this document to drop the outgoing session.
    enableBeforeUnload: false,
  });

  useApiFormErrors(save.error, setError, ['name', 'email', 'phone', 'company', 'status', 'notes']);

  const dismiss = isDirty ? discard.setTrue : onDismiss;

  return (
    <Dialog
      title={customer ? 'Изменить клиента' : 'Новый клиент'}
      initialFocus={() => document.getElementById(focusNotes ? 'customer-notes' : 'customer-name')}
      busy={save.isPending}
      onDismiss={dismiss}
    >
      <CustomerForm
        form={form}
        editing={!!customer}
        busy={save.isPending}
        onSubmit={(input) =>
          save.mutate(input, {
            onError: (error) => {
              if (isApiError(error) && (error.status === 403 || error.status === 404)) {
                onDismiss();
                toast.error('Клиент больше недоступен');
              }
            },
            onSuccess: (saved) => {
              if (!service.access.isCurrent()) return;
              toast.success(customer ? 'Изменения сохранены' : 'Клиент добавлен');
              onSaved(saved);
            },
          })
        }
        onCancel={dismiss}
      />
      {(discard.value || blocker.status === 'blocked') && (
        <ConfirmDialog
          title="Отменить изменения?"
          destructive
          confirmLabel="Не сохранять"
          cancelLabel="Продолжить ввод"
          onDismiss={() => {
            blocker.reset?.();
            discard.setFalse();
          }}
          onConfirm={() => {
            blocker.proceed?.();
            onDismiss();
          }}
        >
          Введённые данные будут потеряны.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
