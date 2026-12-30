// src/pages/essayPages/essayDetailPage.tsx
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { getFullImageUrl } from '../../utils/imageUtils';
import { BASE_URL, authFetch } from '../../utils/request';
import { Calendar, Eye, Heart,  Star, BookOpen, ThumbsUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../stores/useAuthStore';
import { showToast } from '../components/Toast';
import StatusPanel from '../components/StatusPanel';
import { useRequest } from '../../hooks/useRequest';
import { HttpError } from '../../utils/requestError';
import './essayDetailPage.css';

const transformAssetUrl = (url: string) =>
  url.startsWith('/uploads/') ? getFullImageUrl(url) : url;

interface EssayDetail {
  id: string;
  title: string;
  content: string;
  summary: string;
  coverUrl: string;
  createdAt: string;
  updatedAt: string;
  views: number;
  likes: number;
  /** 收藏总数 */
  collectCount?: number;
  /** 当前登录用户是否已收藏 */
  collected?: boolean;
  authorId: number;
  author?: { id: number; username: string; avatar: string };
}

interface Comment {
  id: number;
  content: string;
  userId: number;
  username: string;
  userAvatar: string;
  parentId: number | null;
  createdAt: string;
}

function EssayDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser, accessToken: token } = useAuthStore();
  const currentUserId = currentUser?.id;
  const currentUserAvatar = currentUser?.avatar;

  const [authorInfo, setAuthorInfo] = useState<any>(null);

  const [viewsCount, setViewsCount] = useState(0);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [collectCount, setCollectCount] = useState(0);
  const [isCollected, setIsCollected] = useState(false);

  // 文章主体：loading / error / success 由 useRequest 统一管理
  const {
    status: essayStatus,
    data: essay,
    error: essayError,
    retry: retryEssay,
  } = useRequest<EssayDetail>(
    async (signal) => {
      // 用 authFetch：登录后详情才返回 collected 是否已收藏
      const res = await authFetch(`/api/essay/${id}`, { signal });
      if (!res.ok) throw new HttpError(res.status, '获取文章失败');
      return res.json();
    },
    [id],
    { enabled: !!id }
  );

  // 评论：独立状态机；文章加载完成、essay.id 有了才发请求
  const {
    status: commentsStatus,
    data: commentsData,
    error: commentsError,
    retry: retryComments,
  } = useRequest<Comment[]>(
    async (signal) => {
      const res = await fetch(
        `${BASE_URL}/api/comments?targetType=essay&targetId=${essay?.id}`,
        { signal }
      );
      if (!res.ok) throw new HttpError(res.status, '加载评论失败');
      return res.json();
    },
    [essay?.id],
    { enabled: !!essay?.id }
  );
  const comments = commentsData ?? [];

  const [replyTo, setReplyTo] = useState<{ id: number; username: string } | null>(null);
  const [commentContent, setCommentContent] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const commentTextareaRef = useRef<HTMLTextAreaElement>(null);

  // 增加浏览量
  useEffect(() => {
    if (!id) return;
    const storageKey = `viewed_${id}`;
    if (sessionStorage.getItem(storageKey)) return;
    const increaseView = async () => {
      try {
        const res = await fetch(`${BASE_URL}/api/essay/${id}/view`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          setViewsCount(data.views);
          sessionStorage.setItem(storageKey, 'true');
        }
      } catch (err) {
        console.error('增加浏览量失败', err);
      }
    };
    increaseView();
  }, [id]);

  const fetchLikeStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${BASE_URL}/api/essay/${id}/like-status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikesCount(data.likes);
      }
    } catch (err) {
      console.error('获取点赞状态失败', err);
    }
  };

  const toggleLike = async () => {
    if (!token) {
      showToast('请先登录才能点赞哦~', '(・_・;)');
      return;
    }
    try {
      const res = await fetch(`${BASE_URL}/api/essay/${id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikesCount(data.likes);
      } else if (res.status === 401) {
        showToast('登录已过期，请重新登录', '(・_・;)');
      }
    } catch (err) {
      console.error('点赞请求失败', err);
    }
  };

  /** 收藏 / 取消收藏：乐观更新，失败回滚 */
  const toggleCollect = async () => {
    if (!token) {
      showToast('请先登录才能收藏哦~', '(・_・;)');
      return;
    }
    if (!essay) return;

    const prevCollected = isCollected;
    const prevCount = collectCount;
    const nextCollected = !prevCollected;

    setIsCollected(nextCollected);
    setCollectCount(Math.max(0, prevCount + (nextCollected ? 1 : -1)));

    try {
      const res = await authFetch(`/api/essay/${essay.id}/collect`, { method: 'POST' });
      if (!res.ok) throw new Error('收藏失败');
      const data = await res.json();
      setIsCollected(data.collected ?? nextCollected);
      setCollectCount(data.collectCount ?? prevCount);
    } catch {
      setIsCollected(prevCollected);
      setCollectCount(prevCount);
      showToast('收藏失败，请稍后再试', '(・_・;)');
    }
  };

  /** 关注 / 取消关注作者 */
  const toggleFollow = async () => {
    if (!token) {
      showToast('请先登录才能关注哦~', '(・_・;)');
      return;
    }
    if (!essay?.authorId) return;

    const prevFollowed = authorInfo?.followed ?? false;
    const nextFollowed = !prevFollowed;

    setAuthorInfo((prev: any) => ({ ...(prev ?? {}), followed: nextFollowed }));

    try {
      const res = await authFetch(`/api/user/${essay.authorId}/follow`, { method: 'POST' });
      if (!res.ok) throw new Error('关注失败');
      const data = await res.json();
      setAuthorInfo((prev: any) => ({
        ...(prev ?? {}),
        followed: data.following ?? nextFollowed,
        followerCount: data.followerCount ?? prev?.followerCount,
      }));
    } catch {
      setAuthorInfo((prev: any) => ({ ...(prev ?? {}), followed: prevFollowed }));
      showToast('关注失败，请稍后再试', '(・_・;)');
    }
  };

  // 文章数据到了之后，用接口值初始化浏览/点赞/收藏数
  useEffect(() => {
    if (!essay) return;
    setViewsCount(essay.views);
    setLikesCount(essay.likes);
    setCollectCount(essay.collectCount ?? 0);
    setIsCollected(essay.collected ?? false);
  }, [essay]);

  // 作者信息：失败不影响正文（沿用原来的「佚名」兜底）
  useEffect(() => {
    if (!essay?.authorId) return;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await authFetch(`/api/user/${essay.authorId}`, {
          signal: controller.signal,
        });
        if (res.ok) setAuthorInfo(await res.json());
      } catch (err) {
        if ((err as any)?.name !== 'AbortError') console.error('获取作者信息失败', err);
      }
    })();
    return () => controller.abort();
  }, [essay?.authorId, token]);

  // 点赞状态依赖登录态：拿到文章 id 后查一次，登录 / 退出后重新查
  useEffect(() => {
    if (essay?.id) fetchLikeStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [essay?.id, token]);

  const publishComment = async () => {
    const content = commentContent.trim();
    if (!content) return;
    if (!token) {
      navigate('/auth/login');
      return;
    }
    const payload = {
      content,
      targetType: 'essay',
      targetId: essay!.id,
      parentId: replyTo?.id || null,
    };
    try {
      const res = await fetch(`${BASE_URL}/api/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('发布失败');
      retryComments();
      setCommentContent('');
      setReplyTo(null);
      setIsFocused(false);
      if (commentTextareaRef.current) commentTextareaRef.current.style.height = 'auto';
    } catch (err) {
      console.error(err);
      alert('发布失败，请重试');
    }
  };

  const deleteComment = async (commentId: number) => {
    if (!confirm('确定删除这条评论吗？')) return;
    try {
      const res = await fetch(`${BASE_URL}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('删除失败');
      retryComments();
    } catch (err) {
      console.error(err);
      alert('删除失败');
    }
  };

  const setReplyToComment = (comment: Comment) => {
    if (!token) {
      navigate('/auth/login');
      return;
    }
    setReplyTo({ id: comment.id, username: comment.username });
    setCommentContent(`@${comment.username} `);
    setIsFocused(true);
    setTimeout(() => {
      commentTextareaRef.current?.focus();
    }, 100);
  };

  const cancelReply = () => {
    setReplyTo(null);
    setCommentContent('');
    setIsFocused(false);
  };

  const buildCommentTree = (flatComments: Comment[]) => {
    const map = new Map<number, any>();
    const roots: any[] = [];
    flatComments.forEach(comment => {
      map.set(comment.id, { ...comment, children: [] });
    });
    flatComments.forEach(comment => {
      const node = map.get(comment.id);
      if (comment.parentId === null) roots.push(node);
      else {
        const parent = map.get(comment.parentId);
        if (parent) parent.children.push(node);
        else roots.push(node);
      }
    });
    const sortByCreated = (arr: any[]) => arr.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    sortByCreated(roots);
    roots.forEach(root => sortByCreated(root.children));
    roots.forEach(root => {
      const descendants: any[] = [];
      const collect = (node: any) => {
        node.children.forEach((child: any) => {
          descendants.push(child);
          collect(child);
        });
      };
      collect(root);
      root.allDescendants = descendants;
    });
    return roots;
  };

  const commentTree = buildCommentTree(comments);
  const [expandState, setExpandState] = useState<Map<number, boolean>>(new Map());
  const toggleExpand = (commentId: number) => {
    setExpandState(prev => {
      const newMap = new Map(prev);
      newMap.set(commentId, !newMap.get(commentId));
      return newMap;
    });
  };
  const isExpanded = (commentId: number) => expandState.get(commentId) || false;

  const formatCommentTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`;
  };

  const getParentUsername = (parentId: number) => {
    const parent = comments.find(c => c.id === parentId);
    return parent ? parent.username : '';
  };

  const adjustTextareaHeight = () => {
    const textarea = commentTextareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 100;
    if (scrollHeight > maxHeight) {
      textarea.style.height = `${maxHeight}px`;
      textarea.style.overflowY = 'auto';
    } else {
      textarea.style.height = `${scrollHeight}px`;
      textarea.style.overflowY = 'hidden';
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [commentContent]);

  if (essayStatus === 'loading') {
    return (
      <div className="essay-detail-state">
        <StatusPanel variant="loading" />
      </div>
    );
  }
  if (essayStatus === 'error') {
    return (
      <div className="essay-detail-state">
        <StatusPanel
          variant="error"
          message={essayError?.message || '文章加载失败，请稍后再试'}
          onRetry={retryEssay}
        />
      </div>
    );
  }
  if (!essay) {
    return (
      <div className="essay-detail-state">
        <StatusPanel variant="error" message="文章不存在或已被删除" />
      </div>
    );
  }

  return (
    <div className="essay-detail-container">

      <div className="total-box">
        <div className="main-box">
          <div className="left-part"></div>
          <div className="main-part">
            <div className="article-container">
              <h1 className="article-title">{essay.title}</h1>
              <div className="article-meta">
                <span><Calendar size={14} /> 发布于 {new Date(essay.createdAt).toLocaleDateString()}</span>
                <span><Eye size={14} /> {viewsCount} 次阅读</span>
                <span><Heart size={14} /> {likesCount} 点赞</span>
              </div>
              {essay.coverUrl && (
                <div className="article-cover">
                  <img src={getFullImageUrl(essay.coverUrl)} alt="封面" />
                </div>
              )}
              {essay.summary && (
                <div className="article-summary">
                  <strong>摘要：</strong>{essay.summary}
                </div>
              )}
              <div className="article-content markdown-body">
                <ReactMarkdown urlTransform={transformAssetUrl}>{essay.content}</ReactMarkdown>
              </div>
            </div>
          </div>
          <div className="right-part">
            {/* 作者卡片 */}
            <div className="auth-card">
              <div className="background-picture" style={{
                backgroundImage: `url(${getFullImageUrl(authorInfo?.backgroundImage) || '/default-bg.jpg'})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }} />
              <div className="information">
                <div className="header-name-uuid border-slate-400/30 border-1">
                  <div className="header border-slate-400/30 border-r-1">
                    <div className="inside-content">
                      <div className="avatar-img" style={{
                        backgroundImage: `url(${getFullImageUrl(authorInfo?.avatar) || '/default-avatar.png'})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }} />
                    </div>
                  </div>
                  <div className="information">
                    <div className="name-buton">
                      <div className="name border-slate-400/30 border-1">{authorInfo?.username || '佚名'}</div>
                      <button
                        className={`button${authorInfo?.followed ? ' is-following' : ''}`}
                        onClick={toggleFollow}
                        aria-pressed={!!authorInfo?.followed}
                      >
                        {authorInfo?.followed ? '已关注' : '关注'}
                      </button>
                    </div>
                    <div className="uuid-age">
                      <div className="uuid">ID: {authorInfo?.uuid || '啊啊，很神秘呢。'}</div>
                      <div className="age">吧龄: {authorInfo?.accountAge !== undefined ? `${authorInfo.accountAge}天` : '---'}</div>
                    </div>                
                  </div>
                </div>
              </div>
              <div className="function-part">
                <div className="stat-row">
                  <motion.div
                    className="stat-item like-btn"
                    whileTap={{ scale: 1.2 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 10 }}
                    onClick={toggleLike}
                  >
                    <ThumbsUp className="icon" size={20} fill={isLiked ? '#0062ff' : 'none'}  />
                    <span>{likesCount}</span>
                  </motion.div>
                  <motion.div
                    className="stat-item collect-btn"
                    whileTap={{ scale: 1.2 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 10 }}
                    onClick={toggleCollect}
                  >
                    <Star size={20} fill={isCollected ? '#fbbf24' : 'none'} color={isCollected ? '#fbbf24' : undefined} />
                    <span>{collectCount}</span>
                  </motion.div>
                  <div className="stat-item ">
                    浏览量<BookOpen size={20} /><span>{viewsCount}</span>
                  </div>
                </div>
              </div>
            </div>
            {/* 评论区 */}
            <div className="comments-part">
              <div className="comments-header">评论 {comments.length}</div>
              <div className="comment-input-area">
  {token ? (
    <div className="comment-input-wrapper">
      <div className="comment-input-row">
        <div
          className="comment-avatar"
          style={{
            backgroundImage: `url(${getFullImageUrl(currentUserAvatar) || '/default-avatar.png'})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="comment-textarea-wrapper">
          <textarea
            value={commentContent}
            onChange={(e) => {
              setCommentContent(e.target.value);
              adjustTextareaHeight();
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => { if (e.ctrlKey && e.key === 'Enter') publishComment(); }}
            className="commentInput"
            placeholder="来说两句吧..."
            ref={commentTextareaRef}
          />
          <AnimatePresence>
            {replyTo && (
              <motion.div
                className="reply-tip"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                回复 @{replyTo.username}
                <button onClick={cancelReply} className="cancel-reply">取消</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence>
        {commentContent.trim() && (
          <motion.div
            className="publish-btn-wrapper"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <button className="publish-btn" onClick={publishComment}>发布</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  ) : (
    <div className="comment-login-tip">
      <span onClick={() => navigate('/auth/login')}>登录</span>
      后再发表高见吧~
    </div>
  )}
</div>
              <div className="comments-list">
                {(commentsStatus === 'idle' || commentsStatus === 'loading') && (
                  <StatusPanel variant="loading" />
                )}
                {commentsStatus === 'error' && (
                  <StatusPanel
                    variant="error"
                    message={commentsError?.message || '评论加载失败'}
                    onRetry={retryComments}
                  />
                )}
                {commentsStatus === 'success' && commentTree.length === 0 && (
                  <div className="no-comments">暂无评论，来抢沙发吧~</div>
                )}
                {commentsStatus === 'success' && commentTree.map(top => (
                  <div key={top.id} className="comment-item">
                    <div className="comment-avatar">
                      <img src={getFullImageUrl(top.userAvatar) || '/default-avatar.png'} alt="avatar" />
                    </div>
                    <div className="comment-content">
                      <div className="comment-author">{top.username}</div>
                      <div className="comment-text">{top.content}</div>
                      <div className="comment-meta">
                        <span>{formatCommentTime(top.createdAt)}</span>
                        <button className="reply-btn" onClick={() => setReplyToComment(top)}>回复</button>
                        {token && (currentUserId === essay.authorId || top.userId === currentUserId) && (
                          <button className="delete-btn" onClick={() => deleteComment(top.id)}>删除</button>
                        )}
                      </div>
                      {top.children.length > 0 && (
                        <div className="sub-comments">
                          {!isExpanded(top.id) ? (
                            <>
                              {top.allDescendants.slice(0, 1).map((child: any) => (
                                <div key={child.id} className="sub-comment-item">
                                  <div className="comment-avatar">
                                    <img src={getFullImageUrl(child.userAvatar) || '/default-avatar.png'} alt="avatar" />
                                  </div>
                                  <div className="comment-content">
                                    <div className="comment-author">{child.username}</div>
                                    <div className="comment-text">
                                      {child.parentId !== top.id && <span className="reply-to">@{getParentUsername(child.parentId)} </span>}
                                      {child.content}
                                    </div>
                                    <div className="comment-meta">
                                      <span>{formatCommentTime(child.createdAt)}</span>
                                      <button className="reply-btn" onClick={() => setReplyToComment(child)}>回复</button>
                                      {token && (currentUserId === essay.authorId || child.userId === currentUserId) && (
                                        <button className="delete-btn" onClick={() => deleteComment(child.id)}>删除</button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                              {top.allDescendants.length > 1 && (
                                <div className="expand-btn" onClick={() => toggleExpand(top.id)}>
                                  共 {top.allDescendants.length} 条回复，展开全部
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              {top.allDescendants.map((child: any) => (
                                <div key={child.id} className="sub-comment-item">
                                  <div className="comment-avatar">
                                    <img src={getFullImageUrl(child.userAvatar) || '/default-avatar.png'} alt="avatar" />
                                  </div>
                                  <div className="comment-content">
                                    <div className="comment-author">{child.username}</div>
                                    <div className="comment-text">
                                      {child.parentId !== top.id && <span className="reply-to">@{getParentUsername(child.parentId)} </span>}
                                      {child.content}
                                    </div>
                                    <div className="comment-meta">
                                      <span>{formatCommentTime(child.createdAt)}</span>
                                      <button className="reply-btn" onClick={() => setReplyToComment(child)}>回复</button>
                                      {token && (currentUserId === essay.authorId || child.userId === currentUserId) && (
                                        <button className="delete-btn" onClick={() => deleteComment(child.id)}>删除</button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                              <div className="expand-btn" onClick={() => toggleExpand(top.id)}>收起</div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {commentsStatus === 'success' && commentTree.length > 0 && (
                <div className="button-text">
                  再怎么翻也没有了哦
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EssayDetailPage;