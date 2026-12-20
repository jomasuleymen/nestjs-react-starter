import { Moon, Sun } from 'lucide-react';

import { IconButton } from '@shared/ui/icon-button';

import { useColorScheme } from './useColorScheme';

export const ColorSchemeSwitch = () => {
  const [colorScheme, setColorScheme] = useColorScheme();
  const isDark = colorScheme === 'dark';
  const label = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';

  return (
    <IconButton
      variant="ghost"
      label={label}
      className="rounded-full"
      onClick={() => setColorScheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun /> : <Moon />}
    </IconButton>
  );
};
