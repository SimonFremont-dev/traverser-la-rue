import React, { useState, useCallback } from 'react';
import { useJobOffer } from '../../hooks';
import { Card, Button, Input } from '../common';

/** URL fetcher props */
export interface UrlFetcherProps {
  onSuccess?: (url: string, content: string) => void;
  className?: string;
}

/**
 * Component for fetching job offer text from a URL.
 *
 * @example
 * ```tsx
 * <UrlFetcher onSuccess={(url, content) => console.log('Fetched:', url)} />
 * ```
 */
export function UrlFetcher({ onSuccess, className = '' }: UrlFetcherProps) {
  const { loadFromURL } = useJobOffer();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await loadFromURL(url);
      onSuccess?.(url, response.content);
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Failed to fetch URL');
    } finally {
      setIsLoading(false);
    }
  }, [url, loadFromURL, onSuccess]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <h2 className="text-lg font-semibold text-slate-900">Fetch from URL</h2>

      <Input
        label="Job Offer URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="https://example.com/job-posting"
        error={error || undefined}
        leftIcon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
            />
          </svg>
        }
      />

      <div className="flex items-center justify-end gap-3">
        <Button variant="primary" onClick={handleSubmit} isLoading={isLoading}>
          Fetch Job Offer
        </Button>
      </div>
    </Card>
  );
}

export default UrlFetcher;
