import { useLocalStorage } from 'usehooks-ts';
import { z } from 'zod/mini';

const colorScheme = z.enum(['light', 'dark']);
const storedTheme = z.object({ state: z.object({ colorScheme }) });

const getPreferredColorScheme = () =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export function useColorScheme() {
  return useLocalStorage<z.infer<typeof colorScheme>>(
    'starter-color-scheme',
    getPreferredColorScheme,
    {
      // Preserve preferences written by Zustand persist.
      serializer: (colorScheme) => JSON.stringify({ state: { colorScheme }, version: 0 }),
      deserializer: (raw) => storedTheme.parse(JSON.parse(raw)).state.colorScheme,
    },
  );
}
