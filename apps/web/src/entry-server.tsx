// @ts-nocheck
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';

import '@/styles/global.css';
import { AppProviders, RoutedApp } from '@/app/App';

export const render = (url: string) => ({
  html: renderToString(
    <AppProviders>
      <StaticRouter location={url}>
        <RoutedApp />
      </StaticRouter>
    </AppProviders>,
  ),
});

