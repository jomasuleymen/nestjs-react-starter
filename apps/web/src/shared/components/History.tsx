import { eventLabel, changeSummary } from '@shared/lib/event.labels';
import type { HistoryPageDto } from '@starter/api-client';
import { Pagination } from './Pagination';

interface HistoryProps {
  data: HistoryPageDto;
  page: number;
  size: number;
  onPage: (page: number) => void;
}

export function History({ data, page, size, onPage }: HistoryProps) {
  return (
    <>
      {!data.items.length && (
        <p className="px-5 pb-5 text-sm text-muted-foreground">Событий пока нет.</p>
      )}
      {data.items.map((event) => (
        <div key={event.id} className="space-y-1 border-t px-5 py-4 text-sm wrap-anywhere">
          <p className="font-medium">{eventLabel(event.action)}</p>
          <p className="text-muted-foreground">
            {new Date(event.createdAt).toLocaleString('ru-RU')} · {event.actor || 'Система'}
          </p>
          {event.changes && event.action !== 'customers.assign' && (
            <p>{changeSummary(event.changes)}</p>
          )}
        </div>
      ))}
      <Pagination page={page} size={size} total={data.total} onPage={onPage} />
    </>
  );
}
