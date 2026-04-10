// @ts-nocheck
import { hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import '@/styles/global.css';
import { AppProviders, RoutedApp } from '@/app/App';

const hideBootOverlay = () => {
  const overlay = document.getElementById('app-boot');
  if (!overlay) return;

  const waitForLoad =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener('load', () => resolve(undefined), { once: true }));

  const waitForFonts = 'fonts' in document ? document.fonts.ready.catch(() => undefined) : Promise.resolve();

  void Promise.all([waitForLoad, waitForFonts]).then(() => {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        overlay.classList.add('app-boot-hidden');
        window.setTimeout(() => overlay.remove(), 720);
      }, 180);
    });
  });
};

hydrateRoot(
  document.getElementById('root')!,
  <AppProviders>
    <BrowserRouter>
      <RoutedApp />
    </BrowserRouter>
  </AppProviders>,
);

hideBootOverlay();

