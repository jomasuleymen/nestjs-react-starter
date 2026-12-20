import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { userDefaults, userSearch } from '@modules/users';
import { guardPage } from '../../-access';

export const Route = createFileRoute('/_protected/admin/users')({
  beforeLoad: guardPage('/admin/users'),
  validateSearch: userSearch,
  search: { middlewares: [stripSearchParams(userDefaults)] },
});
