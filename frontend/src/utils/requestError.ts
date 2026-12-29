/**
 * HTTP 错误分类。
 *
 * 纯函数，不依赖 React：输入各种抛出来的错误，输出前端能直接用的统一结构。
 * 为什么需要它：fetch 只有"网络层失败"才会 reject；404/500 不会抛异常，
 * 所以页面要自己按 res.ok / res.status 判断，再用这里翻译成用户能看懂的话。
 */

export type ErrorKind =
  | 'unauthorized' // 401：未登录 / token 过期
  | 'forbidden'    // 403：已登录但没权限
  | 'notFound'     // 404：资源不存在
  | 'tooMany'      // 429：请求太频繁
  | 'server'       // 5xx：服务端异常
  | 'network'      // fetch 抛 TypeError（断网 / 服务不可达）
  | 'unknown';

export interface RequestError {
  kind: ErrorKind;
  /** 给用户看的话 */
  message: string;
  /** 能不能重试（404 重试也没用，500 值得重试） */
  retriable: boolean;
  /** HTTP 状态码（网络错误时没有） */
  status?: number;
}

/** 带状态码的错误：页面在 !res.ok 时 throw new HttpError(res.status) */
export class HttpError extends Error {
  status: number;

  constructor(status: number, message?: string) {
    super(message ?? `HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

const STATUS_MESSAGES: Record<number, { kind: ErrorKind; message: string; retriable: boolean }> = {
  401: { kind: 'unauthorized', message: '登录已过期，请重新登录', retriable: false },
  403: { kind: 'forbidden', message: '没有权限访问', retriable: false },
  404: { kind: 'notFound', message: '内容不存在或已被删除', retriable: false },
  429: { kind: 'tooMany', message: '请求太频繁，请稍后再试', retriable: true },
};

/** 把任意错误转成 RequestError */
export function toRequestError(err: unknown): RequestError {
  if (err instanceof HttpError) {
    const mapped = STATUS_MESSAGES[err.status];
    if (mapped) {
      return { ...mapped, status: err.status };
    }
    if (err.status >= 500) {
      return {
        kind: 'server',
        message: '服务暂时不可用，请稍后再试',
        retriable: true,
        status: err.status,
      };
    }
    return {
      kind: 'unknown',
      message: err.message || '请求失败',
      retriable: true,
      status: err.status,
    };
  }

  // fetch 在网络层失败时通常抛 TypeError: Failed to fetch
  if (
    err instanceof TypeError ||
    (err instanceof Error && /failed to fetch|networkerror|load failed/i.test(err.message))
  ) {
    return {
      kind: 'network',
      message: '网络连接失败，请检查网络后重试',
      retriable: true,
    };
  }

  if (err instanceof Error) {
    return { kind: 'unknown', message: err.message || '未知错误', retriable: true };
  }

  return { kind: 'unknown', message: '未知错误，请稍后再试', retriable: true };
}
