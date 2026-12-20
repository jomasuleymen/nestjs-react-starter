import { addDays, startOfDay } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';

import { Button } from '@shared/ui/button';
import { Calendar } from '@shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/ui/popover';

import type { ChangeSearch, CustomerSearch } from '../model/customers.types';

const formatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short' });

export function CustomerDateFilter({
  search,
  onSearch,
}: {
  search: CustomerSearch;
  onSearch: ChangeSearch;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<Date>();
  const selected: DateRange | undefined =
    search.createdFrom && search.createdBefore
      ? { from: new Date(search.createdFrom), to: new Date(Date.parse(search.createdBefore) - 1) }
      : undefined;
  const label =
    selected?.from && selected.to
      ? formatter.formatRange(selected.from, selected.to)
      : 'Дата добавления';

  function commit(from?: Date, to?: Date) {
    onSearch({
      createdFrom: from && startOfDay(from).toISOString(),
      createdBefore: to && startOfDay(addDays(to, 1)).toISOString(),
    });
    setStart(undefined);
    setOpen(false);
  }
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setStart(undefined);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={<Button variant="outline" className="min-w-0 flex-1 basis-52 px-2" />}
        aria-label={'Дата добавления' + (selected ? ': ' + label : '')}
      >
        <CalendarDays />
        {label}
      </PopoverTrigger>
      <PopoverContent aria-label="Дата добавления клиентов" initialFocus={false}>
        <Calendar
          autoFocus
          mode="range"
          resetOnSelect
          defaultMonth={selected?.from}
          selected={start ? { from: start } : selected}
          onSelect={(range, day) => {
            if (range?.from && range.to) commit(range.from, range.to);
            else setStart(day);
          }}
        />
        <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
          <span className="text-xs text-muted-foreground" role="status">
            {start ? 'Выберите последний день' : 'Выберите первый день'}
          </span>
          <Button variant="ghost" disabled={!selected && !start} onClick={() => commit()}>
            Очистить
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
