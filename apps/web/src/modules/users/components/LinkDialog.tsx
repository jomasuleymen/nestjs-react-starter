import { useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { Dialog } from '@shared/ui/dialog';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

export function LinkDialog({ link, onDismiss }: { link: string; onDismiss: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setFeedback('Ссылка скопирована.');
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback('Скопируйте выделенную ссылку вручную.');
    }
  }
  return (
    <Dialog initialFocus={input} title="Одноразовая ссылка" onDismiss={onDismiss}>
      <p className="mb-4 text-sm text-muted-foreground">
        Скопируйте ссылку и передайте сотруднику по защищённому каналу. После закрытия ссылка больше
        не появится.
      </p>
      <Input
        aria-label="Одноразовая ссылка"
        ref={input}
        readOnly
        value={link}
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => event.currentTarget.select()}
      />
      <p role="status" className="mt-2 min-h-5 text-sm text-muted-foreground">
        {feedback}
      </p>
      <div className="mt-4 flex flex-wrap gap-2 max-sm:flex-col">
        <Button onClick={() => void copy()}>
          <Copy />
          Скопировать
        </Button>
        <Button variant="outline" onClick={onDismiss}>
          Готово
        </Button>
      </div>
    </Dialog>
  );
}
