import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
export const worker = setupWorker(...handlers);
export async function startMockApi() {
  if (import.meta.env.DEV || import.meta.env.VITE_USE_MOCK_API === 'true') {
    await worker.start({ onUnhandledRequest: 'bypass' });
  }
}
