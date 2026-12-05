import { useCallback } from 'react';
import useAppStore, { showSuccessToast, showErrorToast } from '../stores/useAppStore';
import { urlApi, jobOfferApi, keywordApi } from '../services/api';
import { UrlFetchResponse, KeywordExtractionResponse, JobOffer } from '../types';

/**
 * Hook for managing job offer operations including:
 * - Loading job offers from URL
 * - Loading job offers from text
 * - Extracting keywords from job offer text
 */
export function useJobOffer() {
  const { text, setText, clear: clearJobOffer } = useAppStore((state) => state.jobOffer);
  const { setItems: setKeywords, clear: clearKeywords } = useAppStore((state) => state.keywords);
  const { setLoading } = useAppStore((state) => state.loading);
  const { clearError, setError } = useAppStore((state) => state.error);

  /**
   * Load job offer text from a URL
   * @param url - URL to fetch job offer from
   * @returns Fetched content
   */
  const loadFromURL = useCallback(
    async (url: string): Promise<UrlFetchResponse> => {
      setLoading(true, 'Fetching job offer from URL...');
      clearError();

      try {
        const response = await urlApi.fetch(url);

        if (response.error) {
          throw new Error(response.error);
        }

        // Set the fetched text
        setText(response.content);

        // Clear previous keywords
        clearKeywords();

        setLoading(false);
        showSuccessToast('Job offer loaded from URL');
        return response;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to fetch job offer from URL');
        showErrorToast(error.message || 'Failed to fetch job offer from URL');
        setLoading(false);
        throw error;
      }
    },
    [setText, clearKeywords, setLoading, clearError, setError]
  );

  /**
   * Load job offer text directly
   * @param content - Job offer text content
   */
  const loadFromText = useCallback(
    (content: string): void => {
      setText(content);
      clearKeywords();
      showSuccessToast('Job offer text loaded');
    },
    [setText, clearKeywords]
  );

  /**
   * Extract keywords from the current job offer text
   * @returns Extracted keywords
   */
  const extractKeywordsFromJobOffer = useCallback(async (): Promise<KeywordExtractionResponse> => {
    if (!text || text.trim().length === 0) {
      showErrorToast('No job offer text to extract keywords from');
      throw new Error('No job offer text to extract keywords from');
    }

    setLoading(true, 'Extracting keywords from job offer...');
    clearError();

    try {
      const response = await keywordApi.extract(text);
      setKeywords(response.keywords);
      setLoading(false);
      showSuccessToast(`Extracted ${response.keywords.length} keyword(s)`);
      return response;
    } catch (err) {
      const error = err as Error;
      setError(error.message, 'Failed to extract keywords');
      showErrorToast(error.message || 'Failed to extract keywords');
      setLoading(false);
      throw error;
    }
  }, [text, setKeywords, setLoading, clearError, setError]);

  /**
   * Process job offer through the full pipeline:
   * 1. Extract keywords
   * 2. Match against profile
   * 3. Generate resume
   * @param profileId - Profile ID to use
   * @returns Processed data
   */
  const processJobOffer = useCallback(
    async (
      profileId: number
    ): Promise<{
      keywords: string[];
      match: unknown;
      resume: string;
    }> => {
      if (!text || text.trim().length === 0) {
        showErrorToast('No job offer text to process');
        throw new Error('No job offer text to process');
      }

      setLoading(true, 'Processing job offer...');
      clearError();

      try {
        const jobOffer: JobOffer = {
          id: 0,
          title: 'Processed Job Offer',
          raw_content: text,
        };

        const result = await jobOfferApi.process(jobOffer, profileId);

        // Set keywords from match
        // Note: This is a simplified approach; adjust based on actual API response
        if (result.match.unmatched_keywords) {
          setKeywords(result.match.unmatched_keywords);
        }

        setLoading(false);
        showSuccessToast('Job offer processed successfully');
        return {
          keywords: result.match.unmatched_keywords || [],
          match: result.match,
          resume: result.resume,
        };
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to process job offer');
        showErrorToast(error.message || 'Failed to process job offer');
        setLoading(false);
        throw error;
      }
    },
    [text, setKeywords, setLoading, clearError, setError]
  );

  /**
   * Check if job offer text is loaded
   * @returns Boolean indicating if job offer is loaded
   */
  const hasJobOffer = useCallback((): boolean => {
    return text.trim().length > 0;
  }, [text]);

  /**
   * Get character count of job offer text
   * @returns Character count
   */
  const getCharacterCount = useCallback((): number => {
    return text.length;
  }, [text]);

  /**
   * Get word count of job offer text
   * @returns Word count
   */
  const getWordCount = useCallback((): number => {
    return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  }, [text]);

  /**
   * Clear job offer and related data
   */
  const resetJobOffer = useCallback((): void => {
    clearJobOffer();
    clearKeywords();
  }, [clearJobOffer, clearKeywords]);

  return {
    // State
    jobOfferText: text,

    // Loaders
    loadFromURL,
    loadFromText,

    // Processing
    extractKeywordsFromJobOffer,
    processJobOffer,

    // Helpers
    hasJobOffer,
    getCharacterCount,
    getWordCount,

    // Reset
    resetJobOffer,
  };
}

export default useJobOffer;
