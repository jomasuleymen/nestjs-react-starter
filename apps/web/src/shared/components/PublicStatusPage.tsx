import { Link } from '@tanstack/react-router';
import { ArrowLeft, CircleAlert, LockKeyhole, MapPinOff, RefreshCw } from 'lucide-react';
import { Brand } from '@shared/components/Brand';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';
import { Button } from '@shared/ui/button';

interface PublicStatusPageProps {
  status?: '403' | '404';
  subTitle: string;
  title: string;
  retry?: () => void;
}
export function PublicStatusPage({ status, subTitle, title, retry }: PublicStatusPageProps) {
  const Icon = status === '403' ? LockKeyhole : status === '404' ? MapPinOff : CircleAlert;
  return (
    <main className="flex min-h-dvh flex-col px-5 py-5 sm:px-10">
      <div className="flex items-center justify-between">
        <Brand />
        <ColorSchemeSwitch />
      </div>
      <section className="m-auto grid max-w-lg justify-items-center gap-4 py-16 text-center">
        <div className="flex items-center gap-3 rounded-lg bg-accent px-4 py-3 font-semibold text-accent-foreground">
          <Icon className="size-5" />
          {status}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mb-3 text-muted-foreground">{subTitle}</p>
        {retry ? (
          <Button onClick={retry}>
            <RefreshCw />
            Повторить
          </Button>
        ) : (
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            to="/"
          >
            <ArrowLeft className="size-4" />
            На главную
          </Link>
        )}
      </section>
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
