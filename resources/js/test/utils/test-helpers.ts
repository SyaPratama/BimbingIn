/**
 * Test Helpers
 * Utility functions untuk testing
 */

import { userEvent } from '@testing-library/user-event';

/**
 * Create a mock file for upload testing
 */
export function createMockFile(
    name: string = 'test.pdf',
    size: number = 1024,
    type: string = 'application/pdf',
): File {
    const blob = new Blob(['a'.repeat(size)], { type });
    return new File([blob], name, { type });
}

/**
 * Wait for async operations
 */
export async function waitForAsync(ms: number = 0): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock localStorage
 */
export function mockLocalStorage() {
    const store: Record<string, string> = {};

    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => {
            store[key] = value;
        },
        removeItem: (key: string) => {
            delete store[key];
        },
        clear: () => {
            Object.keys(store).forEach((key) => delete store[key]);
        },
    };
}

/**
 * Mock IntersectionObserver
 */
export function mockIntersectionObserver() {
    global.IntersectionObserver = class IntersectionObserver {
        constructor() {}
        disconnect() {}
        observe() {}
        takeRecords() {
            return [];
        }
        unobserve() {}
    } as any;
}

/**
 * Type user input
 */
export async function typeInput(
    element: HTMLElement,
    text: string,
): Promise<void> {
    const user = userEvent.setup();
    await user.type(element as HTMLInputElement, text);
}

/**
 * Click element
 */
export async function clickElement(element: HTMLElement): Promise<void> {
    const user = userEvent.setup();
    await user.click(element);
}
