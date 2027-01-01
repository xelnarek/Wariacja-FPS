import { DefaultLoadingManager } from 'three/webgpu';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { recoverCheckpoint } from './game/checkpointStore';
import App from './App';

// The one-file build carries both Draco resources alongside the compressed creatures.
const embedded = document.getElementById('embedded-draco')?.textContent;
if (embedded) {
  const files: Record<string, string> = JSON.parse(embedded);
  DefaultLoadingManager.setURLModifier(url => {
    if (!url.includes('/draco/')) return url;
    const name = url.slice(url.lastIndexOf('/') + 1);
    return Object.hasOwn(files, name) ? files[name] : url;
  });
}

await Promise.race([recoverCheckpoint(), new Promise(resolve => setTimeout(resolve, 750))]);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
