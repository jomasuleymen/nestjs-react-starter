import { useQuery } from '@tanstack/react-query';
import { canKeepQueryData } from '@api/http';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { accessQueries } from '../api/access.queries';

export function RoleFilter({
  scope,
  roleId,
  onChange,
}: {
  scope: string;
  roleId?: string;
  onChange: (next?: string) => void;
}) {
  const query = useQuery(accessQueries.roles(scope));
  const roles = canKeepQueryData(query.error) ? query.data : undefined;
  return (
    <div className="min-w-0 flex-1 basis-44">
      <QueryFeedback query={query} />
      <select
        aria-label="Роль"
        className="field @3xl/list:h-10"
        value={roleId ?? ''}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="">Все роли</option>
        {roleId && !roles?.some((role) => role.id === roleId) && (
          <option value={roleId}>Роль недоступна</option>
        )}
        {roles?.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>
    </div>
  );
}
