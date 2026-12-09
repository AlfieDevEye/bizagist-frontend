import { useEffect, useRef, useState } from 'react';

export function useAsync(load, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.resolve()
      .then(() => load())
      .then((result) => {
        if (active && currentRequest === requestId.current) setData(result);
      })
      .catch((loadError) => {
        if (active && currentRequest === requestId.current) setError(loadError);
      })
      .finally(() => {
        if (active && currentRequest === requestId.current) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [...dependencies, attempt]);

  const retry = () => setAttempt((value) => value + 1);
  return { data, loading, error, retry };
}

export const useFetch = useAsync;
