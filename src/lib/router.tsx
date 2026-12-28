/**
 * Minimal hash router.
 *
 * Hash URLs keep the beta deployable as static files anywhere (including a
 * single-file preview). Routes are plain strings like "/maps/en-gedi".
 * Swap for React Router later if nested layouts or loaders are needed.
 */
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const read = () => {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/' + raw;
};

/** The current route, e.g. "/profile/sign-in". */
export const currentPath = read;

export function useRoute() {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const on = () => setPath(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const segments = path.split('/').filter(Boolean);
  return { path, segments };
}

export function navigate(to: string) {
  if (read() === to) return;
  window.location.hash = to;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

export function Link({ to, onClick, ...rest }: LinkProps) {
  return (
    <a
      href={'#' + to}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    />
  );
}
