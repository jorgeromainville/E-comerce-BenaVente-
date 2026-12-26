import { useEffect, useState } from 'react';
import { API_URL, getHealth } from '../lib/api';

type Status = 'loading' | 'online' | 'offline';

export function ApiStatus() {
  const [status, setStatus] = useState<Status>('loading');
  const [service, setService] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getHealth()
      .then((health) => {
        if (!active) return;
        setService(health.service);
        setStatus('online');
      })
      .catch(() => {
        if (!active) return;
        setStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  const label =
    status === 'loading'
      ? 'Comprobando conexión con la API…'
      : status === 'online'
        ? `API conectada (${service ?? 'benavente-api'})`
        : 'API sin conexión por ahora';

  const dot =
    status === 'online'
      ? 'bg-emerald-500'
      : status === 'offline'
        ? 'bg-amber-500'
        : 'bg-tinta/30 animate-pulse';

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-tinta/70">
      <span className={`inline-block size-2 rounded-full ${dot}`} aria-hidden="true" />
      <span role="status">{label}</span>
      <span className="hidden text-tinta/35 sm:inline">·</span>
      <span className="hidden font-mono text-xs text-tinta/45 sm:inline">{API_URL}</span>
    </div>
  );
}
