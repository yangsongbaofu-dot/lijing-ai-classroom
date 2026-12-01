import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const evidence = join(root, 'evidence');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:8093/';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sceneIds = ['opening', 'tool-map', 'prompt-compare', 'prompt-structure', 'agent-flow', 'summary'];
const errors = [];

function watch(page, label) {
  page.on('pageerror', error => errors.push({ label, message: error.message }));
  page.on('console', message => {
    if (message.type() === 'error') errors.push({ label, message: message.text() });
  });
}

async function show(page, id) {
  const response = await page.goto(new URL('#' + id, base).href, { waitUntil: 'load' });
  if (response && !response.ok()) throw new Error('HTTP ' + response.status());
  await page.locator('[data-slide="' + id + '"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function view(page, caption, selector, delay = 0) {
  if (selector) await page.locator(selector).click();
  if (delay) await wait(delay);
  return caption;
}

async function record(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  watch(page, width + ' capture');
  const isVideo = width === 1920;
  const session = isVideo ? await context.newCDPSession(page) : null;
  const temporary = isVideo ? await mkdtemp(join(tmpdir(), 'lijing-capture-')) : null;
  const samples = [];
  const frames = [];
  const writes = [];
  let last;
  let frameCount = 0;
  let accepting = true;

  if (session) {
    session.on('Page.screencastFrame', (event) => {
      // Ack before writing so image encoding and disk writes do not block Chrome.
      void session.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
      if (!accepting) return;
      const timestamp = event.metadata.timestamp;
      if (!Number.isFinite(timestamp) || (last !== undefined && timestamp <= last)) return;
      last = timestamp;
      const name = String(++frameCount).padStart(5, '0') + '.jpg';
      frames.push({ name, timestamp });
      writes.push(writeFile(join(temporary, name), Buffer.from(event.data, 'base64')));
    });
  }

  try {
    const screenshot = async (id) => {
      const target = join(evidence, width + 'x' + height + '-' + id + '.png');
      await page.screenshot({ path: target, animations: 'allow' });
      return target;
    };
    const begin = Date.now();
    if (session) {
      await session.send('Page.startScreencast', {
        format: 'jpeg', quality: 90, maxWidth: width, maxHeight: height, everyNthFrame: 1,
      });
    }

    for (const id of sceneIds) {
      await show(page, id);
      samples.push({ scene: id, seconds: Number(((Date.now() - begin) / 1000).toFixed(2)) });
      if (id === 'opening') {
        if (isVideo) await page.locator('#opening-replay').waitFor({ timeout: 20000 });
        else await view(page, id, '#opening-skip');
      }
      if (id === 'tool-map') {
        await view(page, id, '#tool-orbit [data-tool="2"]', isVideo ? 950 : 0);
        await view(page, id, '#tool-orbit [data-tool="4"]', isVideo ? 950 : 0);
      }
      if (id === 'prompt-compare') {
        if (isVideo) {
          await view(page, id, '#prompt-play');
          await page.locator('#prompt-pro-result').waitFor({ timeout: 18000 });
        }
        const reveal = page.locator('#compare-reveal');
        if (await reveal.getAttribute('aria-expanded') !== 'true') await reveal.click();
      }
      if (id === 'prompt-structure') {
        await view(page, id, '#prompt-fields [data-field="1"]', isVideo ? 1500 : 100);
        await view(page, id, '#prompt-fields [data-field="4"]', isVideo ? 1500 : 100);
      }
      if (id === 'agent-flow') {
        if (isVideo) {
          await view(page, id, '#workflow-play', 4500);
          await view(page, id, '#workflow-play', 350);
        }
        await view(page, id, '#workflow-steps [data-step="4"]', isVideo ? 2100 : 300);
        await screenshot('agent-poster');
        await view(page, id, '#workflow-steps [data-step="6"]', isVideo ? 2200 : 300);
      }
      if (id === 'summary') await wait(isVideo ? 4700 : 100);
      await screenshot(id);
      if (isVideo) await wait(950);
    }

    if (!session) return;
    accepting = false;
    await session.send('Page.stopScreencast');
    await Promise.all(writes);
    if (frames.length < 90) throw new Error('Capture yielded too few browser frames');
    const relativeFrames = frames.flatMap((frame, i) => [
      'file ' + frame.name,
      'duration ' + ((frames[i + 1]?.timestamp ?? frame.timestamp + 1) - frame.timestamp).toFixed(6),
    ]);
    const concat = join(temporary, 'frames.ffconcat');
    await writeFile(concat, 'ffconcat version 1.0\n' + [...relativeFrames, 'file ' + frames.at(-1).name].join('\n') + '\n');
    const output = join(evidence, 'lijing-v2-core-scenes.mp4');
    const result = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concat,
      '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast',
      '-crf', '17', '-movflags', '+faststart', output,
    ], { windowsHide: true, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.error?.message || result.stderr || 'FFmpeg failed.');
    const video = {
      file: output,
      nativeFrames: frames.length,
      durationBeforeHold: Number((frames.at(-1).timestamp - frames[0].timestamp).toFixed(3)),
      resolution: [width, height],
      encodingFps: 30,
      scenes: samples,
    };
    await writeFile(join(evidence, 'capture-manifest.json'), JSON.stringify(video, null, 2) + '\n');
    return video;
  } finally {
    await context.close();
    if (temporary) await rm(temporary, { recursive: true, force: true });
  }
}

async function performance(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  watch(page, 'performance');
  const rows = [];
  try {
    for (const id of sceneIds) {
      await show(page, id);
      const starts = {
        'prompt-compare': '#prompt-play',
        'prompt-structure': '#prompt-fields [data-field="4"]',
        'agent-flow': '#workflow-play',
      };
      if (starts[id]) await page.locator(starts[id]).click();
      const statistics = await page.evaluate(() => new Promise((resolve) => {
        const times = [];
        function collect(now) {
          times.push(now);
          if (now - times[0] < 2500) return requestAnimationFrame(collect);
          const values = times.slice(1).map((time, i) => time - times[i]);
          const sorted = [...values].sort((a, b) => a - b);
          const total = values.reduce((sum, value) => sum + value, 0);
          resolve({
            samples: values.length,
            meanFps: Number((1000 * values.length / total).toFixed(1)),
            p95FrameMs: Number(sorted[Math.floor(sorted.length * .95)].toFixed(1)),
            framesOver25ms: values.filter(value => value > 25).length,
          });
        }
        requestAnimationFrame(collect);
      }));
      rows.push({ scene: id, ...statistics });
    }
    return rows;
  } finally {
    await page.close();
  }
}

async function browsers() {
  const results = [];
  for (const [name, type, channel] of [
    ['Chrome', chromium, 'chrome'],
    ['Edge', chromium, 'msedge'],
    ['Firefox', firefox, undefined],
    ['WebKit', webkit, undefined],
  ]) {
    const browser = await type.launch({ channel, headless: true });
    try {
      const version = browser.version();
      for (const [width, height] of [[1920, 1080], [1366, 768], [390, 844]]) {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        watch(page, name + ' ' + width);
        const checks = [];
        for (const id of sceneIds) {
          await show(page, id);
          const geometry = await page.evaluate(() => ({
            viewport: [innerWidth, innerHeight],
            horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
            stage: { width: document.getElementById('stage').clientWidth, height: document.getElementById('stage').clientHeight },
            articleHeight: document.querySelector('.slide').scrollHeight,
          }));
          if (geometry.horizontalOverflow > 1) throw new Error(name + ' horizontal overflow ' + width + ' ' + id);
          if (width >= 1300 && Math.abs(geometry.stage.width / geometry.stage.height - 16 / 9) > .025) {
            throw new Error(name + ' ratio off at ' + width + ' ' + id + ' ' + JSON.stringify(geometry));
          }
          checks.push({ id, ...geometry });
        }
        results.push({ name, version, width, height, checks });
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}

await mkdir(evidence, { recursive: true });
const args = process.argv.slice(2);
const shouldRecord = !args.length || args.includes('record');
const shouldPerform = !args.length || args.includes('performance');
const shouldCheck = !args.length || args.includes('browsers');
const result = { base, errors };
if (shouldRecord || shouldPerform) {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    if (shouldRecord) {
      result.video = await record(browser, 1920, 1080);
      await record(browser, 1366, 768);
    }
    if (shouldPerform) result.frameCadence = await performance(browser);
  } finally {
    await browser.close();
  }
}
if (shouldCheck) result.browserChecks = await browsers();
const filename = shouldRecord ? 'browser-capture.json' : shouldPerform ? 'performance.json' : 'browser-matrix.json';
await writeFile(join(evidence, filename), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
if (errors.length) process.exitCode = 1;
