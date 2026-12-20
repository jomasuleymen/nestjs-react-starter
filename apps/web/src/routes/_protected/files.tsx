import { noop } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { fileQueries, fileSearch } from '@modules/files';
import { FilesPage } from '@modules/files/pages/FilesPage';

import { guardPage } from './-access';

export const Route = createFileRoute('/_protected/files')({
  beforeLoad: guardPage('/files'),
  validateSearch: fileSearch,
  search: { middlewares: [stripSearchParams(fileSearch.parse({}))] },
  loaderDeps: ({ search }) => fileSearch.parse(search),
  loader: ({ context, deps }) => {
    const { access, queryClient } = context;
    if (access.can('files.view')) {
      void queryClient.query(fileQueries.list(access, deps)).catch(noop);
    }
  },
  component: FilesRoute,
});

function FilesRoute() {
  const { access } = Route.useRouteContext();
  const search = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  return (
    <FilesPage
      key={access.key}
      access={access}
      search={search}
      onSearch={(next, replace) => void navigate({ search: next, replace, resetScroll: false })}
    />
  );
}
