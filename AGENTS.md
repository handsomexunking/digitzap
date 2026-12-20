# AGENTS.md — 打个字撒 · DigitZap 开发护栏

本项目是面向小学生的拼音盲打闯关游戏 **「打个字撒 · DigitZap」**。所有协作开发者与 AI Coding Agent 在修改代码前必须遵守以下工程规范与硬性护栏。

---

## 1. 架构原则：纯原生零依赖单文件

- 核心游戏完整收敛在根目录单文件 [`index.html`](index.html) 中（原生 HTML5 + CSS3 + Vanilla JavaScript + Canvas + Web Audio API）。
- **严禁引入外部 CDN 脚本、外部字体、外部音频或构建工具链**（保持离线双击 `index.html` 即可在学校微机室与家用电脑顺畅运行）。
- 图标与 UI 装饰优先使用内联 SVG / Emoji / CSS / Canvas 绘制；静态资源（如宣传图 `assets/logo.jpg`）不应阻塞游戏主流程加载。

---

## 2. 交互与弹窗规范

- **严禁使用浏览器原生阻塞弹窗**：禁止调用 `window.alert()`、`window.confirm()`、`window.prompt()`（含裸调用 `alert()` / `confirm()` / `prompt()`）。
- 轻量提示统一调用 `showToast(msg, type, duration)`（支持 `"info"` / `"success"` / `"error"`）。
- 需要用户确认的危险或覆盖类操作统一调用 `openConfirmModal({ title, message, confirmText, danger, onConfirm })`。
- 所有按钮点击后如可能干扰键盘打字焦点，应按现有模式及时 `blur()`，避免按空格键误触按钮。

---

## 3. 布局与视口自适应红线

- 必须保持 `fitViewportLayout()` 及 `scheduleLayoutFit()` 的多分辨率**一屏自适应**能力，不可通过写死固定像素高度破坏主舞台与虚拟键盘的一屏共存。
- 修改页头（`#appHeader`）、HUD（`.hud-bar`）、选关条（`#bossStrip` / `#kidsStrip` / `#textbookStrip`）、键盘面板（`#keyboardPanel`）或页脚（`#appFooter`）高度/显示状态时，需确保仍参与 `fitViewportLayout()` 计算，并在 `1366×768`、`1440×900`、`1080p@125%/150%` 缩放及 `compact-vh` / `ultra-compact-vh` 断点下无溢出遮挡。

---

## 4. `localStorage` 与存档向后兼容

为确保旧版玩家数据无缝继承，以下 4 个 `localStorage` 键名**严格禁止更名或破坏结构**：

| 常量名 | 存储键名 | 用途 |
| :--- | :--- | :--- |
| `SAVE_KEY` | `pinyin_sonic_save_v2` | 玩家生涯档案、金币、经验、成就、课本星级、错词本、热力图统计、打卡记录等 |
| `SKIN_SAVE_KEY` | `pinyin_sonic_skin_v2` | 当前皮肤主题与自定义配色 |
| `CUSTOM_BOSS_KEY` | `pinyin_sonic_custom_bosses_v2` | 玩家/家长自制 Boss 列表 |
| `CUSTOM_TB_KEY` | `pinyin_sonic_custom_tb_v5` | 家长自建听写词包 |

- 新增档案字段必须在 `defaultProfile()` 中提供默认值，并在读取和导入存档时通过展开合并兜底。
- 存档导出文件名格式为 `digitzap-save-YYYYMMDD.json`；导入逻辑必须同时兼容旧版导出的 JSON 备份文件。

---

## 5. 修改后必做静态校验清单

每次修改 `index.html` 后，**提交或交付前必须执行以下校验并全部通过**：

1. **JavaScript 语法与括号配平校验**：提取 `<script>` 内容，通过 `new Function(...)` 或 `node --check` 校验无语法错误，且 `()` / `{}` / `[]` 完整配平。
2. **CSS 括号配平校验**：提取 `<style>` 内容，校验 `{` 与 `}` 数量严格相等且无悬空嵌套。
3. **重复 DOM ID 校验**：扫描全部 HTML 静态标签中的 `id="..."`，确保不存在任何重复 ID。
4. **原生弹窗检查**：确认 `<script>` 中不存在任何 `alert(`、`confirm(`、`prompt(` 调用。
5. **外部依赖检查**：确认无新增 `http://` 或 `https://` 外部脚本/样式/字体依赖。
6. **品牌一致性检查**：确认无误引入旧品牌名（`指尖音速`）残留。
