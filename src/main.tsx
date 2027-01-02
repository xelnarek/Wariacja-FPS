import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { recoverCheckpoint } from './game/checkpointStore';
import App from './App';

await Promise.race([recoverCheckpoint(), new Promise(resolve => setTimeout(resolve, 750))]);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
