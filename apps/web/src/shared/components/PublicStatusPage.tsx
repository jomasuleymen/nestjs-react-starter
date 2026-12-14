import { Link } from '@tanstack/react-router';

import { Button } from '@shared/ui/button';

interface PublicStatusPageProps {
  status?: '403' | '404';
  subTitle: string;
  title: string;
  retry?: () => void;
}

export function PublicStatusPage({ status, subTitle, title, retry }: PublicStatusPageProps) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
      {status && <span className="text-lg font-semibold text-primary">{status}</span>}
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mb-2 max-w-sm text-muted-foreground">{subTitle}</p>
      {retry ? (
        <Button onClick={retry}>Повторить</Button>
      ) : (
        <Link className="font-medium text-primary underline underline-offset-4" to="/">
          На главную
        </Link>
      )}
    </main>
  );
}

export function NotFoundPage() {
  return (
    <PublicStatusPage
      status="404"
      title="Страница не найдена"
      subTitle="Проверьте адрес или вернитесь на главную."
    />
  );
}
