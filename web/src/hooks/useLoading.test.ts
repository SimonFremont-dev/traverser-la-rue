/**
 * useLoading Hook Tests
 * Test global loading state management
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLoading } from './useLoading';

describe('useLoading Hook', () => {
  describe('Initial State', () => {
    it('should return initial state with no operations', () => {
      const { result } = renderHook(() => useLoading());
      const { isLoading, operationCount, startLoading, stopLoading, withLoading } = result.current;
      
      expect(isLoading).toBe(false);
      expect(operationCount).toBe(0);
      expect(typeof startLoading).toBe('function');
      expect(typeof stopLoading).toBe('function');
      expect(typeof withLoading).toBe('function');
    });
  });

  describe('startLoading', () => {
    it('should increment operation count and set loading to true', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);
    });

    it('should increment count for multiple operations', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(3);
    });

    it('should not set loading to true if already loading', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
      });

      // Should still be true, just count increased
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(2);
    });
  });

  describe('stopLoading', () => {
    it('should decrement operation count', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);
    });

    it('should set loading to false when count reaches zero', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });

    it('should not set loading to false if count is still positive', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);
    });

    it('should not decrement below zero', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.stopLoading();
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });
  });

  describe('withLoading', () => {
    it('should automatically start and stop loading', async () => {
      const mockFn = () => {
        return Promise.resolve('success');
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        const resultValue = await result.current.withLoading(mockFn);
        expect(resultValue).toBe('success');
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });

    it('should handle async functions', async () => {
      const mockFn = async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'async success';
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        const resultValue = await result.current.withLoading(mockFn);
        expect(resultValue).toBe('async success');
      });

      expect(result.current.isLoading).toBe(false);
    });

    it('should handle function errors', async () => {
      const mockFn = () => {
        return Promise.reject(new Error('Test error'));
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        try {
          await result.current.withLoading(mockFn);
        } catch (err) {
          expect(err).toBeInstanceOf(Error);
        }
      });

      // Loading should still be stopped even on error
      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });

    it('should handle nested withLoading calls', async () => {
      const mockFn1 = async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'result1';
      };

      const mockFn2 = async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'result2';
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        const result1 = await result.current.withLoading(mockFn1);
        const result2 = await result.current.withLoading(mockFn2);
        
        expect(result1).toBe('result1');
        expect(result2).toBe('result2');
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });

    it('should handle concurrent withLoading calls', async () => {
      const mockFn = async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'concurrent success';
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        const [result1, result2, result3] = await Promise.all([
          result.current.withLoading(mockFn),
          result.current.withLoading(mockFn),
          result.current.withLoading(mockFn),
        ]);
        
        expect(result1).toBe('concurrent success');
        expect(result2).toBe('concurrent success');
        expect(result3).toBe('concurrent success');
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });
  });

  describe('Loading State Tracking', () => {
    it('should track loading state correctly across operations', async () => {
      const { result } = renderHook(() => useLoading());
      
      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);

      await act(async () => {
        result.current.startLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);

      await act(async () => {
        result.current.startLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(2);

      await act(async () => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);

      await act(async () => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });

    it('should maintain loading state when operations are added and removed', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        result.current.startLoading();
        result.current.startLoading();
        result.current.startLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(3);

      await act(async () => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(2);

      await act(async () => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);

      await act(async () => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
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
      expect(result.current.operationCount).toBe(0);
    });

    it('should not throw on stopLoading when not loading', async () => {
      const { result } = renderHook(() => useLoading());
      
      expect(() => {
        result.current.stopLoading();
      }).not.toThrow();
    });

    it('should handle withLoading with sync functions', async () => {
      const mockFn = () => {
        return 'sync success';
      };

      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        const resultValue = await result.current.withLoading(mockFn);
        expect(resultValue).toBe('sync success');
      });

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('Integration with Components', () => {
    it('should work with loading indicators', async () => {
      const { result } = renderHook(() => useLoading());
      
      // Simulate component showing loading state
      expect(result.current.isLoading).toBe(false);

      await act(async () => {
        result.current.startLoading();
      });

      // Component would show loading spinner
      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        result.current.stopLoading();
      });

      // Component would hide loading spinner
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle multiple async operations', async () => {
      const { result } = renderHook(() => useLoading());
      
      await act(async () => {
        // Start multiple operations
        result.current.startLoading();
        result.current.startLoading();
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(3);

      // Simulate one operation completing
      await act(async () => {
        result.current.stopLoading();
      });

      // Still loading (2 operations remaining)
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(2);

      // Simulate another operation completing
      await act(async () => {
        result.current.stopLoading();
      });

      // Still loading (1 operation remaining)
      expect(result.current.isLoading).toBe(true);
      expect(result.current.operationCount).toBe(1);

      // Simulate last operation completing
      await act(async () => {
        result.current.stopLoading();
      });

      // No longer loading
      expect(result.current.isLoading).toBe(false);
      expect(result.current.operationCount).toBe(0);
    });
  });
});
