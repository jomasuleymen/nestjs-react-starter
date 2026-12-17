import { useCallback, useState } from 'react';

// Each checksum reads a full file into memory.
const maxConcurrentUploads = 3;

export type UploadResult =
  | { status: 'done'; fileId: string }
  | { status: 'cancelled' }
  | { status: 'unconfirmed'; fileId: string; message: string }
  | { status: 'failed'; message: string };

export type UploadItem = { id: string; name: string } & (
  UploadResult | { status: 'pending'; file: File }
);

export function useFileUploadQueue() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const markSettled = useCallback((id: string, result: UploadResult) => {
    setItems((previous) =>
      previous.map((row) => (row.id === id ? { id, name: row.name, ...result } : row)),
    );
  }, []);
  const active = items.filter((item) => item.status === 'pending').slice(0, maxConcurrentUploads);
  function add(files: FileList | null) {
    const added = Array.from(files ?? [], (file) => ({
      id: crypto.randomUUID(),
      file,
      name: file.name,
      status: 'pending' as const,
    }));
    setItems((previous) => [...previous, ...added]);
  }
  function dismiss(id: string) {
    setItems((previous) => previous.filter((item) => item.id !== id));
  }
  return { items, active, add, dismiss, markSettled };
}
