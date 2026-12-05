/**
 * useLoading Hook Tests
 * Real API: useLoading() -> { isLoading, message, startLoading, stopLoading,
 * withLoading, useScopedLoading, getLoadingState, clearLoading }.
 * isLoading/message come from the nested store slice useAppStore.getState().loading;
 * the operation count is exposed via getLoadingState().
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLoading } from './useLoading';
import useAppStore from '../stores/useAppStore';

describe('useLoading Hook', () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  describe('Initial State', () => {
    it('should return isLoading false, empty message, zero operations, and all actions', () => {
      const { result } = renderHook(() => useLoading());

      expect(result.current.isLoading).toBe(false);
      expect(result.current.message).toBe('');
      expect(result.current.getLoadingState()).toEqual({
        isLoading: false,
        message: '',
        operationCount: 0,
      });
      expect(typeof result.current.startLoading).toBe('function');
      expect(typeof result.current.stopLoading).toBe('function');
      expect(typeof result.current.withLoading).toBe('function');
      expect(typeof result.current.useScopedLoading).toBe('function');
      expect(typeof result.current.getLoadingState).toBe('function');
      expect(typeof result.current.clearLoading).toBe('function');
    });
  });

  describe('startLoading', () => {
    it('should set isLoading true and return an operation id', async () => {
      const { result } = renderHook(() => useLoading());

      let operationId = '';
      await act(async () => {
        operationId = result.current.startLoading();
      });

      expect(typeof operationId).toBe('string');
      expect(operationId).toMatch(/^op-/);
      expect(result.current.isLoading).toBe(true);
      expect(result.current.getLoadingState().operationCount).toBe(1);
    });

    it('should store the provided message in the global loading state', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading('Loading profiles...');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.message).toBe('Loading profiles...');
      expect(useAppStore.getState().loading.message).toBe('Loading profiles...');
    });

    it('should increment the operation count for multiple concurrent operations', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.getLoadingState().operationCount).toBe(3);
    });

    it('should aggregate multiple messages into one', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading('Op A');
        result.current.startLoading('Op B');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.message).toBe('Op A, Op B');
    });
  });

  describe('stopLoading', () => {
    it('should decrement the operation count and keep loading while operations remain', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.getLoadingState().operationCount).toBe(1);
    });

    it('should set isLoading false when the last operation stops', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        const id = result.current.startLoading('Working');
        result.current.stopLoading(id);
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.message).toBe('');
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should accept being called without an operation id', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.stopLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should never decrement the count below zero', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.stopLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should remove the stopped operation message from the aggregate', async () => {
      const { result } = renderHook(() => useLoading());

      let firstId = '';
      await act(async () => {
        firstId = result.current.startLoading('Op A');
        result.current.startLoading('Op B');
      });
      expect(result.current.message).toBe('Op A, Op B');

      await act(async () => {
        result.current.stopLoading(firstId);
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.message).toBe('Op B');
    });
  });

  describe('withLoading', () => {
    it('should run the function, return its value, and reset loading afterwards', async () => {
      const { result } = renderHook(() => useLoading());

      let value: unknown;
      await act(async () => {
        value = await result.current.withLoading(() => Promise.resolve('success'));
      });

      expect(value).toBe('success');
      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should expose loading state and message while the function runs', async () => {
      const { result } = renderHook(() => useLoading());

      let resolveFn!: (value: string) => void;
      const fn = () =>
        new Promise<string>((resolve) => {
          resolveFn = resolve;
        });

      let promise!: Promise<string>;
      act(() => {
        promise = result.current.withLoading(fn, 'Working...');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.message).toBe('Working...');

      await act(async () => {
        resolveFn('done');
        await promise;
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.message).toBe('');
    });

    it('should support async functions with real awaits', async () => {
      const { result } = renderHook(() => useLoading());

      let value: unknown;
      await act(async () => {
        value = await result.current.withLoading(async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          return 'async success';
        });
      });

      expect(value).toBe('async success');
      expect(result.current.isLoading).toBe(false);
    });

    it('should propagate errors and still stop loading', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        await expect(
          result.current.withLoading(() => Promise.reject(new Error('Test error')))
        ).rejects.toThrow('Test error');
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should handle concurrent withLoading calls', async () => {
      const { result } = renderHook(() => useLoading());

      let results: string[] = [];
      await act(async () => {
        results = await Promise.all([
          result.current.withLoading(async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
            return 'r1';
          }),
          result.current.withLoading(async () => {
            await new Promise((resolve) => setTimeout(resolve, 5));
            return 'r2';
          }),
          result.current.withLoading(() => Promise.resolve('r3')),
        ]);
      });

      expect(results).toEqual(['r1', 'r2', 'r3']);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });
  });

  describe('useScopedLoading', () => {
    it('should return a scoped wrapper exposing loading state and actions', async () => {
      const { result } = renderHook(() => useLoading());

      let scoped: ReturnType<typeof result.current.useScopedLoading>;
      await act(async () => {
        scoped = result.current.useScopedLoading();
      });

      expect(scoped!.isLoading).toBe(false);
      expect(typeof scoped!.start).toBe('function');
      expect(typeof scoped!.stop).toBe('function');
      expect(typeof scoped!.withLoading).toBe('function');

      let scopedId = '';
      await act(async () => {
        scopedId = scoped!.start('Scoped op');
      });
      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        scoped!.stop(scopedId);
      });
      expect(result.current.isLoading).toBe(false);

      let value: unknown;
      await act(async () => {
        value = await scoped!.withLoading(() => Promise.resolve('scoped result'), 'Scoped work');
      });
      expect(value).toBe('scoped result');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('getLoadingState and clearLoading', () => {
    it('getLoadingState should reflect the current store state and operation count', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading('One');
      });
      expect(result.current.getLoadingState()).toEqual({
        isLoading: true,
        message: 'One',
        operationCount: 1,
      });

      await act(async () => {
        result.current.startLoading('Two');
      });
      expect(result.current.getLoadingState().operationCount).toBe(2);

      await act(async () => {
        result.current.stopLoading();
        result.current.stopLoading();
      });
      expect(result.current.getLoadingState()).toEqual({
        isLoading: false,
        message: '',
        operationCount: 0,
      });
    });

    it('clearLoading should reset everything even with operations pending', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        result.current.startLoading('A');
        result.current.startLoading('B');
      });
      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        result.current.clearLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.message).toBe('');
      expect(result.current.getLoadingState().operationCount).toBe(0);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid start/stop calls', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        for (let i = 0; i < 100; i++) {
          result.current.startLoading();
        }
        for (let i = 0; i < 100; i++) {
          result.current.stopLoading();
        }
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.getLoadingState().operationCount).toBe(0);
    });

    it('should reflect loading state set directly on the store', async () => {
      const { result } = renderHook(() => useLoading());

      await act(async () => {
        useAppStore.getState().loading.setLoading(true, 'external');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.message).toBe('external');

      await act(async () => {
        result.current.clearLoading();
      });

      expect(result.current.isLoading).toBe(false);
    });
  });
});
