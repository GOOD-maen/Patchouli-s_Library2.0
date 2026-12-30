// src/components/PostCard.tsx
import { Heart, MessageCircle, Star, Share2 } from 'lucide-react';
import './postCard.css'

interface PostCardProps {
  author: {
    avatar: string;
    nickname: string;
    publishTime: string;
  };
  summary: string;           // 简介（最多显示 5 行）
  coverUrl?: string;         // 封面图（无正文图片时使用）
  images?: string[];         // 正文中的图片列表（后端解析返回）
  likes?: number;            // 点赞数
  liked?: boolean;           // 当前用户是否已点赞
  collected?: boolean;       // 当前用户是否已收藏
  followed?: boolean;        // 当前用户是否已关注作者
  commentCount?: number;     // 评论数
  onDetailClick?: () => void;
  onLike?: () => void;
  onComment?: () => void;
  onCollect?: () => void;
  onShare?: () => void;
  onFollow?: () => void;
}

/** 1200 -> 1.2k，避免数字太长把操作栏撑开 */
function formatCount(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(value);
}

function PostCard({
  author,
  summary,
  coverUrl,
  images = [],
  likes = 0,
  liked = false,
  collected = false,
  followed = false,
  commentCount = 0,
  onDetailClick,
  onLike,
  onComment,
  onCollect,
  onShare,
  onFollow,
}: PostCardProps) {
  const hasImages = images.length > 0;
  const displayImages = hasImages ? images : (coverUrl ? [coverUrl] : []);
  const imageCount = displayImages.length;
  const isSingle = imageCount === 1;
  const isMultiple = imageCount >= 2;

  const displaySummary = summary.trim() || '暂无简介';

  // 卡片整体可点击进入详情；操作栏里的按钮需要阻止冒泡
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      className="post-card"
      onClick={onDetailClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onDetailClick?.();
      }}
    >
      {/* 作者信息区 */}
      <div className="author-info">
        <img src={author.avatar} alt="avatar" className="avatar" />
        <div className="author-meta">
          <span className="nickname">{author.nickname}</span>
          <span className="publish-time">{author.publishTime}</span>
        </div>
        <button
          className={`follow-btn${followed ? ' is-following' : ''}`}
          onClick={(e) => { stop(e); onFollow?.(); }}
          aria-pressed={followed}
          title={followed ? '取消关注' : '关注作者'}
        >
          {followed ? '已关注' : '关注'}
        </button>
      </div>

      {/* 文字区：展示 summary，最多 5 行 */}
      <div className="text-area">
        <div className="content-preview">{displaySummary}</div>
      </div>

      {/* 图片区 */}
      {displayImages.length > 0 && (
        <div className={`image-area ${isSingle ? 'single' : 'grid'}`}>
          {isSingle && (
            <img src={displayImages[0]} alt="post" className="single-img" />
          )}
          {isMultiple && (
            displayImages.slice(0, 9).map((url, idx) => (
              <div key={idx} className={`grid-item ${idx === 8 && imageCount > 9 ? 'overlay' : ''}`}>
                <img src={url} alt={`post-${idx}`} />
                {idx === 8 && imageCount > 9 && <div className="more-mask">...</div>}
              </div>
            ))
          )}
        </div>
      )}

      {/* 功能区 */}
      <div className="action-bar" onClick={stop}>
        <button
          className={`action-btn${liked ? ' is-liked' : ''}`}
          onClick={onLike}
          aria-pressed={liked}
          title={liked ? '取消点赞' : '点赞'}
        >
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          <span>{likes > 0 ? formatCount(likes) : '点赞'}</span>
        </button>

        <button className="action-btn" onClick={onComment} title="查看评论">
          <MessageCircle size={18} />
          <span>{commentCount > 0 ? formatCount(commentCount) : '评论'}</span>
        </button>

        <button
          className={`action-btn${collected ? ' is-collected' : ''}`}
          onClick={onCollect}
          aria-pressed={collected}
          title={collected ? '取消收藏' : '收藏'}
        >
          <Star size={18} fill={collected ? 'currentColor' : 'none'} />
          <span>{collected ? '已收藏' : '收藏'}</span>
        </button>

        <button className="action-btn" onClick={onShare} title="复制链接">
          <Share2 size={18} />
          <span>分享</span>
        </button>
      </div>
    </div>
  );
}

export default PostCard;
