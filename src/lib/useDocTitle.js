import { useEffect } from 'react';
import { getHostMeta } from '../host.js';

// Title for a page whose name depends on its data (a game or a player). Runs
// just after App's own title update so it always wins.
export const useDocTitle = (title) => {
  useEffect(() => {
    if (!title) return undefined;
    const t = setTimeout(() => { document.title = `${title} | ${getHostMeta().brand}`; }, 0);
    return () => clearTimeout(t);
  }, [title]);
};
