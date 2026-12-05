/**
 * useApi Hook Tests
 * Tests the generic API hook: useApi() -> { data, loading, error, request, reset }
 * request(method, url, requestData?, config?) talks to the axios instance (baseURL '/api'),
 * so MSW handlers live under /api/*. Note: axios get/delete only take (url, config),
 * so the hook's config argument is effectively applied for post/put/patch.
 */

import { describe, it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/setup';
import { useApi } from './useApi';

describe('useApi Hook', () => {
  describe('Initial State', () => {
    it('should return initial state with data null, loading false, error null, and request/reset functions', () => {
      const { result } = renderHook(() => useApi());

      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(typeof result.current.request).toBe('function');
      expect(typeof result.current.reset).toBe('function');
    });
  });

  describe('request', () => {
    it('should make a GET request and store the response data', async () => {
      server.use(
        http.get('/api/test', () => {
          return HttpResponse.json({ message: 'success' });
        })
      );

      const { result } = renderHook(() => useApi<{ message: string }>());

      let returned: unknown;
      await act(async () => {
        returned = await result.current.request('get', '/test');
      });

      expect(returned).toEqual({ message: 'success' });
      expect(result.current.data).toEqual({ message: 'success' });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should make a POST request with data', async () => {
      server.use(
        http.post('/api/test', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({ received: body });
        })
      );

      const { result } = renderHook(() => useApi<{ received: unknown }>());

      await act(async () => {
        await result.current.request('post', '/test', { test: 'data' });
      });

      expect(result.current.data).toEqual({ received: { test: 'data' } });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should make a PUT request with data', async () => {
      server.use(
        http.put('/api/test/1', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({ id: 1, ...(body as object) });
        })
      );

      const { result } = renderHook(() => useApi<{ id: number; name: string }>());

      await act(async () => {
        await result.current.request('put', '/test/1', { name: 'Updated' });
      });

      expect(result.current.data).toEqual({ id: 1, name: 'Updated' });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should make a DELETE request', async () => {
      server.use(
        http.delete('/api/test/1', () => {
          return HttpResponse.json({ deleted: true });
        })
      );

      const { result } = renderHook(() => useApi<{ deleted: boolean }>());

      await act(async () => {
        await result.current.request('delete', '/test/1');
      });

      expect(result.current.data).toEqual({ deleted: true });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle HTTP errors: set error, keep data null, rethrow; reset() restores initial state', async () => {
      server.use(
        http.get('/api/test', () => {
          return HttpResponse.json({ error: 'Not found' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useApi());

      await act(async () => {
        await expect(result.current.request('get', '/test')).rejects.toThrow('Not found');
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Not found');
      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);

      act(() => {
        result.current.reset();
      });
      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle network errors', async () => {
      server.use(
        http.get('/api/test', () => {
          return HttpResponse.error();
        })
      );

      const { result } = renderHook(() => useApi());

      await act(async () => {
        await expect(result.current.request('get', '/test')).rejects.toThrow(
          'Network error. Please check your connection.'
        );
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
    });

    it('should set loading true while the request is in flight', async () => {
      let resolveRequest: ((response: Response) => void) | undefined;
      server.use(
        http.get('/api/test', () => {
          return new Promise<Response>((resolve) => {
            resolveRequest = resolve;
          });
        })
      );

      const { result } = renderHook(() => useApi<{ message: string }>());

      let promise!: Promise<unknown>;
      act(() => {
        promise = result.current.request('get', '/test');
      });

      // Wait until the request actually reaches the MSW handler
      await waitFor(() => expect(resolveRequest).toBeDefined());
      expect(result.current.loading).toBe(true);
      expect(result.current.data).toBeNull();

      await act(async () => {
        resolveRequest!(HttpResponse.json({ message: 'delayed' }));
        await promise;
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toEqual({ message: 'delayed' });
    });
  });

  describe('Multiple Requests', () => {
    it('should handle sequential requests and keep only the latest data', async () => {
      server.use(
        http.get('/api/test1', () => HttpResponse.json({ data: 'response1' })),
        http.get('/api/test2', () => HttpResponse.json({ data: 'response2' }))
      );

      const { result } = renderHook(() => useApi<{ data: string }>());

      await act(async () => {
        await result.current.request('get', '/test1');
      });
      expect(result.current.data).toEqual({ data: 'response1' });
      expect(result.current.error).toBeNull();

      await act(async () => {
        await result.current.request('get', '/test2');
      });
      expect(result.current.data).toEqual({ data: 'response2' });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('Request Config (applied for post/put/patch)', () => {
    it('should include custom headers passed via axios config', async () => {
      let receivedHeader: string | null = null;
      server.use(
        http.post('/api/test', ({ request }) => {
          receivedHeader = request.headers.get('x-custom-header');
          return HttpResponse.json({ ok: true });
        })
      );

      const { result } = renderHook(() => useApi<{ ok: boolean }>());

      await act(async () => {
        await result.current.request(
          'post',
          '/test',
          {},
          {
            headers: { 'X-Custom-Header': 'custom-value' },
          }
        );
      });

      expect(receivedHeader).toBe('custom-value');
      expect(result.current.data).toEqual({ ok: true });
    });

    it('should send URL params passed via axios config', async () => {
      let receivedParam: string | null = null;
      server.use(
        http.post('/api/test', ({ request }) => {
          const url = new URL(request.url);
          receivedParam = url.searchParams.get('param');
          return HttpResponse.json({ ok: true });
        })
      );

      const { result } = renderHook(() => useApi<{ ok: boolean }>());

      await act(async () => {
        await result.current.request('post', '/test', {}, { params: { param: 'value' } });
      });

      expect(receivedParam).toBe('value');
      expect(result.current.data).toEqual({ ok: true });
    });
  });
});
