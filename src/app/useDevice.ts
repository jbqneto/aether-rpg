import { useEffect, useState } from 'react';

const MOBILE_QUERY = '(pointer: coarse)';
const PORTRAIT_QUERY = '(orientation: portrait)';

/** Select the control profile once per session; rotation must not switch
 * a touch device to desktop controls. Hybrid hardware can gain a manual
 * override in the MVP. */
export function useDevice() {
  const [mobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [portrait, setPortrait] = useState(() => window.matchMedia(PORTRAIT_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(PORTRAIT_QUERY);
    const update = () => setPortrait(query.matches);
    query.addEventListener('change', update);
    update();
    return () => query.removeEventListener('change', update);
  }, []);
  return { mobile, portrait };
}
