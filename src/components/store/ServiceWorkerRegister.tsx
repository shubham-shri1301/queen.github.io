'use client';
import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let reloaded = false;
    const reloadOnce = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
    navigator.serviceWorker.register('/sw.js').then((registration) => registration.update()).catch(() => undefined);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', reloadOnce);
  }, []);
  return null;
}
