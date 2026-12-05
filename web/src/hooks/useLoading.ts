import { useEffect, useCallback, useRef } from 'react';
import useAppStore from '../stores/useAppStore';

/**
 * Hook for managing global loading state across the application.
 * Handles multiple concurrent operations and provides loading indicators.
 */
export function useLoading() {
  const { isLoading, message, setLoading } = useAppStore((state) => state.loading);

  const operationCount = useRef<number>(0);
  const operationMessages = useRef<Map<string, string>>(new Map());

  /**
   * Start a loading operation
   * @param message - Optional loading message
   * @returns Unique operation ID
   */
  const startLoading = useCallback(
    (message?: string): string => {
      const operationId = `op-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      operationCount.current += 1;
      if (message) {
        operationMessages.current.set(operationId, message);
      }

      // Update global loading state
      if (operationCount.current === 1) {
        // First operation
        setLoading(true, message || '');
      } else if (operationCount.current > 1) {
        // Multiple operations - show aggregate message
        const messages = Array.from(operationMessages.current.values());
        setLoading(true, messages.join(', ') || 'Loading...');
      }

      return operationId;
    },
    [setLoading]
  );

  /**
   * Stop a loading operation
   * @param operationId - The operation ID returned from startLoading
   */
  const stopLoading = useCallback(
    (operationId?: string): void => {
      if (operationId) {
        operationMessages.current.delete(operationId);
      }

      operationCount.current = Math.max(0, operationCount.current - 1);

      // Update global loading state
      if (operationCount.current === 0) {
        // No more operations
        setLoading(false, '');
      } else if (operationCount.current > 0) {
        // Still operations running - show aggregate message
        const messages = Array.from(operationMessages.current.values());
        setLoading(true, messages.join(', ') || 'Loading...');
      }
    },
    [setLoading]
  );

  /**
   * Execute a function with automatic loading state management
   * @template T - Return type of the function
   * @param fn - Async function to execute
   * @param loadingMessage - Optional loading message
   * @returns Promise resolving to the function's return value
   */
  const withLoading = useCallback(
    async <T>(fn: () => Promise<T>, loadingMessage?: string): Promise<T> => {
      const operationId = startLoading(loadingMessage);

      try {
        return await fn();
      } finally {
        stopLoading(operationId);
      }
    },
    [startLoading, stopLoading]
  );

  /**
   * Create a scoped loading wrapper for a specific component/section
   * @returns Object with scoped loading state and actions
   */
  const useScopedLoading = useCallback(() => {
    const scopedStart = (message?: string): string => {
      const operationId = startLoading(message);
      return operationId;
    };

    const scopedStop = (operationId?: string): void => {
      stopLoading(operationId);
    };

    const scopedWithLoading = async <T>(fn: () => Promise<T>, message?: string): Promise<T> => {
      const operationId = scopedStart(message);
      try {
        return await fn();
      } finally {
        scopedStop(operationId);
      }
    };

    return {
      start: scopedStart,
      stop: scopedStop,
      withLoading: scopedWithLoading,
      isLoading,
      message,
    };
  }, [startLoading, stopLoading, isLoading, message]);

  /**
   * Get current loading state
   */
  const getLoadingState = useCallback(
    () => ({
      isLoading,
      message,
      operationCount: operationCount.current,
    }),
    [isLoading, message]
  );

  /**
   * Clear all loading states
   */
  const clearLoading = useCallback((): void => {
    operationCount.current = 0;
    operationMessages.current.clear();
    setLoading(false, '');
  }, [setLoading]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      operationCount.current = 0;
      operationMessages.current.clear();
    };
  }, []);

  return {
    // State
    isLoading,
    message,

    // Actions
    startLoading,
    stopLoading,
    withLoading,
    useScopedLoading,
    getLoadingState,
    clearLoading,
  };
}

/**
 * Simple hook for component-level loading state
 * @param initialLoading - Initial loading state
 * @returns Loading state and setter
 */
export function useComponentLoading(initialLoading = false) {
  const [isLoading, setIsLoading] = React.useState<boolean>(initialLoading);

  return { isLoading, setIsLoading };
}

// Import React for the component loading hook
import * as React from 'react';

export default useLoading;
