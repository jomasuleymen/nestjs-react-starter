import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isApiError } from '@api/http';

import { fileMutations } from '../../api/files.mutations';

export function useFileDownload(fileId: string) {
  const { mutate, error, isPending, reset } = useMutation(fileMutations.download);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  function start() {
    if (active.current) return;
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
  }

  const cancelled = isApiError(error) && error.kind === 'aborted';
  return {
    start,
    cancel: () => active.current?.abort(),
    cancelled,
    error: cancelled ? null : error,
    isPending,
  };
}
