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
  const requestInFlight = useRef<{path: string; id: number} | null>(null);
  const requestId = useRef(0);
  const loadedPath = useRef(path);

  const fetchPage = useCallback(async (nextPage: number, replace: boolean) => {
    if (requestInFlight.current?.path === path) return;
    const id = ++requestId.current;
    requestInFlight.current = {path, id};
    if (loadedPath.current !== path) {
      setData([]); setPage(0); setTotalCount(0); setTotalPages(1);
      loadedPath.current = path;
    }
    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const result = await apiCollectionRequest<T>(withQuery(path, {'page[number]': nextPage, 'page[size]': pageSize}));
      if (requestInFlight.current?.id !== id) return;
      setData((current) => replace ? result.data : [...current, ...result.data]);
      setPage(nextPage);
      setTotalPages(result.meta.pages ?? result.meta.total_pages ?? nextPage);
      setTotalCount(result.meta.total ?? result.meta.total_count ?? result.data.length);
    } catch (value) {
      if (requestInFlight.current?.id !== id) return;
      setError(value instanceof Error ? value.message : 'Could not load data');
    } finally {
      if (requestInFlight.current?.id === id) {
        requestInFlight.current = null;
        setLoading(false);
        setLoadingMore(false);
      }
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
