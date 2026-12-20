import { Search } from 'lucide-react';
import { useEffect, useState, type Ref } from 'react';

import { cn } from '@shared/lib/css.utils';
import { Input } from '@shared/ui/input';

import { customerLimits, statuses } from '../model/customers.constants';
import type { ChangeSearch, CustomerList, CustomerSearch } from '../model/customers.types';

const filters = ['all', ...statuses] as const;
const labels = { all: 'Все', active: 'Активные', lead: 'Потенциальные', archived: 'В архиве' };

interface CustomerFiltersProps {
  inputRef: Ref<HTMLInputElement>;
  search: CustomerSearch;
  onSearch: ChangeSearch;
  counts?: CustomerList['counts'];
}

export function CustomerFilters({ inputRef, search, onSearch, counts }: CustomerFiltersProps) {
  const [value, setValue] = useState(search.q);
  useEffect(() => {
    setValue(search.q);
  }, [search.q]);
  useEffect(() => {
    const q = value.trim();
    if (q === search.q) return;
    const timer = window.setTimeout(() => onSearch({ q }, true), 300);
    return () => clearTimeout(timer);
  }, [value, search.q, onSearch]);

  const count = (status: CustomerSearch['status']) =>
    counts?.[status]?.toLocaleString('ru-RU') ?? '–';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3 @xl/list:p-4">
      <div className="relative min-w-0 flex-1 basis-66 @3xl/list:max-w-80">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label="Поиск клиентов"
          className="pl-9 text-ellipsis placeholder:text-sm @xl/list:h-10"
          placeholder="Имя, почта, тел., компания"
          maxLength={customerLimits.search}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      <select
        aria-label="Статус клиента"
        className="field flex-1 basis-56 @xl/list:hidden"
        value={search.status}
        onChange={(event) => {
          const status = filters.find((key) => key === event.target.value);
          if (status) onSearch({ status });
        }}
      >
        {filters.map((status) => (
          <option key={status} value={status}>
            {status === 'all' ? 'Все статусы' : labels[status]} ({count(status)})
          </option>
        ))}
      </select>
      <div
        className="hidden flex-wrap items-center gap-1 @xl/list:flex"
        role="group"
        aria-label="Статус клиента"
      >
        {filters.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={search.status === status}
            onClick={() => onSearch({ status })}
            className={cn(
              'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm font-medium',
              search.status === status
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {labels[status]}
            <span className="rounded bg-card/70 px-1.5 py-0.5 text-xs tabular-nums">
              {count(status)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
