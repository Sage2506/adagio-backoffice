import { Suspense } from 'react';
import { BrowserRouter } from 'react-router'
import { Router } from './routes'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { LoadingProvider, LoadingStage } from './components/utils/loadingBoundary';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <LoadingProvider>
          <Suspense fallback={<LoadingStage message="Loading your page..." />}>
            <Router />
          </Suspense>
        </LoadingProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
