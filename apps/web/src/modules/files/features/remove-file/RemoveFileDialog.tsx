import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';

import type { Access } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';

import { fileMutations } from '../../api/files.mutations';

interface RemoveFileDialogProps {
  access: Access;
  fileId: string;
  name: string;
  onDismiss: () => void;
  onRemoved: () => void;
}

export function RemoveFileDialog({
  access,
  fileId,
  name,
  onDismiss,
  onRemoved,
}: RemoveFileDialogProps) {
  const remove = useMutation({
    ...fileMutations.delete(access),
    onSuccess: () => {
      if (!access.isCurrent()) return;
      // Invalidation can unmount the row before a per-call callback runs.
      onRemoved();
      toast.success('Файл удалён');
    },
  });
  return (
    <ConfirmDialog
      title="Удалить файл?"
      confirmLabel="Удалить"
      destructive
      busy={remove.isPending}
      error={remove.error?.message}
      onDismiss={onDismiss}
      onConfirm={() => remove.mutate({ fileId })}
    >
      Файл «{name}» будет удалён с сервера.
    </ConfirmDialog>
  );
}
