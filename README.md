# OpenChamber 漫画扩展（`openchamber-manga`）

OpenChamber 本地漫画阅读扩展：支持**桌面右侧边栏**、**手机端工作区抽屉页签**以及**桌面/手机全屏阅读页**，针对 **Tailscale** 远程阅读做了服务端按需缩图、WebP 省流转码与磁盘 LRU 缓存优化。

核对日期：2026-12-18。目标宿主：`OpenChamber >= 2.10.0`（`@openchamber/sdk@2.10.0`）。

## 主要特性

- **双端无缝入口**
  - **桌面 / Web 端**：点击右侧栏漫画图标打开（支持 280px 窄栏与拖宽），也可从扩展页面菜单进入全屏沉浸阅读（支持宽屏双页跨页）。
  - **手机端（Mobile Web / PWA / 原生 App）**：清单已声明 `panel.mobile: true` 与 `page.mobile: true`，自动出现在手机「工作区抽屉」标签页和会话列表「更多」菜单，适配刘海/底栏安全区与触控手势。
- **全格式本地漫画支持（同书可混排）**
  - 图片文件夹（单话目录 / 多话子目录，自然排序，支持 `cover.*` 显式封面）
  - `.cbz` / `.zip`（纯 TypeScript + `node:zlib` 随机按页解压，零外部依赖，支持 ZIP64 与 Zip Bomb 上限防护）
  - `.cbr` / `.rar`（内置自包含 `node-unrar-js` UnRAR WASM，支持 RAR4/RAR5，固实包单次受控解包入 LRU 缓存）
  - `.pdf`（通过宿主机原生 Poppler `pdfinfo` / `pdftoppm` 低内存按页渲染）
- **Tailscale 省流优化**
  - 封面强制 `360w` 缩略图缓存（WebP ~15–35 KB）。
  - 按设备独立记忆画质档位：手机端默认 **`省流 1080w`**（WebP 优先，自动回退 `sips` JPEG，无编码器时退回原图），桌面端默认 **`均衡 1600w`**，随时一键切 **`原图`**。
  - 客户端 P0–P3 优先级队列 + 条漫虚拟化窗口与 `Blob URL` 及时释放，避免移动端高内存或旧页堵塞链路。
- **双模式阅读与跨端进度**
  - 支持**条漫竖滑**（预嗅探真实宽高比占位，零跳动）与**页漫翻页**（日漫 RTL / 普通 LTR、三区点击、滑动切页、双击局部放大、键盘快捷键）。
  - 书库配置、收藏与阅读进度保存在宿主机 `OPENCHAMBER_SERVICE_DATA_DIR`，桌面与手机互通且防旧帧覆盖。
  - 数据模型与阅读器分发层已为后续扩展小说（`.txt` / `.epub`）预留接口。

## 安装与首次配置

### 方式一：从 GitHub 直接安装与更新（推荐）

独立分发仓库已包含预构建产物（`panel/main.js`、`service/main.js`、`service/unrar.wasm`），无需本地手动构建：

1. 在**桌面端或 Web 端**打开 OpenChamber：**设置 → 扩展 → 添加 / 从 Git 仓库安装**，填入：
   - `https://github.com/chenyuhao0628/openchamber-manga`
2. 启用扩展并在授权弹窗中批准本地服务（`service` 权限；清单声明按需调用 `pdfinfo`、`pdftoppm`、`cwebp`、`sips`）。
3. 后续有新版本时直接在 OpenChamber「设置 → 扩展」中点击检查更新即可。

### 方式二：从源码目录本地构建安装

如果你在独立仓库根目录开发，直接执行以下命令；若在多扩展源码工作区中，先 `cd openchamber-tools/openchamber-manga`：

```sh
npm ci
npm run build
```

然后在 OpenChamber **设置 → 扩展 → 添加本地目录**中选择该扩展目录并批准服务权限。

### 书库配置与手机端使用

1. 打开右侧「漫画」面板 → **书库设置** → 输入路径（如 `~/Comics`）或点击**浏览目录**点选宿主机上的漫画文件夹即可开始阅读。
2. **手机端使用**：通过 Tailscale 连接同一台 OpenChamber 宿主机后，直接在手机「工作区抽屉」切换到「漫画」页签，或从会话列表「更多」菜单打开全屏「漫画」页。

> **可选系统工具说明（macOS）**  
> 若需阅读 `.pdf` 漫画与启用 WebP 省流编码，确保宿主机已安装 `poppler` 与 `webp`（如 `brew install poppler webp`）。未安装 `cwebp` 时 macOS 会自动回退到系统内置 `sips` 输出 JPEG；未安装 `poppler` 时仅 `.pdf` 章节提示缺少引擎，图片目录、`.cbz` 与 `.cbr` 不受影响。

## 安全与只读边界

- 本地服务仅监听 `127.0.0.1` 并使用 `timingSafeEqual` 校验宿主 Bearer token。
- 严格只读访问用户漫画目录，移除根目录配置绝不删除任何磁盘文件。
- 所有图片/章节读取仅接受不透明 ID，并通过 `fs.realpath` 校验目标严格位于已配置书库根目录内，阻断符号链接逃逸与 `..` 路径穿越。
- 配置文件采用 `0700`/`0600` 原子写入，损坏配置报错并保留原文件，不静默清空。

## 开发、预览与验证

```sh
cd openchamber-tools/openchamber-manga
npm run typecheck
npm test          # 自动先构建，再运行全部隔离单元测试与打包服务端到端测试
npm run preview   # 启动本地模拟宿主（http://127.0.0.1:4189），可切换 280px 侧栏 / 375px 手机 / 1120px 全屏与深浅主题
```

## 已知限制

- 扩展的安装、授权与服务重启只能在桌面/Web 端完成，手机端负责连接使用。
- 暂不支持加密的 `.zip`/`.cbz`/`.rar`/`.cbr`/`.pdf` 与 `.cb7` 格式。
- 本仓库的自动化测试全部使用隔离临时目录与合成数据；真实 OpenChamber 宿主加载、桌面侧栏/全屏及 Tailscale 手机实机触控体验需安装重载后人工验收。
