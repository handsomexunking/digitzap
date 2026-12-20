#!/usr/bin/env node
/**
 * 打个字撒 · DigitZap 零依赖单文件构建与回写同步流水线
 *
 * 流程：
 *   1. 按明确依赖顺序拼接 src/styles/*.css 与 src/data/*.js + src/js/*.js，注入 src/index.template.html；
 *   2. 输出自包含单文件 dist/index.html 并同步拷贝 assets/ -> dist/assets/；
 *   3. 先对 dist/index.html 执行质量门禁预检（scripts/check.mjs --dist-only）；
 *   4. 预检通过后自动覆盖回写根目录 index.html，保持双击即玩体验；
 *   5. 执行全量最终校验（scripts/check.mjs），校验词库、语法、无外链、无重复 ID 及 SHA-256 一致性。
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const VERSION = "1.1.0";
const TEMPLATE_FILE = "src/index.template.html";

const CSS_FILES = [
  "src/styles/base.css",
  "src/styles/stage.css",
  "src/styles/responsive.css"
];

const JS_FILES = [
  // Data layer
  "src/data/word-banks.js",
  "src/data/textbook-g1-g2.js",
  "src/data/textbook-g3-g6.js",
  "src/data/polyphone.js",
  "src/data/char-pinyin.js",
  "src/data/catalog.js",
  // Core runtime
  "src/js/core/storage-audio.js",
  "src/js/core/keyboard-ui.js",
  // Game modes
  "src/js/modes/text-modes.js",
  "src/js/modes/battle-modes.js",
  "src/js/modes/kids-modes.js",
  // UI panels & modals
  "src/js/ui/textbook-editor.js",
  "src/js/ui/heatmap-daily.js",
  "src/js/ui/modals-workshop.js",
  // Adaptive layout & startup boot (must be last)
  "src/js/core/layout-boot.js"
];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`找不到源码文件: ${relPath}`);
  }
  return fs.readFileSync(full, "utf8");
}

function copyDirRecursive(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
      count++;
    }
  }
  return count;
}

function runCheck(args = []) {
  const res = spawnSync(process.execPath, [path.join(__dirname, "check.mjs"), ...args], {
    cwd: ROOT,
    stdio: "inherit"
  });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}

function main() {
  console.log(`🔨 开始构建 打个字撒 · DigitZap v${VERSION} ...`);

  const fileStats = [];
  const recordStat = (relPath, content) => {
    fileStats.push({ relPath, lines: content.split(/\r?\n/).length });
  };

  const templateRaw = readText(TEMPLATE_FILE);
  recordStat(TEMPLATE_FILE, templateRaw);

  if (!templateRaw.includes("{{STYLE_BUNDLE}}") || !templateRaw.includes("{{SCRIPT_BUNDLE}}")) {
    throw new Error(`模板 ${TEMPLATE_FILE} 缺少 {{STYLE_BUNDLE}} 或 {{SCRIPT_BUNDLE}} 占位符`);
  }

  const cssBundle = CSS_FILES.map((rel) => {
    const text = readText(rel).trimEnd();
    recordStat(rel, text);
    return `  /* --- ${rel} --- */\n${text}`;
  }).join("\n\n");

  const jsInner = JS_FILES.map((rel) => {
    const text = readText(rel).trimEnd();
    recordStat(rel, text);
    return `  /* --- ${rel} --- */\n${text}`;
  }).join("\n\n");

  const scriptBundle = `(() => {\n${jsInner}\n})();`;

  const buildBanner = [
    `<!-- ========================================================================`,
    `     打个字撒 · DigitZap v${VERSION} — 自包含单文件构建产物`,
    `     源码目录：src/（开发修改请编辑 src/ 后运行 node scripts/build.mjs）`,
    `     请勿直接手改本单文件，构建流水线会在校验通过后自动同步回写根目录 index.html`,
    `     ======================================================================== -->`
  ].join("\n");

  let outputHtml = templateRaw
    .replace("{{STYLE_BUNDLE}}", () => cssBundle)
    .replace("{{SCRIPT_BUNDLE}}", () => scriptBundle);

  // 将构建元信息注释放置在 <!DOCTYPE html> 之后，确保保持 HTML5 标准模式
  if (/^<!DOCTYPE html>/i.test(outputHtml)) {
    outputHtml = outputHtml.replace(/^<!DOCTYPE html>\r?\n?/i, (m) => `${m.trimEnd()}\n${buildBanner}\n`);
  } else {
    outputHtml = `${buildBanner}\n${outputHtml}`;
  }

  const distDir = path.join(ROOT, "dist");
  fs.mkdirSync(distDir, { recursive: true });
  const distHtmlPath = path.join(distDir, "index.html");
  fs.writeFileSync(distHtmlPath, outputHtml, "utf8");

  const copiedAssets = copyDirRecursive(path.join(ROOT, "assets"), path.join(distDir, "assets"));
  console.log(`📁 已输出 dist/index.html，并同步拷贝 assets/（${copiedAssets} 个文件）`);

  console.log("\n📋 源码模块行数统计：");
  let totalSrcLines = 0;
  for (const s of fileStats) {
    totalSrcLines += s.lines;
    console.log(`   ${s.relPath.padEnd(34)} ${String(s.lines).padStart(5)} 行`);
  }
  console.log(`   ${"合计 (" + fileStats.length + " 个源码文件)".padEnd(30)} ${String(totalSrcLines).padStart(5)} 行`);

  // Step 3: 回写前先对 dist/index.html 执行质量门禁
  console.log("\n🔍 步骤 1/2：对 dist/index.html 执行回写前质量门禁预检...");
  runCheck(["--dist-only"]);

  // Step 4: 预检通过后覆盖回写根目录 index.html
  const rootHtmlPath = path.join(ROOT, "index.html");
  fs.copyFileSync(distHtmlPath, rootHtmlPath);
  console.log("\n🔄 预检通过，已自动覆盖回写根目录 index.html");

  // Step 5: 执行全量最终校验（含 dist 与根目录 SHA-256 比对）
  console.log("\n🔍 步骤 2/2：执行全量最终质量门禁校验...");
  runCheck([]);

  console.log(`\n🎉 打个字撒 · DigitZap v${VERSION} 构建、回写与全量校验全部完成！`);
}

try {
  main();
} catch (err) {
  console.error(`\n❌ 构建失败: ${err.message}`);
  process.exit(1);
}
