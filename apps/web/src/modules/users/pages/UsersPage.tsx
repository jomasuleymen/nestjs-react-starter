import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { UserStatus } from '@starter/api-client';
import { Plus, ArrowUp, ArrowDown } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

import { canKeepQueryData, type Access } from '@api/http';
import { DirectoryFilters } from '@shared/components/DirectoryFilters';
import { DirectorySearch } from '@shared/components/DirectorySearch';
import { PageLayout } from '@shared/components/PageLayout';
import { Pagination } from '@shared/components/Pagination';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { usePageBounds } from '@shared/hooks/usePageBounds';
import { Button } from '@shared/ui/button';

import { userQueries } from '../api/users.queries';
import { UserForm } from '../features/UserForm';
import { statusLabels, userSearch, type UserSearch } from '../model/users.search';

interface UsersPageProps {
  access: Access;
  search: UserSearch;
  roleFilter: ReactNode;
  onSearch: (next: Partial<UserSearch>, replace?: boolean) => void;
  onCreated: (id: string) => void;
}

const statusStyles = {
  ACTIVE: 'bg-success-surface text-success',
  PENDING: 'bg-warning-surface text-warning',
  BLOCKED: 'bg-destructive/10 text-destructive',
  DEACTIVATED: 'bg-muted text-muted-foreground',
};

export function UsersPage({ access, search, roleFilter, onSearch, onCreated }: UsersPageProps) {
  const [creating, setCreating] = useState(false);
  const resetSearch = useRef<() => void>(null);
  const filterCount = [search.status, search.roleId].filter(Boolean).length;
  function resetFilters() {
    resetSearch.current?.();
    onSearch({ q: '', roleId: undefined, status: undefined });
  }
  const query = useQuery({
    ...userQueries.list(access.key, search),
    placeholderData: keepPreviousData,
  });
  const { outOfBounds } = usePageBounds(search, query, (page) => onSearch({ page }, true));
  const data = !outOfBounds && canKeepQueryData(query.error) ? query.data : undefined;
  const pending = query.isPlaceholderData;
  return (
    <PageLayout
      title="Сотрудники"
      actions={
        <Button
          aria-label="Добавить сотрудника"
          className="max-sm:px-3"
          onClick={() => setCreating(true)}
        >
          <Plus />
          <span>
            Добавить<span className="hidden sm:inline"> сотрудника</span>
          </span>
        </Button>
      }
    >
      <section className="panel @container/list overflow-clip" aria-label="Список сотрудников">
        <div className="flex flex-wrap items-center gap-2 border-b p-3 @xl/list:p-4">
          <DirectorySearch
            resetRef={resetSearch}
            label="Найти сотрудника"
            placeholder="Имя, логин, почта, номер"
            value={search.q}
            maxLength={100}
            onSearch={(q) => onSearch({ q }, true)}
          />
          <DirectoryFilters count={filterCount}>
            <select
              className="field flex-1 basis-44 @3xl/list:h-10"
              aria-label="Статус"
              value={search.status ?? ''}
              onChange={(event) =>
                onSearch({ status: userSearch.shape.status.parse(event.target.value) })
              }
            >
              <option value="">Все статусы</option>
              {Object.values(UserStatus).map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
            {roleFilter}
          </DirectoryFilters>
          {(filterCount > 0 || search.q) && (
            <Button variant="ghost" className="px-2 text-primary" onClick={resetFilters}>
              Сбросить
            </Button>
          )}
        </div>
        <div className="grid items-center gap-2 border-b bg-sidebar px-4 py-1 text-sm text-muted-foreground @2xl/list:grid-cols-[minmax(0,1.5fr)_1fr_10rem] @2xl/list:gap-5">
          <div className="flex min-w-0 items-center">
            <select
              className="h-11 min-w-0 bg-transparent px-1 text-foreground"
              aria-label="Сортировка"
              value={search.sort}
              onChange={(event) =>
                onSearch({ sort: userSearch.shape.sort.parse(event.target.value) })
              }
            >
              <option value="createdAt">По дате создания</option>
              <option value="login">По логину</option>
              <option value="name">По фамилии</option>
            </select>
            <Button
              variant="ghost"
              size="icon"
              aria-label={
                search.order === 'asc' ? 'Сортировать по убыванию' : 'Сортировать по возрастанию'
              }
              onClick={() => onSearch({ order: search.order === 'asc' ? 'desc' : 'asc' })}
            >
              {search.order === 'asc' ? <ArrowUp /> : <ArrowDown />}
            </Button>
          </div>
          <span className="hidden @2xl/list:inline">Роли</span>
          <span className="hidden @2xl/list:inline">Статус</span>
        </div>
        <QueryFeedback query={query} />
        {data && (
          <div aria-busy={query.isFetching}>
            {!data.items.length && (
              <div className="grid justify-items-center gap-3 p-8 text-center">
                <p role="status" className="text-muted-foreground">
                  Сотрудники не найдены.
                </p>
                {(filterCount > 0 || search.q) && (
                  <Button variant="outline" onClick={resetFilters}>
                    Сбросить фильтры
                  </Button>
                )}
              </div>
            )}
            <ul className="divide-y" inert={pending}>
              {data.items.map((user) => (
                <li key={user.id} className={pending ? 'opacity-60' : undefined}>
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: user.id }}
                    search={{ ...search, tab: 'profile' }}
                    className="grid gap-2 px-4 py-4 text-sm wrap-anywhere hover:bg-muted @2xl/list:grid-cols-[minmax(0,1.5fr)_1fr_10rem] @2xl/list:items-center @2xl/list:gap-5"
                  >
                    <div>
                      <p className="font-semibold text-primary">
                        {[user.lastName, user.firstName].filter(Boolean).join(' ') || user.login}
                      </p>
                      <p className="text-muted-foreground">
                        {user.login} · {user.email || 'Без почты'}
                      </p>
                    </div>
                    <span>
                      <span className="text-muted-foreground @2xl/list:hidden">Роли · </span>
                      {user.roles.map((role) => role.name).join(', ') || 'Без ролей'}
                    </span>
                    <span
                      className={`w-fit rounded-md px-2 py-1 text-xs font-medium ${statusStyles[user.status]}`}
                    >
                      {statusLabels[user.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination
              page={search.page}
              size={search.size}
              total={data.total}
              pageSizeControl={
                <select
                  className="field w-auto px-2 sm:h-10"
                  aria-label="Сотрудников на странице"
                  value={search.size}
                  aria-disabled={pending}
                  onChange={(event) =>
                    !pending &&
                    onSearch({ size: userSearch.shape.size.parse(Number(event.target.value)) })
                  }
                >
                  {[10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size} на странице
                    </option>
                  ))}
                </select>
              }
              pending={pending}
              onPage={(page) => onSearch({ page })}
            />
          </div>
        )}
      </section>
      {creating && (
        <UserForm
          access={access}
          onDismiss={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            onCreated(id);
          }}
        />
      )}
    </PageLayout>
  );
}
