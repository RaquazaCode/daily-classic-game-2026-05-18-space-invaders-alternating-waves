import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const root = process.cwd();
const outDir = path.join(root, 'artifacts', 'playwright');

mkdirSync(outDir, { recursive: true });

const server = spawn('pnpm', ['dev', '--host', '127.0.0.1', '--port', '4173'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const logs = [];
let ready = false;

function collect(chunk) {
  const text = chunk.toString();
  logs.push(text);
  if (text.includes('http://127.0.0.1:4173')) {
    ready = true;
  }
}

server.stdout.on('data', collect);
server.stderr.on('data', collect);

async function waitReady() {
  const startedAt = Date.now();
  while (!ready) {
    if (Date.now() - startedAt > 30000) {
      throw new Error('dev server did not become ready in time');
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

(async () => {
  let browser;
  try {
    await waitReady();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
    await page.goto('http://127.0.0.1:4173/?manual_clock=1', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.advanceTime === 'function');
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');

    await page.screenshot({ path: path.join(outDir, 'shot-0-scaffold.png'), fullPage: true });
    const state = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
    writeFileSync(path.join(outDir, 'render_game_to_text.txt'), `${JSON.stringify(state, null, 2)}\n`, 'utf8');
    writeFileSync(
      path.join(outDir, 'action_payload.json'),
      `${JSON.stringify([{ buttons: ['left_mouse_button'], mouse_x: 168, mouse_y: 212, frames: 1 }], null, 2)}\n`,
      'utf8'
    );
    writeFileSync(path.join(outDir, 'dev-server.log'), logs.join(''), 'utf8');
    await browser.close();
    server.kill('SIGTERM');
    console.log('playwright capture complete');
  } catch (error) {
    writeFileSync(path.join(outDir, 'dev-server.log'), logs.join(''), 'utf8');
    if (browser) {
      await browser.close();
    }
    server.kill('SIGTERM');
    console.error(error);
    process.exit(1);
  }
})();

