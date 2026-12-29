import './StatusPanel.css';

interface StatusPanelProps {
  variant: 'loading' | 'empty' | 'error';
  /** error 时必须传（展示给用户的错误文案）；loading / empty 可选 */
  message?: string;
  /** 只有传了才显示「重试」按钮 */
  onRetry?: () => void;
}

const LOADING_LINES = ['不要心急，也就是说...', '正在加载呢。'];
const EMPTY_LINES = ['没有意义的，也就是说...', '这里什么都没有哦。'];

/**
 * 纯展示组件：
 *   loading —— 沿用原来的两行文案
 *   empty   —— 沿用原来的「这里什么都没有哦」
 *   error   —— 提示 + 可选「重试」按钮（这是这次新加的）
 * 它不负责发请求；状态由 useRequest 给出。
 */
function StatusPanel({ variant, message, onRetry }: StatusPanelProps) {
  if (variant === 'error') {
    return (
      <div className="status-message status-panel status-panel--error" role="alert">
        <div className="status-panel__icon" aria-hidden="true">
          !
        </div>
        <div className="status-panel__message">{message || '加载失败，请稍后再试'}</div>
        {onRetry && (
          <button type="button" className="status-panel__retry" onClick={onRetry}>
            重试
          </button>
        )}
      </div>
    );
  }

  const lines = variant === 'loading' ? LOADING_LINES : EMPTY_LINES;

  return (
    <div
      className={`status-message status-panel status-panel--${variant}`}
      aria-busy={variant === 'loading'}
    >
      <div className="status-panel__lines">
        {lines.map((line) => (
          <div className="status-panel__line" key={line}>
            {line}
          </div>
        ))}
      </div>
      {message && <div className="status-panel__message">{message}</div>}
    </div>
  );
}

export default StatusPanel;
