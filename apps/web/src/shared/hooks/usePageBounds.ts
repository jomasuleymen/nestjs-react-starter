import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect } from 'react';
import { pageCount } from '@shared/lib/pagination';

export function usePageBounds(
  { page, size }: { page: number; size: number },
  { data, isSuccess, fetchStatus, isPlaceholderData }: UseQueryResult<{ total: number }>,
  replacePage: (page: number) => void,
) {
  const lastPage = pageCount(data?.total ?? 0, size);
  // A cached or placeholder total may belong to a previous version of the list.
  const outOfBounds = isSuccess && !isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (outOfBounds && fetchStatus === 'idle') replacePage(lastPage);
  }, [outOfBounds, fetchStatus, lastPage, replacePage]);

  return { lastPage, outOfBounds };
}
