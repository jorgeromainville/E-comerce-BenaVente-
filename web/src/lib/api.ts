export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

interface ApiEnvelope<T> {
  success: boolean;
  statusCode: number;
  timestamp: string;
  path: string;
  data: T;
}

export interface HealthPayload {
  status: string;
  service: string;
  uptime: number;
  timestamp: string;
}

export async function getHealth(): Promise<HealthPayload> {
  const response = await fetch(`${API_URL}/health`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`La API respondió ${response.status}`);
  }

  const payload = (await response.json()) as ApiEnvelope<HealthPayload>;
  return payload.data;
}
