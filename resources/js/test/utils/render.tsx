/**
 * Custom Render Utility
 * Render components dengan providers untuk testing
 */

import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';

// Create a fresh QueryClient for each test
const createTestQueryClient = () =>
    new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
            },
            mutations: {
                retry: false,
            },
        },
    });

interface ExtendedRenderOptions extends Omit<RenderOptions, 'wrapper'> {
    initialState?: any;
    store?: any;
}

export const renderWithProviders = (
    ui: ReactElement,
    { initialState, store, ...renderOptions }: ExtendedRenderOptions = {},
) => {
    const testQueryClient = createTestQueryClient();

    const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
        <QueryClientProvider client={testQueryClient}>
            {children}
        </QueryClientProvider>
    );

    return render(ui, { wrapper: Wrapper, ...renderOptions });
};

// Re-export everything from RTL
export * from '@testing-library/react';
export { renderWithProviders as render };
