import { test, expect } from '@playwright/test';

test('Polish clips decode and seventy actual kills activate SFX without repetitive speech', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://127.0.0.1:4263/audio-qa', r => r.fulfill({ contentType:'text/html', body:'<body><button id="unlock">Unlock audio</button><div id="game" style="width:960px;height:540px"></div></body>' }));
  await page.goto('http://127.0.0.1:4263/audio-qa');
  await page.evaluate(async () => {
    const {EmberEngine}=await import('/src/game/EmberEngine.ts');
    const {defaultSaveData}=await import('/src/game/storage.ts');
    const {COPY}=await import('/src/game/i18n.ts');
    const d=defaultSaveData(); let hud;
    class Replay extends EmberEngine { scheduleNextFrame() {} requestPointerLock() {} }
    const e=new Replay(document.querySelector('#game'),{...d.settings,lang:'pl',muted:false,narratorMuted:false,voiceVolume:.8,sfxVolume:.8,quality:'low',controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
    while(!hud.rendererReady&&!hud.rendererFailed) await new Promise(r=>setTimeout(r,20));
    if(!hud.rendererReady)throw Error('renderer unavailable');
    window.audioQA={e,d,COPY,spoken:[],special:[]};
    document.querySelector('#unlock').addEventListener('click',()=>e.audio.unlock());
  });
  await page.locator('#unlock').click();
  const result=await page.evaluate(async()=>{
    const {e,d,COPY,spoken,special}=window.audioQA;
    const audio=e.audio, narrator=audio.narrator;
    const realPlay=narrator.play.bind(narrator);
    narrator.play=(ctx,master,lang,key,text)=>{spoken.push(key);return realPlay(ctx,master,lang,key,text)};
    const realSfx=audio.playWeaponSpecial.bind(audio);
    audio.playWeaponSpecial=(mode)=>{special.push(mode);return realSfx(mode)};
    e.startRun(d.runConfig);e.clearEntities();e.playerPos.set(0,0,0);
    // Verify every asset with real WebAudio decoding and a synchronously started source.
    const decoded=[];
    for(const [key,text] of Object.entries(COPY.pl.narratorLines)){
      await realPlay(audio.ctx,audio.masterGain,'pl',key,text);
      if(!narrator.source?.buffer)throw Error('Missing decoded clip '+key);
      decoded.push([key,narrator.source.buffer.duration]);
    }
    narrator.stop();spoken.length=0;
    for(let i=0;i<140;i++){
      e.spawnEnemy('squid',e.playerPos.clone().set(0,0,9),true);
      e.damageEnemy(e.enemies.length-1,9999,false,false);
      if(e.phase!=='playing') throw Error('Unexpected game phase '+e.phase);
      e.advanceChain(.01);
      if(e.echoWeapon)e.advanceChain(.7);
      if(special.length!==Math.floor((i+1)/70))throw Error('Incorrect special threshold at kill ' +(i+1));
    }
    // The follow-up echo is also speech-free.
    e.updateBellEcho(1.0);e.updateBellEcho(1.0);
    const result={decoded:decoded.length,kills:e.kills,special,spoken:[...spoken],backend:e.backendLabel};
    e.dispose();return result;
  });
  console.log('NARRATOR',result);
  expect(result.decoded).toBe(32);
  expect(result.kills).toBe(140);
  expect(result.special).toHaveLength(2);
  expect(result.spoken.filter(k=>['nova','dualAlt','undertow','afterimage','lantern','execute'].includes(k))).toEqual([]);
  expect(errors).toEqual([]);
});
