import { useState, useCallback } from 'react';
import { AxiosRequestConfig } from 'axios';
import api from '../services/api';

/**
 * Generic API hook for making HTTP requests with loading and error states.
 *
 * @template T - The expected response type
 * @template D - The request data type (defaults to unknown)
 * @returns Object containing data, loading state, error state, and request function
 */
export function useApi<T, D = unknown>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Make a generic API request
   * @param method - HTTP method (GET, POST, PUT, DELETE, etc.)
   * @param url - API endpoint URL
   * @param requestData - Optional request data
   * @param config - Optional Axios config overrides
   * @returns Promise resolving to the response data
   */
  const request = useCallback(
    async (
      method: 'get' | 'post' | 'put' | 'delete' | 'patch',
      url: string,
      requestData?: D,
      config?: AxiosRequestConfig<D>
    ): Promise<T> => {
      setLoading(true);
      setError(null);
      setData(null);

      try {
        const response = await (api[method] as Function)(url, requestData, config);
        const result = response.data as T;
        setData(result);
        setLoading(false);
        return result;
      } catch (err) {
        const error = err as Error;
        setError(error);
        setLoading(false);
        throw error;
      }
    },
    []
  );

  /**
   * Reset the hook state
   */
  const reset = useCallback(() => {
    setData(null);
    setLoading(false);
    setError(null);
  }, []);

  return {
    data,
    loading,
    error,
    request,
    reset,
  };
}

export default useApi;
