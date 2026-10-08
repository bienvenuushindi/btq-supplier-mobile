import {useCallback, useEffect, useState} from 'react';
import {apiRequest} from '@/lib/api';

export function useApiData<T>(path: string | null, initialData: T) {
  const [data, setData] = useState<T>(initialData);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true); setError('');
    try { setData(await apiRequest<T>(path)); }
    catch (value) { setError(value instanceof Error ? value.message : 'Could not load data'); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);
  return {data, loading, error, refresh: load};
}
