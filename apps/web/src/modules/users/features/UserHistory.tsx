import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { canKeepQueryData } from '@api/http';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { userQueries } from '../api/users.queries';
import { History } from '@shared/components/History';

export function UserHistory({ scope, id }: { scope: string; id: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery(userQueries.history(scope, id, page));
  const data = canKeepQueryData(query.error) ? query.data : undefined;
  return (
    <section className="panel">
      <h2 className="p-5 font-semibold">История сотрудника</h2>
      <QueryFeedback query={query} />
      {data && <History data={data} page={page} size={10} onPage={setPage} />}
    </section>
  );
}
