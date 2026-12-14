import { createFileRoute } from '@tanstack/react-router';

import { NotFoundPage } from '@shared/components/PublicStatusPage';

export const Route = createFileRoute('/(system)/not-found')({
  component: NotFoundPage,
});
