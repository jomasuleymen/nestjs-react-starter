import { Dialog } from '@shared/ui/dialog';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

export function LinkDialog({ link, onDismiss }: { link: string; onDismiss: () => void }) {
  return (
    <Dialog title="Одноразовая ссылка" onDismiss={onDismiss}>
      <p className="mb-4 text-sm text-muted-foreground">
        Скопируйте ссылку и передайте сотруднику по защищённому каналу. После закрытия ссылка больше
        не появится.
      </p>
      <Input
        aria-label="Одноразовая ссылка"
        readOnly
        value={link}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => event.currentTarget.select()}
      />
      <Button className="mt-4" onClick={onDismiss}>
        Готово
      </Button>
    </Dialog>
  );
}
