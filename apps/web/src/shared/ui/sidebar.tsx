import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from './button';

interface SidebarProps {
  title: string;
  children: ReactNode;
}

export function Sidebar({ title, children }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const toggleLabel = collapsed ? 'Развернуть меню' : 'Свернуть меню';

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 48rem)');
    const closeDrawer = () => drawer.current?.close();
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, []);

  return (
    <>
      <aside
        data-slot="sidebar"
        data-collapsible={collapsed ? 'icon' : undefined}
        className="group hidden w-60 shrink-0 border-r bg-muted p-3 motion-safe:transition-[width] data-[collapsible=icon]:w-[4.5rem] md:block"
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="pl-3 font-semibold group-data-[collapsible=icon]:hidden">{title}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-expanded={!collapsed}
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        {children}
      </aside>
      <Button
        variant="ghost"
        size="icon"
        className="m-2 md:hidden"
        aria-label="Открыть меню"
        aria-haspopup="dialog"
        onClick={() => drawer.current?.showModal()}
      >
        <Menu />
      </Button>
      <dialog
        ref={drawer}
        aria-label={title}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[90vw] bg-background p-3 text-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="pl-3 font-semibold">{title}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Закрыть меню"
            onClick={() => drawer.current?.close()}
          >
            <X />
          </Button>
        </div>
        {children}
      </dialog>
    </>
  );
}
