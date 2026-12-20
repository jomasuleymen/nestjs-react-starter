import { homePage } from '@modules/auth';
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_protected/')({
  beforeLoad: ({ context }) => {
    throw redirect({ to: homePage(context.access), replace: true });
  },
});
