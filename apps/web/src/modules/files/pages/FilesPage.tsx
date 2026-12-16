import { PageLayout } from '@shared/components/PageLayout';

import { FileUploadList } from '../features/upload/FileUploadList';
import { fileSizeLimitLabel } from '../model/files.constants';

export function FilesPage() {
  return (
    <PageLayout
      title="Файлы"
      description={`PDF, Word, Excel, JPEG, PNG и WebP до ${fileSizeLimitLabel}. Файлы сохраняются на сервере. При уходе со страницы список очищается, а незавершённые загрузки отменяются.`}
    >
      <FileUploadList />
    </PageLayout>
  );
}
