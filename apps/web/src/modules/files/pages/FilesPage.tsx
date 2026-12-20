import { PageLayout } from '@shared/components/PageLayout';
import { FileUploadList } from '../features/upload/FileUploadList';

export function FilesPage() {
  return (
    <PageLayout
      title="Файлы"
      description="При уходе со страницы очередь очистится. Незавершённые загрузки отменятся, готовые файлы останутся на сервере."
    >
      <FileUploadList />
    </PageLayout>
  );
}
