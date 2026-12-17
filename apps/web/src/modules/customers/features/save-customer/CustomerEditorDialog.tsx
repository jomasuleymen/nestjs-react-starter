import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useBlocker } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Dialog } from '@shared/ui/dialog';

import { saveCustomerOptions } from '../../api/customers.mutations';
import type { CustomerService } from '../../api/customers.api';
import { customerInput } from '../../model/customer-input.schema';
import type { Customer, CustomerInput } from '../../model/customers.types';
import { CustomerForm } from './CustomerForm';

interface CustomerEditorDialogProps {
  service: CustomerService;
  customer?: Customer;
  onSaved: (customer: Customer) => void;
  onDismiss: () => void;
}

const empty: CustomerInput = {
  name: '',
  company: '',
  email: '',
  phone: '',
  status: 'lead',
  notes: '',
};

export default function CustomerEditorDialog({
  service,
  customer,
  onSaved,
  onDismiss,
}: CustomerEditorDialogProps) {
  const save = useMutation(saveCustomerOptions(service, customer?.id));
  const [discard, setDiscard] = useState(false);
  const form = useForm<CustomerInput>({
    resolver: zodResolver(customerInput),
    defaultValues: customer
      ? {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          company: customer.company,
          status: customer.status,
          notes: customer.notes,
        }
      : empty,
  });

  const {
    setError,
    setFocus,
    formState: { isDirty },
  } = form;

  useEffect(() => {
    setFocus('name');
  }, [setFocus]);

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

  const dismiss = () => (isDirty ? setDiscard(true) : onDismiss());

  return (
    <Dialog
      title={customer ? 'Изменить клиента' : 'Новый клиент'}
      busy={save.isPending}
      onDismiss={dismiss}
    >
      <CustomerForm
        form={form}
        editing={!!customer}
        busy={save.isPending}
        onSubmit={(input) => save.mutate(input, { onSuccess: onSaved })}
        onCancel={dismiss}
      />
      {(discard || blocker.status === 'blocked') && (
        <ConfirmDialog
          title="Отменить изменения?"
          confirmLabel="Не сохранять"
          cancelLabel="Продолжить ввод"
          onDismiss={() => {
            blocker.reset?.();
            setDiscard(false);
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
