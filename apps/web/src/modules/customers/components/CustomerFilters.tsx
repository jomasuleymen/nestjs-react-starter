import { Search } from 'lucide-react';
import { useEffect, useState, type Ref } from 'react';

import { cn } from '@shared/lib/css.utils';
import { Input } from '@shared/ui/input';

import { customerLimits, statuses } from '../model/customers.constants';
import type { ChangeSearch, CustomerList, CustomerSearch } from '../model/customers.types';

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

  return (
    <div className="flex flex-col-reverse justify-between gap-4 lg:flex-row lg:items-center">
      <div
        className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap"
        role="group"
        aria-label="Статус клиента"
      >
        {(['all', ...statuses] as const).map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={search.status === status}
            onClick={() => onSearch({ status })}
            className={cn(
              'inline-flex min-h-10 cursor-pointer items-center justify-between gap-1 rounded-lg px-2 text-xs min-[380px]:text-sm sm:gap-2 font-medium transition-colors sm:px-3',
              search.status === status
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {labels[status]}
            <span className="text-xs tabular-nums">{counts?.[status] ?? '–'}</span>
          </button>
        ))}
      </div>
      <div className="relative lg:w-80">
        <Search
          className="pointer-events-none absolute top-3 left-3.5 size-5 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label="Поиск клиентов"
          className="h-11 pl-11"
          placeholder="Поиск по клиентам"
          maxLength={customerLimits.search}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
    </div>
  );
}
