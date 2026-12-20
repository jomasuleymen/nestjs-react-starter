import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { useUnmount } from 'usehooks-ts';

import { isApiError, type Access } from '@api/http';

import { fileMutations } from '../../api/files.mutations';

export function useFileDownload(access: Access, fileId: string) {
  const { mutate, error, isPending, reset } = useMutation(fileMutations.download(access));
  const active = useRef<AbortController | null>(null);
  const cancel = () => active.current?.abort();
  useUnmount(cancel);

  const start = useCallback(() => {
    if (active.current || !access.isCurrent() || !access.can('files.download')) return;
    const controller = new AbortController();
    active.current = controller;
    mutate(
      { fileId, signal: controller.signal },
      {
        onSettled: (_, failure) => {
          active.current = null;
          // Release the signed URL as soon as the browser takes over.
          if (!failure) reset();
        },
      },
    );
  }, [access, fileId, mutate, reset]);

  const cancelled = isApiError(error) && error.kind === 'aborted';
  return {
    start,
    cancel,
    cancelled,
    error: cancelled ? null : error,
    isPending,
  };
}
