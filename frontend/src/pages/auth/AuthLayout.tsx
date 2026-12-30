import { Link, Outlet } from 'react-router-dom';
import Loge from '../components/loge';
import AuthShowcase from './AuthShowcase';
import './Auth.css';

/**
 * 登录 / 注册 / 找回密码 共用布局。
 *
 * 纯 CSS 渐变背景 + 品牌区 + 表单卡片：
 * - 不再用 LoginBackground.jpg / 三层旋转纸张，也不做 backdrop-filter（省流量、省 GPU）
 * - 窄屏（< 900px）隐藏品牌区，只留卡片
 */
const AuthLayout = () => {
  return (
    <div className="AuthMainPage">
      {/* 背景层：底层渐变 + 两片斜切面板 + 缓慢漂移的光晕 + 两条细斜线 */}
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg__panel auth-bg__panel--left" />
        <div className="auth-bg__panel auth-bg__panel--right" />
        <div className="auth-bg__glow auth-bg__glow--one" />
        <div className="auth-bg__glow auth-bg__glow--two" />
        <div className="auth-bg__sweep" />
        <div className="auth-bg__line auth-bg__line--one" />
        <div className="auth-bg__line auth-bg__line--two" />
      </div>

      {/* 顶栏：Logo + 返回首页 */}
      <header className="auth-top">
        <Loge />
        <Link className="auth-back" to="/">
          ← 返回首页
        </Link>
      </header>

      <main className="auth-main">
        {/* 左侧品牌区 */}
        <section className="auth-brand">
          <p className="auth-brand__en">Patchouli's Library</p>
          <h1 className="auth-brand__title">帕秋莉的图书馆</h1>
          <p className="auth-brand__desc">记录 · 分享 · 沉淀</p>
          <AuthShowcase />
        </section>

        {/* 右侧表单卡片：内容由路由 Outlet 决定 */}
        <section className="auth-card">
          <Outlet />
        </section>
      </main>
    </div>
  );
};

export default AuthLayout;
