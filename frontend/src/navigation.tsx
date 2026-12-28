import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
const Navigation = createContext({ path: '/', go: (_path: string) => {} });

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(window.location.pathname.replace(/\/$/, '') || '/');
  useEffect(() => {
    const pop = () => setPath(window.location.pathname.replace(/\/$/, '') || '/');
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  const go = (next: string) => {
    if (next !== path) {
      window.history.pushState(null, '', next);
      setPath(next);
      window.scrollTo(0, 0);
    }
  };
  return <Navigation.Provider value={{ path, go }}>{children}</Navigation.Provider>;
}
export const useNavigation = () => useContext(Navigation);
export function Link({
  to,
  children,
  className,
  current,
}: {
  to: string;
  children: ReactNode;
  className?: string;
  current?: boolean;
}) {
  const { path, go } = useNavigation();
  return (
    <a
      href={to}
      className={className}
      aria-current={(current ?? path === to) ? 'page' : undefined}
      onClick={(e) => {
        if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
