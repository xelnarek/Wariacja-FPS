import {test,expect} from '@playwright/test';

test.use({hasTouch:true,viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2});

test('phone native scroll, fixed navigation, settings categories, keyboard and data protection',async({page,context})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('ember_abyss_web_v2',JSON.stringify({settings:{quality:'low',muted:true,lang:'pl',controlMode:'touch'},runConfig:{mode:'daily'}})));
 await page.goto('./?forceWebGL=1',{waitUntil:'domcontentloaded'});
 await expect(page.locator('[data-start]')).toBeEnabled({timeout:90000});
 const tab=page.getByRole('button',{name:'ŁOWCA I PAKT',exact:true});
 await tab.tap();await expect(tab).toHaveAttribute('aria-pressed','true');
 const scroller=page.locator('[data-menu-content]');const rect=await scroller.boundingBox();if(!rect)throw Error('missing menu');
 const dimensions=await scroller.evaluate(el=>({height:el.clientHeight,scroll:el.scrollHeight,touch:getComputedStyle(el).touchAction,root:getComputedStyle(document.documentElement).touchAction}));
 expect(dimensions.scroll).toBeGreaterThan(dimensions.height);expect(dimensions.root).not.toBe('none');
 const cdp=await context.newCDPSession(page);
 const x=Math.round(rect.x+rect.width*.55),start=Math.round(rect.y+rect.height*.8),end=Math.round(rect.y+rect.height*.2);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});
 for(let i=1;i<=9;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(start+(end-start)*i/9)}]});await page.waitForTimeout(20);}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect.poll(()=>scroller.evaluate(el=>el.scrollTop),{timeout:10000}).toBeGreaterThan(20);
 // A touch immediately after a native fling may be consumed to stop momentum.
 await page.waitForTimeout(700);
 await expect(page.locator('[data-start]')).toBeInViewport();await expect(page.getByRole('button',{name:'USTAWIENIA',exact:true})).toBeInViewport();
 await page.getByRole('button',{name:'USTAWIENIA',exact:true}).tap();
 const dialog=page.getByRole('dialog',{name:'USTAWIENIA'});await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Grafika',exact:true})).toHaveAttribute('aria-pressed','true');
 await dialog.getByRole('button',{name:'Dźwięk',exact:true}).tap();await expect(dialog.getByText('Głośność główna')).toBeVisible();
 await expect(dialog.getByText('SKALA RENDEROWANIA',{exact:true})).toHaveCount(0);
 await dialog.getByRole('button',{name:'Ogólne',exact:true}).tap();await dialog.getByRole('button',{name:'Wyczyść zapis',exact:true}).tap();
 await expect(dialog.getByRole('alert')).toBeVisible();await dialog.getByRole('button',{name:'Anuluj',exact:true}).tap();await expect(dialog.getByRole('alert')).toHaveCount(0);
 await dialog.getByRole('button',{name:'Sterowanie',exact:true}).tap();await expect(dialog.getByText('STEROWANIE (PC / TELEFON)')).toBeVisible();
 await page.screenshot({path:'../wariacja-menu-portrait.png'});
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 // Enter on a focused tab performs its native action instead of starting the game.
 await page.getByRole('button',{name:'KRĘGI I ZASADY',exact:true}).focus();await page.keyboard.press('Enter');
 await expect(page.getByRole('button',{name:'KRĘGI I ZASADY',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('[data-start]')).toBeVisible();
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(500);
 await expect(page.locator('[data-start]')).toBeInViewport();await expect(page.getByRole('button',{name:'USTAWIENIA',exact:true})).toBeInViewport();
 const content=await scroller.boundingBox();expect(content?.height??0).toBeGreaterThan(60);
 await page.screenshot({path:'../wariacja-menu-landscape.png'});
 expect(errors).toEqual([]);
});

test('title and covered menu reduce scheduled work and resume full simulation',async({page})=>{
 await page.route('http://127.0.0.1:4263/menu-budget',r=>r.fulfill({contentType:'text/html',body:'<div id="game" style="width:480px;height:270px"></div>'}));
 await page.goto('http://127.0.0.1:4263/menu-budget');
 const result=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');const {defaultSaveData}=await import('/src/game/storage.ts');
  const data=defaultSaveData();let hud,updates=0;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...data.settings,quality:'low',muted:true,controlMode:'pc'},data.runConfig,data.armory,data.skillTree,0,0,{onHudUpdate:h=>{hud=h;updates++;},onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  // Simulate 60-Hz display timestamps but count real tick paths without extra GPU work.
  let draws=0;engine.renderFrame=()=>{draws++};engine.flight.update=()=>{};engine.weaponImpacts.update=()=>{};
  const original=performance.now.bind(performance);let now=original();Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
  const sample=(covered:boolean)=>{engine.setMenuCovered(covered);engine.lastTime=now;engine.lastTickPhase=null;draws=0;updates=0;for(let i=0;i<60;i++){now+=1000/60;engine.tick();}return {draws,updates};};
  const title=sample(false),covered=sample(true);engine.setMenuCovered(false);engine.startRun(data.runConfig);const before=engine.elapsed;draws=0;
  for(let i=0;i<60;i++){now+=1000/60;engine.tick();}
  const play={draws,elapsed:engine.elapsed-before};
  Object.defineProperty(performance,'now',{configurable:true,value:original});engine.dispose();return {title,covered,play};
 });
 console.log(result);
 expect(result.title.draws).toBeGreaterThanOrEqual(29);expect(result.title.draws).toBeLessThanOrEqual(31);
 expect(result.covered.draws).toBeLessThanOrEqual(9);expect(result.title.updates).toBe(0);
 expect(result.covered.updates).toBe(0);expect(result.play.draws).toBe(60);expect(result.play.elapsed).toBeCloseTo(1,1);
});
