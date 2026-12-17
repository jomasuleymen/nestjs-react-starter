import { hashKey, keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, SearchX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { PageLayout } from '@shared/components/PageLayout';
import { Button } from '@shared/ui/button';

import { canKeepCustomerData, customerListOptions } from '../api/customers.queries';
import type { CustomerService } from '../api/customers.api';
import { CustomerFilters } from '../components/CustomerFilters';
import { CustomerTable } from '../components/CustomerTable';
import { QueryState, RefreshWarning } from '../components/QueryState';
import { LazyCustomerEditor } from '../features/save-customer/LazyCustomerEditor';
import { defaultSearch } from '../model/customers.constants';
import type { ChangeSearch, Customer, CustomerSearch } from '../model/customers.types';

interface CustomersPageProps {
  service: CustomerService;
  search: CustomerSearch;
  onSearch: ChangeSearch;
  onCreated: (id: string) => void;
}

export function CustomersPage({ service, search, onSearch, onCreated }: CustomersPageProps) {
  const searchInput = useRef<HTMLInputElement>(null);
  const [editor, setEditor] = useState<Customer | 'new'>();
  const options = customerListOptions(service, search);
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    ...options,
    placeholderData: keepPreviousData,
  });
  const canShowData = canKeepCustomerData(error);
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / search.size));
  const waitingForPage = isPlaceholderData ? !data?.items.length : search.page > lastPage;
  const filtered = !!search.q || search.status !== 'all';

  useEffect(() => {
    if (data && !isFetching && !error && search.page > lastPage) onSearch({ page: lastPage }, true);
  }, [data, isFetching, error, search.page, lastPage, onSearch]);

  function renderResults() {
    if (!data || !canShowData || waitingForPage) {
      return <QueryState error={error} retry={() => void refetch()} />;
    }
    if (data.items.length === 0) {
      return (
        <section className="grid min-h-64 place-content-center justify-items-center gap-3 rounded-2xl border p-5 text-center">
          <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-lg font-semibold" role="status">
            {filtered ? 'Клиенты не найдены' : 'Клиентов пока нет'}
          </h2>
          {filtered ? (
            <Button
              variant="ghost"
              className="text-primary"
              onClick={() => {
                searchInput.current?.focus();
                onSearch(defaultSearch);
              }}
            >
              Сбросить фильтры
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Добавьте первого клиента, чтобы начать работу.
            </p>
          )}
        </section>
      );
    }
    return (
      <div className={isPlaceholderData ? 'opacity-60' : undefined}>
        <CustomerTable
          selectionKey={hashKey(options.queryKey)}
          pending={isPlaceholderData}
          service={service}
          data={data}
          onSearch={onSearch}
          onEdit={setEditor}
        />
      </div>
    );
  }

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
      <CustomerFilters
        inputRef={searchInput}
        search={search}
        onSearch={onSearch}
        counts={canShowData ? data?.counts : undefined}
      />
      <div aria-busy={isFetching} className="mt-4">
        {error && data && canShowData && !waitingForPage && (
          <RefreshWarning retry={() => void refetch()} />
        )}
        {renderResults()}
      </div>
      {editor && (
        <LazyCustomerEditor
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
