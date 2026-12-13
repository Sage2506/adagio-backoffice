import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Router } from './routes';
import { LoadingProvider } from './components/utils/loadingBoundary';
import './index.css';

export function render(url = '/') {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <LoadingProvider>
          <Router />
        </LoadingProvider>
      </StaticRouter>
    </StrictMode>,
  );
}