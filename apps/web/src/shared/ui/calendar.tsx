import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ComponentProps } from 'react';
import { DayPicker } from 'react-day-picker';
import { ru } from 'react-day-picker/locale';

import { cn } from '@shared/lib/css.utils';
import { Button } from './button';

function NavigationButton({ className, ...props }: ComponentProps<'button'>) {
  return <Button variant="ghost" className={cn('size-10 min-h-0 p-0', className)} {...props} />;
}

export function Calendar({ className, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={ru}
      showOutsideDays
      className={cn('w-70 max-w-full select-none', className)}
      classNames={{
        months: 'relative',
        nav: 'absolute inset-x-0 top-0 flex justify-between',
        month_caption: 'flex h-10 items-center justify-center font-medium capitalize',
        month_grid: 'w-full table-fixed',
        weekday: 'h-8 text-xs font-normal text-muted-foreground',
        day: 'p-0 text-center',
        day_button: 'aspect-square w-full cursor-pointer rounded-md hover:ring-1 hover:ring-ring',
        today: 'font-bold underline underline-offset-4',
        outside: 'text-muted-foreground',
        range_start: '[&_button]:bg-primary [&_button]:text-primary-foreground',
        range_end: '[&_button]:bg-primary [&_button]:text-primary-foreground',
        range_middle:
          '[&_button]:rounded-none [&_button]:bg-accent [&_button]:text-accent-foreground',
        hidden: 'invisible',
      }}
      components={{
        PreviousMonthButton: NavigationButton,
        NextMonthButton: NavigationButton,
        Chevron: ({ orientation }) => (orientation === 'left' ? <ChevronLeft /> : <ChevronRight />),
      }}
      {...props}
    />
  );
}
