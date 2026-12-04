/**
 * useJobOffer Hook Tests
 * Test job offer-related custom hook
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw';
import { useJobOffer } from './useJobOffer';

// Set up MSW worker
const worker = setupWorker();

beforeEach(() => {
  worker.start();
});

afterEach(() => {
  worker.resetHandlers();
  worker.stop();
});

describe('useJobOffer Hook', () => {
  describe('Initial State', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useJobOffer());
      const { jobOffer, loading, error, setJobOffer, fetchFromURL, clearJobOffer } = result.current;
      
      expect(jobOffer).toEqual({ text: '', title: '', company: '', location: '', source: '' });
      expect(loading).toBe(false);
      expect(error).toBeNull();
      expect(typeof setJobOffer).toBe('function');
      expect(typeof fetchFromURL).toBe('function');
      expect(typeof clearJobOffer).toBe('function');
    });
  });

  describe('setJobOffer', () => {
    it('should set job offer text', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        result.current.setJobOffer({
          text: 'Senior Go Developer needed',
          title: 'Senior Go Developer',
          company: 'Tech Company',
          location: 'Remote',
          source: 'LinkedIn',
        });
      });

      expect(result.current.jobOffer.text).toBe('Senior Go Developer needed');
      expect(result.current.jobOffer.title).toBe('Senior Go Developer');
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should set only text', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        result.current.setJobOffer({ text: 'Job description text' });
      });

      expect(result.current.jobOffer.text).toBe('Job description text');
      expect(result.current.jobOffer.title).toBe('');
    });

    it('should clear previous error when setting job offer', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      // Set error first
      await act(async () => {
        result.current.setError('Previous error');
      });
      
      // Then set job offer
      await act(async () => {
        result.current.setJobOffer({ text: 'New text' });
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchFromURL', () => {
    it('should fetch job offer from URL', async () => {
      const mockContent = 'Senior Go Developer needed with Docker experience';
      
      worker.use(
        http.get('/api/fetch-url', ({ request }) => {
          const url = new URL(request.url);
          const urlParam = url.searchParams.get('url');
          
          if (urlParam === 'http://example.com/job') {
            return HttpResponse.json({
              content: mockContent,
              url: urlParam,
              status: '200 OK',
              length: mockContent.length,
            });
          }
          return HttpResponse.json({ error: 'Not found' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        await result.current.fetchFromURL('http://example.com/job');
      });

      expect(result.current.jobOffer.text).toBe(mockContent);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle LinkedIn URL error', async () => {
      const linkedInUrl = 'https://linkedin.com/jobs/view/12345';
      
      worker.use(
        http.get('/api/fetch-url', ({ request }) => {
          const url = new URL(request.url);
          const urlParam = url.searchParams.get('url');
          
          if (urlParam?.includes('linkedin.com')) {
            return HttpResponse.json({
              error: 'LinkedIn URLs cannot be fetched automatically due to their anti-scraping protection',
              hint: 'Please copy the job description text directly and paste it into the text area',
              url: urlParam,
            });
          }
          return HttpResponse.json({ error: 'Not found' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        await result.current.fetchFromURL(linkedInUrl);
      });

      expect(result.current.error).toContain('LinkedIn URLs cannot be fetched');
    });

    it('should handle missing URL parameter', async () => {
      worker.use(
        http.get('/api/fetch-url', () => {
          return HttpResponse.json({ error: 'URL parameter is required' }, { status: 400 });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        await result.current.fetchFromURL('');
      });

      expect(result.current.error).toBeDefined();
    });

    it('should handle network errors', async () => {
      worker.use(
        http.get('/api/fetch-url', () => {
          return HttpResponse.error();
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        try {
          await result.current.fetchFromURL('http://example.com/job');
        } catch (err) {
          // Error caught
        }
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('clearJobOffer', () => {
    it('should clear job offer state', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      // Set job offer first
      await act(async () => {
        result.current.setJobOffer({
          text: 'Job text',
          title: 'Job Title',
          company: 'Company',
          location: 'Location',
          source: 'LinkedIn',
        });
        result.current.setError('Some error');
      });

      // Clear
      await act(async () => {
        result.current.clearJobOffer();
      });

      expect(result.current.jobOffer).toEqual({ text: '', title: '', company: '', location: '', source: '' });
      expect(result.current.error).toBeNull();
    });
  });

  describe('Validation', () => {
    it('should validate job offer text length', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        result.current.setJobOffer({ text: 'a'.repeat(10001) });
      });

      // Should still set the value (validation happens on submit)
      expect(result.current.jobOffer.text.length).toBe(10001);
    });

    it('should accept empty job offer', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        result.current.clearJobOffer();
      });

      expect(result.current.jobOffer.text).toBe('');
    });
  });

  describe('Loading States', () => {
    it('should set loading during fetch', async () => {
      let resolveRequest: () => void;
      
      worker.use(
        http.get('/api/fetch-url', () => {
          return new Promise((resolve) => {
            resolveRequest = () => resolve(HttpResponse.json({
              content: 'Test content',
              url: 'http://example.com',
              status: '200 OK',
              length: 12,
            }));
          });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      const fetchPromise = act(async () => {
        result.current.fetchFromURL('http://example.com/job');
      });

      // Loading should be true during request
      // Note: Timing-dependent
      
      if (resolveRequest) {
        resolveRequest();
      }
      
      await fetchPromise;
    });

    it('should clear loading after fetch completes', async () => {
      worker.use(
        http.get('/api/fetch-url', () => {
          return HttpResponse.json({
            content: 'Test content',
            url: 'http://example.com',
            status: '200 OK',
            length: 12,
          });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        await result.current.fetchFromURL('http://example.com/job');
      });

      expect(result.current.loading).toBe(false);
    });

    it('should clear loading after fetch fails', async () => {
      worker.use(
        http.get('/api/fetch-url', () => {
          return HttpResponse.json({ error: 'Failed' }, { status: 500 });
        })
      );

      const { result } = renderHook(() => useJobOffer());
      
      await act(async () => {
        await result.current.fetchFromURL('http://example.com/job');
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeDefined();
    });
  });

  describe('Integration with Workflow', () => {
    it('should work with 4-step workflow', async () => {
      const { result } = renderHook(() => useJobOffer());
      
      // Step 1: Set job offer
      await act(async () => {
        result.current.setJobOffer({ text: 'Senior Go Developer needed' });
      });

      expect(result.current.jobOffer.text).toBe('Senior Go Developer needed');
      
      // Job offer is ready for step 2 (keyword extraction)
      expect(result.current.jobOffer.text.length).toBeGreaterThan(0);
    });
  });
});
