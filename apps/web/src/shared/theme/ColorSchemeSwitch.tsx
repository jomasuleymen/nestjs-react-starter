import { Moon, Sun } from 'lucide-react';

import { Button } from '@shared/ui/button';

import { useColorScheme } from './useColorScheme';

export const ColorSchemeSwitch = () => {
  const [colorScheme, setColorScheme] = useColorScheme();
  const isDark = colorScheme === 'dark';
  const label = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      className="rounded-full"
      onClick={() => setColorScheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  );
};
