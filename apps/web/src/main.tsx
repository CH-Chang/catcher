import { configurePlatform, startApp } from '@catcher/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { createPlatform } from './platform/create-platform';
import './styles/index.css';

configurePlatform(await createPlatform());
void startApp();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
