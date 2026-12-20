import { createFileRoute } from '@tanstack/react-router';
import { forgetCredential } from '@modules/auth';
import { SetPasswordPage } from '@modules/auth/pages/SetPasswordPage';

export const Route = createFileRoute('/(auth)/activate')({
  component: () => <SetPasswordPage activate />,
  onLeave: forgetCredential,
});
