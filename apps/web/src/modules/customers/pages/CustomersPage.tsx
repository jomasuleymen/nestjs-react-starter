import { hashKey, keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, SearchX } from 'lucide-react';
import { useRef, useState } from 'react';

import { usePageBounds } from '@shared/hooks/usePageBounds';
import { PageLayout } from '@shared/components/PageLayout';
import { canKeepQueryData } from '@api/http';
import { Button } from '@shared/ui/button';

import { customerQueries } from '../api/customers.queries';
import type { CustomerService } from '../api/customers.api';
import { CustomerFilters } from '../components/CustomerFilters';
import { CustomerTable } from '../components/CustomerTable';
import { QueryState, RefreshWarning } from '../components/QueryState';
import { LazyCustomerEditor } from '../features/save-customer/LazyCustomerEditor';
import type { ChangeSearch, Customer, CustomerSearch } from '../model/customers.types';

interface CustomersPageProps {
  service: CustomerService;
  search: CustomerSearch;
  onSearch: ChangeSearch;
  onCreated: (id: string) => void;
}

export function CustomersPage({ service, search, onSearch, onCreated }: CustomersPageProps) {
  const [editor, setEditor] = useState<Customer | 'new'>();
  return (
    <PageLayout
      title="Клиенты"
      actions={
        service.access.can('customers.create') && (
          <Button aria-label="Добавить клиента" onClick={() => setEditor('new')}>
            <Plus />
            <span>
              Добавить<span className="hidden sm:inline"> клиента</span>
            </span>
          </Button>
        )
      }
    >
      {service.access.can('customers.view') ? (
        <CustomerDirectory
          service={service}
          search={search}
          onSearch={onSearch}
          setEditor={setEditor}
        />
      ) : (
        <p className="panel p-5 text-sm text-muted-foreground">
          Вы можете добавлять клиентов. Просмотр списка и карточек недоступен.
        </p>
      )}
      {editor && (
        <LazyCustomerEditor
          service={service}
          customer={editor === 'new' ? undefined : editor}
          onDismiss={() => setEditor(undefined)}
          onSaved={(saved) => {
            setEditor(undefined);
            if (editor === 'new' && saved) onCreated(saved.id);
          }}
        />
      )}
    </PageLayout>
  );
}

function CustomerDirectory({
  service,
  search,
  onSearch,
  setEditor,
}: Omit<CustomersPageProps, 'onCreated'> & {
  setEditor: (customer: Customer | 'new') => void;
}) {
  const resetSearch = useRef<() => void>(null);
  const options = customerQueries.list(service, search);
  const query = useQuery({
    ...options,
    placeholderData: keepPreviousData,
  });
  const { data, error, isFetching, isPlaceholderData, refetch } = query;
  const canShowData = canKeepQueryData(error);
  const { outOfBounds } = usePageBounds(search, query, (page) => onSearch({ page }, true));
  const waitingForPage = isPlaceholderData ? !data?.items.length : outOfBounds;
  const filtered =
    !!search.q || search.status !== 'all' || !!search.createdFrom || !!search.assigneeId;
  const sameFilters =
    data?.search.q === search.q &&
    data.search.assigneeId === search.assigneeId &&
    data.search.createdFrom === search.createdFrom &&
    data.search.createdBefore === search.createdBefore;

  function resetFilters() {
    resetSearch.current?.();
    onSearch({
      q: '',
      status: 'all',
      assigneeId: undefined,
      createdFrom: undefined,
      createdBefore: undefined,
    });
  }

  function renderResults() {
    if (!data || !canShowData || waitingForPage) {
      return <QueryState rows={search.size} error={error} retry={() => void refetch()} />;
    }
    if (data.items.length === 0) {
      return (
        <section className="grid min-h-64 place-content-center justify-items-center gap-3 p-5 text-center">
          <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-lg font-semibold" role="status">
            {filtered ? 'Клиенты не найдены' : 'Клиентов пока нет'}
          </h2>
          {filtered ? (
            <Button variant="outline" onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          ) : (
            service.access.can('customers.create') && (
              <Button onClick={() => setEditor('new')}>Добавить первого клиента</Button>
            )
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
    <section className="panel @container/list overflow-clip" aria-label="Список клиентов">
      <CustomerFilters
        service={service}
        resetRef={resetSearch}
        search={search}
        onSearch={onSearch}
        onReset={filtered ? resetFilters : undefined}
        counts={canShowData && sameFilters ? data?.counts : undefined}
      />
      <div aria-busy={isFetching}>
        {error && data && canShowData && !waitingForPage && (
          <RefreshWarning retry={() => void refetch()} />
        )}
        {renderResults()}
      </div>
    </section>
  );
}
