import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import { bootstrap } from './app/bootstrap';
import './index.css';

declare global {
  interface Window {
    __hideLaunch?: () => void;
  }
}
const hideLaunch = () => requestAnimationFrame(() => window.__hideLaunch?.());

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element missing');
const root = createRoot(rootEl);

bootstrap()
  .then(() => {
    root.render(
      <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StrictMode>,
    );
    hideLaunch();
  })
  .catch((e: unknown) => {
    console.error(e);
    hideLaunch();
    root.render(
      <div style={{ padding: 24, paddingTop: 'calc(env(safe-area-inset-top) + 24px)', fontFamily: 'system-ui' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Modulo couldn’t start</h1>
        <p style={{ opacity: 0.7, marginTop: 8 }}>{e instanceof Error ? e.message : String(e)}</p>
        <p style={{ opacity: 0.7, marginTop: 8 }}>Your data has not been changed.</p>
      </div>,
    );
  });
