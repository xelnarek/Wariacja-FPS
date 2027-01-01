import { test, expect } from '@playwright/test';

test('estimate drop pace with nearest-target fire', async ({page}) => {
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
    const runs = [];
    for (const [hero,difficulty] of [['hunter','normal'],['inquisitor','normal'],['surgeon','dread'],['maiden','normal'],['penitent','nightmare']]) {
      engine.startRun({...config,hero,difficulty});
      const stats = {hero,difficulty, t12:0, t40:0, at45:0, at90:0, kills:0, seconds:0};
      for (let tick=0; tick<60*130; tick++) {
        if (engine.phase === 'gameover') break;
        if (engine.phase === 'gift') engine.selectGift(engine.giftChoices[0]);
        if (engine.phase === 'amulet') engine.selectAmulet(engine.amuletChoices[0]);
        if (engine.phase === 'curio') engine.skipCurioCorridor();
        if (engine.phase === 'camp') engine.skipCampfire();
        if (engine.phase === 'deathsdoor') engine.skipDeathsDoorCinematic();
        if (engine.phase === 'shop') engine.closeBlackAltar();
        const pos = engine.eyePosition();
        const nearest = engine.enemies.slice().sort((a,b)=>a.pos.distanceToSquared(pos)-b.pos.distanceToSquared(pos))[0];
        if (nearest) {
          const aim = nearest.pos.clone();
          if (nearest.bundle.weakPoint) nearest.bundle.weakPoint.getWorldPosition(aim);
          else aim.y += 1;
          aim.sub(pos).normalize();
          engine.yaw = Math.atan2(-aim.x,-aim.z);
          engine.pitch = Math.asin(aim.y);
          engine.mouseDown = true;
          if (engine.mode2Cooldown<=0) engine.triggerWeaponMode2();
          if (engine.killstreakCount >=12) engine.triggerKillstreakSpecial();
        }
        engine.clock.advance(1/60,engine.simulate);
        if (tick%2===0) engine.updateAmbientWorld(1/30);
        stats.kills = engine.kills;
        stats.seconds = Math.round(engine.elapsed);
        if (!stats.t12 && engine.kills>=12) stats.t12=stats.seconds;
        if (engine.elapsed<=45) stats.at45=engine.kills;
        if (engine.elapsed<=90) stats.at90=engine.kills;
        if (engine.kills>=40) {stats.t40=stats.seconds; break;}
      }
      runs.push(stats);
    }
    engine.dispose();
    return runs;
  });
  console.table(results);
  expect(results.every(r=>r.seconds > 0)).toBe(true);
});
