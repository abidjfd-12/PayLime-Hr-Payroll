export function requestId() { return crypto.randomUUID(); }
export async function simulateLatency() {
  const min = Number(import.meta.env.VITE_MOCK_LATENCY_MIN ?? 150);
  const max = Number(import.meta.env.VITE_MOCK_LATENCY_MAX ?? 500);
  await new Promise(resolve => setTimeout(resolve, min + Math.random() * Math.max(0, max - min)));
}
const attempts = new Map<string, { count: number; resetAt: number }>();
export function checkLoginRateLimit(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now(); const current = attempts.get(key);
  if (!current || current.resetAt <= now) { attempts.set(key, { count: 1, resetAt: now + windowMs }); return true; }
  current.count += 1; return current.count <= limit;
}

export function injectFailure(){if(import.meta.env.VITE_MOCK_FAILURES==='true'&&Math.random()<0.08)throw Object.assign(Error('Simulated backend outage'),{status:503,code:'SERVICE_UNAVAILABLE'});if(import.meta.env.VITE_MOCK_OFFLINE==='true')throw Object.assign(Error('Demo API is offline'),{status:503,code:'OFFLINE'});}
