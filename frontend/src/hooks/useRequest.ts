import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { toRequestError } from '../utils/requestError';
import type { RequestError } from '../utils/requestError';

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseRequestOptions {
  /** false 时不发请求（例如首页的 css / video 分区） */
  enabled?: boolean;
}

export interface UseRequestResult<T> {
  status: RequestStatus;
  data: T | undefined;
  error: RequestError | null;
  /** 重新执行同一次请求 */
  retry: () => void;
  /** 给乐观更新用：点赞后可以先改本地数据，失败再改回来 */
  setData: Dispatch<SetStateAction<T | undefined>>;
}

/**
 * 用法：
 *   const { status, data, error, retry, setData } = useRequest(
 *     async (signal) => {
 *       const res = await fetch('/api/essay', { signal });
 *       if (!res.ok) throw new HttpError(res.status);
 *       return res.json();
 *     },
 *     [section],                      // 这些值变了就重新请求
 *     { enabled: section === 'essay' }
 *   );
 *
 * 它替你管三件事：
 *   1. loading -> success / error 的状态流转
 *   2. 组件卸载（或依赖变化）时取消旧请求，防止旧数据覆盖新数据
 *   3. retry
 */
export function useRequest<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: unknown[] = [],
  options: UseRequestOptions = {}
): UseRequestResult<T> {
  const { enabled = true } = options;

  const [status, setStatus] = useState<RequestStatus>(enabled ? 'loading' : 'idle');
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<RequestError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // fetcher 通常是每次渲染都新建的函数。如果直接把它放进 useEffect 依赖，
  // 就会"每次渲染都重新请求"死循环。用 ref 存最新的一份，只让 deps 决定何时请求。
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setError(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false; // 组件已卸载或依赖已变化 → 丢弃这个请求的结果

    setStatus('loading');
    setError(null);

    fetcherRef.current(controller.signal)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setStatus('success');
      })
      .catch((err: any) => {
        // 主动取消（切换页面等）不是错误，不要展示给用户
        if (cancelled || err?.name === 'AbortError') return;
        setError(toRequestError(err));
        setStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey, enabled]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  return { status, data, error, retry, setData };
}
