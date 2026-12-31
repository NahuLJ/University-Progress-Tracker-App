import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { MotionConfig } from 'motion/react';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 5,
            retry: 1,
        },
    },
});

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <MotionConfig reducedMotion="never">
                <ErrorBoundary>
                    <AuthProvider>
                        <RouterProvider router={router} />
                    </AuthProvider>
                </ErrorBoundary>
                <ReactQueryDevtools initialIsOpen={false} />
            </MotionConfig>
        </QueryClientProvider>
    );
}

export default App;