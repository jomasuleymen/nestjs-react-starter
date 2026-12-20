import { useEffect, type ReactNode } from 'react';
import { useBoolean, useMediaQuery, useToggle } from 'usehooks-ts';
import { cn } from '@shared/lib/css.utils';
import { Dialog } from './dialog';
import { SidebarContext } from './sidebar.context';

export function Sidebar({
  navigation,
  children,
}: {
  navigation: (compact: boolean, close: () => void) => ReactNode;
  children: ReactNode;
}) {
  const desktop = useMediaQuery('(min-width: 64rem)');
  const [collapsed, toggleCollapsed] = useToggle();
  const { value: open, setFalse: close, toggle: toggleDrawer } = useBoolean();

  useEffect(() => {
    if (desktop) close();
  }, [desktop, close]);

  const toggle = desktop ? toggleCollapsed : toggleDrawer;
  return (
    <SidebarContext value={{ collapsed, open, toggle }}>
      <aside
        data-slot="sidebar"
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r bg-sidebar px-3 lg:flex',
          collapsed ? 'w-20' : 'w-62',
        )}
      >
        {navigation(collapsed, close)}
      </aside>
      {open && (
        <Dialog drawer title="Меню" onDismiss={close} className="flex flex-col bg-sidebar">
          {navigation(false, close)}
        </Dialog>
      )}
      {children}
    </SidebarContext>
  );
}
