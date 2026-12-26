import { useEffect } from 'react';
import { university } from '@ums/shared';

/** Names the browser tab, so that open tabs and the history are easy to tell apart. */
export function usePageTitle(title: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} | ${university.shortName} ${university.systemShortName}`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
