# Patchouli's Library

一个前后端完全自研的全栈内容社区：文章发布、评论互动、用户中心、AI 对话与 Live2D 角色。
前端 React 19 + TypeScript，后端 Spring Boot 3.1 + MySQL 8，已部署在阿里云 ECS。

## 🔗 在线体验

- **地址**：http://8.153.98.106
- **体验账号**：`demo` / `demo123`（可以直接登录，发文章、评论、点赞都行）

> 视频背景采用延迟挂载 + CSS 渐变占位，首屏不加载视频，所以打开很快。

## 📊 性能优化

针对 3 Mbps 带宽的真实部署环境，把首屏从「基本打不开」优化到秒开：

| 指标 | 优化前 | 优化后 | 变化 |
|---|---|---|---|
| 首屏传输量 | 28.2 MB | **0.35 MB** | ↓ 80 倍 |
| DOMContentLoaded | 4.62 s | **0.146 s** | ↓ 31 倍 |
| 最大单个资源 | 15.3 MB（视频） | 192 KB（字体） | — |

手段：

1. **字体子集化**：扫描源码实际字符集（735 字）裁剪字体，中文 9.85 MB TTF → 187 KB woff2，英文 335 KB → 25 KB。已固化为 npm `prebuild` 钩子（`scripts/subset-fonts.py`），带字符集哈希缓存。
2. **路由级代码分割**：入口 JS 2087 KB → 319 KB（gzip 后 104 KB）。首屏路由保持静态导入，避免「入口 → 首屏 chunk」的加载瀑布；创作页 925 KB、AI 页 278 KB、Live2D 117 KB 全部按需加载。
3. **视频延迟挂载**：首屏只渲染 CSS 渐变占位，800ms 后挂载 `<video>`，`preload="none"`，`canplay` 后淡入；同时尊重 `prefers-reduced-motion`，窄屏不加载。
4. **Nginx gzip**：补齐 `gzip_types`，JS/CSS/JSON/SVG 全部压缩传输（319 KB → 104 KB）。

## 功能

- 用户注册 / 登录（JWT 双 Token：Access + Refresh，Cookie 续期）
- 文章编辑 / 发布 / 浏览（Markdown 编辑器、图片裁剪上传）
- 点赞、收藏、关注、评论与嵌套回复
- 用户中心（主页 / 作品 / 设置 / 头像与背景图）
- 后台管理（用户封禁、站点清理）
- **内容分区**：文章 / CSS / 视频（后两者规划中，有独立入口与占位页）
- Live2D 角色展示（点击后按需加载，默认不拉模型）
- AI 对话（DeepSeek + TTS 语音合成）

## 🔐 安全实践

- **API Key 不下发前端**：DeepSeek 的调用由后端 `/api/chat` 代理，前端代码里没有、也拿不到 Key。
  早期版本是前端直连，意味着任何打开 F12 的人都能拿走 Key 盗用。
- **接口限流**：`/api/chat` 按 IP 做滑动窗口限流（10 次/分钟），从 `X-Forwarded-For` 取真实 IP，
  避免公开接口被当作免费 AI 接口刷。
- **入参收敛**：最多保留 20 条历史消息、单条限 4000 字、role 走白名单。
- **上传校验**：文件头魔数校验（不信任扩展名与 `Content-Type`）、默认拒绝 SVG、目录越界检查、
  临时文件 TTL 定时清理。
- **密钥管理**：`application.yml` 不进仓库；服务器侧用外部 `config/application.yml` 覆盖 jar 内配置，
  生产环境建议用环境变量注入。

## 技术栈

### 前端

- React 19 + TypeScript
- Vite
- Zustand（状态管理）
- React Router
- Framer Motion（动画）
- Tailwind CSS

### 后端

- Spring Boot 3.1
- Spring Security + JWT
- Spring Data JPA
- MySQL
- Maven
- JDK 原生 `HttpClient`（调用外部 AI 接口，不额外引入依赖）

## 项目结构

```
personal-website/
├── frontend/                    # 前端项目
│   └── src/
│       ├── assets/              # 静态资源（字体、图片、视频）
│       ├── hooks/               # 自定义 Hook
│       ├── pages/               # 页面
│       │   ├── auth/            # 登录/注册/找回密码
│       │   ├── components/      # 全局公共组件
│       │   ├── managePages/     # 创作页
│       │   ├── essayPages/      # 文章详情页
│       │   ├── homePages/       # 首页
│       │   ├── modelPages/      # AI 对话页（含 Live2D）
│       │   └── userPages/       # 用户中心
│       ├── services/            # API 封装
│       ├── stores/              # 状态管理
│       └── utils/               # 工具函数
│
├── backend/                     # 后端项目
│   └── src/main/java/com/mmc/collection/
│       ├── common/              # 公共模块（缓存、邮件、天气、工具）
│       ├── config/              # 配置类
│       ├── modules/             # 业务模块
│       │   ├── admin/           # 后台管理
│       │   ├── chat/            # AI 对话代理（服务端持有 Key + 限流）
│       │   ├── comment/         # 评论
│       │   ├── essay/           # 文章
│       │   ├── general/         # 通用上传
│       │   ├── resource/        # 资源
│       │   ├── tts/             # 文字转语音
│       │   └── user/            # 用户
│       ├── security/            # 安全（JWT 过滤器）
│       └── util/                # 工具类
│
├── CHANGELOG.md                 # 更新日志
└── README.md
```

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/GOOD-maen/Patchouli-s_Library2.0.git
cd Patchouli-s_Library2.0
```

> 第一代 Vue 3 版本见 [Patchouli-s_Library](https://github.com/GOOD-maen/Patchouli-s_Library)。
> 本项目是从 Vue 3 迁移到 React 19 + TypeScript 的重写版本。

### 2. 后端配置

```bash
cd backend/src/main/resources
cp application.yml.example application.yml
```

然后编辑 `application.yml`，填入你自己的：
- 数据库账号密码
- 邮箱授权码
- JWT 密钥（**至少 32 字节**，HMAC-SHA256 的硬性要求）
- 天气 API Key
- DeepSeek API Key（`deepseek.api-key`，用于 AI 对话）

> **不要把 Key 提交到仓库**。`application.yml` 已在 `.gitignore` 中；
> 生产环境更推荐用环境变量注入，例如启动前 `export DEEPSEEK_API_KEY=sk-xxx`。

### 3. 启动后端

```bash
cd backend
mvn spring-boot:run
```

后端运行在 `http://localhost:8080`

### 4. 上传配置

上传文件默认保存在 `backend/uploads/`，通过 `/uploads/**` 访问。相关配置：

```yaml
file:
  upload-dir: uploads   # 上传根目录
  max-size: 5MB         # 单文件上限
  temp-ttl: 24h         # 草稿临时文件保留时长
  allow-svg: false      # 默认拒绝 SVG，避免同源脚本注入
```

上传接口统一为 `POST /api/uploads/temp|avatar|background`，响应形如
`{ "success": true, "url": "/uploads/temp/xxx.png" }`。

### 5. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端运行在 `http://localhost:5173`

## 环境要求

- Node.js 18+
- JDK 17+
- MySQL 8.0+
- Maven 3.8+

## 更新日志

见 [CHANGELOG.md](./CHANGELOG.md)

## 许可证

个人项目，仅供学习参考。