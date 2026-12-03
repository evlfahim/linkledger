import { describe, it, expect, afterEach } from 'vitest';
import type { Server } from 'node:http';
import { createServer } from '../src/server.js';

describe('web server', () => {
  let server: Server | undefined;
  afterEach(async () => { if (server) await new Promise<void>((r) => server!.close(() => r())); server = undefined; });

  it('serves HTML and JSON report', async () => {
    server = createServer('fixtures/vault');
    await new Promise<void>((r) => server!.listen(0, r));
    const port = (server.address() as { port: number }).port;
    const html = await fetch(`http://127.0.0.1:${port}/`);
    expect(html.status).toBe(200);
    expect(await html.text()).toContain('LinkLedger');
    const api = await fetch(`http://127.0.0.1:${port}/api/report`);
    expect(api.status).toBe(200);
    const report = await api.json();
    expect(report.summary.files).toBeGreaterThan(0);
    expect(report.summary.totalLinks).toBeGreaterThan(0);
  });
});
