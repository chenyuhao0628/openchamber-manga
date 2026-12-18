import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  requestedGuestCapabilities,
  resolvePageEntry,
  resolvePageMobile,
} from '@openchamber/sdk';
import { parseManifestJson } from '@openchamber/sdk/schemas';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

test('package.json manifest and built artifacts pass @openchamber/sdk@2.10.0 guest checks', async () => {
  const pkgRaw = await readFile(path.join(root, 'package.json'), 'utf8');
  const parsed = parseManifestJson(pkgRaw, { hostVersion: '2.10.0' });
  assert.equal(parsed.ok, true, parsed.ok ? '' : `${parsed.code}: ${parsed.message}`);
  if (!parsed.ok) return;

  const { contributes } = parsed.manifest;
  assert.equal(contributes.panel.id, 'manga-reader');
  assert.equal(contributes.panel.mobile, true);
  assert.equal(resolvePageMobile(contributes), true);
  assert.equal(resolvePageEntry(contributes), 'panel/index.html');

  // Minimal permission surface: only local service capability
  assert.deepEqual(requestedGuestCapabilities(contributes), ['service']);

  // Icon SVG exists on disk
  assert.equal(await exists(path.join(root, contributes.panel.icon)), true);

  // Panel HTML & built scripts exist
  const htmlPath = path.join(root, contributes.panel.entry!);
  assert.equal(await exists(htmlPath), true);
  const html = await readFile(htmlPath, 'utf8');
  const scriptSources = [...html.matchAll(/<script[^>]*\ssrc=["']([^"']+)["']/g)].map((m) => m[1]);
  assert.ok(scriptSources.length > 0);
  for (const src of scriptSources) {
    assert.equal(src.endsWith('.ts'), false);
    assert.equal(await exists(path.join(path.dirname(htmlPath), src)), true);
  }

  // Service entry & bundled WASM exist and service is self-contained
  assert.ok(contributes.service);
  const servicePath = path.join(root, contributes.service.entry);
  assert.equal(await exists(servicePath), true);
  const serviceCode = await readFile(servicePath, 'utf8');
  assert.equal(/from\s+["']@openchamber\/sdk/.test(serviceCode), false);
  assert.equal(serviceCode.includes('OPENCHAMBER_SERVICE_PORT'), true);
  assert.equal(await exists(path.join(root, 'service/unrar.wasm')), true);
});
