import 'fake-indexeddb/auto';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

const server=setupServer(...handlers);
beforeAll(()=>server.listen({onUnhandledRequest:'error'}));
afterEach(()=>server.resetHandlers());
afterAll(()=>server.close());

describe('Phase 2 MSW endpoint authorization',()=>{
  it('protects team attendance queries behind an active session',async()=>{
    const response=await fetch('http://localhost/api/v1/attendance/team?start=2026-12-01&end=2026-12-31');
    expect(response.status).toBe(401);
    const body=await response.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
  });
  it('protects shift and holiday configuration endpoints',async()=>{
    const shift=await fetch('http://localhost/api/v1/shifts');
    const holiday=await fetch('http://localhost/api/v1/holidays');
    expect(shift.status).toBe(401);
    expect(holiday.status).toBe(401);
  });
});
