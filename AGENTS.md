# AGENTS.md — 打个字撒 · DigitZap 开发护栏

本项目是面向小学生的拼音盲打闯关游戏 **「打个字撒 · DigitZap」**。所有协作开发者与 AI Coding Agent 在修改代码前必须遵守以下工程规范与硬性护栏。

---

## 1. 架构原则：模块化开发 + 零依赖单文件回写交付

本项目自 `v1.1.0` 起采用 **「`src/` 模块化开发 + 零依赖构建自包含单文件 + 自动回写同步根目录 `index.html`」** 的双轨架构：

- **开发只改 `src/`**：严禁直接手改根目录 [`index.html`](index.html) 或 `dist/index.html`，所有代码与词库迭代均在 `src/` 内完成。
- **零第三方依赖**：构建脚本与校验门禁仅使用 Node.js 内置模块（`node:fs`、`node:path`、`node:crypto`、`node:vm`、`node:child_process`），不引入 `npm` 第三方包，不生成 `node_modules`，不引入任何外部 CDN 脚本、外部字体或外部音频。
- **回写同步机制**：执行 `node scripts/build.mjs` 会先生成 `dist/index.html`（并同步 `assets/` 至 `dist/assets/`），通过 `scripts/check.mjs --dist-only` 预检后，自动覆盖回写仓库根目录 [`index.html`](index.html)，最后运行全量 `scripts/check.mjs` 确保 `dist/index.html` 与根目录 `index.html` 的 SHA-256 完全一致。
- **离线即玩保障**：根目录 `index.html` 保持纳入 Git 跟踪，双击即可在家庭电脑和学校微机室完全离线运行；静态资源（如宣传图 `assets/logo.jpg`）不得阻塞游戏主流程。

### `src/` 源码目录职责

```text
src/
├── index.template.html         # 页面骨架与弹窗 HTML（含 {{STYLE_BUNDLE}}、{{SCRIPT_BUNDLE}} 占位符）
├── styles/
│   ├── base.css                # CSS 变量、基础布局、顶栏、HUD、弹窗与 Toast/Confirm 组件
│   ├── stage.css               # 游戏舞台、虚拟键盘、26键热力图、每日打卡与护眼休息样式
│   └── responsive.css          # 多分辨率一屏自适应、单行课本页签滚动与紧凑视口断点
├── data/
│   ├── word-banks.js           # 8 套常规专项词库（WORD_BANKS）
│   ├── textbook-g1-g2.js       # 统编版小学 1–2 年级语文课本生字（一上～二下，4 册 16 关 240 词）
│   ├── textbook-g3-g6.js       # 统编版小学 3–6 年级语文课本生字（三上～六下，8 册 32 关 480 词）
│   ├── polyphone.js            # 多音字陷阱题库（POLYPHONE_LEVELS，覆盖小学 1–6 年级）
│   ├── char-pinyin.js          # 家长自动注音常用字字典（CHAR_PINYIN_DICT，覆盖 1–6 年级生字）
│   └── catalog.js              # 键盘指法映射、皮肤预设、Boss、成就、段位、盲盒技能卡、神宠与矿洞配置
└── js/
    ├── core/
    │   ├── storage-audio.js    # 存档读写、技能加成、错词记录、金币与 Web Audio 合成音效
    │   ├── keyboard-ui.js      # 虚拟键盘渲染、8 指高亮、IME 输入法检测、Toast/Confirm 弹窗
    │   └── layout-boot.js      # 多分辨率一屏自适应（fitViewportLayout）、全局快捷键与启动入口
    ├── modes/
    │   ├── text-modes.js       # 指法道场、60 秒竞速、课本生字（含多音字）与 Shuffle-Bag 抽词引擎
    │   ├── battle-modes.js     # 星际防线、关卡 Boss、错词大魔王与自制 Boss Canvas 引擎
    │   └── kids-modes.js       # 奇趣冒险 5 合 1（植物守卫战、光之巨人、方块矿洞、萌蛋派对、神宠道场）
    └── ui/
        ├── textbook-editor.js  # 课本年级/单元导航条、课本联动冒险、家长录入听写包编辑器
        ├── heatmap-daily.js    # 26 键指法热力图诊断、薄弱键特训、每日 15 分钟打卡与护眼休息
        └── modals-workshop.js  # 战绩结算、盲盒抽卡与技能装备、错词本、皮肤工坊、存档备份/恢复
```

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
- `#tbGradeTabs` 保持单行横向平滑滚动，不换行、不撑高课本选关条。

---

## 4. `localStorage` 与存档向后兼容

为确保旧版（含 `v1.0.0`）玩家数据无缝继承，以下 4 个 `localStorage` 键名**严格禁止更名或破坏结构**：

| 常量名 | 存储键名 | 用途 |
| :--- | :--- | :--- |
| `SAVE_KEY` | `pinyin_sonic_save_v2` | 玩家生涯档案、金币、经验、成就、课本星级、错词本、热力图统计、打卡记录等 |
| `SKIN_SAVE_KEY` | `pinyin_sonic_skin_v2` | 当前皮肤主题与自定义配色 |
| `CUSTOM_BOSS_KEY` | `pinyin_sonic_custom_bosses_v2` | 玩家/家长自制 Boss 列表 |
| `CUSTOM_TB_KEY` | `pinyin_sonic_custom_tb_v5` | 家长自建听写词包 |

- 新增档案字段必须在 `defaultProfile()` 中提供默认值，并在读取和导入存档时通过展开合并兜底。
- 存档导出文件名格式为 `digitzap-save-YYYYMMDD.json`；导入逻辑必须同时兼容 `v1.0.0` 及后续版本导出的 JSON 备份文件。

---

## 5. 标准开发工作流与质量门禁

每次修改 `src/` 后，**提交或交付前必须执行以下命令并保证零报错通过**：

```bash
node scripts/build.mjs
```

也可单独运行质量体检脚本：

```bash
node scripts/check.mjs
```

质量门禁（`scripts/check.mjs`）会自动校验以下全部红线，任一项失败均以非 0 退出并阻断回写：

1. **全量词库与注音字典校验**：校验 1–6 年级 12 册课本生字、多音字陷阱题库、8 套常规词库及 `CHAR_PINYIN_DICT`，确保字数与拼音音节数一致、拼音为合法纯小写汉语拼音（`ü` 写为 `v`，无声调与非法字符）、同册无重复词条、1–2 年级新增生字 100% 录入注音字典。
2. **模板占位符完整性**：确认 `{{STYLE_BUNDLE}}`、`{{SCRIPT_BUNDLE}}` 均已替换。
3. **品牌一致性检查**：确认无旧品牌名（`指尖音速`）残留。
4. **零外部依赖检查**：确认无外部 CDN / `<script src=...>` / `<link rel="stylesheet" href=...>` / `http(s)://` 外链依赖。
5. **重复 DOM ID 校验**：扫描静态 HTML 中全部 `id="..."`，确保零重复。
6. **原生阻塞弹窗检查**：确认 `<script>` 中无 `alert(`、`confirm(`、`prompt(` 调用。
7. **CSS / JS 语法校验**：检查 `<style>` 花括号严格配平，使用 `new Function()` 校验内联 `<script>` 零语法错误。
8. **双轨产物一致性校验**：比对 `dist/index.html` 与根目录 `index.html` 的 SHA-256 哈希，确保完全一致。
