  const SKIN_SAVE_KEY = "pinyin_sonic_skin_v2";
  let currentSkin = loadSkin();

  function loadSkin() {
    try {
      const raw = localStorage.getItem(SKIN_SAVE_KEY);
      if (!raw) return { ...SKIN_PRESETS.cyber };
      return { ...SKIN_PRESETS.cyber, ...JSON.parse(raw) };
    } catch {
      return { ...SKIN_PRESETS.cyber };
    }
  }

  function saveSkin() {
    try {
      localStorage.setItem(SKIN_SAVE_KEY, JSON.stringify(currentSkin));
    } catch {}
  }

  function isLightColor(hex) {
    const c = hex.replace("#", "");
    if (c.length !== 6) return false;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 155;
  }

  function applySkin(skin) {
    const root = document.documentElement;
    root.style.setProperty("--bg-main", skin.bgMain);
    root.style.setProperty("--bg-panel", skin.bgPanel);
    root.style.setProperty("--bg-card", skin.bgCard);
    root.style.setProperty("--bg-card-hover", isLightColor(skin.bgCard) ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.09)");
    root.style.setProperty("--border-subtle", isLightColor(skin.bgPanel) ? "rgba(15,23,42,0.13)" : "rgba(148,163,184,0.18)");
    root.style.setProperty("--accent-cyan", skin.accent1);
    root.style.setProperty("--accent-purple", skin.accent2);
    root.style.setProperty("--text-primary", skin.text);
    root.style.setProperty("--text-secondary", skin.textSub || (isLightColor(skin.bgPanel) ? "#475569" : "#94a3b8"));
    root.style.setProperty("--canvas-bg-1", skin.canvas1 || "#162244");
    root.style.setProperty("--canvas-bg-2", skin.canvas2 || "#070b18");

    document.body.classList.remove("kb-mechanical", "kb-neon", "kb-minimal", "kb-glass");
    document.body.classList.add("kb-" + (skin.keycap || "mechanical"));
  }


  const CUSTOM_TB_KEY = "pinyin_sonic_custom_tb_v5";
  let customTbPacks = loadCustomTbPacks();

  function loadCustomTbPacks() {
    try {
      const raw = localStorage.getItem(CUSTOM_TB_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function saveCustomTbPacks() {
    try { localStorage.setItem(CUSTOM_TB_KEY, JSON.stringify(customTbPacks)); } catch {}
  }


  const CUSTOM_BOSS_KEY = "pinyin_sonic_custom_bosses_v2";
  let customBosses = loadCustomBosses();

  function loadCustomBosses() {
    try {
      const raw = localStorage.getItem(CUSTOM_BOSS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomBosses() {
    try {
      localStorage.setItem(CUSTOM_BOSS_KEY, JSON.stringify(customBosses));
    } catch {}
  }


  const SAVE_KEY = "pinyin_sonic_save_v2";
  let profile = loadProfile();

  function defaultProfile() {
    return {
      xp: 0,
      level: 1,
      bestWpm: 0,
      bestCombo: 0,
      totalChars: 0,
      gamesPlayed: 0,
      bossKills: 0,
      bossStars: {}, // { boss_id: 1..3 }
      coins: 100,
      gachaCards: [],
      pets: { dragon: 0, spark: 0, cube: 0, mecha: 0 },
      textbookStars: {},
      equippedCards: [],
      mistakeBook: {},
      keyStats: {}, // { a: { hits, misses, totalMs, timedHits } }
      daily: null,
      checkinDates: [],
      eyeCareIntervalMin: 15,
      userGrade: null,
      achievements: []
    };
  }

  function getTodayDateStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function freshDailyObj() {
    return {
      date: getTodayDateStr(),
      activeSec: 0,
      gamesDone: 0,
      tbDone: 0,
      maxComboToday: 0,
      eyeRestsDone: 0,
      lastRestAtSec: 0,
      claimedTasks: [],
      checkedIn: false
    };
  }

  function ensureDailyState() {
    const today = getTodayDateStr();
    if (!profile.daily || profile.daily.date !== today) {
      profile.daily = freshDailyObj();
      saveProfile();
    }
    if (!Array.isArray(profile.checkinDates)) profile.checkinDates = [];
    if (typeof profile.eyeCareIntervalMin !== "number") profile.eyeCareIntervalMin = 15;
    return profile.daily;
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultProfile();
      const parsed = JSON.parse(raw);
      const base = defaultProfile();
      return {
        ...base,
        ...parsed,
        pets: { ...base.pets, ...(parsed.pets || {}) },
        textbookStars: { ...(parsed.textbookStars || {}) },
        equippedCards: Array.isArray(parsed.equippedCards) ? parsed.equippedCards.slice(0, 2) : [],
        mistakeBook: { ...(parsed.mistakeBook || {}) },
        keyStats: { ...(parsed.keyStats || {}) },
        checkinDates: Array.isArray(parsed.checkinDates) ? parsed.checkinDates : [],
        eyeCareIntervalMin: typeof parsed.eyeCareIntervalMin === "number" ? parsed.eyeCareIntervalMin : 15
      };
    } catch {
      return defaultProfile();
    }
  }

  function saveProfile() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
    } catch {}
  }

  function xpForNextLevel(lv) { return 150 + (lv - 1) * 90; }

  function getRankTitle(lv) {
    let title = RANKS[0].title;
    for (const r of RANKS) if (lv >= r.lv) title = r.title;
    return title;
  }

  function addXp(amount) {
    profile.xp += amount;
    let leveledUp = false;
    while (profile.xp >= xpForNextLevel(profile.level)) {
      profile.xp -= xpForNextLevel(profile.level);
      profile.level++;
      leveledUp = true;
    }
    saveProfile();
    renderHeaderProfile();
    if (leveledUp) sfx.levelUp();
  }

  function unlockAchievement(id) {
    if (profile.achievements.includes(id)) return;
    const meta = ACHIEVEMENTS.find(a => a.id === id);
    if (!meta) return;
    profile.achievements.push(id);
    saveProfile();
    showAchToast(meta);
  }


  /* =========================================================
     6. WEB AUDIO SOUND SYNTHESIZER
     ========================================================= */
  class SoundEngine {
    constructor() { this.ctx = null; this.enabled = true; }
    init() {
      if (!this.enabled) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    }
    tone(type, f1, f2, dur, vol = 0.14, delay = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }
    playKey(combo = 0) {
      this.tone("triangle", 520 + Math.min(combo, 40) * 12, 160, 0.05, 0.13);
    }
    playError() {
      this.tone("sawtooth", 170, 105, 0.13, 0.14);
    }
    playWordClear() {
      this.tone("sine", 660, 660, 0.13, 0.11, 0);
      this.tone("sine", 880, 880, 0.14, 0.11, 0.045);
    }
    playLaser() {
      this.tone("sine", 1120, 290, 0.07, 0.1);
    }
    playExplosion() {
      this.tone("sawtooth", 150, 32, 0.24, 0.2);
    }
    playBossRoar() {
      this.tone("sawtooth", 120, 48, 0.45, 0.22, 0);
      this.tone("square", 90, 40, 0.42, 0.15, 0.06);
    }
    playShieldBreak() {
      this.tone("triangle", 440, 1320, 0.18, 0.18, 0);
      this.tone("sine", 880, 1760, 0.24, 0.15, 0.1);
    }
    playEmp() {
      this.tone("sine", 180, 980, 0.18, 0.22, 0);
      this.tone("sine", 980, 85, 0.36, 0.2, 0.18);
    }
    playMineHit() {
      this.tone("square", 260, 110, 0.055, 0.11);
    }
    playMineBreak() {
      this.tone("triangle", 380, 740, 0.09, 0.14, 0);
      this.tone("sine", 780, 1120, 0.12, 0.12, 0.06);
    }
    playBoing() {
      this.tone("sine", 260, 760, 0.16, 0.14);
    }
    playPeaPop() {
      this.tone("sine", 420, 740, 0.06, 0.13);
    }
    playBeamUlt() {
      this.tone("sawtooth", 240, 880, 0.35, 0.16, 0);
      this.tone("sine", 880, 620, 0.55, 0.18, 0.12);
      this.tone("triangle", 1320, 960, 0.55, 0.12, 0.16);
    }
    playGachaReveal(isRare = false) {
      const notes = isRare ? [523, 659, 784, 1046, 1318] : [440, 554, 659];
      notes.forEach((f, i) => this.tone("triangle", f, f, 0.24, 0.15, i * 0.08));
    }
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone("triangle", f, f, 0.22, 0.13, i * 0.08));
    }
  }
  const sfx = new SoundEngine();


  /* =========================================================
     7. GAME STATE
     ========================================================= */
  const state = {
    mode: "dojo", // dojo | defense | boss | sprint
    pack: "daily",
    difficulty: "normal",
    selectedBossId: "boss_1",
    running: false,
    paused: false,
    elapsedMs: 0,
    lastTick: 0,
    sprintDurationSec: 60,

    // Metrics
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctKeys: 0,
    wrongKeys: 0,
    completedChars: 0,
    completedWords: 0,
    keyErrors: {},

    // Text Queue (Dojo / Sprint)
    queue: [],
    currentWordIdx: 0,
    typedInWord: "",
    dojoGoalWords: 20,

    // Canvas Battle (Defense & Boss)
    hp: 5,
    maxHp: 5,
    wave: 1,
    empCharge: 0,
    enemies: [],
    lockedTarget: null, // { type: 'enemy', id } | { type: 'boss' }
    lasers: [],
    particles: [],
    floatingTexts: [],
    bgParticles: [],
    spawnTimer: 0,
    nextEnemyId: 1,
    empRing: null,
    gridOffset: 0,

    // Active Boss State
    boss: null,

    // Kids Adventure Mode State
    kidsSubMode: "pvz", // pvz | ultra | mining | party | pet
    selectedPet: "dragon",
    kids: null,

    // Textbook Vocabulary State
    selectedTbGrade: "g5a",
    selectedTbUnitId: "g5a_u1",
    linkedTbUnitId: null,
    lastKeyTs: 0,
    weakDrillWords: null,
    keyStatDirty: 0,
    dailySaveAccum: 0,
    dailyUiAccum: 0,
    heatmapMode: "acc",
    heatmapSelectedKey: null,
    stripCollapsed: false
  };

  /* =========================================================
     8. DOM REFERENCES
     ========================================================= */
  const el = {
    modeTabs: document.querySelectorAll(".mode-tab"),
    packSelect: document.getElementById("packSelect"),
    diffSelect: document.getElementById("diffSelect"),
    customBossBtn: document.getElementById("customBossBtn"),
    bossStrip: document.getElementById("bossStrip"),
    startBtn: document.getElementById("startBtn"),
    pauseBtn: document.getElementById("pauseBtn"),
    overlayStartBtn: document.getElementById("overlayStartBtn"),
    stageOverlay: document.getElementById("stageOverlay"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayDesc: document.getElementById("overlayDesc"),
    stageWrapper: document.getElementById("stageWrapper"),
    textStage: document.getElementById("textStage"),
    wordQueue: document.getElementById("wordQueue"),
    wordHintTag: document.getElementById("wordHintTag"),
    progressFill: document.getElementById("progressFill"),
    battleCanvas: document.getElementById("battleCanvas"),
    stageLeftHud: document.getElementById("stageLeftHud"),
    heartsRow: document.getElementById("heartsRow"),
    waveTag: document.getElementById("waveTag"),
    empFill: document.getElementById("empFill"),
    empBtn: document.getElementById("empBtn"),
    bossAlertBanner: document.getElementById("bossAlertBanner"),

    hudWpm: document.getElementById("hudWpm"),
    hudKpm: document.getElementById("hudKpm"),
    hudAcc: document.getElementById("hudAcc"),
    hudScore: document.getElementById("hudScore"),
    hudTimer: document.getElementById("hudTimer"),
    hudTimerLabel: document.getElementById("hudTimerLabel"),
    comboCount: document.getElementById("comboCount"),
    multTag: document.getElementById("multTag"),
    feverBadge: document.getElementById("feverBadge"),

    virtualKeyboard: document.getElementById("virtualKeyboard"),
    keyboardPanel: document.getElementById("keyboardPanel"),
    fingerDot: document.getElementById("fingerDot"),
    fingerText: document.getElementById("fingerText"),

    profileBtn: document.getElementById("profileBtn"),
    hdrLevel: document.getElementById("hdrLevel"),
    hdrRank: document.getElementById("hdrRank"),
    hdrXpFill: document.getElementById("hdrXpFill"),
    modeTabsWrap: document.getElementById("modeTabsWrap"),
    modeTabsBar: document.getElementById("modeTabsBar"),
    toolboxWrap: document.getElementById("toolboxWrap"),
    toolboxToggleBtn: document.getElementById("toolboxToggleBtn"),
    toolboxPopover: document.getElementById("toolboxPopover"),
    toolboxAlertBadge: document.getElementById("toolboxAlertBadge"),

    resultModal: document.getElementById("resultModal"),
    resNextBossBtn: document.getElementById("resNextBossBtn"),
    profileModal: document.getElementById("profileModal"),
    skinModal: document.getElementById("skinModal"),
    bossEditorModal: document.getElementById("bossEditorModal"),
    kidsStrip: document.getElementById("kidsStrip"),
    kidsSubBtns: document.querySelectorAll(".kids-sub-btn"),
    kidsPetBar: document.getElementById("kidsPetBar"),
    petMiniBtns: document.querySelectorAll(".pet-mini-btn"),
    kidsCoinPill: document.getElementById("kidsCoinPill"),
    gachaCountBadge: document.getElementById("gachaCountBadge"),
    gachaModal: document.getElementById("gachaModal"),
    textbookStrip: document.getElementById("textbookStrip"),
    tbGradeTabs: document.querySelectorAll(".tb-grade-btn"),
    tbUnitsRow: document.getElementById("tbUnitsRow"),
    tbEditorModal: document.getElementById("tbEditorModal"),
    linkedTbPill: document.getElementById("linkedTbPill"),
    kidsUltBtn: document.getElementById("kidsUltBtn"),
    polyChoicesBar: document.getElementById("polyChoicesBar"),
    polyContextLine: document.getElementById("polyContextLine"),
    polyOptionsRow: document.getElementById("polyOptionsRow"),
    mistakeModal: document.getElementById("mistakeModal"),
    hdrMistakeCnt: document.getElementById("hdrMistakeCnt"),
    hdrEquipCnt: document.getElementById("hdrEquipCnt"),
    mistakeQuickBtn: document.getElementById("mistakeQuickBtn"),
    dailyModal: document.getElementById("dailyModal"),
    eyeCareModal: document.getElementById("eyeCareModal"),
    dailyQuickBtn: document.getElementById("dailyQuickBtn"),
    hdrDailyTime: document.getElementById("hdrDailyTime"),
    appHeader: document.getElementById("appHeader"),
    hudBar: document.querySelector(".hud-bar"),
    stripToggleBtn: document.getElementById("stripToggleBtn"),
    fullscreenBtn: document.getElementById("fullscreenBtn"),
    appToast: document.getElementById("appToast"),
    confirmModal: document.getElementById("confirmModal"),
    onboardingModal: document.getElementById("onboardingModal"),
    mobileBridgeBar: document.getElementById("mobileBridgeBar"),
    appFooter: document.getElementById("appFooter"),
    hdrGachaDot: document.getElementById("hdrGachaDot"),
    kidsGachaDot: document.getElementById("kidsGachaDot"),
    imeToast: document.getElementById("imeToast")
  };

  const ctx = el.battleCanvas.getContext("2d");


  /* Blind-Box Skill Passive Helper */
  function hasSkill(skillKey) {
    const eq = (profile && profile.equippedCards) || [];
    return eq.some(cid => {
      const card = GACHA_CATALOG.find(c => c.id === cid);
      return card && card.skillKey === skillKey;
    });
  }

  function getSkillEffects() {
    const omni = hasSkill("omni_master");
    return {
      coinMult: 1 + (hasSkill("gold_dragon") ? 0.35 : 0) + (omni ? 0.20 : 0),
      miningCoinMult: hasSkill("mining_coin") ? 1.20 : 1.0,
      miningGoal: hasSkill("mining_fast") ? 16 : 20,
      miningGemBoost: hasSkill("mining_gem"),
      partySpeedMult: hasSkill("party_speed") ? 1.12 : 1.0,
      partyRollCombo: hasSkill("party_roll") ? 8 : 12,
      empMult: 1 + (hasSkill("emp_charge") ? 0.25 : 0) + (omni ? 0.20 : 0),
      petXpMult: hasSkill("pet_xp") ? 1.25 : 1.0,
      xpMult: hasSkill("xp_boost") ? 1.20 : 1.0,
      ultraBeamMult: 1 + (hasSkill("ultra_beam") ? 0.30 : 0) + (omni ? 0.20 : 0),
      ultraDmgMult: 1 + (hasSkill("ultra_beam") ? 0.15 : 0) + (hasSkill("boss_dmg") ? 0.25 : 0) + (omni ? 0.20 : 0),
      bossDmgMult: 1 + (hasSkill("boss_dmg") ? 0.25 : 0) + (omni ? 0.20 : 0),
      pvzSunMult: 1 + (hasSkill("pvz_sun") ? 0.30 : 0) + (omni ? 0.20 : 0),
      pvzChillDur: hasSkill("pvz_sun") ? 2.6 : 1.6,
      scoreMult: hasSkill("score_boost") ? 1.15 : 1.0,
      extraHp: hasSkill("shield_start") ? 1 : 0,
      feverThreshold: hasSkill("fever_early") ? 20 : 30,
      goldParticles: hasSkill("gold_dragon")
    };
  }


  /* Mistake Book Engine */
  function recordWordMistake(wordObj) {
    if (!wordObj || !wordObj.zh) return;
    if (!profile.mistakeBook) profile.mistakeBook = {};
    const zh = wordObj.zh;
    const pyArr = Array.isArray(wordObj.py) ? wordObj.py : [wordObj.fullPy || ""];
    const fullPy = wordObj.fullPy || pyArr.join("");
    if (!fullPy) return;
    if (profile.mistakeBook[zh]) {
      profile.mistakeBook[zh].count = (profile.mistakeBook[zh].count || 1) + 1;
      profile.mistakeBook[zh].lastWrongAt = Date.now();
    } else {
      profile.mistakeBook[zh] = {
        zh,
        py: pyArr,
        fullPy,
        tip: wordObj.explainTip || wordObj.tip || "历史易错词",
        count: 1,
        lastWrongAt: Date.now()
      };
    }
    saveProfile();
    renderHeaderBadges();
    if (state.mode === "boss") renderBossStrip();
  }


  function addCoins(amount, applyBonus = true) {
    let finalAmt = amount;
    if (applyBonus && amount > 0) {
      finalAmt = Math.round(amount * getSkillEffects().coinMult);
    }
    profile.coins = (profile.coins || 0) + finalAmt;
    saveProfile();
    renderKidsCoinUI();
    return finalAmt;
  }
