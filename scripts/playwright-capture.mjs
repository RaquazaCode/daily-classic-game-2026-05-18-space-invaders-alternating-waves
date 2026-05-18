import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const root = process.cwd();
const outDir = path.join(root, 'artifacts', 'playwright');
const gifDir = path.join(root, 'assets', 'gifs');

mkdirSync(outDir, { recursive: true });
mkdirSync(gifDir, { recursive: true });

const server = spawn('pnpm', ['dev', '--host', '127.0.0.1', '--port', '4173'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let ready = false;
const logs = [];

function collect(chunk) {
  const text = chunk.toString();
  logs.push(text);
  if (text.includes('http://127.0.0.1:4173')) {
    ready = true;
  }
}

server.stdout.on('data', collect);
server.stderr.on('data', collect);

async function waitReady(timeoutMs = 30000) {
  const startedAt = Date.now();
  while (!ready) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('dev server did not become ready in time');
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

function writeJson(fileName, payload) {
  writeFileSync(path.join(outDir, fileName), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function getState(page) {
  return JSON.parse(await page.evaluate(() => window.render_game_to_text()));
}

async function advanceUntil(page, predicate, { stepMs = 100, maxSteps = 420 } = {}) {
  for (let index = 0; index < maxSteps; index += 1) {
    const state = await getState(page);
    if (predicate(state)) {
      return state;
    }
    await page.evaluate((ms) => {
      window.advanceTime(ms);
    }, stepMs);
  }

  throw new Error('advanceUntil predicate was not met');
}

function createGif(framesDir, outputFile) {
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-framerate',
      '8',
      '-i',
      path.join(framesDir, 'frame-%02d.png'),
      '-vf',
      'scale=960:-1:flags=lanczos',
      outputFile,
    ],
    { encoding: 'utf8' }
  );

  if (result.status !== 0) {
    throw new Error(`ffmpeg failed for ${outputFile}: ${result.stderr || result.stdout}`);
  }
}

async function captureFrames(page, clipName, frameCount, advanceMs) {
  const framesDir = path.join(outDir, `frames-${clipName}`);
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });

  for (let index = 0; index < frameCount; index += 1) {
    await page.evaluate((ms) => {
      window.advanceTime(ms);
    }, advanceMs);
    await page.screenshot({
      path: path.join(framesDir, `frame-${String(index).padStart(2, '0')}.png`),
      fullPage: true,
    });
  }

  return framesDir;
}

(async () => {
  let browser;
  try {
    await waitReady();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1500, height: 1260 } });
    await page.goto('http://127.0.0.1:4173/?scripted_demo=1&manual_clock=1', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.advanceTime === 'function');
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');

    const startButton = page.getByRole('button', { name: 'Start' });
    await startButton.click();
    const startState = await getState(page);
    await page.screenshot({ path: path.join(outDir, 'shot-0-wave-launch.png'), fullPage: true });
    writeJson('state-0-wave-launch.json', startState);

    const launchFrames = await captureFrames(page, 'wave-launch', 9, 120);

    const sweepState = await advanceUntil(
      page,
      (state) => state.waveClears >= 1 && state.waveNumber >= 2,
      { stepMs: 100, maxSteps: 560 }
    );
    await page.screenshot({ path: path.join(outDir, 'shot-1-sweep-arc.png'), fullPage: true });
    writeJson('state-1-sweep-arc.json', sweepState);
    const sweepFrames = await captureFrames(page, 'sweep-shield-stand', 10, 110);

    const sweepPage = await browser.newPage({ viewport: { width: 1500, height: 1260 } });
    await sweepPage.goto('http://127.0.0.1:4173/?scripted_demo=1&manual_clock=1&start_wave=2', {
      waitUntil: 'networkidle',
    });
    await sweepPage.waitForFunction(() => typeof window.advanceTime === 'function');
    await sweepPage.waitForFunction(() => typeof window.render_game_to_text === 'function');
    await sweepPage.getByRole('button', { name: 'Start' }).click();
    await sweepPage.evaluate(() => {
      window.advanceTime(1600);
    });
    const showcaseSweep = await getState(sweepPage);
    await sweepPage.screenshot({ path: path.join(outDir, 'shot-2-sweep-showcase.png'), fullPage: true });
    writeJson('state-2-sweep-showcase.json', showcaseSweep);
    await sweepPage.close();

    const divePage = await browser.newPage({ viewport: { width: 1500, height: 1260 } });
    await divePage.goto('http://127.0.0.1:4173/?scripted_demo=1&manual_clock=1&start_wave=3', {
      waitUntil: 'networkidle',
    });
    await divePage.waitForFunction(() => typeof window.advanceTime === 'function');
    await divePage.waitForFunction(() => typeof window.render_game_to_text === 'function');
    await divePage.getByRole('button', { name: 'Start' }).click();
    await divePage.evaluate(() => {
      window.advanceTime(2200);
    });
    const diveState = await getState(divePage);
    await divePage.screenshot({ path: path.join(outDir, 'shot-3-dive-pressure.png'), fullPage: true });
    writeJson('state-3-dive-pressure.json', diveState);

    const pauseBefore = await getState(page);
    await page.keyboard.press('KeyP');
    const pausedSnapshot = await getState(page);
    await page.evaluate(() => {
      window.advanceTime(1200);
    });
    const pausedAfter = await getState(page);
    await page.screenshot({ path: path.join(outDir, 'shot-3-paused.png'), fullPage: true });
    writeJson('state-4-paused.json', { pauseBefore, pausedSnapshot, pausedAfter });
    await page.keyboard.press('KeyP');

    const diveFrames = await captureFrames(divePage, 'dive-wave-finish', 10, 110);

    await divePage.keyboard.press('KeyR');
    const resetState = await getState(divePage);
    await divePage.screenshot({ path: path.join(outDir, 'shot-5-reset-title.png'), fullPage: true });
    writeJson('state-5-reset-title.json', resetState);

    createGif(launchFrames, path.join(gifDir, 'clip-01-wave-launch.gif'));
    createGif(sweepFrames, path.join(gifDir, 'clip-02-sweep-shield-stand.gif'));
    createGif(diveFrames, path.join(gifDir, 'clip-03-dive-wave-finish.gif'));

    [launchFrames, sweepFrames, diveFrames].forEach((directory) => {
      rmSync(directory, { recursive: true, force: true });
    });

    const payload = [
      { buttons: ['left_mouse_button'], mouse_x: 202, mouse_y: 335, frames: 1 },
      { buttons: [], mouse_x: 202, mouse_y: 335, frames: 18 },
      { buttons: ['space'], mouse_x: 202, mouse_y: 335, frames: 3 },
    ];
    writeFileSync(path.join(outDir, 'action_payload.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    writeFileSync(path.join(root, 'docs', 'plans', 'playwright-actions.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    writeFileSync(path.join(outDir, 'render_game_to_text.txt'), `${JSON.stringify(diveState, null, 2)}\n`, 'utf8');
    writeFileSync(path.join(outDir, 'dev-server.log'), logs.join(''), 'utf8');

    await divePage.close();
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
