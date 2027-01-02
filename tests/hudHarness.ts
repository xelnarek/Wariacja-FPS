import React from 'react';
import {createRoot} from 'react-dom/client';
import {MobileControls} from '../src/components/MobileControls';
import type {EmberEngine} from '../src/game/EmberEngine';
import {HudOverlay} from '../src/components/HudOverlay';
import type {HudSnapshot} from '../src/game/types';
import '../src/index.css';
export function mountHud(engine?:EmberEngine) {
 const mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount);
 const noop=()=>{};
 return {render(hud:HudSnapshot){root.render(React.createElement(React.Fragment,null,React.createElement(HudOverlay,{hud,lang:'pl',muted:true,showRadar:true,showDamageNumbers:true,onPause:noop,onToggleMute:noop,onSelectWeapon:noop,onTriggerMode2:noop,onReload:noop,onOpenAltar:noop,onEnterPortal:noop,onActivateShard:engine?()=>engine.activateEclipseShard():noop}),engine?React.createElement(MobileControls,{engineRef:{current:engine},visible:true,hud,lang:'pl'}):null));},unmount(){root.unmount();mount.remove();}};
}
