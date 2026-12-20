import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { canKeepQueryData, type Access } from '@api/http';
import { PageLayout } from '@shared/components/PageLayout';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { Button } from '@shared/ui/button';

import { userQueries } from '../api/users.queries';
import { UserSessions } from '../features/UserSessions';
import { UserHistory } from '../features/UserHistory';
import { UserForm } from '../features/UserForm';
import { AccountActions } from '../features/AccountActions';
import { statusLabels, tabs, type UserSearch } from '../model/users.search';

interface UserDetailsPageProps {
  id: string;
  access: Access;
  tab: keyof typeof tabs;
  search: UserSearch;
  children: ReactNode;
  onRevoked: () => void;
  onChanged: () => void;
}

export function UserDetailsPage({
  access,
  id,
  search,
  tab,
  children,
  onChanged,
  onRevoked,
}: UserDetailsPageProps) {
  const [editing, setEditing] = useState(false);
  const query = useQuery(userQueries.detail(access.key, id));
  const user = canKeepQueryData(query.error) ? query.data : undefined;

  return (
    <>
      <Link
        to="/admin/users"
        search={search}
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Сотрудники
      </Link>
      <QueryFeedback query={query} />
      {user && (
        <PageLayout
          title={
            [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' ') || user.login
          }
          description={user.login + ' · ' + statusLabels[user.status]}
        >
          <nav aria-label="Карточка сотрудника" className="mb-5 flex flex-wrap gap-1 border-b">
            {Object.entries(tabs).map(([name, title]) => (
              <Link
                key={name}
                to="/admin/users/$userId"
                params={{ userId: id }}
                search={{ ...search, tab: name as keyof typeof tabs }}
                activeOptions={{ includeSearch: true }}
                className="border-b-2 border-transparent px-3 py-3 text-sm font-medium text-muted-foreground hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary"
              >
                {title}
              </Link>
            ))}
          </nav>
          {tab === 'profile' ? (
            <section className="panel space-y-5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Данные сотрудника</h2>
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <Pencil />
                  Изменить
                </Button>
              </div>
              <dl className="grid gap-5 text-sm sm:grid-cols-2">
                {[
                  ['Рабочая почта', user.email],
                  ['Телефон', user.phone],
                  ['Табельный номер', user.employeeNumber],
                  ['Роли', user.roles.map((role) => role.name).join(', ')],
                  ['Создан', new Date(user.createdAt).toLocaleString('ru-RU')],
                  [
                    'Последний вход',
                    user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString('ru-RU')
                      : 'Не входил',
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="mb-1 text-muted-foreground">{label}</dt>
                    <dd className="font-medium wrap-anywhere">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t pt-5">
                <AccountActions access={access} user={user} onChanged={onChanged} />
              </div>
              {editing && (
                <UserForm
                  user={user}
                  access={access}
                  onDismiss={() => setEditing(false)}
                  onSaved={() => {
                    setEditing(false);
                    onChanged();
                  }}
                />
              )}
            </section>
          ) : tab === 'sessions' ? (
            <UserSessions scope={access.key} id={id} onRevoked={onRevoked} />
          ) : tab === 'history' ? (
            <UserHistory scope={access.key} id={id} />
          ) : (
            children
          )}
        </PageLayout>
      )}
    </>
  );
}
