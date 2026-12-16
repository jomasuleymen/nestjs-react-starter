import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';

import { PageLayout } from '@shared/components/PageLayout';
import { Button } from '@shared/ui/button';

import { customerListOptions } from '../api/customers.queries';
import type { CustomerService } from '../api/customers.api';
import { CustomerFilters } from '../components/CustomerFilters';
import { CustomerTable } from '../components/CustomerTable';
import { QueryState } from '../components/QueryState';
import { BulkCustomerStatus } from '../features/change-status/BulkCustomerStatus';
import { CustomerEditorDialog } from '../features/save-customer/CustomerEditorDialog';
import { defaultSearch } from '../model/customers.constants';
import type { ChangeSearch, Customer, CustomerSearch } from '../model/customers.types';

interface CustomersPageProps {
  service: CustomerService;
  search: CustomerSearch;
  onSearch: ChangeSearch;
  onCreated: (id: string) => void;
}

export function CustomersPage({ service, search, onSearch, onCreated }: CustomersPageProps) {
  const [editor, setEditor] = useState<Customer | 'new'>();
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    ...customerListOptions(service, search),
    placeholderData: keepPreviousData,
  });
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / search.size));
  const filtered = !!search.q || search.status !== 'all';

  useEffect(() => {
    if (data && !isFetching && !error && search.page > lastPage) onSearch({ page: lastPage }, true);
  }, [data, isFetching, error, search.page, lastPage, onSearch]);

  return (
    <PageLayout
      title="Клиенты"
      description="Демоданные сбросятся при обновлении страницы или выходе."
      actions={
        <Button onClick={() => setEditor('new')}>
          <Plus />
          Добавить клиента
        </Button>
      }
    >
      <CustomerFilters search={search} onSearch={onSearch} counts={data?.counts} />
      <div aria-busy={isFetching} className="mt-4">
        {!data || error || (!isPlaceholderData && search.page > lastPage) ? (
          <QueryState error={error} retry={() => void refetch()} />
        ) : data.items.length ? (
          <div inert={isPlaceholderData} className={isPlaceholderData ? 'opacity-60' : undefined}>
            <CustomerTable
              key={JSON.stringify(search)}
              renderBulkActions={(ids, clear) => (
                <BulkCustomerStatus service={service} ids={ids} clear={clear} />
              )}
              search={search}
              data={data}
              onSearch={onSearch}
              onEdit={setEditor}
            />
          </div>
        ) : (
          <section className="grid min-h-64 place-content-center justify-items-center gap-3 rounded-2xl border p-5 text-center">
            <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-semibold" role="status">
              {filtered ? 'Клиенты не найдены' : 'Клиентов пока нет'}
            </h2>
            {filtered ? (
              <Button
                variant="ghost"
                className="text-primary"
                onClick={() => onSearch(defaultSearch)}
              >
                Сбросить фильтры
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                Добавьте первого клиента, чтобы начать работу.
              </p>
            )}
          </section>
        )}
      </div>
      {editor && (
        <CustomerEditorDialog
          service={service}
          customer={editor === 'new' ? undefined : editor}
          onDismiss={() => setEditor(undefined)}
          onSaved={(saved) => {
            setEditor(undefined);
            if (editor === 'new') onCreated(saved.id);
          }}
        />
      )}
    </PageLayout>
  );
}
