import React from 'react';
import {createRoot} from 'react-dom/client';
import {HudOverlay} from '../src/components/HudOverlay';
import type {HudSnapshot} from '../src/game/types';
import '../src/index.css';
export function mountHud() {
 const mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount);
 const noop=()=>{};
 return {render(hud:HudSnapshot){root.render(React.createElement(HudOverlay,{hud,lang:'pl',muted:true,showRadar:true,showDamageNumbers:true,onPause:noop,onToggleMute:noop,onSelectWeapon:noop,onTriggerMode2:noop,onReload:noop,onOpenAltar:noop,onEnterPortal:noop}));},unmount(){root.unmount();mount.remove();}};
}
