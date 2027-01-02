import { test, expect } from '@playwright/test';

for (const backend of ['WebGL2','WebGPU']) {
  test.describe(backend, () => {
    const touch = backend === 'WebGPU';
    test.use({ hasTouch: touch });
    test('combat, checkpoint and offline relaunch', async ({page, context}) => {
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', e => {
        if (e.type() === 'error' && !e.text().includes('ERR_INTERNET_DISCONNECTED')) errors.push(e.text());
      });
      await page.addInitScript(() => {
        if (!localStorage.getItem('ember_abyss_web_v2')) {
          localStorage.setItem('ember_abyss_web_v2', JSON.stringify({
            settings:{quality:'low', muted:true},runConfig:{mode:'daily'}
          }));
        }
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      await page.goto(touch ? './' : './?forceWebGL=1', {waitUntil:'domcontentloaded'});
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });
      await expect(page.getByText(/Ładowanie katedry/)).toHaveCount(0);
      await page.keyboard.press('Enter');
      await page.keyboard.press('F3');
      await expect(page.getByText(backend,{exact:true})).toBeVisible();
      if (touch) await page.getByRole('button',{name:'Ogień',exact:true}).tap();
      else {
        await page.mouse.move(400,225);
        await page.mouse.down();
        await page.keyboard.down('w');
      }
      await page.waitForFunction(() => /p95 [1-9]/.test(document.body.innerText), undefined, {timeout:90000, polling:500});
      const {metrics} = await cdp.send('Performance.getMetrics');
      console.log(metrics.filter(m=>['JSHeapUsedSize','TaskDuration'].includes(m.name)),
        (await page.locator('body').innerText()).split('TELEMETRY')[1]?.slice(0,200));
      if (!touch) {
        await page.mouse.up();
        await page.keyboard.up('w');
      }
      await page.keyboard.press('p');
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ember_midrun_v2')!));
      expect(saved.elapsed).toBeGreaterThan(0);
      expect(saved.schemaVersion).toBe(3);
      expect(saved.checkpoint.state.shotParity).toBeGreaterThan(0);
      expect(saved.checkpoint.enemies.length).toBeGreaterThan(0);
      if (touch) {
        // Only simulate deliberate journal deletion after the asynchronous
        // IndexedDB transaction is observable. A normal reload still keeps the
        // synchronous journal; deletion before commit is not a valid recovery test.
        await page.waitForFunction(async(expected)=>{
          const db=await new Promise<IDBDatabase>((resolve,reject)=>{
            const r=indexedDB.open('ember-abyss',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
          });
          try{
            const raw=await new Promise<string|undefined>((resolve,reject)=>{
              const r=db.transaction('checkpoints').objectStore('checkpoints').get('ember_midrun_v2');
              r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
            });
            return !!raw&&JSON.parse(raw).runId===expected.runId&&JSON.parse(raw).checkpoint.state.shotParity===expected.parity;
          }finally{db.close();}
        },{runId:saved.runId,parity:saved.checkpoint.state.shotParity}, {timeout:30000,polling:200});
        await page.evaluate(() => localStorage.removeItem('ember_midrun_v2'));
      }
      await context.setOffline(true);
      await page.reload({waitUntil:'domcontentloaded'});
      const resume = page.getByRole('button',{name:/WZNÓW PRÓBĘ/i});
      await expect(resume).toBeVisible();
      await expect(page.getByText(/Ładowanie katedry/)).toHaveCount(0);
      await resume.click();
      await expect(page.getByText(/ZABÓJSTWA/i).first()).toBeVisible();
      await page.keyboard.press('p');
      const resumed = await page.evaluate(() => JSON.parse(localStorage.getItem('ember_midrun_v2')!));
      expect(resumed.runId).toBe(saved.runId);
      expect(resumed.checkpoint.state.shotParity).toBe(saved.checkpoint.state.shotParity);
      expect(errors).toEqual([]);
    });
  });
}
