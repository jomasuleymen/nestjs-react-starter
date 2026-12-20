import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';

import { fileMutations } from '../../api/files.mutations';

interface RemoveFileDialogProps {
  fileId: string;
  name: string;
  onDismiss: () => void;
  onRemoved: () => void;
}

export function RemoveFileDialog({ fileId, name, onDismiss, onRemoved }: RemoveFileDialogProps) {
  const remove = useMutation(fileMutations.delete);
  return (
    <ConfirmDialog
      title="Удалить файл?"
      confirmLabel="Удалить"
      destructive
      busy={remove.isPending}
      error={remove.error?.message}
      onDismiss={onDismiss}
      onConfirm={() =>
        remove.mutate(
          { fileId },
          {
            onSuccess: () => {
              toast.success('Файл удалён');
              onRemoved();
            },
          },
        )
      }
    >
      Файл «{name}» будет удалён с сервера.
    </ConfirmDialog>
  );
}
