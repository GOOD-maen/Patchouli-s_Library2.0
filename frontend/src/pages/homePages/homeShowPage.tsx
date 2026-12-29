import './homeShowPage.css';
import { motion } from 'framer-motion';
import Calendar from '../components/calendar';
import PostCard from '../components/postCard';
import StatusPanel from '../components/StatusPanel';
import { getFullImageUrl } from '../../utils/imageUtils';
import { BASE_URL } from '../../utils/request';
import { authFetch } from '../../utils/request';
import { HttpError } from '../../utils/requestError';
import { useRequest } from '../../hooks/useRequest';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { showToast } from '../components/Toast';

// 三个分区的文案：essay 有内容，css / video 尚未开放
const SECTION_META: Record<string, { title: string; desc: string; note: string }> = {
  css: {
    title: 'CSS 样式分享 · 建设中',
    desc: '这里会收录可复用的 CSS 组件：按钮、卡片、加载动画、布局片段。',
    note: '每个组件都能在页面右侧实时预览源码效果，计划 2027 年初开放。',
  },
  video: {
    title: '视频收藏 · 建设中',
    desc: '这里会收录值得反复看的视频：技术演讲、动画解析、设计参考。',
    note: '以「外链 + 封面 + 一句话推荐理由」的形式呈现，不托管视频文件。',
  },
};


// 后端返回的文章结构（包含作者对象）
interface Essay {
  id: string;
  title: string;
  content: string;
  summary: string;
  coverUrl: string;
  createdAt: string;
  updatedAt: string;
  views: number;
  likes: number;
  /** 当前登录用户是否已点赞 */
  liked?: boolean;
  /** 评论总数 */
  commentCount?: number;
  author: {
    id: number;
    username: string;
    avatar: string;
  };
}

function BlankFillingLayer() {
  return (
    <motion.div
      className="blankFillingOutside"
      initial={{ minHeight: '750px' }}
      animate={{ minHeight: '600px' }}
      transition={{
        delay: 1.5,
        duration: 0.5,
        ease: 'easeInOut',
      }}
    >
      <motion.div
        className="welcome"
        initial={{ height: '60px' }}
        animate={{ height: '0' }}
        transition={{
          delay: 1.5,
          duration: 0.5,
          ease: 'easeInOut',
        }}
      >
        Welcome
      </motion.div>
    </motion.div>
  );
}

function homeShowPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const section = searchParams.get('type') ?? 'essay';
  const token = useAuthStore((state) => state.accessToken);

  // 状态机：loading / success / error 由 useRequest 统一管理；空数据由 success + length 推出
  const { status, data, error, retry, setData } = useRequest<Essay[]>(
    async (signal) => {
      const res = await fetch(`${BASE_URL}/api/essay`, { signal });
      if (!res.ok) throw new HttpError(res.status, '获取文章列表失败');
      return res.json();
    },
    [section],
    { enabled: section === 'essay' }
  );
  const essays = data ?? [];

  /** 点赞：先本地乐观更新，失败再回滚；未登录引导去登录 */
  const handleLike = async (essay: Essay) => {
    if (!token) {
      showToast('登录后才能点赞哦~', '(・_・;)');
      navigate('/auth/login');
      return;
    }

    const nextLiked = !essay.liked;
    const nextLikes = Math.max(0, (essay.likes ?? 0) + (nextLiked ? 1 : -1));

    setData((prev) =>
      (prev ?? []).map((item) =>
        item.id === essay.id ? { ...item, liked: nextLiked, likes: nextLikes } : item
      )
    );

    try {
      // 用统一的 authFetch：自动带 token；401 时静默刷新；刷新失败会清状态并跳登录
      const res = await authFetch(`/api/essay/${essay.id}/like`, { method: 'POST' });
      if (!res.ok) throw new Error('点赞失败');
      const data = await res.json();
      // 以服务端返回为准，防止并发或计数漂移
      setData((prev) =>
        (prev ?? []).map((item) =>
          item.id === essay.id
            ? { ...item, liked: data.liked ?? nextLiked, likes: data.likes ?? nextLikes }
            : item
        )
      );
    } catch (err: any) {
      setData((prev) =>
        (prev ?? []).map((item) =>
          item.id === essay.id ? { ...item, liked: essay.liked, likes: essay.likes } : item
        )
      );
      // authFetch 在登录彻底失效时会抛「登录已过期，请重新登录」，原样提示用户
      const message = err?.message?.includes('登录')
        ? '登录已过期，请重新登录'
        : '点赞失败，请稍后再试';
      showToast(message, '(・_・;)');
    }
  };

  /** 评论：进详情页并滚到评论区（详情页会处理 #comments 锚点） */
  const handleComment = (essay: Essay) => {
    navigate(`/essay/${essay.id}#comments`);
  };

  /** 分享：复制文章链接 */
  const handleShare = async (essay: Essay) => {
    const url = `${window.location.origin}/essay/${essay.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('链接已复制', '🔗');
    } catch {
      showToast('复制失败，请手动复制地址栏', '(・_・;)');
    }
  };

  /** 收藏 / 关注：后端尚未实现，先给明确提示，避免成为死按钮 */
  const notReady = (name: string) => showToast(`${name}功能开发中，敬请期待`, '🚧');

  // 从 Markdown 正文中提取图片链接
  const extractImages = (markdown: string): string[] => {
    const regex = /!\[.*?\]\((.*?)\)/g;
    const urls: string[] = [];
    let match;
    while ((match = regex.exec(markdown)) !== null) {
      urls.push(match[1]);
    }
    return urls;
  };

  const renderContent = () => {
    // 非 essay 分区：显示各自的「建设中」空状态
    if (section !== 'essay') {
      const meta = SECTION_META[section];
      return (
        <div className="status-message empty">
          <div className="section-placeholder">
            <div className="section-placeholder__badge">{section.toUpperCase()}</div>
            <div className="section-placeholder__title">{meta?.title ?? '建设中'}</div>
            <div className="section-placeholder__desc">{meta?.desc}</div>
            <div className="section-placeholder__note">{meta?.note}</div>
            <button
              type="button"
              className="section-placeholder__back"
              onClick={() => navigate('/?type=essay')}
            >
              去看文章 →
            </button>
          </div>
        </div>
      );
    }
    if (status === 'loading') {
      return <StatusPanel variant="loading" />;
    }
    if (status === 'error') {
      return (
        <StatusPanel
          variant="error"
          message={error?.message || '加载失败，请稍后再试'}
          onRetry={retry}
        />
      );
    }
    if (status === 'success' && essays.length === 0) {
      return <StatusPanel variant="empty" />;
    }
    return (
      <div className="content-part" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', overflowY: 'auto'}}>
        {essays.map((essay) => {
          const images = extractImages(essay.content);
          return (
            <PostCard
              key={essay.id}
              author={{
                avatar: essay.author?.avatar ? getFullImageUrl(essay.author.avatar) : '',
                nickname: essay.author?.username || '未知用户',
                publishTime: new Date(essay.createdAt).toLocaleDateString(),
              }}
              summary={essay.summary || '暂无简介'}
              coverUrl={essay.coverUrl ? getFullImageUrl(essay.coverUrl) : undefined}
              images={images.map(img => getFullImageUrl(img))}
              likes={essay.likes ?? 0}
              liked={essay.liked ?? false}
              commentCount={essay.commentCount ?? 0}
              onDetailClick={() => navigate(`/essay/${essay.id}`)}
              onLike={() => handleLike(essay)}
              onComment={() => handleComment(essay)}
              onShare={() => handleShare(essay)}
              onCollect={() => notReady('收藏')}
              onFollow={() => notReady('关注')}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="homeShowPage inset_shadow">
      <div className="content">
        <BlankFillingLayer />
        <div className="main-outside-box">
          <div className="special-border">
            <div className="inset-rod"></div>
          </div>
          <div className="inset-box">
            <div className="left-part">
              <div className="calendar">
                <Calendar />
              </div>
              <div className="clock"></div>
              <div className="box"></div>
            </div>
            <div className="center-part">
              <div className="functions-part"></div>
              {renderContent()}
            </div>
            <div className="right-part"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default homeShowPage;