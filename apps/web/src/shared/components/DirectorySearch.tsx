import { Search } from 'lucide-react';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Input } from '@shared/ui/input';

interface DirectorySearchProps {
  resetRef: Ref<() => void>;
  label: string;
  placeholder: string;
  value: string;
  maxLength: number;
  onSearch: (query: string) => void;
}

export function DirectorySearch({
  resetRef,
  label,
  placeholder,
  value,
  maxLength,
  onSearch,
}: DirectorySearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value);
  useImperativeHandle(
    resetRef,
    () => () => {
      setDraft('');
      inputRef.current?.focus();
    },
    [],
  );
  useEffect(() => {
    setDraft(value);
  }, [value]);
  useEffect(() => {
    const q = draft.trim();
    if (q === value) return;
    const timer = window.setTimeout(() => onSearch(q), 300);
    return () => clearTimeout(timer);
  }, [draft, value, onSearch]);

  return (
    <div className="relative min-w-0 flex-1 basis-36 @3xl/list:basis-64 @3xl/list:max-w-96">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        className="pl-9 text-ellipsis placeholder:text-sm @3xl/list:h-10"
        placeholder={placeholder}
        maxLength={maxLength}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing && draft.trim() !== value)
            onSearch(draft.trim());
        }}
      />
    </div>
  );
}
