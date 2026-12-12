import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ensureSeed, requestPersistence } from './db';
import './styles.css';

registerSW({ immediate: true });

ensureSeed()
  .catch((e) => console.error('Error cargando biblioteca inicial', e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  });

requestPersistence();
