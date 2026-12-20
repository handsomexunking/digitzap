#!/usr/bin/env node
/**
 * 打个字撒 · DigitZap 自动化质量门禁脚本（零第三方依赖）
 *
 * 用法：
 *   node scripts/check.mjs             # 全量校验：词库 + dist/index.html + 根目录 index.html + SHA-256 一致性
 *   node scripts/check.mjs --dist-only # 回写前预检：词库 + dist/index.html
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const distOnly = process.argv.includes("--dist-only");
const errors = [];

function fail(scope, msg) {
  errors.push(`[${scope}] ${msg}`);
}

// 完整标准汉语拼音合法音节表（不含声调，ü 统一写为 v）
const VALID_PINYIN_SET = new Set([
  "a", "ai", "an", "ang", "ao",
  "ba", "bai", "ban", "bang", "bao", "bei", "ben", "beng", "bi", "bian", "biao", "bie", "bin", "bing", "bo", "bu",
  "ca", "cai", "can", "cang", "cao", "ce", "cen", "ceng", "cha", "chai", "chan", "chang", "chao", "che", "chen", "cheng", "chi", "chong", "chou", "chu", "chua", "chuai", "chuan", "chuang", "chui", "chun", "chuo", "ci", "cong", "cou", "cu", "cuan", "cui", "cun", "cuo",
  "da", "dai", "dan", "dang", "dao", "de", "dei", "den", "deng", "di", "dia", "dian", "diao", "die", "ding", "diu", "dong", "dou", "du", "duan", "dui", "dun", "duo",
  "e", "ei", "en", "eng", "er",
  "fa", "fan", "fang", "fei", "fen", "feng", "fiao", "fo", "fou", "fu",
  "ga", "gai", "gan", "gang", "gao", "ge", "gei", "gen", "geng", "gong", "gou", "gu", "gua", "guai", "guan", "guang", "gui", "gun", "guo",
  "ha", "hai", "han", "hang", "hao", "he", "hei", "hen", "heng", "hm", "hng", "hong", "hou", "hu", "hua", "huai", "huan", "huang", "hui", "hun", "huo",
  "ji", "jia", "jian", "jiang", "jiao", "jie", "jin", "jing", "jiong", "jiu", "ju", "juan", "jue", "jun",
  "ka", "kai", "kan", "kang", "kao", "ke", "kei", "ken", "keng", "kong", "kou", "ku", "kua", "kuai", "kuan", "kuang", "kui", "kun", "kuo",
  "la", "lai", "lan", "lang", "lao", "le", "lei", "leng", "li", "lia", "lian", "liang", "liao", "lie", "lin", "ling", "liu", "lo", "long", "lou", "lu", "luan", "lun", "luo", "lv", "lve",
  "m", "ma", "mai", "man", "mang", "mao", "me", "mei", "men", "meng", "mi", "mian", "miao", "mie", "min", "ming", "miu", "mo", "mou", "mu",
  "n", "na", "nai", "nan", "nang", "nao", "ne", "nei", "nen", "neng", "ng", "ni", "nian", "niang", "niao", "nie", "nin", "ning", "niu", "nong", "nou", "nu", "nuan", "nun", "nuo", "nv", "nve",
  "o", "ou",
  "pa", "pai", "pan", "pang", "pao", "pei", "pen", "peng", "pi", "pian", "piao", "pie", "pin", "ping", "po", "pou", "pu",
  "qi", "qia", "qian", "qiang", "qiao", "qie", "qin", "qing", "qiong", "qiu", "qu", "quan", "que", "qun",
  "ran", "rang", "rao", "re", "ren", "reng", "ri", "rong", "rou", "ru", "rua", "ruan", "rui", "run", "ruo",
  "sa", "sai", "san", "sang", "sao", "se", "sen", "seng", "sha", "shai", "shan", "shang", "shao", "she", "shei", "shen", "sheng", "shi", "shou", "shu", "shua", "shuai", "shuan", "shuang", "shui", "shun", "shuo", "si", "song", "sou", "su", "suan", "sui", "sun", "suo",
  "ta", "tai", "tan", "tang", "tao", "te", "tei", "teng", "ti", "tian", "tiao", "tie", "ting", "tong", "tou", "tu", "tuan", "tui", "tun", "tuo",
  "wa", "wai", "wan", "wang", "wei", "wen", "weng", "wo", "wu",
  "xi", "xia", "xian", "xiang", "xiao", "xie", "xin", "xing", "xiong", "xiu", "xu", "xuan", "xue", "xun",
  "ya", "yan", "yang", "yao", "ye", "yi", "yin", "ying", "yo", "yong", "you", "yu", "yuan", "yue", "yun",
  "za", "zai", "zan", "zang", "zao", "ze", "zei", "zen", "zeng", "zha", "zhai", "zhan", "zhang", "zhao", "zhe", "zhei", "zhen", "zheng", "zhi", "zhong", "zhou", "zhu", "zhua", "zhuai", "zhuan", "zhuang", "zhui", "zhun", "zhuo", "zi", "zong", "zou", "zu", "zuan", "zui", "zun", "zuo"
]);

function isValidPinyinSyllable(syl) {
  return typeof syl === "string" && /^[a-z]+$/.test(syl) && VALID_PINYIN_SET.has(syl);
}

/* =========================================================
   1. 词库与注音字典校验
   ========================================================= */
function validateWordData() {
  const dataFiles = [
    "src/data/word-banks.js",
    "src/data/textbook-g1-g2.js",
    "src/data/textbook-g3-g6.js",
    "src/data/polyphone.js",
    "src/data/char-pinyin.js"
  ];

  const chunks = [];
  for (const rel of dataFiles) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
      fail("词库加载", `缺少数据文件: ${rel}`);
      return null;
    }
    chunks.push(fs.readFileSync(full, "utf8"));
  }

  const sandbox = {};
  try {
    vm.runInNewContext(
      `${chunks.join("\n")}\nthis.__DATA__ = { WORD_BANKS, TEXTBOOK_G1_G2, TEXTBOOK_G3_G6, TEXTBOOK_GRADE_ORDER, TEXTBOOK_CURRICULUM, POLYPHONE_LEVELS, MISTAKE_FALLBACK_WORDS, CHAR_PINYIN_DICT };`,
      sandbox
    );
  } catch (err) {
    fail("词库加载", `执行数据模块失败: ${err.message}`);
    return null;
  }

  const {
    WORD_BANKS,
    TEXTBOOK_G1_G2,
    TEXTBOOK_GRADE_ORDER,
    TEXTBOOK_CURRICULUM,
    POLYPHONE_LEVELS,
    CHAR_PINYIN_DICT
  } = sandbox.__DATA__;

  const expectedGrades = ["g1a", "g1b", "g2a", "g2b", "g3a", "g3b", "g4a", "g4b", "g5a", "g5b", "g6a", "g6b"];
  let textbookUnitCount = 0;
  let textbookWordCount = 0;

  if (JSON.stringify(TEXTBOOK_GRADE_ORDER) !== JSON.stringify(expectedGrades)) {
    fail("课本词库", `TEXTBOOK_GRADE_ORDER 顺序不符，期望 ${expectedGrades.join(",")}`);
  }

  for (const gk of expectedGrades) {
    const book = TEXTBOOK_CURRICULUM[gk];
    if (!book || !Array.isArray(book.units)) {
      fail("课本词库", `缺少学期数据: ${gk}`);
      continue;
    }
    if (book.units.length !== 4) {
      fail("课本词库", `${gk} (${book.gradeName}) 应有 4 个单元，实际 ${book.units.length}`);
    }
    const seenWordsInBook = new Set();
    for (const unit of book.units) {
      textbookUnitCount++;
      if (!Array.isArray(unit.items) || unit.items.length === 0) {
        fail("课本词库", `${gk}/${unit.id} 词条为空`);
        continue;
      }
      if (unit.items.length !== 15) {
        fail("课本词库", `${gk}/${unit.id} (${unit.title}) 应有 15 词，实际 ${unit.items.length}`);
      }
      unit.items.forEach((item, idx) => {
        textbookWordCount++;
        const [zh, py] = item;
        if (typeof zh !== "string" || !Array.isArray(py)) {
          fail("课本词库", `${gk}/${unit.id} 第 ${idx + 1} 项结构非法`);
          return;
        }
        const chars = Array.from(zh);
        if (chars.length !== py.length) {
          fail("课本词库", `${gk}/${unit.id} 「${zh}」字数(${chars.length})与拼音音节数(${py.length})不一致`);
        }
        for (const s of py) {
          if (!isValidPinyinSyllable(s)) {
            fail("课本词库", `${gk}/${unit.id} 「${zh}」含非法拼音音节: "${s}"`);
          }
        }
        if (seenWordsInBook.has(zh)) {
          fail("课本词库", `${gk} (${book.gradeName}) 同一册内存在重复词条: 「${zh}」`);
        }
        seenWordsInBook.add(zh);
      });
    }
  }

  // 多音字题库校验
  let polyWordCount = 0;
  for (const lv of POLYPHONE_LEVELS) {
    const seenPoly = new Set();
    lv.items.forEach((item, idx) => {
      polyWordCount++;
      const [zh, py, polyIdx, trapPy] = item;
      const chars = Array.from(zh);
      if (chars.length !== py.length) {
        fail("多音字题库", `${lv.id} 第 ${idx + 1} 项「${zh}」字数与音节数不一致`);
      }
      for (const s of py) {
        if (!isValidPinyinSyllable(s)) {
          fail("多音字题库", `${lv.id} 「${zh}」含非法拼音音节: "${s}"`);
        }
      }
      if (!isValidPinyinSyllable(trapPy)) {
        fail("多音字题库", `${lv.id} 「${zh}」陷阱拼音非法: "${trapPy}"`);
      }
      if (typeof polyIdx !== "number" || polyIdx < 0 || polyIdx >= py.length) {
        fail("多音字题库", `${lv.id} 「${zh}」polyIdx 越界: ${polyIdx}`);
      } else if (py[polyIdx] === trapPy) {
        fail("多音字题库", `${lv.id} 「${zh}」正确读音与陷阱读音相同: "${trapPy}"`);
      } else {
        // 确保 computePolyphoneDiv 分歧点有效
        const corrPy = py[polyIdx];
        const fullPy = py.join("");
        let sylStart = 0;
        for (let i = 0; i < polyIdx; i++) sylStart += py[i].length;
        const sylEnd = sylStart + corrPy.length;
        const minLen = Math.min(corrPy.length, trapPy.length);
        let foundDiff = false;
        for (let d = 0; d < minLen; d++) {
          if (corrPy[d] !== trapPy[d]) {
            foundDiff = true;
            break;
          }
        }
        if (!foundDiff && sylEnd >= fullPy.length) {
          fail("多音字题库", `${lv.id} 「${zh}」尾音节 "${corrPy}" 与陷阱 "${trapPy}" 互为前缀，会导致分歧字符未定义`);
        }
      }
      if (seenPoly.has(zh)) {
        fail("多音字题库", `${lv.id} 内存在重复词条: 「${zh}」`);
      }
      seenPoly.add(zh);
    });
  }

  // 常规词库校验
  let bankWordCount = 0;
  for (const [packKey, pack] of Object.entries(WORD_BANKS)) {
    pack.items.forEach((it, idx) => {
      bankWordCount++;
      const chars = Array.from(it.zh);
      if (chars.length !== it.py.length) {
        fail("常规词库", `${packKey} 第 ${idx + 1} 项「${it.zh}」字数(${chars.length})与音节数(${it.py.length})不一致`);
      }
      for (const s of it.py) {
        if (!isValidPinyinSyllable(s)) {
          fail("常规词库", `${packKey} 「${it.zh}」含非法拼音音节: "${s}"`);
        }
      }
    });
  }

  // 自动注音字典校验 + 1-2 年级全字覆盖检查
  const dictEntries = Object.entries(CHAR_PINYIN_DICT);
  for (const [ch, py] of dictEntries) {
    if (Array.from(ch).length !== 1) {
      fail("注音字典", `键 "${ch}" 非单字`);
    }
    if (!isValidPinyinSyllable(py)) {
      fail("注音字典", `字「${ch}」拼音非法: "${py}"`);
    }
  }
  for (const [gk, book] of Object.entries(TEXTBOOK_G1_G2)) {
    for (const unit of book.units) {
      for (const [zh] of unit.items) {
        for (const ch of Array.from(zh)) {
          if (!CHAR_PINYIN_DICT[ch]) {
            fail("注音字典", `1-2年级新增生字「${ch}」（来自 ${gk}/${unit.id} 「${zh}」）未录入 CHAR_PINYIN_DICT`);
          }
        }
      }
    }
  }

  return {
    gradeCount: expectedGrades.length,
    textbookUnitCount,
    textbookWordCount,
    polyLevelCount: POLYPHONE_LEVELS.length,
    polyWordCount,
    bankPackCount: Object.keys(WORD_BANKS).length,
    bankWordCount,
    charDictCount: dictEntries.length
  };
}

/* =========================================================
   2. 单文件 HTML 产物校验
   ========================================================= */
function checkCssBraces(css, label) {
  let depth = 0;
  let inComment = false;
  let inStr = null;
  let line = 1;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];
    if (ch === "\n") line++;
    if (inComment) {
      if (ch === "*" && next === "/") {
        inComment = false;
        i++;
      }
      continue;
    }
    if (inStr) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === "/" && next === "*") {
      inComment = true;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth < 0) {
        fail(label, `CSS 第 ${line} 行出现多余的闭括号 "}"`);
        return;
      }
    }
  }
  if (depth !== 0) {
    fail(label, `CSS 花括号未配平，剩余未闭合层数: ${depth}`);
  }
}

function validateHtmlBundle(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    fail(relPath, "文件不存在");
    return null;
  }
  const html = fs.readFileSync(full, "utf8");
  const sha256 = crypto.createHash("sha256").update(html, "utf8").digest("hex");
  const sizeBytes = Buffer.byteLength(html, "utf8");

  // 1) 模板占位符必须全部替换
  for (const ph of ["{{STYLE_BUNDLE}}", "{{SCRIPT_BUNDLE}}"]) {
    if (html.includes(ph)) {
      fail(relPath, `残留未替换占位符: ${ph}`);
    }
  }

  // 2) 旧品牌词残留检查
  if (html.includes("指尖音速")) {
    fail(relPath, "发现旧品牌名残留：「指尖音速」");
  }

  // 3) 外部 CDN / 外链脚本或样式检查
  const extScript = html.match(/<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>/gi);
  if (extScript) {
    fail(relPath, `发现外部脚本依赖: ${extScript[0]}`);
  }
  const extStylesheet = html.match(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*href\s*=\s*["'][^"']+["'][^>]*>/gi);
  if (extStylesheet) {
    fail(relPath, `发现外部样式表依赖: ${extStylesheet[0]}`);
  }
  const httpAssets = html.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+["']/gi);
  if (httpAssets) {
    fail(relPath, `发现外部 http(s) 资源链接: ${httpAssets[0]}`);
  }

  // 4) 提取 <style> 和 <script> 并从静态 HTML 剥离后检查重复 id
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!styleMatch) {
    fail(relPath, "未找到内联 <style> 块");
  } else {
    checkCssBraces(styleMatch[1], relPath);
  }
  if (!scriptMatch) {
    fail(relPath, "未找到内联 <script> 块");
  }

  const htmlWithoutAssets = html
    .replace(/<style>[\s\S]*?<\/style>/g, "")
    .replace(/<script>[\s\S]*?<\/script>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  const idMap = new Map();
  const idRegex = /\bid\s*=\s*"([^"]+)"/g;
  let m;
  while ((m = idRegex.exec(htmlWithoutAssets)) !== null) {
    const id = m[1];
    idMap.set(id, (idMap.get(id) || 0) + 1);
  }
  for (const [id, cnt] of idMap.entries()) {
    if (cnt > 1) {
      fail(relPath, `静态 HTML 存在重复 id="${id}"（出现 ${cnt} 次）`);
    }
  }

  // 5) 原生阻塞弹窗检查 + 6) new Function 语法检查
  if (scriptMatch) {
    const js = scriptMatch[1];
    // Strip line/block comments before scanning for native dialog calls
    const jsNoComments = js
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
    const nativePopup = jsNoComments.match(/(?<![A-Za-z0-9_$.])(?:window\.)?(alert|confirm|prompt)\s*\(/g);
    if (nativePopup) {
      fail(relPath, `禁止调用原生阻塞弹窗: ${nativePopup.join(", ")}`);
    }
    try {
      new Function(js);
    } catch (err) {
      fail(relPath, `内联 <script> 语法校验失败: ${err.message}`);
    }
  }

  return { relPath, sizeBytes, sha256, idCount: idMap.size };
}

/* =========================================================
   主流程
   ========================================================= */
const dataStats = validateWordData();
const distMeta = validateHtmlBundle("dist/index.html");
let rootMeta = null;

if (!distOnly) {
  rootMeta = validateHtmlBundle("index.html");
  if (distMeta && rootMeta && distMeta.sha256 !== rootMeta.sha256) {
    fail("一致性校验", `dist/index.html (${distMeta.sha256.slice(0, 12)}) 与根目录 index.html (${rootMeta.sha256.slice(0, 12)}) SHA-256 不一致！`);
  }
}

if (errors.length > 0) {
  console.error(`\n❌ 质量门禁未通过（共 ${errors.length} 项错误）：`);
  errors.forEach((e, i) => console.error(`  ${i + 1}. ${e}`));
  process.exit(1);
}

console.log(distOnly ? "\n✅ [预检通过] 词库与 dist/index.html 全部门禁通过" : "\n✅ [全量校验通过] 词库、dist/index.html、根目录 index.html 与 SHA-256 全部门禁通过");
if (dataStats) {
  console.log(`   📚 课本生字：${dataStats.gradeCount} 册 / ${dataStats.textbookUnitCount} 单元 / ${dataStats.textbookWordCount} 词`);
  console.log(`   🔀 多音字陷阱：${dataStats.polyLevelCount} 关 / ${dataStats.polyWordCount} 题`);
  console.log(`   🎯 常规专项词库：${dataStats.bankPackCount} 套 / ${dataStats.bankWordCount} 词`);
  console.log(`   🔤 自动注音字典：${dataStats.charDictCount} 字`);
}
if (distMeta) {
  console.log(`   📦 dist/index.html : ${(distMeta.sizeBytes / 1024).toFixed(1)} KB | DOM IDs: ${distMeta.idCount} | SHA-256: ${distMeta.sha256}`);
}
if (rootMeta) {
  console.log(`   🏠 index.html      : ${(rootMeta.sizeBytes / 1024).toFixed(1)} KB | DOM IDs: ${rootMeta.idCount} | SHA-256: ${rootMeta.sha256}`);
  console.log(`   🔐 一致性校验      : MATCH (SHA-256 完全一致)`);
}
