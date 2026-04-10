// @ts-nocheck
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ErrorBoundary, RouteMotionLayer, ToastProvider } from '@/components/ui/primitives';
import { AppRoutes } from './pages';
import { AuthProvider } from '@/lib/auth';

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 20_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

export const AppProviders = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(createClient);
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export const RoutedApp = () => (
  <>
    <RouteMotionLayer />
    <AppRoutes />
  </>
);

