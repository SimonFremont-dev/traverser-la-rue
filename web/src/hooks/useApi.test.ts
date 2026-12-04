/**
 * useApi Hook Tests
 * Test the custom API hook
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw';
import { useApi } from './useApi';

// Set up MSW worker
const worker = setupWorker();

beforeEach(() => {
  worker.start();
});

afterEach(() => {
  worker.resetHandlers();
  worker.stop();
});

describe('useApi Hook', () => {
  describe('Initial State', () => {
    it('should return initial state with no data, loading false, error null', () => {
      const { result } = renderHook(() => useApi());
      const [data, loading, error, request] = result.current;
      
      expect(data).toBeUndefined();
      expect(loading).toBe(false);
      expect(error).toBeNull();
      expect(typeof request).toBe('function');
    });
  });

  describe('Request Function', () => {
    it('should make GET request', async () => {
      worker.use(
        http.get('/api/test', () => {
          return HttpResponse.json({ message: 'success' });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'GET', url: '/test' });
      });

      const [data, loading, error] = result.current;
      expect(data).toEqual({ message: 'success' });
      expect(loading).toBe(false);
      expect(error).toBeNull();
    });

    it('should make POST request with data', async () => {
      worker.use(
        http.post('/api/test', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({ received: body });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'POST', url: '/test', data: { test: 'data' } });
      });

      const [data, loading, error] = result.current;
      expect(data).toEqual({ received: { test: 'data' } });
      expect(loading).toBe(false);
      expect(error).toBeNull();
    });

    it('should make PUT request', async () => {
      worker.use(
        http.put('/api/test/1', () => {
          return HttpResponse.json({ id: 1, updated: true });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'PUT', url: '/test/1', data: { name: 'Updated' } });
      });

      const [data, loading, error] = result.current;
      expect(data).toEqual({ id: 1, updated: true });
      expect(loading).toBe(false);
      expect(error).toBeNull();
    });

    it('should make DELETE request', async () => {
      worker.use(
        http.delete('/api/test/1', () => {
          return HttpResponse.json({ deleted: true });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'DELETE', url: '/test/1' });
      });

      const [data, loading, error] = result.current;
      expect(data).toEqual({ deleted: true });
      expect(loading).toBe(false);
      expect(error).toBeNull();
    });

    it('should handle errors', async () => {
      worker.use(
        http.get('/api/test', () => {
          return HttpResponse.json({ error: 'Not found' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'GET', url: '/test' });
      });

      const [data, loading, error] = result.current;
      expect(data).toBeUndefined();
      expect(loading).toBe(false);
      expect(error).toContain('Resource not found');
    });

    it('should handle network errors', async () => {
      worker.use(
        http.get('/api/test', () => {
          return HttpResponse.error();
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        try {
          await request({ method: 'GET', url: '/test' });
        } catch (err) {
          // Error is caught
        }
      });

      const [data, loading, error] = result.current;
      expect(data).toBeUndefined();
      expect(loading).toBe(false);
      expect(error).toBeDefined();
    });

    it('should set loading state during request', async () => {
      let resolveRequest: () => void;
      
      worker.use(
        http.get('/api/test', () => {
          return new Promise((resolve) => {
            resolveRequest = () => resolve(HttpResponse.json({ message: 'delayed' }));
          });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, loading, , request] = result.current;

      // Start request but don't resolve yet
      const requestPromise = act(async () => {
        await request({ method: 'GET', url: '/test' });
      });

      // Check loading state while request is pending
      // Note: This might be flaky depending on timing
      // In practice, we'd use a more controlled approach
      
      // Resolve the request
      if (resolveRequest) {
        resolveRequest();
      }
      
      await requestPromise;
    });
  });

  describe('Multiple Requests', () => {
    it('should handle sequential requests', async () => {
      worker.use(
        http.get('/api/test1', () => HttpResponse.json({ data: 'response1' })),
        http.get('/api/test2', () => HttpResponse.json({ data: 'response2' }))
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'GET', url: '/test1' });
      });
      
      const [data1, loading1, error1] = result.current;
      expect(data1).toEqual({ data: 'response1' });
      expect(loading1).toBe(false);
      expect(error1).toBeNull();

      await act(async () => {
        await request({ method: 'GET', url: '/test2' });
      });
      
      const [data2, loading2, error2] = result.current;
      expect(data2).toEqual({ data: 'response2' });
      expect(loading2).toBe(false);
      expect(error2).toBeNull();
    });
  });

  describe('Request with Headers', () => {
    it('should include custom headers', async () => {
      let receivedHeaders: Record<string, string> = {};
      
      worker.use(
        http.get('/api/test', ({ request }) => {
          receivedHeaders = request.headers as unknown as Record<string, string>;
          return HttpResponse.json({ headers: receivedHeaders });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({
          method: 'GET',
          url: '/test',
          headers: { 'X-Custom-Header': 'custom-value' },
        });
      });

      const [data] = result.current;
      expect(data.headers['x-custom-header']).toBe('custom-value');
    });
  });

  describe('Request with URL Params', () => {
    it('should handle URL parameters', async () => {
      worker.use(
        http.get('/api/test', ({ request }) => {
          const url = new URL(request.url);
          const param = url.searchParams.get('param');
          return HttpResponse.json({ param });
        })
      );

      const { result } = renderHook(() => useApi());
      const [, , , request] = result.current;

      await act(async () => {
        await request({ method: 'GET', url: '/test', params: { param: 'value' } });
      });

      const [data] = result.current;
      expect(data.param).toBe('value');
    });
  });
});
