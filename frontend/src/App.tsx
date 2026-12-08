import './App.css'
import { useState } from 'react';
import { motion , AnimatePresence } from 'framer-motion';
import { Outlet } from 'react-router-dom';
import Loge from './pages/components/loge.tsx'
import { Search , Bell ,User, Sun ,UserRoundPlus ,KeyRound ,LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from './stores/useAuthStore';
import { getFullImageUrl } from './utils/imageUtils';
import Toast from './pages/components/Toast.tsx';
import AppBackground from './pages/components/AppBackground';
import ScrollToTop from './pages/components/ScrollToTop';

function ChangeShowPageButton({ 
  target, 
  goTo, 
  active = false,
  shouldTurnBlack = false
}: { 
  target: string; 
  goTo: () => void; 
  active?: boolean;
  shouldTurnBlack?: boolean;
}) {
  return (
    <button 
      className={`change-showPage-button ${shouldTurnBlack ? 'text-black' : 'text-white'}${active ? ' is-active' : ''}`}
      onClick={goTo}
    >
      {target}
    </button>
  );
}

function UserCardButton({ onLoginClick }: { onLoginClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const token = useAuthStore(state => state.accessToken);
  const user = useAuthStore(state => state.user);
  const isLogin = !!token;


return (
    <div
      className="little-button-SAU"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <User className="icon" />

      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: -15 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)' }}
          >
            <UserCard shouldShow={true} isLogin={isLogin} user = {user} onLoginClick={onLoginClick} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SearchButton({
  search,
}: {
  search: () => void;
}) {
    return (
      <button  className='little-button-SAU' onClick={search} >
        <Search className="icon"></Search>
      </button>
    )
}

function MessageButton({
  message,
}:{
  message: () => void;
}) {
      return (
      <button className='little-button-MAS' onClick={message}>
        <Bell className="icon"></Bell>
      </button>
    )
}

function SunnyButton({
  changeTheme,
}:{
  changeTheme: () => void
}) {
      return (
      <button className='little-button-MAS' onClick={changeTheme}>
        <Sun className="icon"></Sun>
      </button>
    )
}

function GoToManagePageButton({ }: { goTo: () => void }) {
  const navigate = useNavigate();

  const goToManagePage = () => {
    navigate('/managePage');
  };

  return (
    <button className="goto-manage-btn" onClick={goToManagePage}>
      <div className="btn-inner">
        <div className="btn-text text-publish">发 布</div>
        <div className="btn-text text-omg">OMG!</div>
      </div>
    </button>
  );
}

/* 顶部小图标按钮组件(ED) */

/* 用户卡片 */
function UserCard({
  shouldShow = true,
  isLogin = false,
  user,
  onLoginClick,
}: {
  shouldShow?: boolean;
  isLogin?: boolean;
  user?: any;
  onLoginClick?: () => void;
}) {
  const navigate = useNavigate();
  const clearAuth = useAuthStore(state => state.clearAuth);

  if (!shouldShow) return null;

  const handleLogout = () => {
    clearAuth();
    navigate('/');
  };

  // 用户中心（暂时仅控制台输出）
  const handleUserCenter = () => {
    navigate('/userCenter');
  };

  // 获取完整的图片 URL
  const avatarUrl = getFullImageUrl(user?.avatar);
  const backgroundUrl = getFullImageUrl(user?.backgroundImage);

  return (
    <div className='user-card floating-user-card'>
      {isLogin && user ? (
        <div className='isLogin'>
          {/* 背景图区域 */}
          <div
            className="user-card-bg"
            style={{
              backgroundImage: `url(${backgroundUrl || '/default-bg.jpg'})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className='contentBox'>
            {/* 头像 */}
            <div className="avatar-wrapper">
              <div
                className="avatar"
                style={{
                  backgroundImage: `url(${avatarUrl || '/default-avatar.png'})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
            </div>
            {/* 用户名 */}
            <div className="username">{user.username || '未知用户'}</div>
            {/* UUID */}
            <div className="uuid">ID: {user.uuid || '无'}</div>
            {/* 签名 */}
            <div className="signature">{user.signature || '什么都没有啊。也就是说，很神秘呢...'}</div>
            {/* 操作按钮 */}
            <div className="action-buttons">
              <button className="user-center-btn" onClick={handleUserCenter}>
                用户中心
              </button>
              <button className="logout-btn" onClick={handleLogout}>
                <LogOut size={16} /> 退出登录
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className='isNotLogin'>
          <div className='contentBox'>
            <div className='flex justify-center items-center w-full'>
              <ShowLoginButton showButton={onLoginClick || (() => {})} />
              <ShowRegisterButton showButton={() => {}} />
              <ShowForgetPasswordButton showButton={() => {}} />
            </div>
            <div className='w-full h-[30px] mt-[5px] flex items-center justify-center'></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* 离线用户按钮 */

function ShowLoginButton(
  {
    showButton,
  }:{
    showButton:() => void;
  }
) {

  const navigate = useNavigate();
return(
  <div>
  <button className='OffLineButton ShowLoginButton' onClick={() => navigate('/auth/login')}>
    <div className='insideBox'>
      <User className='icon'></User>
    </div>
  <div className='text'>登录</div>
  </button>
  </div>
)
}

function ShowRegisterButton(
  {
    showButton,
  }:{
    showButton:() => void;
  }
) {

  const navigate = useNavigate();


return(
  <div>
  <button className='OffLineButton ShowRegisterButton'  onClick={() => navigate('/auth/register')}>
    <div className='insideBox'>
      <UserRoundPlus className='icon'></UserRoundPlus>
    </div>
    <div className='text'>注册</div>
  </button>
  </div>
)
}

function ShowForgetPasswordButton(
  {
    showButton,
  }:{
    showButton:() => void;
  }
) {

  const navigate = useNavigate();

return(
  <div>
  <button className='OffLineButton ShowForgetPasswordButton'  onClick={() => navigate('/auth/forget-password')}>
    <div className='insideBox'>
      <KeyRound className='icon'></KeyRound>
    </div>
      <div className='text'>忘记密码</div>
  </button>
  </div>
)
}
/* 离线用户按钮(ED) */


/* 用户卡片(ED) */




function App() {
  const navigate = useNavigate();
  const location = useLocation();
  // 顶部分区：essay / css / video，状态保存在 URL 查询参数里
  const currentSection = new URLSearchParams(location.search).get('type') ?? 'essay';

  return (
    <div className="all">
      {/* 路由切换后归顶 */}
      <ScrollToTop />
      {/* 背景 */}
      <AppBackground />
      {/* 背景(ED) */}

      {/* 提示框 */}
      <Toast />
      {/* 提示框(ED) */}

      {/* 总框 */}
      <div className="content bg-slate-700/10">
        {/* 顶部浮框sticky */}
        <div className="top bottom_shadow">
          {/* 顶部左边*/}
          <div className='left'>
          <div className='logo-wrapper'>
            <Loge/>
          </div>
          <ChangeShowPageButton 
            target="ESSAY" 
            goTo={() => navigate('/?type=essay')} 
            active={currentSection === 'essay'}
            shouldTurnBlack={false} 
          />
          <ChangeShowPageButton 
            target="VIDEO" 
            goTo={() => navigate('/?type=video')} 
            active={currentSection === 'video'}
            shouldTurnBlack={false} 
          />
          <ChangeShowPageButton 
            target="CSS" 
            goTo={() => navigate('/?type=css')} 
            active={currentSection === 'css'}
            shouldTurnBlack={false} 
          />
          </div>
          {/* 顶部左边(ED)*/}

          {/* 顶部右边*/}
          <div className='right'>
          {/* 搜索按钮*/}
            <SearchButton search={() => {}} />
          {/* 搜索按钮(ED)*/}

            <div className='text-white/70 mr-2.5'>|</div>
          {/* 用户卡片按钮*/}
            <UserCardButton onLoginClick={()  => {}} />
          {/* 用户卡片按钮(ED)*/}

            <div className='w-5'></div>

          {/*
            消息（通知）与主题切换暂未实现，先隐藏，避免出现点了没反应的按钮。
            等真正要做通知中心 / 深色主题时再放开。
            <MessageButton message={() => {}}/>
            <SunnyButton changeTheme={() => {}}/>
          */}

          {/* 前往编辑页按钮*/}
            <GoToManagePageButton goTo={() => {}}/>
          {/* 前往编辑页按钮(ED)*/}
          
          </div>
          {/* 顶部右边(ED)*/}


        </div>
        {/* 顶部浮框sticky(ED) */}
        {/* 切换内容Show */}
        <div className="ChangeContent">

          <Outlet />
        </div>
        {/* 切换内容Show(ED) */}
        {/* 底部框 */}
        <div className="bottom top_shadow">
          <div className='footer-inner'>

            <div className='footer-head'>
              <div className='loge-box'>
                <Loge shouldTurnBlack={true} />
              </div>
              <div className='footer-sign'>晚安要怎么说才有新鲜感？</div>
            </div>

            <div className='footer-grid'>
              <div className='footer-col'>
                <div className='footer-col__title'>关于本站</div>
                <p>Patchouli's Library · 个人全栈作品</p>
                <p>React 19 + TypeScript / Spring Boot 3.1</p>
                <p>MySQL 8 · Nginx · 阿里云 ECS</p>
              </div>

              <div className='footer-col'>
                <div className='footer-col__title'>找到我</div>
                <p><a href="mailto:3504812013@qq.com">3504812013@qq.com</a></p>
                <p><a href="https://github.com/GOOD-maen" target="_blank" rel="noreferrer">github.com/GOOD-maen</a></p>
                <p>江苏大学 · 智能科学与技术</p>
              </div>

              <div className='footer-col'>
                <div className='footer-col__title'>本站</div>
                <p>2026.03 建站 · 持续更新中</p>
                <p>体验账号：demo / demo123</p>
                <p>文章 / CSS / 视频 三类内容</p>
              </div>
            </div>

            <div className='footer-copy'>
              © 2026 高硕 · Patchouli's Library · 保留所有权利
            </div>

          </div>
        </div>
        {/* 底部框(ED) */}
      </div>
      {/* 总框(ED) */}

    </div>
  )
}

export default App