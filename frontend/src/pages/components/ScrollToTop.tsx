import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * 路由切换（或切换顶部分区）时，把页面滚动位置归零。
 *
 * 为什么不是只 window.scrollTo：
 *   本项目的滚动可能发生在 window，也可能发生在内部的滚动容器
 *   （.content-part 自带 ::-webkit-scrollbar 样式，说明它自己滚动）。
 *   所以这里把常见容器一起重置，避免"换了页面但还停在半中间"。
 */
const SCROLL_CONTAINERS = [
  '.content',        // 真正的滚动容器（.all 锁死 100vh，由它内部滚动）
  '.content-part',
  '.chat-area',
  '.main-content',
  '.sidebar',
];

function resetScroll() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  SCROLL_CONTAINERS.forEach((selector) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      el.scrollTop = 0;
    });
  });
}

export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    // 等 DOM 更新完再滚，否则可能滚的是旧页面
    const id = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(id);
  }, [pathname, search]);

  return null;
}
