import { createContext } from 'react';

export const SidebarContext = createContext<{
  collapsed: boolean;
  open: boolean;
  toggle: () => void;
} | null>(null);
