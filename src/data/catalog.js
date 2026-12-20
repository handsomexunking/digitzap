  /* =========================================================
     1. KEYBOARD FINGER MAPPING
     ========================================================= */
  const FINGER_META = {
    lp: { name: "左手小指", color: "#f43f5e", svgId: "f-lp" },
    lr: { name: "左手无名指", color: "#f97316", svgId: "f-lr" },
    lm: { name: "左手中指", color: "#eab308", svgId: "f-lm" },
    li: { name: "左手食指", color: "#22c55e", svgId: "f-li" },
    ri: { name: "右手食指", color: "#06b6d4", svgId: "f-ri" },
    rm: { name: "右手中指", color: "#3b82f6", svgId: "f-rm" },
    rr: { name: "右手无名指", color: "#8b5cf6", svgId: "f-rr" },
    rp: { name: "右手小指", color: "#ec4899", svgId: "f-rp" },
    th: { name: "双手大拇指", color: "#64748b", svgId: "f-rt" }
  };

  const KEY_FINGER = {
    q:'lp', a:'lp', z:'lp',
    w:'lr', s:'lr', x:'lr',
    e:'lm', d:'lm', c:'lm',
    r:'li', f:'li', v:'li', t:'li', g:'li', b:'li',
    y:'ri', h:'ri', n:'ri', u:'ri', j:'ri', m:'ri',
    i:'rm', k:'rm', ',':'rm',
    o:'rr', l:'rr', '.':'rr',
    p:'rp', ';':'rp', '/':'rp',
    ' ':'th'
  };

  const KB_ROWS = [
    [{k:'Tab',cls:'wide-tab'},'q','w','e','r','t','y','u','i','o','p'],
    [{k:'Caps',cls:'wide-caps'},'a','s','d','f','g','h','j','k','l',';',{k:'Enter',cls:'wide-enter'}],
    [{k:'Shift',cls:'wide-shift'},'z','x','c','v','b','n','m',',','.','/',{k:'Shift',cls:'wide-shift'}],
    [{k:'Space (震荡波 / 空格)',code:' ',cls:'wide-space'}]
  ];


  /* =========================================================
     2. SKIN PRESETS & CUSTOM SKIN SYSTEM
     ========================================================= */
  const SKIN_PRESETS = {
    cyber: {
      id: "cyber",
      name: "赛博霓虹",
      sub: "经典暗夜蓝紫 · 星际激光",
      bgMain: "#0b1020",
      bgPanel: "#131b31",
      bgCard: "#1a2442",
      accent1: "#22d3ee",
      accent2: "#a855f7",
      text: "#f1f5f9",
      textSub: "#94a3b8",
      canvas1: "#162244",
      canvas2: "#070b18",
      keycap: "mechanical",
      canvasFx: "stars",
      turret: "plasma"
    },
    sakura: {
      id: "sakura",
      name: "樱花和风",
      sub: "柔和淡樱浅色 · 落樱飘雪",
      bgMain: "#fdf2f8",
      bgPanel: "#ffffff",
      bgCard: "#fce7f3",
      accent1: "#ec4899",
      accent2: "#f43f5e",
      text: "#3b0724",
      textSub: "#9d4b73",
      canvas1: "#3b1730",
      canvas2: "#1c0a18",
      keycap: "glass",
      canvasFx: "sakura",
      turret: "arc"
    },
    matrix: {
      id: "matrix",
      name: "黑客终端",
      sub: "纯黑荧光绿 · 代码矩阵雨",
      bgMain: "#030a06",
      bgPanel: "#07140d",
      bgCard: "#0c2216",
      accent1: "#22c55e",
      accent2: "#10b981",
      text: "#dcfce7",
      textSub: "#6ee7b7",
      canvas1: "#092616",
      canvas2: "#020804",
      keycap: "neon",
      canvasFx: "matrix",
      turret: "railgun"
    },
    mecha: {
      id: "mecha",
      name: "星穹机甲",
      sub: "黑金战术风 · 电磁轨炮",
      bgMain: "#111318",
      bgPanel: "#1a1d24",
      bgCard: "#252a34",
      accent1: "#f59e0b",
      accent2: "#ef4444",
      text: "#f8fafc",
      textSub: "#9ca3af",
      canvas1: "#2a1f14",
      canvas2: "#0c0d11",
      keycap: "mechanical",
      canvasFx: "grid",
      turret: "railgun"
    },
    ocean: {
      id: "ocean",
      name: "深海秘境",
      sub: "幽蓝磷光 · 静谧护眼",
      bgMain: "#061621",
      bgPanel: "#0a2233",
      bgCard: "#103147",
      accent1: "#06b6d4",
      accent2: "#38bdf8",
      text: "#e0f2fe",
      textSub: "#7dd3fc",
      canvas1: "#0e3752",
      canvas2: "#04101a",
      keycap: "glass",
      canvasFx: "stars",
      turret: "plasma"
    },
    candy: {
      id: "candy",
      name: "糖果街机",
      sub: "明快浅紫奶油 · 极简清爽",
      bgMain: "#f5f3ff",
      bgPanel: "#ffffff",
      bgCard: "#ede9fe",
      accent1: "#8b5cf6",
      accent2: "#ec4899",
      text: "#1e1b4b",
      textSub: "#6d28d9",
      canvas1: "#2e1a54",
      canvas2: "#150c2b",
      keycap: "minimal",
      canvasFx: "grid",
      turret: "arc"
    }
  };


  /* =========================================================
     4. BUILT-IN 5 STAGE BOSSES + CUSTOM BOSSES
     ========================================================= */
  const BUILTIN_BOSSES = [
    {
      id: "boss_1",
      stageNum: 1,
      name: "铁甲蟹王",
      title: "第一关 · 平翘舌守卫",
      avatar: "🦀",
      archetype: "crab",
      color: "#f97316",
      maxHp: 140,
      attackInterval: 8.0,
      pack: "initials",
      minionPack: "home",
      desc: "擅长发射单字干扰弹，考验平舌 (z/c/s) 与翘舌 (zh/ch/sh) 切换！",
      phases: 2,
      customWords: null
    },
    {
      id: "boss_2",
      stageNum: 2,
      name: "苍穹翼龙",
      title: "第二关 · 鼻音风暴",
      avatar: "🐉",
      archetype: "dragon",
      color: "#06b6d4",
      maxHp: 200,
      attackInterval: 7.0,
      pack: "finals",
      minionPack: "daily",
      desc: "在狂风中考验前后鼻音与复韵母；血量降至50%将激活能量护盾！",
      phases: 2,
      customWords: null
    },
    {
      id: "boss_3",
      stageNum: 3,
      name: "绯红机甲",
      title: "第三关 · 成语要塞",
      avatar: "🤖",
      archetype: "mecha",
      color: "#ef4444",
      maxHp: 260,
      attackInterval: 6.5,
      pack: "idioms",
      minionPack: "initials",
      desc: "重装机甲携带高密度四字成语核心，破盾后将触发 6 秒 1.8倍弱点暴击！",
      phases: 3,
      customWords: null
    },
    {
      id: "boss_4",
      stageNum: 4,
      name: "墨影剑仙",
      title: "第四关 · 诗剑幻境",
      avatar: "⚔️",
      archetype: "sword",
      color: "#a855f7",
      maxHp: 320,
      attackInterval: 6.0,
      pack: "poetry",
      minionPack: "finals",
      desc: "御剑施展唐诗宋词剑阵，需保持高连击快速斩断飞剑并直击剑魂！",
      phases: 3,
      customWords: null
    },
    {
      id: "boss_5",
      stageNum: 5,
      name: "赛博混沌核",
      title: "终极关 · 全能魔王",
      avatar: "🔮",
      archetype: "core",
      color: "#ec4899",
      maxHp: 420,
      attackInterval: 5.2,
      pack: "tech",
      minionPack: "idioms",
      desc: "最终魔王！高速弹幕 + 三阶段护盾 + 科技/成语/ü(v)混合考验，击败即封神！",
      phases: 3,
      customWords: null
    }
  ];


  /* =========================================================
     5. ACHIEVEMENTS & PLAYER PERSISTENCE
     ========================================================= */
  const ACHIEVEMENTS = [
    { id: "first_win", icon: "🌟", title: "初露锋芒", desc: "完成任意 1 局练习或挑战" },
    { id: "combo_30", icon: "🔥", title: "狂热节奏", desc: "单局达成 30 连击开启 Fever" },
    { id: "combo_80", icon: "⚡", title: "指尖闪电", desc: "单局达成 80 连击不断" },
    { id: "acc_98", icon: "🎯", title: "百发百中", desc: "单局击键正确率 ≥ 98%（至少50键）" },
    { id: "wpm_50", icon: "🚀", title: "打字达人", desc: "单局速度达到 50 汉字/分钟" },
    { id: "boss_first", icon: "🗡️", title: "屠龙勇士", desc: "首次击败任意关卡 Boss" },
    { id: "boss_final", icon: "👑", title: "混沌终结者", desc: "击败终极关卡 Boss「赛博混沌核」" },
    { id: "boss_custom", icon: "🛠️", title: "造物主", desc: "创建一个自制关卡 Boss 并击败它" },
    { id: "skin_diy", icon: "🎨", title: "时尚键客", desc: "在皮肤工坊中保存一次自定义皮肤" },
    { id: "total_500", icon: "📚", title: "千锤百炼", desc: "累计输入超过 500 个汉字" },
    { id: "kids_miner", icon: "⛏️", title: "像素建筑师", desc: "在方块矿洞建成一座 20 块像素城堡" },
    { id: "kids_champion", icon: "🥇", title: "派对小冠军", desc: "在萌蛋派对冲刺中夺得第 1 名" },
    { id: "gacha_collector", icon: "🎁", title: "盲盒收藏家", desc: "在潮玩盲盒图鉴中收集 6 款不同角色" },
    { id: "pvz_guardian", icon: "🌻", title: "花园守护神", desc: "在植物守卫战中击退全部僵尸通关" },
    { id: "ultra_hero", icon: "⚡", title: "光之国英雄", desc: "在光之巨人打怪兽中连续击败 3 只怪兽" },
    { id: "tb_scholar", icon: "📚", title: "语文小学霸", desc: "完成 3 个小学语文课本生字单元闯关" },
    { id: "mistake_slayer", icon: "🧹", title: "错题清道夫", desc: "击败「错词大魔王」净化易错词" },
    { id: "poly_master", icon: "🔀", title: "火眼金睛", desc: "三星通关任意 1 关多音字陷阱" },
    { id: "card_equip", icon: "🃏", title: "技能配装师", desc: "在盲盒图鉴中首次装备技能卡" },
    { id: "eye_guardian", icon: "👀", title: "护眼小卫士", desc: "完成 1 次 20 秒远眺护眼休息" },
    { id: "streak_3", icon: "📅", title: "坚持小达人", desc: "累计完成 3 天每日 15 分钟打卡" }
  ];

  const RANKS = [
    { lv: 1, title: "青铜新秀" },
    { lv: 3, title: "白银键客" },
    { lv: 6, title: "黄金快手" },
    { lv: 10, title: "铂金大师" },
    { lv: 15, title: "钻石宗师" },
    { lv: 22, title: "王者音速" }
  ];


  /* =========================================================
     14B. KIDS HOT-THEME ADVENTURE HUB (MINING / PARTY / PET / GACHA)
     ========================================================= */
  const GACHA_CATALOG = [
    { id: "g1",  rar: "R",   emoji: "🧱", name: "像素草方块",   desc: "一切冒险开始的地方",     skillKey: "mining_coin",  skillTitle: "挖矿金币 +20%" },
    { id: "g2",  rar: "R",   emoji: "⛏️", name: "闪亮铁镐",     desc: "矿洞探险的好帮手",       skillKey: "mining_fast",  skillTitle: "城堡只需16块建成" },
    { id: "g3",  rar: "R",   emoji: "🥚", name: "奶油小萌蛋",   desc: "圆滚滚爱滚来滚去",       skillKey: "party_speed",  skillTitle: "萌蛋基础速度 +12%" },
    { id: "g4",  rar: "R",   emoji: "🚀", name: "迷你小火箭",   desc: "3、2、1 点火升空！",     skillKey: "emp_charge",   skillTitle: "震荡波蓄能 +25%" },
    { id: "g5",  rar: "R",   emoji: "🦖", name: "贪吃小恐龙",   desc: "最爱吃能量苹果",         skillKey: "pet_xp",       skillTitle: "神宠成长值 +25%" },
    { id: "g6",  rar: "R",   emoji: "🧩", name: "三阶小魔方",   desc: "转出奇妙空间魔法",       skillKey: "xp_boost",     skillTitle: "全模式经验 +20%" },
    { id: "g7",  rar: "SR",  emoji: "💎", name: "钻石小矿工",   desc: "一眼就能发现钻石矿",     skillKey: "mining_gem",   skillTitle: "高概率刷钻石/绿宝石" },
    { id: "g8",  rar: "SR",  emoji: "🌈", name: "彩虹弹跳蛋",   desc: "自带弹簧跳跃光环",       skillKey: "party_roll",   skillTitle: "8连击即开启彩虹滚动" },
    { id: "g9",  rar: "SR",  emoji: "🤖", name: "蓝光小机甲",   desc: "双管激光火力全开",       skillKey: "ultra_beam",   skillTitle: "光线蓄能+30% 伤害+15%" },
    { id: "g10", rar: "SR",  emoji: "🦢", name: "千纸鹤精灵",   desc: "用折纸折叠出翅膀",       skillKey: "pvz_sun",      skillTitle: "阳光+30% 冰冻更持久" },
    { id: "g11", rar: "SR",  emoji: "⚡", name: "雷电小松鼠",   desc: "打字手速如闪电般快",     skillKey: "score_boost",  skillTitle: "全模式得分 +15%" },
    { id: "g12", rar: "SSR", emoji: "🐉", name: "末影像素龙",   desc: "传说中守护城堡的巨龙",   skillKey: "boss_dmg",     skillTitle: "Boss与怪兽伤害 +25%" },
    { id: "g13", rar: "SSR", emoji: "👑", name: "派对皇冠王",   desc: "彩虹赛道百战百胜冠军",   skillKey: "shield_start", skillTitle: "战斗模式开局 +1生命" },
    { id: "g14", rar: "SSR", emoji: "🛸", name: "星际光剑侠",   desc: "穿越星河的盲打高手",     skillKey: "fever_early",  skillTitle: "20连击提前开启Fever" },
    { id: "g15", rar: "UR",  emoji: "✨", name: "黄金折纸神龙", desc: "隐藏款！金箔折成的神龙", skillKey: "gold_dragon",  skillTitle: "全模式金币+35% 金色粒子" },
    { id: "g16", rar: "UR",  emoji: "🌌", name: "宇宙魔方主宰", desc: "隐藏款！宇宙拼音法则",   skillKey: "omni_master",  skillTitle: "金币/伤害/蓄能全 +20%" }
  ];


  const PET_SPECIES = {
    dragon: {
      name: "烈焰龙", color: "#f97316", color2: "#ef4444",
      stages: [
        { name: "红焰神兽蛋", emoji: "🥚", need: 0 },
        { name: "小火龙宝宝", emoji: "🦎", need: 100 },
        { name: "烈焰翼龙",   emoji: "🦖", need: 260 },
        { name: "焚天金龙",   emoji: "🐉", need: 500 }
      ]
    },
    spark: {
      name: "闪电鼠", color: "#eab308", color2: "#22d3ee",
      stages: [
        { name: "雷光闪电蛋", emoji: "🥚", need: 0 },
        { name: "电光小萌鼠", emoji: "🐹", need: 100 },
        { name: "疾风雷电兽", emoji: "🦊", need: 260 },
        { name: "穹顶雷神兽", emoji: "⚡", need: 500 }
      ]
    },
    cube: {
      name: "魔方灵", color: "#3b82f6", color2: "#a855f7",
      stages: [
        { name: "像素魔方蛋", emoji: "🥚", need: 0 },
        { name: "三阶小智灵", emoji: "🧊", need: 100 },
        { name: "棱镜幻方灵", emoji: "💠", need: 260 },
        { name: "维度魔方王", emoji: "🌌", need: 500 }
      ]
    },
    mecha: {
      name: "机甲兽", color: "#06b6d4", color2: "#ec4899",
      stages: [
        { name: "合金核心蛋", emoji: "🥚", need: 0 },
        { name: "迷你小机甲", emoji: "🤖", need: 100 },
        { name: "星穹光翼甲", emoji: "🦾", need: 260 },
        { name: "泰坦终极甲", emoji: "🛸", need: 500 }
      ]
    }
  };

  const ORE_TYPES = [
    { name: "草方块", base: "#6b4f35", top: "#4ade80", speck: "#57402a", coin: 12, icon: "🟩" },
    { name: "原木块", base: "#78350f", top: "#92400e", speck: "#451a03", coin: 12, icon: "🪵" },
    { name: "煤矿石", base: "#64748b", top: "#94a3b8", speck: "#0f172a", coin: 14, icon: "⚫" },
    { name: "铁矿石", base: "#64748b", top: "#94a3b8", speck: "#fde68a", coin: 16, icon: "⚪" },
    { name: "金矿石", base: "#64748b", top: "#94a3b8", speck: "#facc15", coin: 20, icon: "🪙" },
    { name: "红石矿", base: "#64748b", top: "#94a3b8", speck: "#ef4444", coin: 22, icon: "🔴" },
    { name: "钻石矿", base: "#475569", top: "#64748b", speck: "#22d3ee", coin: 28, icon: "💎" },
    { name: "绿宝石", base: "#475569", top: "#64748b", speck: "#10b981", coin: 32, icon: "✳️" },
    { name: "黑曜石", base: "#1e1b4b", top: "#312e81", speck: "#a855f7", coin: 35, icon: "🟪" }
  ];

  const PICKAXES = [
    { name: "木镐",     color: "#b45309", minBlocks: 0 },
    { name: "石镐",     color: "#94a3b8", minBlocks: 3 },
    { name: "铁镐",     color: "#e2e8f0", minBlocks: 6 },
    { name: "黄金镐",   color: "#facc15", minBlocks: 10 },
    { name: "钻石镐",   color: "#22d3ee", minBlocks: 14 },
    { name: "下界合金镐", color: "#c084fc", minBlocks: 17 }
  ];


  /* =========================================================
     19. CUSTOM BOSS CREATOR LOGIC
     ========================================================= */
  const ARCHETYPE_EMOJI = { mecha: "🤖", dragon: "🐉", core: "🔮", sword: "⚔️", crab: "🦀" };
