import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const ids = ['opening','ai-evolution','model-stack','ai-universe','media-factory','prompt-design','prompt-lab','prompt-chain','fact-check','agent-architecture','rag-brain','agent-command','digital-twin','summary'];

test('offline HTML retains the six core scenes without remote requests', async ({page,context}) => {
  await context.setOffline(true);
  const requests=[];
  const errors=[];
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  const url=pathToFileURL(resolve('index.html')).href;
  for (const id of ['ai-universe','media-factory','prompt-lab','rag-brain','agent-command','digital-twin']) {
    await page.goto(url+'#'+id);
    await expect(page.locator('[data-slide]')).toHaveAttribute('data-slide',id);
    if (id==='media-factory') {
      await page.locator('[data-factory-step="4"]').click();
      await expect(page.getByRole('link',{name:'下载 MP4'})).toBeVisible();
    }
  }
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('14-page 45-minute deck, keyboard, timer, technical layer and presenter', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#page-count')).toHaveText(/01.*14/);
  await page.locator('#toc-toggle').click();
  for (const n of [12,14,16,3]) await expect(page.locator('#toc-content')).toContainText(n + ' 分钟');
  await page.locator('#toc [data-jump]').nth(1).click();
  await page.locator('[data-deep]').click();
  await expect(page.locator('#technical')).toBeVisible();
  await expect(page.locator('#technical-content h3').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#stage').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-slide]')).toHaveAttribute('data-slide','model-stack');
  await page.locator('#timer-toggle').click();
  await expect(page.locator('#timer-display')).toHaveText('45:00');
  await page.locator('#timer-start').click();
  await expect(page.locator('#timer-start')).toHaveText('暂停');
  await page.locator('#timer-reset').click();
  await page.keyboard.press('Escape');
  await page.locator('#notes-toggle').click();
  await expect(page.locator('#notes-content')).toContainText('讲解内容');
});

test('factory steps through five stages with an actual local video or playable storyboard', async ({ page, browserName }) => {
  await page.goto('./#media-factory');
  await page.locator('#factory-next').click();
  await expect(page.locator('#factory-monitor img')).toBeVisible();
  await page.locator('[data-factory-step="3"]').click();
  await expect(page.locator('#factory-monitor audio')).toBeAttached();
  await page.locator('[data-factory-step="4"]').click();
  if (browserName !== 'webkit') await expect.poll(() => page.locator('#factory-monitor video').evaluate(v=>v.duration)).toBeCloseTo(6,1);
  const saved = page.waitForEvent('download');
  await page.getByRole('link', {name:'下载 MP4'}).click();
  expect((await saved).suggestedFilename()).toMatch(/\.mp4$/);
  await page.locator('[data-storyboard]').click();
  await expect(page.locator('.factory-storyboard')).toBeVisible();
  await expect(page.locator('.factory-storyboard')).toContainText('跟邻居一起');
  await expect(page.locator('.factory-storyboard')).toContainText('周六 09:30');
  await page.locator('#factory-replay').click();
  await expect(page.locator('[data-factory-step="0"]')).toHaveAttribute('aria-pressed','true');
});

test('lab editable structure, versions, verification, chain and exact clipboard', async ({ page, context, browserName }) => {
  await page.goto('./#prompt-lab');
  await page.locator('[data-lab-version="0"]').click();
  await expect(page.locator('#lab-score')).toHaveText('20');
  await page.locator('[data-lab-version="2"]').click();
  await expect(page.locator('#lab-score')).toHaveText('100');
  await page.locator('#lab-context').fill('旅行小组内部使用');
  await expect(page.locator('#lab-output')).toHaveValue(/旅行小组/);
  await expect(page.locator('#lab-output')).toHaveValue(/执行顺序/);
  await page.locator('[data-lab-view="diff"]').click();
  await expect(page.locator('#lab-preview')).toContainText('旅行小组');
  await page.locator('[data-lab-view="result"]').click();
  await page.locator('[data-lab-verify="0"]').click();
  await expect(page.locator('#lab-verification-note')).toContainText('09:30');
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.locator('#lab-copy').click();
    await expect(page.locator('#lab-status')).toContainText('已复制');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('旅行小组');
  }
});

test('RAG reaches cited correction and refuses unsupported query', async ({ page }) => {
  await page.goto('./#rag-brain');
  for (let i=0;i<6;i++) await page.locator('#rag-next').click();
  await expect(page.locator('#rag-answer')).toContainText('已核对原文');
  await page.locator('#rag-answer [data-rag-source]').click();
  await expect(page.locator('#rag-source')).toBeVisible();
  await page.locator('#rag-question').fill('海王星上有几座城市');
  await page.locator('#rag-question').press('Enter');
  for (let i=0;i<6;i++) await page.locator('#rag-next').click();
  await expect(page.locator('#rag-answer')).toContainText('缺少支持片段');
});

test('command failure and approval gates precede a downloadable delivery', async ({ page }) => {
  await page.goto('./#agent-command');
  for (let i=0;i<4;i++) {
    if (await page.locator('#command-retry').isVisible()) break;
    await page.locator('#command-next').click();
  }
  await expect(page.locator('#command-retry')).toBeVisible();
  await expect(page.locator('#command-download')).toBeHidden();
  await page.locator('#command-retry').click();
  for (let i=0;i<5;i++) {
    if (await page.locator('#command-approve').isVisible()) break;
    await page.locator('#command-next').click();
  }
  await expect(page.locator('#command-approve')).toBeVisible();
  await expect(page.locator('#command-download')).toBeHidden();
  await page.locator('#command-approve').click();
  if (!(await page.locator('#command-download').isVisible())) await page.locator('#command-next').click();
  const event=page.waitForEvent('download');
  await page.locator('#command-download').click();
  const download=await event;
  expect(download.suggestedFilename()).toMatch(/\.(md|html|txt)$/);
});

for (const [width,height] of [[1920,1080],[1366,768],[390,844]]) {
  test(`all slides visible at ${width}×${height}, without horizontal overflow`, async ({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const id of ids) {
      await page.goto('./#'+id);
      await expect(page.locator('article[data-slide] h1')).toBeVisible();
      const metrics=await page.evaluate(()=>({w:document.documentElement.scrollWidth, vw:innerWidth, stage:document.getElementById('stage').getBoundingClientRect().toJSON()}));
      expect(metrics.w, id).toBeLessThanOrEqual(metrics.vw+1);
      if(width>=1300) expect(metrics.stage.width/metrics.stage.height,id).toBeCloseTo(16/9,2);
    }
  });
}

test('WebGL draws in both labs and the two-dimensional controls work when GPU is disabled', async({page,browserName})=>{
  test.skip(browserName!=='chromium','WebGL software adapter verified separately on Chromium.');
  for(const id of ['ai-universe','digital-twin']){
    await page.goto('./#'+id);
    await expect(page.locator('#v3-world-view')).toHaveAttribute('data-renderer','webgl2');
    await expect.poll(()=>page.locator('#v3-world-view').getAttribute('data-draw-calls')).toMatch(/^[1-9]\d*$/);
    const text=await page.locator('#v3-world-detail').innerText();
    await page.locator('[data-world-node]').nth(2).click();
    await expect(page.locator('#v3-world-detail')).not.toHaveText(text);
  }
  await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...params){return type.startsWith('webgl')?null:original.call(this,type,...params);};});
  for(const id of ['ai-universe','digital-twin']){
    await page.goto('./?fallback=1#'+id);
    await expect(page.locator('#v3-world-view')).toHaveAttribute('data-renderer','fallback');
    await page.locator('[data-world-node]').nth(1).click();
    await expect(page.locator('[data-world-node]').nth(1)).toHaveAttribute('aria-pressed','true');
  }
});
