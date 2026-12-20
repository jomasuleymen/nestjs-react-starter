import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { UserStatus } from '@starter/api-client';
import { Plus, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { canKeepQueryData, type Access } from '@api/http';
import { PageLayout } from '@shared/components/PageLayout';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';
import { userQueries } from '../api/users.queries';
import { Pagination } from '@shared/components/Pagination';
import { UserForm } from '../features/UserForm';
import { statusLabels, userDefaults, userSearch, type UserSearch } from '../model/users.search';

interface UsersPageProps {
  access: Access;
  search: UserSearch;
  roleFilter: ReactNode;
  onSearch: (next: Partial<UserSearch>) => void;
  onCreated: (id: string) => void;
}

export function UsersPage({ access, search, roleFilter, onSearch, onCreated }: UsersPageProps) {
  const [creating, setCreating] = useState(false);
  const query = useQuery({
    ...userQueries.list(access.key, search),
    placeholderData: keepPreviousData,
  });
  const data = canKeepQueryData(query.error) ? query.data : undefined;
  const pending = query.isPlaceholderData;
  return (
    <PageLayout
      title="Сотрудники"
      description="Учётные записи, роли и сеансы сотрудников"
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus />
          Добавить сотрудника
        </Button>
      }
    >
      <section className="panel overflow-clip" aria-label="Список сотрудников">
        <div className="grid gap-3 border-b p-4 md:grid-cols-2 xl:grid-cols-3">
          <form
            role="search"
            className="flex gap-2 md:col-span-2 xl:col-span-1"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get('q');
              if (typeof value === 'string') onSearch({ q: value.trim() });
            }}
          >
            <Input
              key={search.q}
              name="q"
              type="search"
              aria-label="Найти сотрудника"
              placeholder="Имя, логин, почта, номер"
              maxLength={100}
              defaultValue={search.q}
            />
            <Button type="submit" variant="outline" size="icon" aria-label="Искать">
              <Search />
            </Button>
          </form>
          <select
            className="field"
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
          <div className="flex gap-2">
            <select
              className="field"
              aria-label="Сортировка"
              value={search.sort}
              onChange={(event) =>
                onSearch({ sort: userSearch.shape.sort.parse(event.target.value) })
              }
            >
              <option value="createdAt">Дата создания</option>
              <option value="login">Логин</option>
              <option value="name">Фамилия</option>
            </select>
            <Button
              variant="outline"
              onClick={() => onSearch({ order: search.order === 'asc' ? 'desc' : 'asc' })}
            >
              {search.order === 'asc' ? 'По возрастанию' : 'По убыванию'}
            </Button>
          </div>
          <select
            className="field"
            aria-label="Сотрудников на странице"
            value={search.size}
            onChange={(event) =>
              onSearch({ size: userSearch.shape.size.parse(Number(event.target.value)) })
            }
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size} на странице
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            onClick={() => onSearch({ ...userDefaults, roleId: undefined, status: undefined })}
          >
            Сбросить фильтры
          </Button>
        </div>
        <QueryFeedback query={query} />
        {data && (
          <div aria-busy={query.isFetching}>
            {!data.items.length && (
              <p role="status" className="p-8 text-center text-muted-foreground">
                Сотрудники не найдены.
              </p>
            )}
            <ul className="divide-y" inert={pending}>
              {data.items.map((user) => (
                <li key={user.id} className={pending ? 'opacity-60' : undefined}>
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: user.id }}
                    search={{ ...search, tab: 'profile' }}
                    className="grid gap-2 px-4 py-4 text-sm wrap-anywhere hover:bg-muted md:grid-cols-[1.5fr_1fr_1fr] md:items-center md:gap-5"
                  >
                    <div>
                      <p className="font-semibold text-primary">
                        {[user.lastName, user.firstName].filter(Boolean).join(' ') || user.login}
                      </p>
                      <p className="text-muted-foreground">
                        {user.login} · {user.email || 'Без почты'}
                      </p>
                    </div>
                    <span>{user.roles.map((role) => role.name).join(', ') || 'Без ролей'}</span>
                    <span className="w-fit rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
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
