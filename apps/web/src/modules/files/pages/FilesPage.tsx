import { PageLayout } from '@shared/components/PageLayout';

import { fileSizeLimitLabel } from '../model/filePolicy';
import { FileUploadList } from './FileUploadList';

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
