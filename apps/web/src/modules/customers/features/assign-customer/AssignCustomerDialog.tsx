import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { canKeepQueryData, normalizeApiError } from '@api/http';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';

import type { CustomerService } from '../../api/customers.api';
import { customerMutations } from '../../api/customers.mutations';
import { customerQueries } from '../../api/customers.queries';
import type { Customer } from '../../model/customers.types';

interface AssignCustomerDialogProps {
  service: CustomerService;
  customer: Customer;
  onDismiss: () => void;
  onAssigned: () => void;
}

export function AssignCustomerDialog({
  service,
  customer,
  onDismiss,
  onAssigned,
}: AssignCustomerDialogProps) {
  const { data, error, refetch } = useQuery(customerQueries.assignees(service, 'assign'));
  const [assigneeId, setAssigneeId] = useState('');
  const assign = useMutation(customerMutations.assign(service, customer.id));
  const choices =
    canKeepQueryData(error) && data?.filter((item) => item.id !== customer.assigneeId);
  const target = choices && choices.find((item) => item.id === assigneeId);

  return (
    <Dialog title="Сменить ответственного" busy={assign.isPending} onDismiss={onDismiss}>
      <p className="mb-4 text-sm">
        Сейчас за клиента «{customer.name}» отвечает {customer.assigneeName}.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          Не удалось загрузить сотрудников.{' '}
          <Button variant="ghost" onClick={() => void refetch()}>
            Повторить
          </Button>
        </p>
      )}
      {!data && !error && <p role="status">Загрузка сотрудников…</p>}
      {choices &&
        (choices.length ? (
          <label className="grid gap-1 text-sm font-medium">
            Новый ответственный
            <select
              className="field"
              value={assigneeId}
              disabled={assign.isPending}
              onChange={(event) => {
                setAssigneeId(event.target.value);
                assign.reset();
              }}
            >
              <option value="">Выберите сотрудника</option>
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p role="status">Нет других активных сотрудников</p>
        ))}
      {target && !service.access.can('customers.view', target.id) && (
        <p className="mt-4 text-sm text-warning">
          После передачи вы потеряете доступ к карточке и истории клиента.
        </p>
      )}
      {assign.error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {normalizeApiError(assign.error).message}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" disabled={assign.isPending} onClick={onDismiss}>
          Отмена
        </Button>
        <Button
          disabled={!target || assign.isPending}
          onClick={() =>
            assign.mutate(assigneeId, {
              onSuccess: () => {
                if (!service.access.isCurrent()) return;
                toast.success('Ответственный изменён');
                onAssigned();
              },
            })
          }
        >
          Передать
        </Button>
      </div>
    </Dialog>
  );
}
