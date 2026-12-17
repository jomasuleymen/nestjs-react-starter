import { createFileRoute } from '@tanstack/react-router';

import { FilesPage } from '@modules/files/pages/FilesPage';

import { guardPage } from './-access';

export const Route = createFileRoute('/_protected/files')({
  beforeLoad: guardPage('/files'),
  component: FilesPage,
});
