/**
 * useJobOffer Hook Tests
 * Real API: useJobOffer() -> { jobOfferText, loadFromURL, loadFromText,
 * extractKeywordsFromJobOffer, processJobOffer, hasJobOffer, getCharacterCount,
 * getWordCount, resetJobOffer }.
 * Keywords/loading/error/toast state lives in the nested zustand store.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/setup';
import { useJobOffer } from './useJobOffer';
import useAppStore from '../stores/useAppStore';
import type { KeywordExtractionResponse, MatchResponse, UrlFetchResponse } from '../types';

const SAMPLE_CONTENT =
  'Sample job offer text: We are hiring a Senior Developer with experience in Go, Python, and Docker.';

describe('useJobOffer Hook', () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  describe('Initial State', () => {
    it('should return empty text, helper values of zero, and all action functions', () => {
      const { result } = renderHook(() => useJobOffer());

      expect(result.current.jobOfferText).toBe('');
      expect(result.current.hasJobOffer()).toBe(false);
      expect(result.current.getCharacterCount()).toBe(0);
      expect(result.current.getWordCount()).toBe(0);
      expect(typeof result.current.loadFromURL).toBe('function');
      expect(typeof result.current.loadFromText).toBe('function');
      expect(typeof result.current.extractKeywordsFromJobOffer).toBe('function');
      expect(typeof result.current.processJobOffer).toBe('function');
      expect(typeof result.current.resetJobOffer).toBe('function');
    });
  });

  describe('loadFromText', () => {
    it('should set the job offer text in the store', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Senior Go Developer needed');
      });

      expect(result.current.jobOfferText).toBe('Senior Go Developer needed');
      expect(useAppStore.getState().jobOffer.text).toBe('Senior Go Developer needed');
      expect(result.current.hasJobOffer()).toBe(true);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some((t) => t.type === 'success' && t.message === 'Job offer text loaded')
      ).toBe(true);
    });

    it('should clear previously extracted keywords', async () => {
      useAppStore.getState().keywords.setItems(['Go', 'Docker']);
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('New job text');
      });

      expect(useAppStore.getState().keywords.items).toEqual([]);
    });
  });

  describe('loadFromURL', () => {
    it('should fetch job offer content from a URL and store it as text', async () => {
      const { result } = renderHook(() => useJobOffer());

      let returned: UrlFetchResponse | undefined;
      await act(async () => {
        returned = await result.current.loadFromURL('http://example.com/job');
      });

      // Default MSW handler returns SAMPLE_CONTENT for non-LinkedIn URLs
      expect(returned?.content).toBe(SAMPLE_CONTENT);
      expect(result.current.jobOfferText).toBe(SAMPLE_CONTENT);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(useAppStore.getState().error.message).toBeNull();
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === 'Job offer loaded from URL'
          )
      ).toBe(true);
    });

    it('should throw when the fetched response contains an error (e.g. LinkedIn)', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        await expect(
          result.current.loadFromURL('https://linkedin.com/jobs/view/12345')
        ).rejects.toThrow('LinkedIn URLs cannot be fetched automatically');
      });

      expect(result.current.jobOfferText).toBe('');
      expect(useAppStore.getState().error.message).toContain('LinkedIn URLs cannot be fetched');
      expect(useAppStore.getState().error.details).toBe('Failed to fetch job offer from URL');
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });

    it('should reject when the URL parameter is missing', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        await expect(result.current.loadFromURL('')).rejects.toThrow('URL parameter is required');
      });

      expect(useAppStore.getState().error.message).toBe('URL parameter is required');
      expect(result.current.jobOfferText).toBe('');
    });

    it('should reject with a network error message on connection failure', async () => {
      server.use(
        http.get('/api/fetch-url', () => {
          return HttpResponse.error();
        })
      );

      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        await expect(result.current.loadFromURL('http://example.com/job')).rejects.toThrow(
          'Network error. Please check your connection.'
        );
      });

      expect(useAppStore.getState().error.message).toBe(
        'Network error. Please check your connection.'
      );
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });

    it('should set global loading with a message while fetching', async () => {
      let resolveRequest: ((response: Response) => void) | undefined;
      server.use(
        http.get('/api/fetch-url', () => {
          return new Promise<Response>((resolve) => {
            resolveRequest = resolve;
          });
        })
      );

      const { result } = renderHook(() => useJobOffer());

      let promise!: Promise<UrlFetchResponse>;
      act(() => {
        promise = result.current.loadFromURL('http://example.com/job');
      });

      // Wait until the request actually reaches the MSW handler
      await waitFor(() => expect(resolveRequest).toBeDefined());
      expect(useAppStore.getState().loading.isLoading).toBe(true);
      expect(useAppStore.getState().loading.message).toBe('Fetching job offer from URL...');

      await act(async () => {
        resolveRequest!(
          HttpResponse.json({
            content: 'Text',
            url: 'http://example.com/job',
            status: '200 OK',
            length: 4,
          })
        );
        await promise;
      });

      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(result.current.jobOfferText).toBe('Text');
    });
  });

  describe('extractKeywordsFromJobOffer', () => {
    it('should extract keywords from the loaded text and store them', async () => {
      const keywords = ['senior', 'developer', 'experience'];
      server.use(
        http.post('/api/extract-keywords', async ({ request }) => {
          const body = (await request.json()) as { text: string };
          expect(body.text).toContain('Go');
          return HttpResponse.json({ keywords } satisfies KeywordExtractionResponse);
        })
      );

      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Looking for a Go developer with experience');
      });

      let returned: KeywordExtractionResponse | undefined;
      await act(async () => {
        returned = await result.current.extractKeywordsFromJobOffer();
      });

      expect(returned).toEqual({ keywords });
      expect(useAppStore.getState().keywords.items).toEqual(keywords);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === `Extracted ${keywords.length} keyword(s)`
          )
      ).toBe(true);
    });

    it('should throw when there is no job offer text', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        await expect(result.current.extractKeywordsFromJobOffer()).rejects.toThrow(
          'No job offer text to extract keywords from'
        );
      });

      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'error' && t.message === 'No job offer text to extract keywords from'
          )
      ).toBe(true);
    });

    it('should set the store error and rethrow when extraction fails', async () => {
      server.use(
        http.post('/api/extract-keywords', () =>
          HttpResponse.json({ error: 'Extractor unavailable' }, { status: 500 })
        )
      );

      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Some job text');
      });

      await act(async () => {
        await expect(result.current.extractKeywordsFromJobOffer()).rejects.toThrow(
          'Extractor unavailable'
        );
      });

      expect(useAppStore.getState().error.message).toBe('Extractor unavailable');
      expect(useAppStore.getState().error.details).toBe('Failed to extract keywords');
      expect(useAppStore.getState().keywords.items).toEqual([]);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('processJobOffer', () => {
    it('should process the loaded job offer and store unmatched keywords', async () => {
      const match: MatchResponse = {
        matched_skills: [],
        unmatched_keywords: ['Go', 'Kubernetes'],
        missing_skills: [],
      };
      server.use(
        http.post('/api/job-offers/process', async ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('profile_id')).toBe('1');
          const body = (await request.json()) as { raw_content?: string };
          expect(body.raw_content).toContain('Go');
          return HttpResponse.json({ match, resume: 'Generated CV text' });
        })
      );

      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Job offer mentioning Go and Kubernetes');
      });

      let returned: { keywords: string[]; match: unknown; resume: string } | undefined;
      await act(async () => {
        returned = await result.current.processJobOffer(1);
      });

      expect(returned).toEqual({
        keywords: ['Go', 'Kubernetes'],
        match,
        resume: 'Generated CV text',
      });
      expect(useAppStore.getState().keywords.items).toEqual(['Go', 'Kubernetes']);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === 'Job offer processed successfully'
          )
      ).toBe(true);
    });

    it('should throw when there is no job offer text to process', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        await expect(result.current.processJobOffer(1)).rejects.toThrow(
          'No job offer text to process'
        );
      });
    });
  });

  describe('Helpers and reset', () => {
    it('should compute hasJobOffer, character count and word count', async () => {
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Hello world test');
      });

      expect(result.current.hasJobOffer()).toBe(true);
      expect(result.current.getCharacterCount()).toBe(16);
      expect(result.current.getWordCount()).toBe(3);
    });

    it('resetJobOffer should clear the text and the keywords', async () => {
      useAppStore.getState().keywords.setItems(['Go']);
      const { result } = renderHook(() => useJobOffer());

      await act(async () => {
        result.current.loadFromText('Some job offer');
      });
      expect(result.current.jobOfferText).toBe('Some job offer');

      await act(async () => {
        result.current.resetJobOffer();
      });

      expect(result.current.jobOfferText).toBe('');
      expect(useAppStore.getState().keywords.items).toEqual([]);
      expect(result.current.hasJobOffer()).toBe(false);
      expect(result.current.getWordCount()).toBe(0);
    });
  });
});
