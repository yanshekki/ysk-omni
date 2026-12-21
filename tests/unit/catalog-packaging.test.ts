import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const requireFromHere = createRequire(import.meta.url);

type PackFile = { path?: string } | string;

function packFilePath(file: PackFile): string {
  return typeof file === 'string' ? file : String(file.path || '');
}

describe('packaged curated catalog', () => {
  it('does not publish src/, so catalog JSON must ship inside dist/', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      files?: string[];
    };
    expect(pkg.files).toContain('dist');
    expect(pkg.files || []).not.toContain('src');
  });

  it('ships curated.json next to compiled catalog and loads without a src tree', () => {
    const distJs = path.join(root, 'dist/catalog/curated.js');
    const distJson = path.join(root, 'dist/catalog/curated.json');
    expect(fs.existsSync(distJs), 'dist/catalog/curated.js missing (run npm run build)').toBe(
      true,
    );
    expect(
      fs.existsSync(distJson),
      'dist/catalog/curated.json missing from build; published installs have no src/',
    ).toBe(true);

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ysk-omni-catalog-pack-'));
    try {
      const destDir = path.join(tmp, 'catalog');
      fs.mkdirSync(destDir);
      fs.copyFileSync(distJs, path.join(destDir, 'curated.js'));
      fs.copyFileSync(distJson, path.join(destDir, 'curated.json'));
      expect(fs.existsSync(path.join(tmp, 'src'))).toBe(false);

      const { loadCuratedPacks } = requireFromHere(path.join(destDir, 'curated.js')) as {
        loadCuratedPacks: () => Array<{ id: string }>;
      };
      const packs = loadCuratedPacks();
      expect(packs.length).toBeGreaterThan(0);
      expect(packs.some((p) => p.id.includes('Qwen'))).toBe(true);

      const srcFile = JSON.parse(
        fs.readFileSync(path.join(root, 'src/catalog/curated.json'), 'utf8'),
      ) as { packs: unknown[] };
      expect(packs.length).toBe(srcFile.packs.length);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('npm pack includes dist/catalog/curated.json', () => {
    const distJson = path.join(root, 'dist/catalog/curated.json');
    expect(
      fs.existsSync(distJson),
      'dist/catalog/curated.json missing from build; published installs have no src/',
    ).toBe(true);

    const raw = execFileSync(
      'npm',
      ['pack', '--dry-run', '--json', '--ignore-scripts'],
      { cwd: root, encoding: 'utf8' },
    );
    const parsed = JSON.parse(raw) as Array<{ files?: PackFile[] }> | { files?: PackFile[] };
    const files = (Array.isArray(parsed) ? parsed[0]?.files : parsed.files) || [];
    const paths = files.map(packFilePath);
    expect(paths).toContain('dist/catalog/curated.json');
    expect(paths.some((p) => p === 'src' || p.startsWith('src/'))).toBe(false);
  });
});
