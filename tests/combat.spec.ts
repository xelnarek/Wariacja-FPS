import { test, expect } from '@playwright/test';

test('daily combat replay with 30, 60 and 120 Hz frame delivery and a reload', async ({page}) => {
  await page.route('http://127.0.0.1:4263/replay', route => route.fulfill({
    contentType: 'text/html', body: '<div id="game" style="width:640px;height:360px"></div>',
  }));
  await page.goto('http://127.0.0.1:4263/replay');
  const results = await page.evaluate(async () => {
    const {EmberEngine} = await import('/src/game/EmberEngine.ts');
    const {loadMidRunSave, defaultSaveData} = await import('/src/game/storage.ts');
    const {FOCUS_ORDER} = await import('/src/game/types.ts');
    const data = defaultSaveData();
    const settings = {...data.settings, muted: true, quality:'low', controlMode:'pc'};
    const config = {...data.runConfig, mode:'daily'};
    let hud;
    // Drive the real simulation clock manually. Production rendering is exercised separately.
    class Replay extends EmberEngine {
      scheduleNextFrame() {}
      requestPointerLock() {}
    }
    const engine = new Replay(document.querySelector('#game'), settings, config, data.armory,
      data.skillTree, 0, 0, {onHudUpdate: h => hud = h, onKill() {}, onRunComplete: () => ({})});
    while (!hud.rendererReady && !hud.rendererFailed) await new Promise(resolve => setTimeout(resolve, 10));
    if (!hud.rendererReady) throw new Error('renderer unavailable');
    function run(fps: number, resume = false) {
      engine.startRun(config);
      engine.mouseDown = true;
      for (let frame=0; frame<fps*10; frame++) {
        if (frame === 2*fps) engine.triggerWeaponMode2();
        if (frame === 3*fps) engine.keys.add('KeyD');
        if (frame === 4*fps) engine.keys.delete('KeyD');
        if (frame === 5*fps && resume) {
          engine.pauseGame();
          const saved = loadMidRunSave();
          engine.resumeMidRun(saved);
          engine.mouseDown = true;
        }
        engine.clock.advance(1/fps,engine.simulate);
        engine.updateAmbientWorld(1/fps);
      }
      engine.saveMidRun();
      const saved = loadMidRunSave();
      const c = saved.checkpoint;
      return {elapsed:saved.elapsed, kills:saved.kills, score:saved.score, hp:saved.hp, ammo:c.state.ammoMap,
        uid:c.state.nextEnemyId, seed:c.rng, player:c.playerPos,
        enemies:c.enemies.map(e=>[e.id,e.kind,e.hp,...e.pos]), shots:c.projectiles.map(p=>[p.damage,...p.pos])};
    }
    const runs = [run(30),run(60),run(120),run(60,true)];
    engine.startRun(config);
    const starter = engine.focusMode;
    if (engine.slots.length !== 1 || engine.weaponDrops.length) throw Error('starter');
    engine.weaponDropTimer = 1/60;
    engine.simulate(1/60);
    engine.simulate(1/60);
    engine.pickupWeaponDrop();
    const second = engine.focusMode;
    if (starter === second || engine.slots.length !== 2) throw Error('time drop');
    engine.ammoMap[second] = 1;
    engine.cycleWeapon();
    engine.dropKills = 39;
    engine.damageEnemy(0,10000,false,false);
    if (engine.dropKills !== 0 || !engine.weaponDrops.length) throw Error('kill drop');
    engine.playerPos.copy(engine.weaponDrops[0].pos);
    engine.updateWeaponDrops(1/60);
    engine.pickupWeaponDrop();
    const replacement = engine.focusMode;
    if (replacement === starter || replacement === second) throw Error('duplicate');
    engine.selectWeapon(starter);
    if (engine.focusMode !== replacement) throw Error('bypassed limit');
    engine.pauseGame();
    const saved = loadMidRunSave();
    engine.resumeMidRun(saved);
    engine.cycleWeapon();
    if (engine.focusMode !== second || engine.ammoMap[second] !== 1 ||
        engine.slots.length !== 2 || !engine.activeWeaponDrop) throw Error('reserve weapon lost');
    engine.clearEntities();
    engine.playerPos.set(0,0,0);
    engine.spawnEnemy('centipede',engine.playerPos.clone().set(0,0,-12),true);
    for(let i=0;i<150;i++) engine.updateEnemies(1/60);
    const crawler = engine.enemies[0];
    if (crawler.chargeState !== 1 || crawler.spine.length !== 9) throw Error('missing windup');
    engine.pauseGame();
    engine.resumeMidRun(loadMidRunSave());
    if (JSON.stringify(engine.enemies[0].spine)!==JSON.stringify(crawler.spine)) throw Error('lost spine');
    engine.damageEnemy(0,1,true,false,false,undefined,undefined,0,true);
    if(engine.enemies[0].chargeState!==0) throw Error('charge not interrupted');
    engine.clearEntities();
    engine.spawnEnemy('brute',engine.playerPos.clone().set(0,0,-4),true);
    const giant = engine.enemies[0];
    giant.hp = giant.maxHp * 0.4;
    giant.phaseCycle = 2.74;
    engine.invulnTimer = engine.ward = 0;
    engine.veilActive = engine.grounded = false;
    const hp = engine.hp;
    for(let i=0;i<54;i++) engine.updateEnemies(1/60);
    if (engine.hp !== hp || !giant.enraged) throw Error('jump counter failed');
    engine.grounded = true;
    for(let i=0;i<66;i++) engine.updateEnemies(1/60);
    if (engine.hp >= hp) throw Error('missing second slam');
    engine.startTraining(config);
    const weapons = [];
    for (const weapon of FOCUS_ORDER) {
      engine.selectWeapon(weapon);
      engine.fireCooldown = engine.mode2Cooldown = engine.reloadingTimer = 0;
      engine.mouseDown = true;
      engine.simulate(1/60);
      engine.triggerWeaponMode2();
      weapons.push({weapon:engine.focusMode,ammo:engine.ammoMap[weapon],cooldown:engine.mode2Cooldown});
    }
    engine.dispose();
    return {runs, weapons};
  });
  const [a,b,c,d] = results.runs;
  console.log({kills:a.kills, elapsed:a.elapsed, enemies:a.enemies.length, weapons:results.weapons});
  expect(a.kills).toBeGreaterThan(0);
  expect(a).toEqual(b);
  expect(b).toEqual(c);
  expect(d).toEqual(b);
  expect(new Set(results.weapons.map(w=>w.weapon)).size).toBe(8);
  expect(results.weapons.every(w=>w.cooldown>0)).toBe(true);
});
