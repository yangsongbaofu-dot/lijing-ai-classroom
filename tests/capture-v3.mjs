import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const evidence = join(root, 'evidence');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:8193/';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sceneIds = ['ai-universe','media-factory','prompt-lab','rag-brain','agent-command','digital-twin'];
const errors = [];

function watch(page, label) {
  page.on('pageerror', error => errors.push({ label, message: error.message }));
  page.on('console', message => {
    if (message.type() === 'error') errors.push({ label, message: message.text() });
  });
}

async function show(page, id) {
  const response = await page.goto(new URL('?capture=' + id + '#' + id, base).href, { waitUntil: 'load' });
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
      const lag = isVideo ? 880 : 70;
      if (id === 'ai-universe' || id === 'digital-twin') {
        await page.locator('#v3-world-view[data-renderer="webgl2"]').waitFor();
        await view(page,id,'[data-world-node="2"]',lag + 450);
        await view(page,id,'[data-world-node="4"]',lag + 550);
      }
      if (id === 'media-factory') {
        for (let i=1;i<5;i++) await view(page,id,'[data-factory-step="'+i+'"]',lag);
        if (isVideo) {
          await page.locator('#factory-monitor video').evaluate(async v=>{v.muted=true;await v.play();});
          await wait(3900);
        }
      }
      if (id === 'prompt-lab') {
        await view(page,id,'[data-lab-version="0"]',lag);
        await view(page,id,'[data-lab-version="2"]',lag);
        await view(page,id,'[data-lab-view="diff"]',lag);
        await view(page,id,'[data-lab-view="result"]',lag);
        await view(page,id,'[data-lab-verify="0"]',lag);
      }
      if (id === 'rag-brain') {
        for (let i=0;i<6;i++) await view(page,id,'#rag-next',lag);
        await view(page,id,'#rag-answer [data-rag-source]',lag);
      }
      if (id === 'agent-command') {
        for(let i=0;i<5&&!await page.locator('#command-retry').isVisible();i++) await view(page,id,'#command-next',lag);
        await view(page,id,'#command-retry',lag);
        for(let i=0;i<5&&!await page.locator('#command-approve').isVisible();i++) await view(page,id,'#command-next',lag);
        await view(page,id,'#command-approve',lag);
        if (!await page.locator('#command-download').isVisible()) await view(page,id,'#command-next',lag);
      }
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
    const output = join(evidence, 'lijing-v3-core-scenes.mp4');
    const result = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concat,
      '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast',
      '-crf', '17', '-movflags', '+faststart', output,
    ], { windowsHide: true, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.error?.message || result.stderr || 'FFmpeg failed.');
    const video = {
      file: "evidence/lijing-v3-core-scenes.mp4",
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


await mkdir(evidence, {recursive:true});
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const video = await record(browser,1920,1080);
  await record(browser,1366,768);
  const context = await browser.newContext({viewport:{width:1920,height:1080}, reducedMotion:'reduce'});
  const page = await context.newPage();
  const all = ['opening','ai-evolution','model-stack','ai-universe','media-factory','prompt-design','prompt-lab','prompt-chain','fact-check','agent-architecture','rag-brain','agent-command','digital-twin','summary'];
  await mkdir(join(evidence,'all-slides'),{recursive:true});
  for(const [index,id] of all.entries()){
    await show(page,id);
    if(['ai-universe','digital-twin'].includes(id)) await page.locator('[data-renderer="webgl2"]').waitFor();
    await page.screenshot({path:join(evidence,'all-slides',String(index+1).padStart(2,'0')+'-'+id+'.png')});
  }
  await context.close();
  console.log(JSON.stringify({video, errors},null,2));
  if(errors.length) process.exitCode=1;
} finally {await browser.close();}
