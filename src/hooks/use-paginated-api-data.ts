import {useCallback, useEffect, useRef, useState} from 'react';
import {apiCollectionRequest, withQuery} from '@/lib/api';

export function usePaginatedApiData<T>(path: string, pageSize = 20) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const requestInFlight = useRef(false);

  const fetchPage = useCallback(async (nextPage: number, replace: boolean) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const result = await apiCollectionRequest<T>(withQuery(path, {'page[number]': nextPage, 'page[size]': pageSize}));
      setData((current) => replace ? result.data : [...current, ...result.data]);
      setPage(nextPage);
      setTotalPages(result.meta.pages ?? result.meta.total_pages ?? nextPage);
      setTotalCount(result.meta.total ?? result.meta.total_count ?? result.data.length);
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Could not load data');
    } finally {
      requestInFlight.current = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [pageSize, path]);

  const refresh = useCallback(() => fetchPage(1, true), [fetchPage]);
  const loadMore = useCallback(() => {
    if (!loading && !loadingMore && page < totalPages) void fetchPage(page + 1, false);
  }, [fetchPage, loading, loadingMore, page, totalPages]);

  useEffect(() => {
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  return {data, loading, loadingMore, error, refresh, loadMore, hasMore: page < totalPages, totalCount};
}
