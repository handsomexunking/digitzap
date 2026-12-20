  function getPetStageInfo(petId) {
    const sp = PET_SPECIES[petId] || PET_SPECIES.dragon;
    const xp = (profile.pets && profile.pets[petId]) || 0;
    let stageIdx = 0;
    for (let i = 0; i < sp.stages.length; i++) {
      if (xp >= sp.stages[i].need) stageIdx = i;
    }
    const cur = sp.stages[stageIdx];
    const next = sp.stages[stageIdx + 1] || null;
    return { sp, xp, stageIdx, cur, next };
  }


  function renderKidsCoinUI() {
    const c = profile.coins || 0;
    const canDraw = c >= 100;
    if (el.kidsCoinPill) el.kidsCoinPill.textContent = `🪙 ${c} 金币`;
    const modalCoins = document.getElementById("gachaModalCoins");
    if (modalCoins) modalCoins.textContent = `🪙 ${c} 金币`;
    if (el.gachaCountBadge) el.gachaCountBadge.textContent = (profile.gachaCards || []).length;
    if (el.hdrGachaDot) el.hdrGachaDot.classList.toggle("show", canDraw);
    if (el.kidsGachaDot) el.kidsGachaDot.classList.toggle("show", canDraw);
    if (typeof syncToolboxAlertBadge === "function") syncToolboxAlertBadge();
  }

  function renderKidsStripUI() {
    el.kidsSubBtns.forEach(b => b.classList.toggle("active", b.dataset.sub === state.kidsSubMode));
    el.kidsPetBar.classList.toggle("show", state.kidsSubMode === "pet");
    el.petMiniBtns.forEach(b => b.classList.toggle("active", b.dataset.pet === state.selectedPet));
    const info = getPetStageInfo(state.selectedPet);
    const sum = document.getElementById("petStageSummary");
    if (sum) {
      sum.textContent = info.next
        ? `当前形态：${info.cur.name} (成长值 ${info.xp}/${info.next.need})`
        : `✨ 已达究极形态：${info.cur.name}！(总成长值 ${info.xp})`;
    }
    renderKidsCoinUI();
    updateLinkedTbBanner();
  }

  function getKidsWordItem(forbiddenLetters = null) {
    if (state.linkedTbUnitId) {
      const unit = getAllTextbookUnits().find(u => u.id === state.linkedTbUnitId);
      if (unit && unit.items && unit.items.length > 0) {
        const formatted = unit.items.map(it => Array.isArray(it)
          ? { zh: it[0], py: it[1], fullPy: it[1].join(""), tip: unit.isPolyphone ? it[5] : it[2] }
          : it);
        return pickRandomItem("kids", formatted, forbiddenLetters);
      }
    }
    return pickRandomItem(state.pack, null, forbiddenLetters);
  }

  function updateLinkedTbBanner() {
    if (state.linkedTbUnitId) {
      const unit = getAllTextbookUnits().find(u => u.id === state.linkedTbUnitId);
      if (unit) {
        el.linkedTbPill.textContent = `🔗 课本联动：${unit.gradeName}·${unit.title} ✕`;
        el.linkedTbPill.classList.add("show");
        return;
      }
    }
    el.linkedTbPill.classList.remove("show");
  }

  function updateKidsOverlayPreview() {
    const linkNote = state.linkedTbUnitId ? '<br><span style="color:var(--accent-green);font-weight:800;">🔗 当前已联动小学语文课本生字表，边玩边背课本生字！</span>' : '';
    if (state.kidsSubMode === "pvz") {
      el.overlayTitle.textContent = "🌻 植物守卫战 · 豌豆射手打僵尸！";
      el.overlayDesc.innerHTML = "三路花园草坪保卫战！僵尸正顶着拼音走过来，输入首字母锁定目标，对应路线的 <strong>豌豆射手 / 寒冰射手</strong> 立刻开火！收集满 <strong>☀️ 100 阳光</strong> 按空格丢出 <strong>🍒 樱桃炸弹</strong> 全屏清场！每条路还有 1 台 🚜 割草机护航！" + linkNote;
    } else if (state.kidsSubMode === "ultra") {
      el.overlayTitle.textContent = "⚡ 光之巨人打怪兽 · 斯派修姆光线！";
      el.overlayDesc.innerHTML = "化身守护城市的 <strong>光之巨人机甲</strong>，迎战古代怪兽、宇宙钳虫与暗黑机甲兽 3 只连战！每拼完一个词发动重拳连击，蓄满 <strong>⚡ 100% 光线能量</strong> 按空格释放全屏「斯派修姆究极光线」一发入魂！" + linkNote;
    } else if (state.kidsSubMode === "mining") {
      const goalB = getSkillEffects().miningGoal;
      el.overlayTitle.textContent = "⛏️ 方块矿洞大建造 · 挖钻石盖城堡！";
      el.overlayDesc.innerHTML = `每敲对一个拼音字母就挥动镐子挖矿，收集 <strong>煤矿、金矿、钻石、绿宝石</strong> 升级工具并搭建 <strong>${goalB} 块</strong>像素城堡！遇到 <strong>🟩 绿块炸弹怪</strong> 时快快拼词拆弹赢双倍金币！` + linkNote;
    } else if (state.kidsSubMode === "party") {
      const rollC = getSkillEffects().partyRollCombo;
      el.overlayTitle.textContent = "🥚 萌蛋派对冲冲冲 · 1000米彩虹障碍赛！";
      el.overlayDesc.innerHTML = `化身圆滚滚的 <strong>星星萌蛋</strong> 与粉桃蛋、柠檬蛋同台竞速！拼完词语帅气飞跃栏杆与弹簧，达到 <strong>${rollC} 连击</strong> 开启炫酷「🌈 彩虹滚动模式」一骑绝尘夺皇冠！` + linkNote;
    } else {
      const info = getPetStageInfo(state.selectedPet);
      el.overlayTitle.textContent = `🐉 神宠进化道场 · 陪伴「${info.sp.name}」成长！`;
      el.overlayDesc.innerHTML = `当前伙伴为 <strong>${info.cur.emoji} ${info.cur.name}</strong>。每打完一个词就能投喂一颗 <strong>🍎 能量果</strong>，集齐成长值见证 4 阶炫酷进化，还能狂赚金币去拆 16 款限定盲盒！` + linkNote;
    }
  }

  function initKidsMode() {
    initBattleCommon();
    state.boss = null;
    el.kidsUltBtn.classList.remove("show");
    const word = getKidsWordItem();

    if (state.kidsSubMode === "pvz") {
      state.kids = {
        sub: "pvz",
        zombies: [],
        lockedId: null,
        peas: [],
        suns: [],
        sunEnergy: 0, // 0..100 -> Cherry Bomb!
        mowers: [
          { lane: 0, ready: true, active: false, x: 118 },
          { lane: 1, ready: true, active: false, x: 118 },
          { lane: 2, ready: true, active: false, x: 118 }
        ],
        plantRecoil: [0, 0, 0],
        houseHp: 3 + getSkillEffects().extraHp,
        maxHouseHp: 3 + getSkillEffects().extraHp,
        spawned: 0,
        defeated: 0,
        goalDefeat: 18,
        spawnTimer: 0.4,
        nextZId: 1,
        cherryFlash: 0,
        time: 0
      };
      spawnPvzZombie();
      refreshKidsGuide();
    } else if (state.kidsSubMode === "ultra") {
      const KAIJU_ROSTER = [
        { name: "古代角龙兽·哥莫拉风", avatar: "🦖", archetype: "gomora", hp: 120, color: "#f97316", atkTime: 7.5 },
        { name: "宇宙双钳兽·巴尔坦风", avatar: "🦞", archetype: "baltan", hp: 165, color: "#38bdf8", atkTime: 6.8 },
        { name: "暗黑终极兽·机甲王",   avatar: "👾", archetype: "dark",   hp: 215, color: "#a855f7", atkTime: 6.0 }
      ];
      const first = KAIJU_ROSTER[0];
      state.kids = {
        sub: "ultra",
        roster: KAIJU_ROSTER,
        stageIdx: 0,
        kaiju: { ...first, curHp: first.hp, maxHp: first.hp, hitFlash: 0, atkTimer: 0 },
        heroHp: 5 + getSkillEffects().extraHp,
        maxHeroHp: 5 + getSkillEffects().extraHp,
        heroHitFlash: 0,
        heroPunchT: 0,
        beamCharge: 0, // 0..100
        beamActiveT: 0,
        shots: [],
        fireballs: [],
        word,
        typed: 0,
        time: 0
      };
      showBossBanner(`🚨 警报！第 1 战：${first.name} 现身城市！`);
      sfx.playBossRoar();
      highlightNextKey(word.fullPy[0]);
    } else if (state.kidsSubMode === "mining") {
      state.kids = {
        sub: "mining",
        word,
        typed: 0,
        blocksMined: 0,
        goalBlocks: getSkillEffects().miningGoal,
        ore: ORE_TYPES[0],
        isCreeper: false,
        creeperTimer: 0,
        creeperMax: 10,
        swingAnim: 0,
        blockShake: 0,
        diamonds: 0,
        time: 0
      };
      highlightNextKey(word.fullPy[0]);
    } else if (state.kidsSubMode === "party") {
      state.kids = {
        sub: "party",
        word,
        typed: 0,
        dist: 0,
        goalDist: 1000,
        speed: 44,
        jumpT: 0,
        stumbleT: 0,
        scrollX: 0,
        obstacleX: 780,
        obstacleType: 0,
        rivals: [
          { name: "粉桃蛋", color: "#f472b6", hat: "🎀", dist: 15, baseSpd: 39, laneY: 138, bounce: 0 },
          { name: "柠檬蛋", color: "#facc15", hat: "🧢", dist: 10, baseSpd: 34, laneY: 288, bounce: 2 }
        ],
        time: 0
      };
      highlightNextKey(word.fullPy[0]);
    } else {
      state.kids = {
        sub: "pet",
        word,
        typed: 0,
        fedCount: 0,
        goalFed: 18,
        petBounce: 0,
        happyTimer: 0,
        evolveFlash: 0,
        speech: "主人加油！我想吃香甜的能量果~",
        speechTimer: 4,
        orbs: [],
        time: 0
      };
      highlightNextKey(word.fullPy[0]);
    }
  }

  function getPickaxeForBlocks(n) {
    let pick = PICKAXES[0];
    for (const p of PICKAXES) if (n >= p.minBlocks) pick = p;
    return pick;
  }

  function nextKidsMiningBlock() {
    const k = state.kids;
    k.word = getKidsWordItem();
    k.typed = 0;
    // Every 5th block -> Creeper surprise!
    if (k.blocksMined > 0 && k.blocksMined % 5 === 0 && !k.isCreeper) {
      k.isCreeper = true;
      k.creeperTimer = k.creeperMax;
      showBossBanner("🟩 绿块爆炸怪出现！快拼词拆弹！");
      sfx.playBossRoar();
    } else {
      k.isCreeper = false;
      const tierMax = Math.min(ORE_TYPES.length, 3 + Math.floor(k.blocksMined / 2));
      if (getSkillEffects().miningGemBoost && Math.random() < 0.45) {
        k.ore = ORE_TYPES[Math.random() < 0.5 ? 6 : 7]; // 钻石矿 / 绿宝石
      } else {
        k.ore = ORE_TYPES[Math.floor(Math.random() * tierMax)];
      }
    }
    highlightNextKey(k.word.fullPy[0]);
  }

  const PVZ_LANE_Y = [132, 224, 316];

  function spawnPvzZombie() {
    const k = state.kids;
    if (!k || k.sub !== "pvz" || k.spawned >= k.goalDefeat) return;
    const forbidden = new Set(k.zombies.map(z => z.word.fullPy[0]));
    const isGargantuar = (k.spawned === k.goalDefeat - 1) || (k.spawned > 0 && k.spawned % 7 === 0);
    let item = getKidsWordItem(forbidden);
    if (isGargantuar && !state.linkedTbUnitId) {
      item = pickRandomItem("idioms", null, forbidden);
    }

    const lane = Math.floor(Math.random() * 3);
    const kindRoll = Math.random();
    let kind = "normal", icon = "🧟", hat = "", spd = 25 + Math.min(18, k.defeated * 0.9), coin = 15;
    if (isGargantuar) {
      kind = "boss"; icon = "👹"; hat = "👑"; spd = 19; coin = 38;
    } else if (kindRoll > 0.68) {
      kind = "bucket"; icon = "🧟"; hat = "🪣"; spd = 22 + Math.min(14, k.defeated * 0.7); coin = 22;
    } else if (kindRoll > 0.36) {
      kind = "cone"; icon = "🧟"; hat = "🚧"; spd = 24 + Math.min(16, k.defeated * 0.8); coin = 18;
    }

    k.zombies.push({
      id: k.nextZId++,
      lane,
      x: el.battleCanvas.width - 42,
      y: PVZ_LANE_Y[lane],
      spd,
      kind, icon, hat, coin,
      word: item,
      typed: 0,
      hitFlash: 0,
      chilledT: 0
    });
    k.spawned++;
    refreshKidsGuide();
  }

  function refreshKidsGuide() {
    const k = state.kids;
    if (!k) return;
    if (k.sub === "pvz") {
      let target = k.zombies.find(z => z.id === k.lockedId);
      if (!target && k.zombies.length > 0) {
        target = k.zombies.reduce((a, b) => (a.x < b.x ? a : b));
      }
      highlightNextKey(target ? target.word.fullPy[target.typed] : null);
    } else if (k.word) {
      highlightNextKey(k.word.fullPy[k.typed]);
    }
  }

  function triggerKidsUltimate() {
    const k = state.kids;
    if (!state.running || state.paused || state.mode !== "kids" || !k) return;

    if (k.sub === "pvz" && k.sunEnergy >= 100) {
      k.sunEnergy = 0;
      k.cherryFlash = 0.75;
      el.kidsUltBtn.classList.remove("show");
      sfx.playEmp();
      triggerStageShake();
      showBossBanner("🍒 樱桃炸弹！BOOM 全屏清除！");
      k.zombies.forEach(z => {
        spawnExplosion(z.x, z.y, "#ef4444", 24);
        state.completedWords++;
        state.completedChars += z.word.zh.length;
        state.score += 180;
        addCoins(z.coin);
        k.defeated++;
        addFloatingText(z.x, z.y - 24, `🍒 BOOM +${z.coin}金币`, "#fbbf24");
      });
      k.zombies = [];
      k.lockedId = null;
      if (k.defeated >= k.goalDefeat) {
        addCoins(90);
        unlockAchievement("pvz_guardian");
        finishGame("🌻 植物守卫战大获全胜！（奖励 +90 冒险金币）", true);
        return;
      }
      refreshKidsGuide();
    } else if (k.sub === "ultra" && k.beamCharge >= 100) {
      k.beamCharge = 0;
      k.beamActiveT = 0.85;
      el.kidsUltBtn.classList.remove("show");
      sfx.playBeamUlt();
      triggerStageShake();
      showBossBanner("⚡ 斯派修姆究极光线！！");
      const ultDmg = Math.round(k.kaiju.maxHp * 0.36);
      damageUltraKaiju(ultDmg, "⚡ 必杀光线");
    }
  }

  function damageUltraKaiju(dmg, label = null) {
    const k = state.kids;
    if (!k || k.sub !== "ultra") return;
    const monster = k.kaiju;
    monster.curHp = Math.max(0, monster.curHp - dmg);
    monster.hitFlash = 0.2;
    spawnExplosion(870, 210, monster.color, 26);
    addFloatingText(850, 120, label ? `${label} -${dmg}!` : `💥 光之重击 -${dmg}!`, "#fde047");

    if (monster.curHp <= 0) {
      spawnExplosion(870, 210, "#fbbf24", 55);
      sfx.playExplosion();
      triggerStageShake();
      addCoins(40);
      addFloatingText(860, 160, `🎉 击败 ${monster.name}！+40金币`, "#4ade80");
      k.stageIdx++;
      if (k.stageIdx >= k.roster.length) {
        addCoins(110);
        unlockAchievement("ultra_hero");
        finishGame("⚡ 光之巨人凯旋！成功保卫城市！（+110金币）", true);
        return;
      }
      const nextDef = k.roster[k.stageIdx];
      k.kaiju = { ...nextDef, curHp: nextDef.hp, maxHp: nextDef.hp, hitFlash: 0, atkTimer: 0 };
      k.fireballs = [];
      showBossBanner(`🚨 第 ${k.stageIdx + 1} 战：${nextDef.name} 来袭！`);
      sfx.playBossRoar();
    }
  }

  function handleKidsInput(ch) {
    const k = state.kids;
    if (!k) return;

    // 1. PvZ Tower Defense Multi-Target Input
    if (k.sub === "pvz") {
      let target = k.zombies.find(z => z.id === k.lockedId);
      if (!target) {
        const cands = k.zombies.filter(z => z.word.fullPy[0] === ch);
        if (cands.length > 0) {
          target = cands.reduce((a, b) => (a.x < b.x ? a : b));
          k.lockedId = target.id;
        } else {
          const urgent = k.zombies.length > 0 ? k.zombies.reduce((a, b) => (a.x < b.x ? a : b)) : null;
          registerWrongKey(ch, urgent ? urgent.word.fullPy[0] : null);
          return;
        }
      }
      const expected = target.word.fullPy[target.typed];
      if (ch === expected) {
        target.typed++;
        target.hitFlash = 0.1;
        registerCorrectKey(ch);
        const isIce = target.lane === 1 || state.combo >= 15;
        k.plantRecoil[target.lane] = 0.14;
        k.peas.push({
          lane: target.lane,
          x: 215,
          y: PVZ_LANE_Y[target.lane] - 10,
          targetId: target.id,
          isIce
        });
        const skPvz = getSkillEffects();
        if (isIce) target.chilledT = skPvz.pvzChillDur;
        k.sunEnergy = Math.min(100, k.sunEnergy + 4.2 * skPvz.pvzSunMult);

        if (target.typed >= target.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += target.word.zh.length;
          const mult = getMultiplier();
          state.score += (target.kind === "boss" ? 260 : 120) * mult;
          addCoins(target.coin);
          k.sunEnergy = Math.min(100, k.sunEnergy + (target.kind === "boss" ? 22 : 11) * getSkillEffects().pvzSunMult);
          k.defeated++;
          spawnExplosion(target.x, target.y, isIce ? "#38bdf8" : "#4ade80", 22);
          addFloatingText(target.x, target.y - 26, `☀️ +${target.coin}金币`, "#fde047");
          sfx.playExplosion();

          const idx = k.zombies.findIndex(z => z.id === target.id);
          if (idx !== -1) k.zombies.splice(idx, 1);
          k.lockedId = null;

          if (k.defeated >= k.goalDefeat) {
            addCoins(90);
            unlockAchievement("pvz_guardian");
            finishGame("🌻 植物守卫战大获全胜！（奖励 +90 冒险金币）", true);
            return;
          }
          if (k.zombies.length === 0 && k.spawned < k.goalDefeat) {
            spawnPvzZombie();
          }
        }
        if (k.sunEnergy >= 100) {
          el.kidsUltBtn.textContent = "🍒 空格释放樱桃炸弹！";
          el.kidsUltBtn.classList.add("show");
        }
        refreshKidsGuide();
      } else {
        registerWrongKey(ch, expected, target.word);
      }
      return;
    }

    if (!k.word) return;
    const expected = k.word.fullPy[k.typed];

    // 2. Ultraman / Light Mecha vs Kaiju Input
    if (k.sub === "ultra") {
      if (ch === expected) {
        k.typed++;
        k.heroPunchT = 0.16;
        registerCorrectKey(ch);
        k.shots.push({
          x: 275,
          y: 195 + (Math.random() - 0.5) * 28,
          tx: 840,
          ty: 200 + (Math.random() - 0.5) * 40,
          p: 0,
          color: state.combo >= 20 ? "#ec4899" : "#22d3ee"
        });
        k.beamCharge = Math.min(100, k.beamCharge + 4.8 * getSkillEffects().ultraBeamMult);

        if (k.typed >= k.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += k.word.zh.length;
          const mult = getMultiplier();
          state.score += k.word.zh.length * 45 * mult;
          addCoins(16);
          k.beamCharge = Math.min(100, k.beamCharge + 10 * getSkillEffects().ultraBeamMult);
          k.kaiju.atkTimer = Math.max(0, k.kaiju.atkTimer - 1.6);
          const dmg = Math.round((14 + k.word.zh.length * 7 + Math.min(18, Math.floor(state.combo / 3))) * getSkillEffects().ultraDmgMult);
          sfx.playWordClear();
          damageUltraKaiju(dmg);
          if (!state.running) return;
          k.word = getKidsWordItem();
          k.typed = 0;
        }
        if (k.beamCharge >= 100) {
          el.kidsUltBtn.textContent = "⚡ 空格释放斯派修姆光线！";
          el.kidsUltBtn.classList.add("show");
        }
        highlightNextKey(k.word.fullPy[k.typed]);
      } else {
        registerWrongKey(ch, expected, k.word);
      }
      return;
    }

    if (ch === expected) {
      k.typed++;
      registerCorrectKey(ch);

      if (k.sub === "mining") {
        k.swingAnim = 0.24;
        k.blockShake = 0.14;
        spawnExplosion(470, 235, k.isCreeper ? "#4ade80" : k.ore.speck, 7);

        if (k.typed >= k.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += k.word.zh.length;
          const mult = getMultiplier();
          const coinEarn = Math.round((k.isCreeper ? 45 : k.ore.coin) * getSkillEffects().miningCoinMult);
          state.score += (k.isCreeper ? 260 : 120) * mult;
          addCoins(coinEarn);
          sfx.playMineBreak();
          spawnExplosion(470, 235, k.isCreeper ? "#22c55e" : k.ore.speck, 26);

          if (k.isCreeper) {
            k.diamonds += 2;
            addFloatingText(470, 170, `🎉 拆弹成功！+${coinEarn}金币 💎×2`, "#4ade80");
            k.isCreeper = false;
          } else {
            if (k.ore.name === "钻石矿" || k.ore.name === "绿宝石") k.diamonds++;
            addFloatingText(470, 170, `${k.ore.icon} ${k.ore.name} +${coinEarn}金币`, "#fbbf24");
          }
          k.blocksMined++;
          addFloatingText(880, 140, `🏰 城堡 +1 块！`, "#22d3ee");

          if (k.blocksMined >= k.goalBlocks) {
            addCoins(80);
            unlockAchievement("kids_miner");
            finishGame("🏰 像素城堡大功告成！（奖励 +80 冒险金币）", true);
            return;
          }
          nextKidsMiningBlock();
        } else {
          highlightNextKey(k.word.fullPy[k.typed]);
        }
      } else if (k.sub === "party") {
        k.speed = Math.min(115, k.speed + 7);
        spawnExplosion(280, 215, state.combo >= getSkillEffects().partyRollCombo ? "#ec4899" : "#22d3ee", 5);

        if (k.typed >= k.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += k.word.zh.length;
          const mult = getMultiplier();
          state.score += k.word.zh.length * 40 * mult;
          const bonusCoin = state.combo >= getSkillEffects().partyRollCombo ? 22 : 15;
          addCoins(bonusCoin);
          k.jumpT = 0.62;
          k.speed = Math.min(135, k.speed + 26);
          k.dist = Math.min(k.goalDist, k.dist + (state.combo >= getSkillEffects().partyRollCombo ? 42 : 28));
          k.obstacleX = 820 + Math.random() * 140;
          k.obstacleType = (k.obstacleType + 1) % 3;
          sfx.playBoing();
          spawnExplosion(290, 200, "#fbbf24", 18);
          addFloatingText(300, 155, state.combo >= getSkillEffects().partyRollCombo ? `🌈 滚动冲刺! +${bonusCoin}金币` : `跃过障碍! +${bonusCoin}金币`, "#fbbf24");

          if (k.dist >= k.goalDist) {
            finishPartyRace();
            return;
          }
          k.word = getKidsWordItem();
          k.typed = 0;
          highlightNextKey(k.word.fullPy[0]);
        } else {
          highlightNextKey(k.word.fullPy[k.typed]);
        }
      } else if (k.sub === "pet") {
        // Fire colorful orb toward pet
        const sp = PET_SPECIES[state.selectedPet];
        k.orbs.push({ x: 580, y: 365, tx: 580 + (Math.random() - 0.5) * 40, ty: 195, progress: 0, color: sp.color });

        if (k.typed >= k.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += k.word.zh.length;
          const mult = getMultiplier();
          state.score += k.word.zh.length * 35 * mult;
          addCoins(15);
          k.fedCount++;
          k.happyTimer = 1.0;

          const before = getPetStageInfo(state.selectedPet);
          const xpGain = Math.round((22 + Math.min(15, Math.floor(state.combo / 4))) * getSkillEffects().petXpMult);
          profile.pets[state.selectedPet] = (profile.pets[state.selectedPet] || 0) + xpGain;
          saveProfile();
          const after = getPetStageInfo(state.selectedPet);
          renderKidsStripUI();

          spawnExplosion(580, 195, after.sp.color, 22);
          addFloatingText(580, 125, `🍎 能量果 +${xpGain}成长 +15金币`, "#4ade80");

          if (after.stageIdx > before.stageIdx) {
            k.evolveFlash = 1.6;
            k.speech = `哇！我进化成「${after.cur.name}」啦！太帅了！`;
            k.speechTimer = 4.5;
            showBossBanner(`✨ 进化成功！${after.cur.emoji} ${after.cur.name}！`);
            spawnExplosion(580, 195, "#fbbf24", 45);
            sfx.playGachaReveal(true);
            triggerStageShake();
          } else {
            sfx.playWordClear();
            const praises = ["好吃！能量满满！", "你的指法越来越快啦！", "连击超棒，继续喂我！", "再吃几颗我就要发光啦！"];
            k.speech = praises[Math.floor(Math.random() * praises.length)];
            k.speechTimer = 3.0;
          }

          if (k.fedCount >= k.goalFed) {
            addCoins(70);
            finishGame(`🐉 神宠喂养大丰收！（额外奖励 +70 冒险金币）`, true);
            return;
          }
          k.word = getKidsWordItem();
          k.typed = 0;
          highlightNextKey(k.word.fullPy[0]);
        } else {
          highlightNextKey(k.word.fullPy[k.typed]);
        }
      }
    } else {
      registerWrongKey(ch, expected, k.word);
      if (k.sub === "party") {
        k.stumbleT = 0.25;
        k.speed = Math.max(32, k.speed - 12);
      } else if (k.sub === "pet") {
        k.speech = `差一点点！看看下面亮起的键位哦~`;
        k.speechTimer = 2.0;
      }
    }
  }

  function finishPartyRace() {
    const k = state.kids;
    let rank = 1;
    k.rivals.forEach(r => { if (r.dist >= k.goalDist) rank++; });
    const prize = rank === 1 ? 100 : (rank === 2 ? 65 : 45);
    const medal = rank === 1 ? "🥇 冠军皇冠" : (rank === 2 ? "🥈 亚军银牌" : "🥉 季军铜牌");
    addCoins(prize);
    if (rank === 1) unlockAchievement("kids_champion");
    finishGame(`🥚 萌蛋派对冲线！荣获 ${medal} (+${prize}金币)`, rank === 1);
  }

  function updateKids(dt) {
    const k = state.kids;
    if (!k) return;
    k.time += dt;

    if (k.sub === "pvz") {
      if (k.cherryFlash > 0) k.cherryFlash = Math.max(0, k.cherryFlash - dt);
      for (let i = 0; i < 3; i++) if (k.plantRecoil[i] > 0) k.plantRecoil[i] = Math.max(0, k.plantRecoil[i] - dt);

      // Spawn zombies steadily
      k.spawnTimer -= dt;
      const maxOnLawn = Math.min(5, 2 + Math.floor(k.defeated / 5));
      if (k.spawnTimer <= 0 && k.zombies.length < maxOnLawn && k.spawned < k.goalDefeat) {
        spawnPvzZombie();
        k.spawnTimer = Math.max(1.8, 3.1 - k.defeated * 0.06);
      }

      // Update peas
      for (let i = k.peas.length - 1; i >= 0; i--) {
        const pea = k.peas[i];
        pea.x += 780 * dt;
        const target = k.zombies.find(z => z.id === pea.targetId);
        if (!target || pea.x >= target.x - 16 || pea.x > el.battleCanvas.width) {
          if (target) spawnExplosion(target.x - 10, target.y - 8, pea.isIce ? "#38bdf8" : "#4ade80", 6);
          k.peas.splice(i, 1);
        }
      }

      // Update lawnmowers
      k.mowers.forEach(m => {
        if (m.active) {
          m.x += 620 * dt;
          for (let i = k.zombies.length - 1; i >= 0; i--) {
            const z = k.zombies[i];
            if (z.lane === m.lane && Math.abs(z.x - m.x) < 48) {
              spawnExplosion(z.x, z.y, "#fbbf24", 18);
              if (k.lockedId === z.id) k.lockedId = null;
              k.zombies.splice(i, 1);
              k.defeated++;
            }
          }
          if (m.x > el.battleCanvas.width + 60) m.active = false;
          if (k.defeated >= k.goalDefeat && state.running) {
            addCoins(90);
            unlockAchievement("pvz_guardian");
            finishGame("🌻 植物守卫战大获全胜！（奖励 +90 冒险金币）", true);
          }
        }
      });
      if (!state.running) return;

      // Update zombies
      for (let i = k.zombies.length - 1; i >= 0; i--) {
        const z = k.zombies[i];
        if (z.hitFlash > 0) z.hitFlash -= dt;
        if (z.chilledT > 0) z.chilledT -= dt;
        const slow = z.chilledT > 0 ? 0.55 : 1.0;
        z.x -= z.spd * slow * dt;

        // Reached garden defense line!
        if (z.x <= 185) {
          const mower = k.mowers[z.lane];
          if (mower.ready) {
            mower.ready = false;
            mower.active = true;
            sfx.playBoing();
            showBossBanner(`🚜 第 ${z.lane + 1} 路割草机出动救场！`);
            triggerStageShake();
          } else {
            if (k.lockedId === z.id) k.lockedId = null;
            k.zombies.splice(i, 1);
            k.houseHp--;
            state.combo = 0;
            el.comboCount.textContent = "0";
            el.multTag.textContent = "x1";
            sfx.playExplosion();
            triggerStageShake();
            addFloatingText(160, z.y, "房子被咬了一口!", "#ef4444");
            if (k.houseHp <= 0) {
              finishGame("🧟 花园被僵尸突破了，再来守卫一次！", false);
              return;
            }
            k.defeated++;
            if (k.defeated >= k.goalDefeat) {
              addCoins(90);
              unlockAchievement("pvz_guardian");
              finishGame("🌻 植物守卫战惊险守胜！（奖励 +90 冒险金币）", true);
              return;
            }
            if (k.zombies.length === 0 && k.spawned < k.goalDefeat) {
              spawnPvzZombie();
            }
          }
          refreshKidsGuide();
        }
      }
    } else if (k.sub === "ultra") {
      if (k.heroPunchT > 0) k.heroPunchT = Math.max(0, k.heroPunchT - dt);
      if (k.heroHitFlash > 0) k.heroHitFlash = Math.max(0, k.heroHitFlash - dt);
      if (k.beamActiveT > 0) k.beamActiveT = Math.max(0, k.beamActiveT - dt);
      if (k.kaiju.hitFlash > 0) k.kaiju.hitFlash = Math.max(0, k.kaiju.hitFlash - dt);

      // Update hero shots
      for (let i = k.shots.length - 1; i >= 0; i--) {
        k.shots[i].p += dt * 5.2;
        if (k.shots[i].p >= 1) {
          spawnExplosion(k.shots[i].tx, k.shots[i].ty, k.shots[i].color, 8);
          k.kaiju.hitFlash = 0.08;
          k.shots.splice(i, 1);
        }
      }

      // Kaiju attack timer
      k.kaiju.atkTimer += dt;
      if (k.kaiju.atkTimer >= k.kaiju.atkTime) {
        k.kaiju.atkTimer = 0;
        k.fireballs.push({ x: 800, y: 195, vx: -520, color: k.kaiju.color });
        sfx.playBossRoar();
      }

      // Update kaiju fireballs
      for (let i = k.fireballs.length - 1; i >= 0; i--) {
        const fb = k.fireballs[i];
        fb.x += fb.vx * dt;
        if (fb.x <= 255) {
          k.fireballs.splice(i, 1);
          k.heroHp--;
          k.heroHitFlash = 0.3;
          state.combo = 0;
          el.comboCount.textContent = "0";
          el.multTag.textContent = "x1";
          spawnExplosion(245, 200, "#ef4444", 24);
          addFloatingText(245, 130, "💥 能量受损!", "#ef4444");
          sfx.playExplosion();
          triggerStageShake();
          if (k.heroHp <= 0) {
            finishGame("⚡ 光之巨人能量耗尽，重新充能再战！", false);
            return;
          }
        }
      }
    } else if (k.sub === "mining") {
      if (k.swingAnim > 0) k.swingAnim = Math.max(0, k.swingAnim - dt);
      if (k.blockShake > 0) k.blockShake = Math.max(0, k.blockShake - dt);
      if (k.isCreeper) {
        k.creeperTimer -= dt;
        if (k.creeperTimer <= 0) {
          // Harmless funny pop so kids don't rage-quit
          spawnExplosion(470, 235, "#4ade80", 30);
          addFloatingText(470, 175, "嘭！绿块怪溜走了，继续挖矿！", "#f87171");
          sfx.playExplosion();
          triggerStageShake();
          state.combo = 0;
          el.comboCount.textContent = "0";
          el.multTag.textContent = "x1";
          k.isCreeper = false;
          nextKidsMiningBlock();
        }
      }
    } else if (k.sub === "party") {
      if (k.jumpT > 0) k.jumpT = Math.max(0, k.jumpT - dt);
      if (k.stumbleT > 0) k.stumbleT = Math.max(0, k.stumbleT - dt);
      // Gentle speed decay to base
      const targetBase = (state.combo >= getSkillEffects().partyRollCombo ? 64 : 36) * getSkillEffects().partySpeedMult;
      k.speed += (targetBase - k.speed) * Math.min(1, dt * 2.2);
      k.dist = Math.min(k.goalDist, k.dist + k.speed * dt * 0.42);
      k.scrollX = (k.scrollX + k.speed * dt * 3.2) % 80;
      k.obstacleX -= k.speed * dt * 1.4;
      if (k.obstacleX < 360) k.obstacleX = 360; // Waits right ahead until player types the word to vault over!

      // Move AI rivals smoothly
      k.rivals.forEach(r => {
        const wave = Math.sin(k.time * 1.8 + r.bounce) * 6;
        r.dist = Math.min(k.goalDist, r.dist + (r.baseSpd + wave) * dt * 0.42);
      });

      if (k.dist >= k.goalDist) {
        finishPartyRace();
        return;
      }
    } else if (k.sub === "pet") {
      if (k.happyTimer > 0) k.happyTimer = Math.max(0, k.happyTimer - dt);
      if (k.evolveFlash > 0) k.evolveFlash = Math.max(0, k.evolveFlash - dt);
      if (k.speechTimer > 0) k.speechTimer = Math.max(0, k.speechTimer - dt);
      for (let i = k.orbs.length - 1; i >= 0; i--) {
        k.orbs[i].progress += dt * 4.5;
        if (k.orbs[i].progress >= 1) {
          spawnExplosion(k.orbs[i].tx, k.orbs[i].ty, k.orbs[i].color, 5);
          k.orbs.splice(i, 1);
        }
      }
    }

    // Shared particles & floating texts
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  function drawKidsWordPlate(cx, cy, word, typed, borderCol = "#22d3ee", badgeText = null) {
    const zh = word.zh;
    const py = word.fullPy;
    ctx.save();
    ctx.font = `800 26px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const zhW = ctx.measureText(zh).width;
    ctx.font = `700 18px "JetBrains Mono", Consolas, monospace`;
    const pyW = ctx.measureText(py).width;
    const boxW = Math.max(zhW, pyW, 130) + 42;
    const boxH = 70;
    const bx = cx - boxW / 2;
    const by = cy - boxH / 2;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2.6;
    roundRect(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.stroke();

    if (badgeText) {
      ctx.font = `800 12px "PingFang SC", sans-serif`;
      ctx.fillStyle = borderCol;
      ctx.textAlign = "center";
      ctx.fillText(badgeText, cx, by - 7);
    }

    ctx.font = `800 26px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(zh, cx, by + 33);

    ctx.font = `700 18px "JetBrains Mono", Consolas, monospace`;
    const startX = cx - pyW / 2;
    const typedStr = py.slice(0, typed);
    const remStr = py.slice(typed);
    ctx.textAlign = "left";
    ctx.fillStyle = "#10b981";
    ctx.fillText(typedStr, startX, by + 58);
    const tw = ctx.measureText(typedStr).width;
    if (remStr.length > 0) {
      ctx.fillStyle = "#22d3ee";
      ctx.fillText(remStr[0], startX + tw, by + 58);
      const fw = ctx.measureText(remStr[0]).width;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(remStr.slice(1), startX + tw + fw, by + 58);
    }
    ctx.restore();
  }

  function renderKids(dt) {
    const W = el.battleCanvas.width;
    const H = el.battleCanvas.height;
    const k = state.kids;
    ctx.clearRect(0, 0, W, H);
    if (!k) return;

    if (k.sub === "pvz") {
      // Sunny Sky Strip + Checkerboard Garden Lawn
      const sky = ctx.createLinearGradient(0, 0, 0, 86);
      sky.addColorStop(0, "#38bdf8");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 86);

      // Garden 3-Lane Checkerboard Lawn
      const tileW = 92;
      const laneH = 96;
      for (let r = 0; r < 3; r++) {
        const y = 86 + r * laneH;
        for (let c = 0; c < 13; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#4ade80" : "#22c55e";
          ctx.fillRect(c * tileW, y, tileW, laneH);
        }
      }
      // Left Home Porch Patio
      ctx.fillStyle = "#b45309";
      ctx.fillRect(0, 86, 118, H - 86);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(112, 86, 10, H - 86);

      // Top PvZ HUD Bar (House Hearts, Defeated Progress, Sun Meter)
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      roundRect(ctx, 16, 14, 590, 54, 12);
      ctx.fill();
      ctx.font = `800 14px "PingFang SC", sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      const houseHearts = "🏡".repeat(Math.max(0, k.houseHp)) + "💨".repeat(Math.max(0, k.maxHouseHp - k.houseHp));
      ctx.fillText(`家园：${houseHearts}   🧟 已击退：${k.defeated}/${k.goalDefeat}`, 32, 37);
      // Sun bar for Cherry Bomb
      ctx.fillStyle = "#fde047";
      ctx.fillText(`☀️ 阳光能量 ${Math.floor(k.sunEnergy)}%`, 32, 58);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(ctx, 168, 47, 175, 11, 5);
      ctx.fill();
      ctx.fillStyle = k.sunEnergy >= 100 ? "#ec4899" : "#facc15";
      roundRect(ctx, 168, 47, Math.max(4, 175 * (k.sunEnergy / 100)), 11, 5);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `700 11px "PingFang SC", sans-serif`;
      ctx.fillText(k.sunEnergy >= 100 ? "🍒 按空格丢樱桃炸弹！" : "满100解锁樱桃炸弹", 355, 57);

      // Draw Cute Sunflower on porch
      ctx.save();
      ctx.font = "34px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🌻", 58, 155 + Math.sin(k.time * 4) * 4);
      ctx.fillText("🌻", 58, 250 + Math.sin(k.time * 4 + 1) * 4);
      ctx.fillText("🌻", 58, 345 + Math.sin(k.time * 4 + 2) * 4);
      ctx.restore();

      // Draw Lawnmowers & Peashooters on each lane
      for (let r = 0; r < 3; r++) {
        const ly = PVZ_LANE_Y[r];
        const m = k.mowers[r];
        if (m.ready || m.active) {
          ctx.save();
          ctx.font = "30px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🚜", m.x, ly + 10);
          ctx.restore();
        }
        // Peashooter (Lane 1 is Snow Pea!)
        const rx = 186 - (k.plantRecoil[r] > 0 ? 9 : 0);
        const isIce = r === 1;
        ctx.save();
        // Stem & leaf
        ctx.fillStyle = "#15803d";
        ctx.fillRect(rx - 5, ly + 4, 10, 22);
        ctx.beginPath();
        ctx.ellipse(rx - 12, ly + 22, 12, 6, -0.3, 0, Math.PI * 2);
        ctx.ellipse(rx + 12, ly + 22, 12, 6, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.fillStyle = isIce ? "#38bdf8" : "#84cc16";
        ctx.beginPath();
        ctx.arc(rx, ly - 8, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isIce ? "#0284c7" : "#3f6212";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Snout
        ctx.fillStyle = isIce ? "#7dd3fc" : "#a3e635";
        ctx.fillRect(rx + 12, ly - 15, 16, 14);
        ctx.strokeRect(rx + 12, ly - 15, 16, 14);
        // Eye
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(rx + 4, ly - 13, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(rx + 5, ly - 14, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Draw Peas
      k.peas.forEach(p => {
        ctx.save();
        ctx.fillStyle = p.isIce ? "#38bdf8" : "#84cc16";
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.isIce ? "#38bdf8" : "#4ade80";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });

      // Draw Zombies
      k.zombies.forEach(z => {
        const isLocked = z.id === k.lockedId;
        const bob = Math.sin(k.time * 7 + z.id) * 4;
        ctx.save();
        if (isLocked) {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(z.x, z.y - 6, 30, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Chilled glow
        if (z.chilledT > 0) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.36)";
          ctx.beginPath();
          ctx.arc(z.x, z.y - 4, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = `${z.kind === "boss" ? 44 : 36}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(z.icon, z.x, z.y + 8 + bob);
        if (z.hat) {
          ctx.font = "18px sans-serif";
          ctx.fillText(z.hat, z.x, z.y - 24 + bob);
        }

        // Zombie Word Tag
        const zh = z.word.zh;
        const py = z.word.fullPy;
        ctx.font = `800 17px "PingFang SC", sans-serif`;
        const zhW = ctx.measureText(zh).width;
        ctx.font = `700 13px "JetBrains Mono", Consolas, monospace`;
        const pyW = ctx.measureText(py).width;
        const boxW = Math.max(zhW, pyW) + 22;
        const bx = z.x - boxW / 2;
        const by = z.y + 14;

        ctx.fillStyle = isLocked ? "rgba(15, 23, 42, 0.96)" : "rgba(15, 23, 42, 0.84)";
        ctx.strokeStyle = isLocked ? "#fde047" : (z.kind === "boss" ? "#f59e0b" : "rgba(255,255,255,0.4)");
        ctx.lineWidth = isLocked ? 2.4 : 1.4;
        roundRect(ctx, bx, by, boxW, 40, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = `800 17px "PingFang SC", sans-serif`;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText(zh, z.x, by + 18);

        ctx.font = `700 13px "JetBrains Mono", Consolas, monospace`;
        const sx = z.x - pyW / 2;
        const tp = py.slice(0, z.typed);
        const rm = py.slice(z.typed);
        ctx.textAlign = "left";
        ctx.fillStyle = "#4ade80";
        ctx.fillText(tp, sx, by + 34);
        const tw = ctx.measureText(tp).width;
        if (rm.length > 0) {
          ctx.fillStyle = isLocked ? "#fde047" : "#38bdf8";
          ctx.fillText(rm[0], sx + tw, by + 34);
          const fw = ctx.measureText(rm[0]).width;
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText(rm.slice(1), sx + tw + fw, by + 34);
        }
        ctx.restore();
      });

      // Cherry Bomb Flash
      if (k.cherryFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${k.cherryFlash * 0.45})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    } else if (k.sub === "ultra") {
      // Dramatic Sunset / Night City Skyline
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#0f172a");
      sky.addColorStop(0.55, "#312e81");
      sky.addColorStop(1, "#7c2d12");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // City Silhouette Skyscrapers
      ctx.fillStyle = "#090d1a";
      const blds = [
        [20,160,65],[95,210,55],[165,130,75],[255,190,60],[330,150,70],[420,220,85],
        [520,175,65],[605,210,75],[700,145,80],[800,195,70],[895,160,85],[995,205,70],[1080,170,70]
      ];
      blds.forEach(([bx, bh, bw]) => {
        ctx.fillRect(bx, H - bh, bw, bh);
        ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
        for (let wy = H - bh + 12; wy < H - 55; wy += 18) {
          for (let wx = bx + 10; wx < bx + bw - 14; wx += 16) {
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
        ctx.fillStyle = "#090d1a";
      });
      // City Ground Highway
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, H - 54, W, 54);

      // Top Left: Hero HP & Specium Beam Gauge
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      roundRect(ctx, 18, 14, 340, 62, 12);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = `800 13px "PingFang SC", sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.fillText(`⚡ 光之巨人 · 能量：${"💠".repeat(Math.max(0, k.heroHp))}${"🖤".repeat(Math.max(0, k.maxHeroHp - k.heroHp))}`, 32, 36);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`光线槽 ${Math.floor(k.beamCharge)}%`, 32, 60);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      roundRect(ctx, 118, 49, 222, 12, 6);
      ctx.fill();
      const bGrad = ctx.createLinearGradient(118, 0, 340, 0);
      bGrad.addColorStop(0, "#22d3ee");
      bGrad.addColorStop(1, "#ec4899");
      ctx.fillStyle = bGrad;
      roundRect(ctx, 118, 49, Math.max(4, 222 * (k.beamCharge / 100)), 12, 6);
      ctx.fill();

      // Top Center-Right: Kaiju HP Bar & Stage Count
      const mon = k.kaiju;
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      roundRect(ctx, 410, 14, 490, 62, 12);
      ctx.fill();
      ctx.strokeStyle = mon.color;
      ctx.stroke();
      ctx.font = `800 13px "PingFang SC", sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.fillText(`${mon.avatar} 第 ${k.stageIdx + 1}/3 战：${mon.name}`, 426, 35);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`HP ${mon.curHp} / ${mon.maxHp}`, 884, 35);
      // HP Bar
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      roundRect(ctx, 426, 44, 458, 12, 6);
      ctx.fill();
      ctx.fillStyle = mon.color;
      roundRect(ctx, 426, 44, Math.max(4, 458 * (mon.curHp / mon.maxHp)), 12, 6);
      ctx.fill();
      // Monster Attack Charge Strip
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(426, 61, 458, 4);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(426, 61, 458 * Math.min(1, mon.atkTimer / mon.atkTime), 4);

      // Draw Light Giant Hero (Left at x=215, y=240)
      const hx = 210 + (k.heroPunchT > 0 ? 18 : 0);
      const hy = 235 + Math.sin(k.time * 3.5) * 5;
      ctx.save();
      // Legs
      ctx.fillStyle = k.heroHitFlash > 0 ? "#fff" : "#e2e8f0";
      ctx.fillRect(hx - 24, hy + 46, 18, 60);
      ctx.fillRect(hx + 6, hy + 46, 18, 60);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(hx - 24, hy + 68, 18, 14);
      ctx.fillRect(hx + 6, hy + 68, 18, 14);
      // Torso (Silver + Red Chest Armor)
      ctx.fillStyle = k.heroHitFlash > 0 ? "#fff" : "#f1f5f9";
      roundRect(ctx, hx - 32, hy - 26, 64, 76, 14);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(hx - 30, hy - 20);
      ctx.lineTo(hx + 30, hy - 20);
      ctx.lineTo(hx + 16, hy + 18);
      ctx.lineTo(hx - 16, hy + 18);
      ctx.closePath();
      ctx.fill();
      // Color Timer on Chest (Cyan -> Blinking Red when HP <= 2)
      const timerCol = k.heroHp <= 2 ? (Math.sin(k.time * 16) > 0 ? "#ef4444" : "#7f1d1d") : "#22d3ee";
      ctx.fillStyle = timerCol;
      ctx.shadowBlur = 14;
      ctx.shadowColor = timerCol;
      ctx.beginPath();
      ctx.arc(hx, hy - 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // Head + Crest + Glowing Eyes
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.ellipse(hx, hy - 54, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(hx - 4, hy - 86, 8, 22);
      ctx.fillStyle = "#fef08a";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#fef08a";
      ctx.beginPath(); ctx.ellipse(hx - 8, hy - 54, 6, 4, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + 8, hy - 54, 6, 4, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      // Arms (Crossed when firing Specium Beam!)
      ctx.fillStyle = "#e2e8f0";
      if (k.beamActiveT > 0) {
        ctx.fillRect(hx + 12, hy - 18, 48, 14);
        ctx.fillRect(hx + 32, hy - 36, 14, 48);
      } else {
        ctx.fillRect(hx + 22, hy - 14, 42, 14);
        ctx.fillRect(hx - 46, hy - 6, 18, 38);
      }
      ctx.restore();

      // Draw Giant Kaiju Monster (Right at x=875, y=220)
      const kx = 880 + (mon.hitFlash > 0 ? 12 : 0);
      const ky = 220 + Math.cos(k.time * 3) * 7;
      ctx.save();
      const kAura = ctx.createRadialGradient(kx, ky, 15, kx, ky, 92);
      kAura.addColorStop(0, mon.color + "55");
      kAura.addColorStop(1, "transparent");
      ctx.fillStyle = kAura;
      ctx.beginPath();
      ctx.arc(kx, ky, 92, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = mon.hitFlash > 0 ? "#ffffff" : "rgba(15,23,42,0.82)";
      ctx.strokeStyle = mon.color;
      ctx.lineWidth = 4;
      if (mon.archetype === "baltan") {
        // Giant twin pincers
        ctx.beginPath();
        ctx.arc(kx, ky, 52, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx - 68, ky - 6, 22, 0.4, Math.PI * 1.7); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx + 68, ky - 6, 22, -0.7, Math.PI * 1.2); ctx.stroke();
      } else if (mon.archetype === "dark") {
        // Dark mecha diamond + spikes
        ctx.beginPath();
        ctx.moveTo(kx, ky - 66);
        ctx.lineTo(kx + 64, ky);
        ctx.lineTo(kx, ky + 62);
        ctx.lineTo(kx - 64, ky);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else {
        // Armored horned kaiju silhouette
        roundRect(ctx, kx - 56, ky - 50, 112, 102, 24);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = mon.color;
        ctx.beginPath(); ctx.moveTo(kx - 36, ky - 50); ctx.lineTo(kx - 52, ky - 82); ctx.lineTo(kx - 14, ky - 50); ctx.fill();
        ctx.beginPath(); ctx.moveTo(kx + 36, ky - 50); ctx.lineTo(kx + 52, ky - 82); ctx.lineTo(kx + 14, ky - 50); ctx.fill();
      }
      ctx.font = "64px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(mon.avatar, kx, ky + 4);
      ctx.restore();

      // Hero Light Shots
      k.shots.forEach(s => {
        const sx = s.x + (s.tx - s.x) * s.p;
        const sy = s.y + (s.ty - s.y) * s.p;
        ctx.save();
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 16;
        ctx.shadowColor = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Monster Fireballs
      k.fireballs.forEach(fb => {
        ctx.save();
        ctx.fillStyle = "#ef4444";
        ctx.shadowBlur = 18;
        ctx.shadowColor = "#f97316";
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Full-Screen Specium Beam Effect!
      if (k.beamActiveT > 0) {
        ctx.save();
        const beamH = 38 + Math.sin(k.time * 45) * 10;
        const lg = ctx.createLinearGradient(0, hy - beamH, 0, hy + beamH);
        lg.addColorStop(0, "rgba(34, 211, 238, 0.1)");
        lg.addColorStop(0.25, "#38bdf8");
        lg.addColorStop(0.5, "#ffffff");
        lg.addColorStop(0.75, "#ec4899");
        lg.addColorStop(1, "rgba(236, 72, 153, 0.1)");
        ctx.fillStyle = lg;
        ctx.fillRect(hx + 45, hy - 12 - beamH / 2, kx - hx - 40, beamH);
        ctx.restore();
      }

      // Target Word Plate in Center Arena
      drawKidsWordPlate(545, 295, k.word, k.typed, k.beamCharge >= 100 ? "#ec4899" : "#22d3ee",
        k.beamCharge >= 100 ? "⚡ 光线蓄满！按空格释放斯派修姆光线！" : "👊 拼出词语发动光之连击！");
    } else if (k.sub === "mining") {
      // Sky + Underground voxel split
      const sky = ctx.createLinearGradient(0, 0, 0, 175);
      sky.addColorStop(0, "#1d4ed8");
      sky.addColorStop(1, "#60a5fa");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 175);

      // Pixel clouds
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      const cx1 = (k.time * 16) % (W + 140) - 70;
      ctx.fillRect(cx1, 34, 84, 18); ctx.fillRect(cx1 + 16, 22, 52, 14);
      const cx2 = (k.time * 11 + 520) % (W + 140) - 70;
      ctx.fillRect(cx2, 56, 70, 16);

      // Grass strip & Stone underground
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(0, 175, W, 18);
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 193, W, H - 193);

      // Underground brick grid lines
      ctx.strokeStyle = "rgba(15, 23, 42, 0.38)";
      ctx.lineWidth = 2;
      for (let gx = 0; gx < W; gx += 48) {
        for (let gy = 193; gy < H; gy += 48) {
          ctx.strokeRect(gx, gy, 48, 48);
        }
      }

      // Top Left Mining HUD
      const pick = getPickaxeForBlocks(k.blocksMined);
      ctx.fillStyle = "rgba(15,23,42,0.82)";
      roundRect(ctx, 18, 14, 330, 56, 12);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `800 14px "PingFang SC", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(`⛏️ 当前工具：${pick.name}   💎 宝石：${k.diamonds}`, 32, 36);
      ctx.fillStyle = "#22d3ee";
      ctx.fillText(`🏰 像素城堡进度：${k.blocksMined} / ${k.goalBlocks} 块`, 32, 58);

      // Pixel Miner Character (x=285, y=260)
      const mx = 270, my = 250;
      ctx.save();
      // Legs & body
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(mx - 14, my + 12, 12, 34);
      ctx.fillRect(mx + 2, my + 12, 12, 34);
      ctx.fillStyle = "#06b6d4";
      ctx.fillRect(mx - 18, my - 26, 36, 40);
      // Head
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(mx - 18, my - 60, 36, 34);
      ctx.fillStyle = "#451a03";
      ctx.fillRect(mx - 18, my - 64, 36, 10);
      // Eyes
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(mx + 2, my - 48, 5, 5);
      ctx.fillRect(mx + 10, my - 48, 5, 5);

      // Swinging Pickaxe Arm
      ctx.translate(mx + 14, my - 16);
      const angle = k.swingAnim > 0 ? (-0.9 + Math.sin((1 - k.swingAnim / 0.24) * Math.PI) * 1.65) : -0.35;
      ctx.rotate(angle);
      ctx.fillStyle = "#92400e";
      ctx.fillRect(0, -4, 58, 8);
      ctx.fillStyle = pick.color;
      ctx.fillRect(46, -24, 12, 48);
      ctx.fillRect(54, -18, 8, 36);
      ctx.restore();

      // Target Voxel Block OR Creeper Mob (center at 470, 235)
      const shakeX = k.blockShake > 0 ? (Math.random() - 0.5) * 10 : 0;
      const bx = 420 + shakeX, by = 195, bs = 100;
      if (k.isCreeper) {
        const pulse = Math.sin(k.time * 14) > 0;
        ctx.fillStyle = pulse ? "#ffffff" : "#22c55e";
        ctx.fillRect(bx + 10, by - 20, 80, 118);
        ctx.strokeStyle = "#14532d";
        ctx.lineWidth = 3;
        ctx.strokeRect(bx + 10, by - 20, 80, 118);
        // Classic pixel creeper face
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(bx + 24, by, 16, 16);
        ctx.fillRect(bx + 60, by, 16, 16);
        ctx.fillRect(bx + 40, by + 16, 20, 22);
        ctx.fillRect(bx + 30, by + 26, 12, 24);
        ctx.fillRect(bx + 58, by + 26, 12, 24);
        drawKidsWordPlate(470, 108, k.word, k.typed, "#4ade80", `💣 拆弹倒计时 ${k.creeperTimer.toFixed(1)}s`);
      } else {
        // 3D Pixel Ore Block
        ctx.fillStyle = k.ore.base;
        ctx.fillRect(bx, by, bs, bs);
        ctx.fillStyle = k.ore.top;
        ctx.fillRect(bx, by, bs, 20);
        // Ore speckles
        ctx.fillStyle = k.ore.speck;
        [[16,32,14,12],[62,28,16,14],[26,64,18,14],[68,68,14,16],[44,48,14,12]].forEach(([ox,oy,ow,oh]) => {
          ctx.fillRect(bx + ox, by + oy, ow, oh);
        });
        ctx.strokeStyle = "rgba(15,23,42,0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bs, bs);

        // Crack lines proportional to typed progress
        const prog = k.typed / Math.max(1, k.word.fullPy.length);
        if (prog > 0) {
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx + 50, by + 50);
          ctx.lineTo(bx + 50 - 38 * prog, by + 50 - 32 * prog);
          ctx.moveTo(bx + 50, by + 50);
          ctx.lineTo(bx + 50 + 40 * prog, by + 50 + 26 * prog);
          if (prog > 0.45) {
            ctx.moveTo(bx + 50, by + 50);
            ctx.lineTo(bx + 50 - 32 * prog, by + 50 + 38 * prog);
            ctx.moveTo(bx + 50, by + 50);
            ctx.lineTo(bx + 50 + 34 * prog, by + 50 - 34 * prog);
          }
          ctx.stroke();
        }
        drawKidsWordPlate(470, 108, k.word, k.typed, k.ore.speck === "#0f172a" ? "#94a3b8" : k.ore.speck, `⛏️ 正在开采：${k.ore.icon} ${k.ore.name}`);
      }

      // Right Side: Voxel Castle Blueprint & Construction (16 blocks 4x4 or 20 blocks 5x4, centered dynamically)
      const castleCols = k.goalBlocks === 16 ? 4 : 5;
      const cb = 44;
      const castleTotalW = castleCols * cb;
      const castleX = Math.round(870 - castleTotalW / 2);
      const castleY = 300;
      ctx.fillStyle = "rgba(15,23,42,0.45)";
      roundRect(ctx, castleX - 24, castleY - 196, castleTotalW + 48, 224, 14);
      ctx.fill();
      ctx.font = `800 13px "PingFang SC", sans-serif`;
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.fillText("🏰 我的像素城堡建造区", castleX + castleTotalW / 2, castleY - 174);

      for (let i = 0; i < k.goalBlocks; i++) {
        const col = i % castleCols;
        const row = Math.floor(i / castleCols);
        const px = castleX + col * cb;
        const py = castleY - (row + 1) * cb + 16;
        if (i < k.blocksMined) {
          // Placed castle block
          const isDoor = row === 0 && (castleCols === 4 ? (col === 1 || col === 2) : col === 2);
          const isWin = row === 1 && (castleCols === 4 ? (col === 0 || col === 3) : (col === 1 || col === 3));
          const isBattlement = row === 3 && (castleCols === 4 ? (col === 0 || col === 3) : (col === 0 || col === 2 || col === 4));
          ctx.fillStyle = isDoor ? "#78350f" : (isWin ? "#fef08a" : (isBattlement ? "#cbd5e1" : "#94a3b8"));
          ctx.fillRect(px + 2, py + 2, cb - 4, cb - 4);
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, cb - 4, cb - 4);
        } else {
          // Blueprint ghost slot
          ctx.strokeStyle = "rgba(148,163,184,0.28)";
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(px + 3, py + 3, cb - 6, cb - 6);
          ctx.setLineDash([]);
        }
      }
      if (k.blocksMined >= k.goalBlocks) {
        ctx.font = "28px sans-serif";
        ctx.fillText("🚩", castleX + castleTotalW / 2, castleY - 4 * cb + 12);
      }
    } else if (k.sub === "party") {
      // Bright pastel sky racetrack
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#38bdf8");
      bg.addColorStop(0.45, "#a78bfa");
      bg.addColorStop(1, "#f472b6");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Fluffy clouds
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      for (let c = 0; c < 4; c++) {
        const cx = ((W - (k.time * 24 + c * 320) % (W + 200)) + 100) - 100;
        ctx.beginPath();
        ctx.arc(cx, 54 + (c % 2) * 20, 26, 0, Math.PI * 2);
        ctx.arc(cx + 24, 48 + (c % 2) * 20, 32, 0, Math.PI * 2);
        ctx.arc(cx + 50, 56 + (c % 2) * 20, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3-Lane Rainbow Track
      const lanes = [
        { y: 108, h: 72, col: "rgba(255, 255, 255, 0.24)" },
        { y: 182, h: 76, col: "rgba(255, 255, 255, 0.36)" },
        { y: 260, h: 72, col: "rgba(255, 255, 255, 0.24)" }
      ];
      lanes.forEach(ln => {
        ctx.fillStyle = ln.col;
        ctx.fillRect(0, ln.y, W, ln.h);
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, ln.y); ctx.lineTo(W, ln.y);
        ctx.stroke();
      });

      // Scrolling lane dashes
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      for (let x = -k.scrollX; x < W; x += 80) {
        ctx.fillRect(x, 217, 36, 5);
      }

      // Top Progress Bar (0m -> 1000m)
      const barW = 480, barX = W / 2 - barW / 2, barY = 18;
      ctx.fillStyle = "rgba(15,23,42,0.75)";
      roundRect(ctx, barX - 12, barY - 6, barW + 24, 44, 12);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `800 13px "PingFang SC", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(`🥚 彩虹派对冲刺 · ${Math.round(k.dist)}m / ${k.goalDist}m`, barX, barY + 10);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      let curRank = 1;
      k.rivals.forEach(r => { if (r.dist > k.dist) curRank++; });
      ctx.fillText(`当前第 ${curRank} 名`, barX + barW, barY + 10);

      ctx.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(ctx, barX, barY + 18, barW, 10, 5);
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      roundRect(ctx, barX, barY + 18, Math.max(8, barW * (k.dist / k.goalDist)), 10, 5);
      ctx.fill();
      // Rival dots on progress bar
      k.rivals.forEach(r => {
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(barX + barW * (r.dist / k.goalDist), barY + 23, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Cute Bean Helper
      const drawBean = (x, y, color, label, isRoll, hat) => {
        ctx.save();
        ctx.translate(x, y);
        // Shadow
        ctx.fillStyle = "rgba(15,23,42,0.22)";
        ctx.beginPath();
        ctx.ellipse(0, 26, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isRoll) {
          ctx.rotate(k.time * 16);
          ctx.shadowBlur = 18;
          ctx.shadowColor = "#ec4899";
          const g = ctx.createLinearGradient(-24, -24, 24, 24);
          g.addColorStop(0, "#fbbf24");
          g.addColorStop(0.5, "#ec4899");
          g.addColorStop(1, "#22d3ee");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 25, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 3;
          ctx.stroke();
        } else {
          // Bouncy round body
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(0, 0, 23, 25, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Gloss
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.beginPath();
          ctx.ellipse(-8, -10, 6, 4, -0.5, 0, Math.PI * 2);
          ctx.fill();
          // Cute eyes & blush
          ctx.fillStyle = "#1e293b";
          ctx.beginPath(); ctx.arc(6, -4, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(15, -4, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fb7185";
          ctx.beginPath(); ctx.arc(2, 3, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(18, 3, 3.2, 0, Math.PI * 2); ctx.fill();
          // Hat
          ctx.font = "18px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(hat, 0, -24);
        }
        ctx.restore();
        ctx.font = `800 11px "PingFang SC", sans-serif`;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText(label, x, y + 40);
      };

      // Draw AI Rivals positioned relative to player
      k.rivals.forEach(r => {
        const relX = 270 + (r.dist - k.dist) * 3.8;
        if (relX > -40 && relX < W + 40) {
          const by = r.laneY + Math.abs(Math.sin(k.time * 8 + r.bounce)) * -8;
          drawBean(relX, by, r.color, r.name, false, r.hat);
        }
      });

      // Draw Obstacle ahead of Player
      const ox = k.obstacleX, oy = 224;
      ctx.save();
      if (k.obstacleType === 0) {
        ctx.fillStyle = "#ef4444";
        roundRect(ctx, ox - 12, oy - 26, 24, 50, 6);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(ox - 12, oy - 12, 24, 10);
        ctx.fillRect(ox - 12, oy + 6, 24, 10);
      } else if (k.obstacleType === 1) {
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.arc(ox, oy + 6, 20, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(ox, oy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "20px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⭐", ox, oy + 7);
      }
      ctx.restore();

      // Draw Player Bean
      const jumpArc = k.jumpT > 0 ? Math.sin((k.jumpT / 0.62) * Math.PI) * -76 : Math.abs(Math.sin(k.time * 10)) * -7;
      const wobbleX = k.stumbleT > 0 ? Math.sin(k.time * 50) * 6 : 0;
      const isRoll = state.combo >= getSkillEffects().partyRollCombo;
      drawBean(270 + wobbleX, 218 + jumpArc, "#fbbf24", isRoll ? "🌈 滚动加速中!" : "星星萌蛋(我)", isRoll, "👑");

      // Word Plate prominently placed at center-right
      drawKidsWordPlate(670, 216, k.word, k.typed, isRoll ? "#ec4899" : "#fbbf24", isRoll ? `🌈 ${getSkillEffects().partyRollCombo}连击彩虹滚动！` : "⚡ 拼完词语飞跃前方障碍！");
    } else if (k.sub === "pet") {
      // Magical Star Sanctuary
      updateAndRenderCanvasBg(dt);
      const info = getPetStageInfo(state.selectedPet);
      const px = W / 2, py = 186;
      const floatY = Math.sin(k.time * 3) * 8 + (k.happyTimer > 0 ? -Math.sin(k.happyTimer * Math.PI * 3) * 14 : 0);

      // Evolution Flash Aura
      if (k.evolveFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.45, k.evolveFlash * 0.35)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Sanctuary Pedestal
      ctx.save();
      const auraR = 76 + info.stageIdx * 16 + Math.sin(k.time * 4) * 5;
      const grd = ctx.createRadialGradient(px, py + floatY, 12, px, py + floatY, auraR);
      grd.addColorStop(0, info.sp.color + "66");
      grd.addColorStop(1, "transparent");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(px, py + floatY, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Stage-specific visual rings / wings
      ctx.strokeStyle = info.sp.color;
      ctx.lineWidth = 3;
      if (info.stageIdx >= 2) {
        ctx.beginPath();
        ctx.arc(px, py + floatY, 62, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (info.stageIdx >= 3) {
        // Orbiting ultimate orbs
        for (let o = 0; o < 4; o++) {
          const a = k.time * 2.4 + (o * Math.PI) / 2;
          ctx.fillStyle = o % 2 === 0 ? info.sp.color : info.sp.color2;
          ctx.beginPath();
          ctx.arc(px + Math.cos(a) * 86, py + floatY + Math.sin(a) * 34, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pet Avatar
      ctx.font = `${56 + info.stageIdx * 10}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(info.cur.emoji, px, py + floatY);
      ctx.restore();

      // Speech Bubble
      if (k.speechTimer > 0 && k.speech) {
        ctx.save();
        ctx.font = `700 13px "PingFang SC", sans-serif`;
        const sw = ctx.measureText(k.speech).width + 26;
        const sx = px + 88;
        const sy = py - 58;
        ctx.fillStyle = "rgba(255,255,255,0.94)";
        roundRect(ctx, sx, sy, sw, 34, 12);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "left";
        ctx.fillText(k.speech, sx + 13, sy + 22);
        ctx.restore();
      }

      // Top Pet Evolution Bar
      const barW = 460, barX = W / 2 - barW / 2, barY = 18;
      ctx.fillStyle = "rgba(15,23,42,0.84)";
      roundRect(ctx, barX - 10, barY - 6, barW + 20, 46, 11);
      ctx.fill();
      ctx.font = `800 13px "PingFang SC", sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.fillText(`${info.cur.emoji} ${info.cur.name} (阶段 ${info.stageIdx + 1}/4) · 本局已喂 ${k.fedCount}/${k.goalFed}`, barX, barY + 10);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(info.next ? `距进化 ${info.xp}/${info.next.need}` : "✨ 究极满阶！", barX + barW, barY + 10);

      const pct = info.next ? Math.min(1, (info.xp - info.cur.need) / Math.max(1, info.next.need - info.cur.need)) : 1;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      roundRect(ctx, barX, barY + 18, barW, 11, 5);
      ctx.fill();
      ctx.fillStyle = info.sp.color;
      roundRect(ctx, barX, barY + 18, Math.max(8, barW * pct), 11, 5);
      ctx.fill();

      // Flying energy orbs
      k.orbs.forEach(o => {
        const ox = o.x + (o.tx - o.x) * o.progress;
        const oy = o.y + (o.ty - o.y) * o.progress;
        ctx.save();
        ctx.fillStyle = o.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = o.color;
        ctx.beginPath();
        ctx.arc(ox, oy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Word Plate below Pet
      drawKidsWordPlate(px, 318, k.word, k.typed, info.sp.color, "🍎 输入拼音投喂能量果");
    }

    // Shared Particles & Floating Texts
    state.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    state.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `800 15px "PingFang SC", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }


  // Kids Adventure Strip & Gacha Events
  el.kidsSubBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      btn.blur();
      state.kidsSubMode = btn.dataset.sub;
      renderKidsStripUI();
      if (state.running) startGame();
      else updateKidsOverlayPreview();
      scheduleLayoutFit();
    });
  });

  el.petMiniBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      btn.blur();
      state.selectedPet = btn.dataset.pet;
      renderKidsStripUI();
      if (state.running && state.kidsSubMode === "pet") {
        state.kids.speech = `你好呀！我是${PET_SPECIES[state.selectedPet].name}，快来喂我能量果！`;
        state.kids.speechTimer = 3.0;
      } else if (!state.running) {
        updateKidsOverlayPreview();
      }
    });
  });


  // Kids Ultimate Button & Linked Textbook Pill
  el.kidsUltBtn.addEventListener("click", e => { e.currentTarget.blur(); triggerKidsUltimate(); });
  el.linkedTbPill.addEventListener("click", e => {
    e.currentTarget.blur();
    state.linkedTbUnitId = null;
    updateLinkedTbBanner();
    if (state.running) startGame();
    else updateKidsOverlayPreview();
  });
