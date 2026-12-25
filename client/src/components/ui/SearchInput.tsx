import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from './Field';

/** Reports the text shortly after the user stops typing. */
export function SearchInput({ label, onSearch }: { label: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => onSearch(text.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <div className="w-full sm:max-w-xs">
      <Input
        icon={Search}
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  );
}
