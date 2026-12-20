  function getMistakeListSorted() {
    const book = (profile && profile.mistakeBook) || {};
    return Object.values(book).sort((a, b) => (b.count || 1) - (a.count || 1));
  }

  function getMistakeBossDef() {
    const list = getMistakeListSorted();
    const realCount = list.length;
    const isAwakened = realCount >= 6;
    const pool = list.map(m => ({
      zh: m.zh,
      py: Array.isArray(m.py) ? m.py : [m.fullPy],
      fullPy: m.fullPy || (Array.isArray(m.py) ? m.py.join("") : ""),
      tip: m.tip || "专属错词讨伐",
      isRealMistake: true
    }));
    // Pad with fallback trap words if fewer than 6 so battle has rich variety
    if (pool.length < 6) {
      const used = new Set(pool.map(x => x.zh));
      for (const fb of MISTAKE_FALLBACK_WORDS) {
        if (!used.has(fb.zh)) pool.push({ ...fb, isRealMistake: false });
        if (pool.length >= 10) break;
      }
    }
    const maxHp = Math.min(360, Math.max(150, 140 + realCount * 18));
    return {
      id: "boss_mistake",
      isMistakeBoss: true,
      isAwakened,
      realMistakeCount: realCount,
      stageNum: 0,
      name: "错词大魔王",
      title: isAwakened ? `已觉醒 · ${realCount}错词 (2×金币!)` : (realCount > 0 ? `已捕获 ${realCount} 错词 (满6觉醒)` : "错题演练 · 易错词特训"),
      avatar: "👾",
      archetype: "core",
      color: "#ef4444",
      maxHp,
      attackInterval: 6.4,
      pack: "initials",
      minionPack: "home",
      phases: realCount >= 8 ? 3 : 2,
      customWords: pool,
      desc: realCount > 0
        ? `由你平时按错的 ${realCount} 个错词凝聚而成！无失误拼完词条即可当场「净化」错词并移出错词本！${isAwakened ? "当前处于觉醒状态，击败掉 2 倍金币！" : "积满 6 个错词将觉醒 2 倍金币奖励！"}`
        : "目前错词本干干净净！现在挑战将派出 12 个小学高频易错词（含 ü/v 与多音字）陪你练手！"
    };
  }

  function getAllBosses() {
    return [getMistakeBossDef(), ...BUILTIN_BOSSES, ...customBosses];
  }


  /* =========================================================
     10. BOSS SELECTOR STRIP
     ========================================================= */
  function renderBossStrip() {
    el.bossStrip.innerHTML = "";
    const list = getAllBosses();
    list.forEach((b, idx) => {
      const chip = document.createElement("div");
      const isSelected = state.selectedBossId === b.id;
      const stars = profile.bossStars[b.id] || 0;
      const starStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "未通关";
      chip.className = "boss-chip" + (isSelected ? " selected" : "") + (b.isCustom ? " custom-chip" : "") + (b.isMistakeBoss ? (" mistake-boss-chip" + (b.isAwakened ? " awakened" : "")) : "");
      chip.innerHTML = `
        <div class="boss-chip-avatar" style="border:1px solid ${b.color};color:${b.color};">${b.avatar}</div>
        <div class="boss-chip-meta" style="padding-right:${b.isCustom ? "18px" : "0"};">
          <div class="boss-chip-title">${b.isMistakeBoss ? "🔥 错题副本 · " : (b.isCustom ? "🛠️ " : `第${b.stageNum}关 · `)}${b.name}</div>
          <div class="boss-chip-sub">HP ${b.maxHp} · ${b.title}</div>
          <div class="boss-stars">${starStr}</div>
        </div>
        ${b.isCustom ? `<button class="chip-del-btn" title="删除该自制Boss">✕</button>` : ""}
      `;
      const delBossBtn = chip.querySelector(".chip-del-btn");
      if (delBossBtn) {
        delBossBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openConfirmModal({
            title: "🗑️ 删除自制 Boss",
            message: `确定要删除自制关卡 Boss「${b.name}」吗？删除后无法恢复。`,
            confirmText: "确认删除",
            danger: true,
            onConfirm: () => {
              customBosses = customBosses.filter(x => x.id !== b.id);
              saveCustomBosses();
              if (state.selectedBossId === b.id) state.selectedBossId = "boss_1";
              renderBossStrip();
              if (!state.running) updateBossOverlayPreview();
              showToast(`已删除自制 Boss「${b.name}」`, "info");
            }
          });
        });
      }
      chip.addEventListener("click", () => {
        state.selectedBossId = b.id;
        renderBossStrip();
        if (state.running) {
          startGame();
        } else {
          updateBossOverlayPreview();
        }
      });
      el.bossStrip.appendChild(chip);
    });
  }

  function getSelectedBossDef() {
    const list = getAllBosses();
    return list.find(b => b.id === state.selectedBossId) || list[0];
  }

  function updateBossOverlayPreview() {
    const b = getSelectedBossDef();
    el.overlayTitle.textContent = `${b.avatar} ${b.title}：${b.name}`;
    el.overlayDesc.innerHTML = `${b.desc}<br><strong>血量 ${b.maxHp} · ${b.phases || 2} 阶段形态</strong> · 输入 Boss 核心词条倾泻火力，优先拦截飞来的干扰弹，蓄满 ⚡震荡波 可按空格清屏并重创 Boss！`;
  }


  /* =========================================================
     13. BACKGROUND FX FOR BATTLE CANVAS (SKIN-AWARE)
     ========================================================= */
  function initCanvasBg() {
    const W = el.battleCanvas.width;
    const H = el.battleCanvas.height;
    state.bgParticles = [];
    for (let i = 0; i < 65; i++) {
      state.bgParticles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2.2 + 0.8,
        speed: Math.random() * 28 + 14,
        drift: (Math.random() - 0.5) * 18,
        rot: Math.random() * Math.PI * 2,
        char: String.fromCharCode(65 + Math.floor(Math.random() * 26))
      });
    }
  }

  function updateAndRenderCanvasBg(dt) {
    const W = el.battleCanvas.width;
    const H = el.battleCanvas.height;
    const fx = currentSkin.canvasFx || "stars";

    if (fx === "grid") {
      state.gridOffset = (state.gridOffset + dt * 42) % 40;
      ctx.save();
      ctx.strokeStyle = currentSkin.accent1 + "26";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 58) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = state.gridOffset; y <= H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx === "sakura") {
      ctx.save();
      state.bgParticles.forEach(p => {
        p.y += p.speed * dt;
        p.x += (p.drift + Math.sin(p.y * 0.02) * 12) * dt;
        p.rot += dt * 1.4;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = "rgba(249, 168, 212, 0.55)";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 2.6, p.r * 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    } else if (fx === "matrix") {
      ctx.save();
      ctx.font = "700 13px 'JetBrains Mono', monospace";
      state.bgParticles.forEach(p => {
        p.y += (p.speed * 1.8) * dt;
        if (p.y > H + 15) {
          p.y = -15;
          p.x = Math.random() * W;
          p.char = String.fromCharCode(65 + Math.floor(Math.random() * 26));
        }
        ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
        ctx.fillText(p.char, p.x, p.y);
      });
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(226, 232, 240, 0.52)";
      state.bgParticles.forEach(p => {
        p.y += p.speed * dt;
        if (p.y > H) { p.y = 0; p.x = Math.random() * W; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function renderTurret(tx, ty) {
    const style = currentSkin.turret || "plasma";
    const c1 = currentSkin.accent1 || "#22d3ee";
    const c2 = currentSkin.accent2 || "#a855f7";
    ctx.save();
    if (style === "railgun") {
      ctx.fillStyle = c2;
      ctx.fillRect(tx - 20, ty - 4, 40, 14);
      ctx.fillStyle = c1;
      ctx.fillRect(tx - 6, ty - 28, 12, 26);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx - 6, ty - 28, 12, 26);
    } else if (style === "arc") {
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(tx, ty - 4, 18, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.shadowBlur = 14;
      ctx.shadowColor = c1;
      ctx.beginPath();
      ctx.arc(tx, ty - 20, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // plasma dual-wing
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 24);
      ctx.lineTo(tx - 20, ty + 10);
      ctx.lineTo(tx, ty + 3);
      ctx.lineTo(tx + 20, ty + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.fillRect(tx - 15, ty - 10, 5, 14);
      ctx.fillRect(tx + 10, ty - 10, 5, 14);
    }
    ctx.restore();
  }

  /* =========================================================
     14. DEFENSE MODE & BOSS BATTLE ENGINE
     ========================================================= */
  function initBattleCommon() {
    const sk = getSkillEffects();
    state.hp = 5 + sk.extraHp;
    state.maxHp = 5 + sk.extraHp;
    state.wave = 1;
    state.empCharge = 0;
    state.enemies = [];
    state.lockedTarget = null;
    state.lasers = [];
    state.particles = [];
    state.floatingTexts = [];
    state.empRing = null;
    state.spawnTimer = 0.5;
    state.nextEnemyId = 1;
    initCanvasBg();
  }

  function initDefenseMode() {
    initBattleCommon();
    state.boss = null;
    updateBattleHud();
    spawnDefenseEnemy();
  }

  function initBossMode() {
    initBattleCommon();
    const def = getSelectedBossDef();
    const word = pickRandomItem(def.pack, def.customWords);
    state.boss = {
      def,
      hp: def.maxHp,
      maxHp: def.maxHp,
      phase: 1,
      maxPhases: def.phases || 2,
      x: el.battleCanvas.width / 2,
      y: 122,
      time: 0,
      hitFlash: 0,
      attackTimer: 0,
      attackInterval: def.attackInterval || 6.5,
      word,
      typed: 0,
      shieldActive: false,
      shieldTimer: 0,
      shieldMaxTime: 11,
      vulnerableTimer: 0,
      triggeredPhases: new Set([1]),
      wordHadError: false,
      purifiedCount: 0
    };
    updateBattleHud();
    refreshBattleTargetGuide();
    showBossBanner(`${def.avatar} ${def.name} 登场！`);
    sfx.playBossRoar();
  }

  let bannerTimer = null;
  function showBossBanner(text) {
    el.bossAlertBanner.textContent = text;
    el.bossAlertBanner.classList.add("show");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.bossAlertBanner.classList.remove("show"), 1900);
  }

  function updateBattleHud() {
    el.heartsRow.textContent = "❤️".repeat(Math.max(0, state.hp)) + "🖤".repeat(Math.max(0, state.maxHp - state.hp));
    if (state.mode === "boss" && state.boss) {
      el.waveTag.textContent = `PHASE ${state.boss.phase}/${state.boss.maxPhases}`;
    } else {
      el.waveTag.textContent = `WAVE ${state.wave}`;
    }
    el.empFill.style.width = Math.min(100, state.empCharge) + "%";
    el.empBtn.style.display = state.empCharge >= 100 ? "inline-block" : "none";
  }

  function getActiveFirstLetters() {
    const set = new Set(state.enemies.map(e => e.fullPy[0]));
    if (state.boss && state.boss.word) set.add(state.boss.word.fullPy[0]);
    return set;
  }

  function spawnDefenseEnemy() {
    const W = el.battleCanvas.width;
    const isMiniBoss = state.completedWords > 0 && state.completedWords % 10 === 0 && !state.enemies.some(e => e.isBoss);
    const sourcePack = isMiniBoss ? "idioms" : state.pack;
    const item = pickRandomItem(sourcePack, null, getActiveFirstLetters());

    const diffMult = state.difficulty === "easy" ? 0.72 : (state.difficulty === "hard" ? 1.35 : 1.0);
    const baseSpeed = (22 + state.wave * 4.8) * diffMult;

    state.enemies.push({
      id: state.nextEnemyId++,
      zh: item.zh,
      fullPy: item.fullPy,
      typed: 0,
      isBoss: isMiniBoss,
      isMinion: false,
      x: 115 + Math.random() * (W - 230),
      y: -25,
      vy: isMiniBoss ? baseSpeed * 0.62 : baseSpeed * (0.85 + Math.random() * 0.3),
      vx: (Math.random() - 0.5) * 14,
      radius: isMiniBoss ? 34 : 24,
      hitFlash: 0
    });
    refreshBattleTargetGuide();
  }

  function spawnBossMinion() {
    if (!state.boss) return;
    const W = el.battleCanvas.width;
    const def = state.boss.def;
    const item = pickRandomItem(def.minionPack || "home", null, getActiveFirstLetters());
    const speed = 26 + state.boss.phase * 7;
    const side = Math.random() < 0.5 ? -1 : 1;
    const startX = Math.max(120, Math.min(W - 120, state.boss.x + side * (120 + Math.random() * 190)));
    state.enemies.push({
      id: state.nextEnemyId++,
      zh: item.zh,
      fullPy: item.fullPy,
      typed: 0,
      isBoss: false,
      isMinion: true,
      x: startX,
      y: state.boss.y + 30,
      vy: speed,
      vx: (W / 2 - startX) * 0.04,
      radius: 21,
      hitFlash: 0
    });
    spawnExplosion(startX, state.boss.y + 30, def.color, 8);
    refreshBattleTargetGuide();
  }

  function assignNextBossWord(isShield = false) {
    if (!state.boss) return;
    const def = state.boss.def;
    const forbidden = new Set(state.enemies.map(e => e.fullPy[0]));
    const pack = isShield ? "idioms" : def.pack;
    state.boss.word = pickRandomItem(pack, isShield ? null : def.customWords, forbidden);
    state.boss.typed = 0;
    state.boss.wordHadError = false;
  }

  function refreshBattleTargetGuide() {
    if (state.mode !== "defense" && state.mode !== "boss") return;

    if (state.lockedTarget) {
      if (state.lockedTarget.type === "boss" && state.boss) {
        highlightNextKey(state.boss.word.fullPy[state.boss.typed]);
        return;
      }
      if (state.lockedTarget.type === "enemy") {
        const en = state.enemies.find(e => e.id === state.lockedTarget.id);
        if (en) {
          highlightNextKey(en.fullPy[en.typed]);
          return;
        }
      }
    }

    // No locked target -> suggest closest danger minion or Boss core word
    if (state.mode === "boss" && state.boss) {
      const dangerousMinion = state.enemies.find(e => e.y > el.battleCanvas.height * 0.56);
      if (dangerousMinion) {
        highlightNextKey(dangerousMinion.fullPy[dangerousMinion.typed]);
      } else {
        highlightNextKey(state.boss.word.fullPy[state.boss.typed]);
      }
      return;
    }

    if (state.enemies.length > 0) {
      const lowest = state.enemies.reduce((a, b) => (a.y > b.y ? a : b));
      highlightNextKey(lowest.fullPy[lowest.typed]);
    } else {
      highlightNextKey(null);
    }
  }

  function triggerEmpBlast() {
    if ((state.mode !== "defense" && state.mode !== "boss") || !state.running || state.paused || state.empCharge < 100) return;
    state.empCharge = 0;
    sfx.playEmp();
    state.empRing = { x: el.battleCanvas.width / 2, y: el.battleCanvas.height - 20, r: 10, alpha: 1 };

    state.enemies.forEach(en => {
      spawnExplosion(en.x, en.y, en.isBoss ? "#f59e0b" : currentSkin.accent1, 22);
      state.completedChars += en.zh.length;
      state.completedWords++;
      state.score += en.isBoss ? 300 : 100;
      addFloatingText(en.x, en.y, "EMP 清除!", currentSkin.accent1);
    });
    state.enemies = [];
    if (state.lockedTarget && state.lockedTarget.type === "enemy") state.lockedTarget = null;

    if (state.mode === "boss" && state.boss) {
      const empDmg = Math.round(state.boss.maxHp * 0.14);
      damageBoss(empDmg, "⚡ EMP 重创!");
    }

    triggerStageShake();
    updateBattleHud();
    refreshBattleTargetGuide();
  }

  function damageBoss(dmg, label = null) {
    if (!state.boss) return;
    const b = state.boss;
    const mult = b.vulnerableTimer > 0 ? 1.8 : 1.0;
    const finalDmg = Math.round(dmg * mult * getSkillEffects().bossDmgMult);
    b.hp = Math.max(0, b.hp - finalDmg);
    b.hitFlash = 0.16;
    spawnExplosion(b.x, b.y, b.def.color, 20);
    addFloatingText(
      b.x + (Math.random() - 0.5) * 60,
      b.y - 30,
      label ? `${label} -${finalDmg}` : (mult > 1 ? `💥 弱点暴击 -${finalDmg}!` : `-${finalDmg}`),
      mult > 1 ? "#fbbf24" : "#22d3ee"
    );

    // Check Phase Transitions
    const ratio = b.hp / b.maxHp;
    if (b.hp > 0) {
      if (b.maxPhases >= 2 && ratio <= 0.6 && !b.triggeredPhases.has(2)) {
        b.triggeredPhases.add(2);
        b.phase = 2;
        activateBossShield();
      } else if (b.maxPhases >= 3 && ratio <= 0.3 && !b.triggeredPhases.has(3)) {
        b.triggeredPhases.add(3);
        b.phase = 3;
        activateBossShield();
      }
    }

    updateBattleHud();

    // Victory!
    if (b.hp <= 0) {
      spawnExplosion(b.x, b.y, "#f59e0b", 55);
      spawnExplosion(b.x, b.y, b.def.color, 45);
      sfx.playExplosion();
      triggerStageShake();
      const stars = state.hp >= 4 ? 3 : (state.hp >= 2 ? 2 : 1);
      profile.bossKills++;
      const prevStars = profile.bossStars[b.def.id] || 0;
      if (stars > prevStars) profile.bossStars[b.def.id] = stars;
      saveProfile();
      unlockAchievement("boss_first");
      if (b.def.id === "boss_5") unlockAchievement("boss_final");
      if (b.def.isCustom) unlockAchievement("boss_custom");
      if (b.def.isMistakeBoss) {
        unlockAchievement("mistake_slayer");
        const bonusCoin = b.def.isAwakened ? 160 : 75;
        addCoins(bonusCoin);
        renderHeaderBadges();
        renderBossStrip();
        finishGame(`🧹 击败错词大魔王！净化 ${b.purifiedCount || 0} 错词 (+${bonusCoin}金币)`, true);
        return;
      }
      renderBossStrip();
      finishGame(`🏆 击败 ${b.def.avatar} ${b.def.name}！（${"★".repeat(stars)}）`, true);
    }
  }

  function activateBossShield() {
    if (!state.boss) return;
    const b = state.boss;
    b.shieldActive = true;
    b.shieldTimer = b.shieldMaxTime;
    b.attackTimer = 0;
    assignNextBossWord(true);
    state.lockedTarget = null;
    showBossBanner(`⚠️ PHASE ${b.phase} · 护盾启动！速打破盾词！`);
    sfx.playBossRoar();
    triggerStageShake();
    refreshBattleTargetGuide();
  }

  function spawnExplosion(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 2 + Math.random() * 3.5
      });
    }
  }

  function addFloatingText(x, y, text, color = "#fbbf24") {
    state.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function triggerStageShake() {
    el.stageWrapper.classList.remove("shake");
    void el.stageWrapper.offsetWidth;
    el.stageWrapper.classList.add("shake");
  }

  function hurtPlayer(amount, x, msg = "护盾受损!") {
    state.hp -= amount;
    state.combo = 0;
    el.comboCount.textContent = "0";
    el.multTag.textContent = "x1";
    el.feverBadge.classList.remove("show");
    document.body.classList.remove("fever-mode");
    spawnExplosion(x, el.battleCanvas.height - 30, "#ef4444", 24);
    addFloatingText(x, el.battleCanvas.height - 56, msg, "#ef4444");
    sfx.playExplosion();
    triggerStageShake();
    updateBattleHud();

    if (state.hp <= 0) {
      finishGame(state.mode === "boss" ? `💀 挑战 ${state.boss.def.name} 失败` : "💥 基地护盾耗尽 · 星际防线战报", false);
      return true;
    }
    return false;
  }

  function updateBattle(dt) {
    const W = el.battleCanvas.width;
    const H = el.battleCanvas.height;

    if (state.mode === "defense") {
      const newWave = 1 + Math.floor(state.completedWords / 8);
      if (newWave > state.wave) {
        state.wave = newWave;
        addFloatingText(W / 2, H / 2 - 20, `🔥 WAVE ${state.wave} 来袭！`, "#f59e0b");
        sfx.levelUp();
        updateBattleHud();
      }
      const diffRate = state.difficulty === "easy" ? 2.8 : (state.difficulty === "hard" ? 1.55 : 2.15);
      const interval = Math.max(0.95, diffRate - state.wave * 0.12);
      state.spawnTimer -= dt;
      const maxEn = Math.min(7, 3 + Math.floor(state.wave / 2));
      if (state.spawnTimer <= 0 && state.enemies.length < maxEn) {
        spawnDefenseEnemy();
        state.spawnTimer = interval;
      }
    } else if (state.mode === "boss" && state.boss) {
      const b = state.boss;
      b.time += dt;
      b.x = W / 2 + Math.sin(b.time * (0.7 + b.phase * 0.25)) * 120;
      b.y = 122 + Math.cos(b.time * 1.4) * 8;
      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b.vulnerableTimer > 0) b.vulnerableTimer -= dt;

      if (b.shieldActive) {
        b.shieldTimer -= dt;
        if (b.shieldTimer <= 0) {
          b.shieldActive = false;
          assignNextBossWord(false);
          state.lockedTarget = null;
          if (hurtPlayer(1, W / 2, "💥 破盾超时！Boss 冲击波!")) return;
          refreshBattleTargetGuide();
        }
      } else {
        // Boss attack gauge -> summons minion missile
        const speedFactor = 1 + (b.phase - 1) * 0.24;
        b.attackTimer += dt * speedFactor;
        if (b.attackTimer >= b.attackInterval) {
          b.attackTimer = 0;
          if (state.enemies.length < 3) {
            spawnBossMinion();
            addFloatingText(b.x, b.y + 42, "🚀 干扰弹发射！", b.def.color);
          }
        }
      }
    }

    // Update enemies / minions
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const en = state.enemies[i];
      en.y += en.vy * dt;
      en.x += en.vx * dt;
      if (en.x < 90 || en.x > W - 90) en.vx *= -1;
      if (en.hitFlash > 0) en.hitFlash -= dt;

      if (en.y >= H - 36) {
        if (state.lockedTarget && state.lockedTarget.type === "enemy" && state.lockedTarget.id === en.id) {
          state.lockedTarget = null;
        }
        state.enemies.splice(i, 1);
        if (hurtPlayer(en.isBoss ? 2 : 1, en.x, en.isMinion ? "干扰弹命中!" : "护盾受损!")) return;
        refreshBattleTargetGuide();
      }
    }

    // Lasers
    for (let i = state.lasers.length - 1; i >= 0; i--) {
      state.lasers[i].life -= dt;
      if (state.lasers[i].life <= 0) state.lasers.splice(i, 1);
    }

    // EMP Ring
    if (state.empRing) {
      state.empRing.r += 960 * dt;
      state.empRing.alpha -= 1.8 * dt;
      if (state.empRing.alpha <= 0) state.empRing = null;
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  /* Procedural Boss Renderer */
  function renderBossSprite(b) {
    const x = b.x, y = b.y;
    const col = b.hitFlash > 0 ? "#ffffff" : b.def.color;
    const isLocked = state.lockedTarget && state.lockedTarget.type === "boss";

    ctx.save();
    // Phase aura
    const auraR = 54 + Math.sin(b.time * 5) * 5;
    const aura = ctx.createRadialGradient(x, y, 10, x, y, auraR);
    aura.addColorStop(0, col + "55");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Archetype silhouette
    ctx.strokeStyle = col;
    ctx.fillStyle = b.hitFlash > 0 ? "rgba(255,255,255,0.65)" : "rgba(15,23,42,0.75)";
    ctx.lineWidth = 3;

    const arch = b.def.archetype || "mecha";
    if (arch === "crab") {
      // Armored hexagon + pincers
      ctx.beginPath();
      ctx.ellipse(x, y, 42, 28, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - 46, y - 6, 14, 0.4, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 46, y - 6, 14, -0.7, Math.PI * 1.2);
      ctx.stroke();
    } else if (arch === "dragon") {
      // Swept wings
      ctx.beginPath();
      ctx.moveTo(x, y - 26);
      ctx.lineTo(x - 66, y - 8 + Math.sin(b.time * 7) * 10);
      ctx.lineTo(x - 32, y + 20);
      ctx.lineTo(x, y + 28);
      ctx.lineTo(x + 32, y + 20);
      ctx.lineTo(x + 66, y - 8 + Math.sin(b.time * 7) * 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (arch === "sword") {
      // Diamond spirit + orbiting blades
      ctx.beginPath();
      ctx.moveTo(x, y - 38);
      ctx.lineTo(x + 34, y);
      ctx.lineTo(x, y + 34);
      ctx.lineTo(x - 34, y);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const a = b.time * 2.6 + (k * Math.PI * 2) / 3;
        const ox = x + Math.cos(a) * 54;
        const oy = y + Math.sin(a) * 24;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === "core") {
      // Rotating cyber rings
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.time * 1.8);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.strokeRect(-32, -32, 64, 64);
      ctx.restore();
    } else {
      // Mecha shoulders
      roundRect(ctx, x - 44, y - 28, 88, 56, 14);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = col;
      ctx.fillRect(x - 58, y - 16, 12, 32);
      ctx.fillRect(x + 46, y - 16, 12, 32);
    }

    // Center Emoji Avatar
    ctx.font = "34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.def.avatar, x, y + 2);

    // Shield Dome
    if (b.shieldActive) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(x, y, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Lock-on Reticle
    if (isLocked) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Boss Core Word Plate directly beneath Boss
    const zh = b.word.zh;
    const py = b.word.fullPy;
    ctx.textBaseline = "alphabetic";
    ctx.font = `800 22px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const zhW = ctx.measureText(zh).width;
    ctx.font = `700 16px "JetBrains Mono", Consolas, monospace`;
    const pyW = ctx.measureText(py).width;
    const boxW = Math.max(zhW, pyW) + 34;
    const boxX = x - boxW / 2;
    const boxY = y + 48;

    ctx.fillStyle = b.shieldActive ? "rgba(120, 53, 15, 0.92)" : "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = b.shieldActive ? "#fbbf24" : (isLocked ? "#22d3ee" : col);
    ctx.lineWidth = isLocked || b.shieldActive ? 2.5 : 1.8;
    roundRect(ctx, boxX, boxY, boxW, 58, 11);
    ctx.fill();
    ctx.stroke();

    if (b.shieldActive) {
      ctx.font = "800 11px sans-serif";
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.fillText(`🛡️ 破盾倒计时 ${b.shieldTimer.toFixed(1)}s`, x, boxY - 6);
    } else if (b.vulnerableTimer > 0) {
      ctx.font = "800 11px sans-serif";
      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "center";
      ctx.fillText(`⚡ 弱点暴露 ×1.8 (${b.vulnerableTimer.toFixed(1)}s)`, x, boxY - 6);
    }

    ctx.font = `800 22px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(zh, x, boxY + 27);

    // Pinyin typed / remaining
    ctx.font = `700 16px "JetBrains Mono", Consolas, monospace`;
    const startX = x - pyW / 2;
    const typedStr = py.slice(0, b.typed);
    const remStr = py.slice(b.typed);
    ctx.textAlign = "left";
    ctx.fillStyle = "#10b981";
    ctx.fillText(typedStr, startX, boxY + 49);
    const tw = ctx.measureText(typedStr).width;
    if (remStr.length > 0) {
      ctx.fillStyle = b.shieldActive ? "#fde047" : "#22d3ee";
      ctx.fillText(remStr[0], startX + tw, boxY + 49);
      const fw = ctx.measureText(remStr[0]).width;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(remStr.slice(1), startX + tw + fw, boxY + 49);
    }

    // Top Boss HP Bar
    const W = el.battleCanvas.width;
    const barW = 460;
    const barX = W / 2 - barW / 2;
    const barY = 18;

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    roundRect(ctx, barX - 8, barY - 6, barW + 16, 44, 10);
    ctx.fill();
    ctx.strokeStyle = b.def.color + "88";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = `800 13px "PingFang SC", sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.fillText(`${b.def.avatar} ${b.def.name} · ${b.def.title}`, barX, barY + 9);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`HP ${b.hp} / ${b.maxHp}`, barX + barW, barY + 9);

    // HP Track
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, barX, barY + 15, barW, 11, 5);
    ctx.fill();

    const hpPct = Math.max(0, b.hp / b.maxHp);
    const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    hpGrad.addColorStop(0, "#ef4444");
    hpGrad.addColorStop(0.5, "#f59e0b");
    hpGrad.addColorStop(1, b.def.color);
    ctx.fillStyle = hpGrad;
    if (hpPct > 0) {
      roundRect(ctx, barX, barY + 15, Math.max(8, barW * hpPct), 11, 5);
      ctx.fill();
    }

    // Boss Attack Charge Mini-bar
    const atkPct = b.shieldActive ? (b.shieldTimer / b.shieldMaxTime) : Math.min(1, b.attackTimer / b.attackInterval);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(barX, barY + 30, barW, 4);
    ctx.fillStyle = b.shieldActive ? "#fbbf24" : "#38bdf8";
    ctx.fillRect(barX, barY + 30, barW * atkPct, 4);

    ctx.restore();
  }

  function renderBattle(dt) {
    const W = el.battleCanvas.width;
    const H = el.battleCanvas.height;
    ctx.clearRect(0, 0, W, H);

    updateAndRenderCanvasBg(dt);

    // Shield line
    const grad = ctx.createLinearGradient(0, H - 24, W, H - 24);
    grad.addColorStop(0, "transparent");
    grad.addColorStop(0.5, currentSkin.accent1 + "aa");
    grad.addColorStop(1, "transparent");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 24);
    ctx.lineTo(W, H - 24);
    ctx.stroke();

    const tx = W / 2, ty = H - 20;
    renderTurret(tx, ty);

    // EMP Ring
    if (state.empRing) {
      ctx.save();
      ctx.strokeStyle = currentSkin.accent1;
      ctx.globalAlpha = Math.max(0, state.empRing.alpha);
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(state.empRing.x, state.empRing.y, state.empRing.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Lasers
    state.lasers.forEach(l => {
      ctx.save();
      ctx.strokeStyle = l.color;
      ctx.lineWidth = currentSkin.turret === "railgun" ? 6 : 4;
      ctx.shadowBlur = 14;
      ctx.shadowColor = l.color;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 18);
      if (currentSkin.turret === "arc") {
        const mx = (tx + l.x) / 2 + (Math.random() - 0.5) * 28;
        const my = (ty + l.y) / 2 + (Math.random() - 0.5) * 28;
        ctx.lineTo(mx, my);
      }
      ctx.lineTo(l.x, l.y);
      ctx.stroke();
      ctx.restore();
    });

    // Boss
    if (state.mode === "boss" && state.boss) {
      renderBossSprite(state.boss);
    }

    // Enemies / Minions
    state.enemies.forEach(en => {
      const isLocked = state.lockedTarget && state.lockedTarget.type === "enemy" && state.lockedTarget.id === en.id;
      ctx.save();
      ctx.beginPath();
      ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2);
      ctx.fillStyle = en.hitFlash > 0 ? "#ffffff" : (en.isBoss ? "rgba(245,158,11,0.28)" : (en.isMinion ? "rgba(239,68,68,0.28)" : "rgba(59,130,246,0.26)"));
      ctx.fill();
      ctx.lineWidth = isLocked ? 3 : 2;
      ctx.strokeStyle = isLocked ? currentSkin.accent1 : (en.isBoss ? "#f59e0b" : (en.isMinion ? "#f87171" : "#60a5fa"));
      ctx.stroke();

      if (isLocked) {
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = `800 ${en.isBoss ? 21 : 19}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(en.zh, en.x, en.y + 7);

      const pyText = en.fullPy;
      ctx.font = `700 14px "JetBrains Mono", Consolas, monospace`;
      const textW = ctx.measureText(pyText).width + 16;
      const pillX = en.x - textW / 2;
      const pillY = en.y + en.radius + 5;

      ctx.fillStyle = isLocked ? "rgba(15,23,42,0.95)" : "rgba(15,23,42,0.8)";
      ctx.strokeStyle = isLocked ? currentSkin.accent1 : "rgba(148,163,184,0.35)";
      ctx.lineWidth = 1.5;
      roundRect(ctx, pillX, pillY, textW, 23, 7);
      ctx.fill();
      ctx.stroke();

      const typedPart = pyText.slice(0, en.typed);
      const remainPart = pyText.slice(en.typed);
      const startX = en.x - ctx.measureText(pyText).width / 2;

      ctx.textAlign = "left";
      ctx.fillStyle = "#10b981";
      ctx.fillText(typedPart, startX, pillY + 16);
      const typedW = ctx.measureText(typedPart).width;
      if (remainPart.length > 0) {
        ctx.fillStyle = isLocked ? currentSkin.accent1 : "#f8fafc";
        ctx.fillText(remainPart[0], startX + typedW, pillY + 16);
        const firstW = ctx.measureText(remainPart[0]).width;
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(remainPart.slice(1), startX + typedW + firstW, pillY + 16);
      }
      ctx.restore();
    });

    // Particles
    state.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating texts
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

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }



  function handleBattleInput(ch) {
    // 1. Resolve current locked target if any
    let lockedEnemy = (state.lockedTarget && state.lockedTarget.type === "enemy")
      ? state.enemies.find(e => e.id === state.lockedTarget.id)
      : null;
    let lockedBoss = (state.lockedTarget && state.lockedTarget.type === "boss" && state.boss)
      ? state.boss
      : null;

    if (!lockedEnemy && !lockedBoss) {
      // Try lock onto lowest matching minion/enemy first
      const candidates = state.enemies.filter(e => e.fullPy[0] === ch);
      if (candidates.length > 0) {
        lockedEnemy = candidates.reduce((a, b) => (a.y > b.y ? a : b));
        state.lockedTarget = { type: "enemy", id: lockedEnemy.id };
      } else if (state.mode === "boss" && state.boss && state.boss.word.fullPy[0] === ch) {
        lockedBoss = state.boss;
        state.lockedTarget = { type: "boss" };
      } else {
        // Expected key suggestion
        let expected = null;
        if (state.mode === "boss" && state.boss) expected = state.boss.word.fullPy[0];
        else if (state.enemies.length > 0) expected = state.enemies.reduce((a, b) => (a.y > b.y ? a : b)).fullPy[0];
        registerWrongKey(ch, expected);
        return;
      }
    }

    // 2. Process hit on locked Enemy
    if (lockedEnemy) {
      const expected = lockedEnemy.fullPy[lockedEnemy.typed];
      if (ch === expected) {
        lockedEnemy.typed++;
        lockedEnemy.hitFlash = 0.08;
        registerCorrectKey(ch);
        state.lasers.push({
          x: lockedEnemy.x, y: lockedEnemy.y, life: 0.11,
          color: state.combo >= 30 ? "#ec4899" : currentSkin.accent1
        });
        spawnExplosion(lockedEnemy.x, lockedEnemy.y, currentSkin.accent1, 5);
        state.empCharge = Math.min(100, state.empCharge + 3.2 * getSkillEffects().empMult);

        if (lockedEnemy.typed >= lockedEnemy.fullPy.length) {
          const bonus = (lockedEnemy.isBoss ? 300 : 110) * getMultiplier();
          state.score += bonus;
          state.completedWords++;
          state.completedChars += lockedEnemy.zh.length;
          state.empCharge = Math.min(100, state.empCharge + (lockedEnemy.isBoss ? 18 : 7));
          spawnExplosion(lockedEnemy.x, lockedEnemy.y, lockedEnemy.isBoss ? "#f59e0b" : currentSkin.accent2, 20);
          addFloatingText(lockedEnemy.x, lockedEnemy.y - 10, `+${bonus}`, "#34d399");
          sfx.playExplosion();

          // In Boss mode, destroying a minion also ricochets splash damage onto Boss!
          if (state.mode === "boss" && state.boss && state.combo >= 15) {
            damageBoss(8, "反击溅射");
            if (!state.running) return;
          }

          const idx = state.enemies.findIndex(e => e.id === lockedEnemy.id);
          if (idx !== -1) state.enemies.splice(idx, 1);
          state.lockedTarget = null;
        }
        updateBattleHud();
        refreshBattleTargetGuide();
      } else {
        registerWrongKey(ch, expected, lockedEnemy);
      }
      return;
    }

    // 3. Process hit on Boss Core Word
    if (lockedBoss) {
      const expected = lockedBoss.word.fullPy[lockedBoss.typed];
      if (ch === expected) {
        lockedBoss.typed++;
        lockedBoss.hitFlash = 0.07;
        registerCorrectKey(ch);
        state.lasers.push({
          x: lockedBoss.x + (Math.random() - 0.5) * 26,
          y: lockedBoss.y + 10,
          life: 0.12,
          color: lockedBoss.shieldActive ? "#fbbf24" : (state.combo >= 30 ? "#ec4899" : currentSkin.accent1)
        });
        spawnExplosion(lockedBoss.x, lockedBoss.y + 14, lockedBoss.shieldActive ? "#fbbf24" : currentSkin.accent1, 5);
        state.empCharge = Math.min(100, state.empCharge + 2.8 * getSkillEffects().empMult);

        if (lockedBoss.typed >= lockedBoss.word.fullPy.length) {
          state.completedWords++;
          state.completedChars += lockedBoss.word.zh.length;
          const mult = getMultiplier();
          state.score += lockedBoss.word.zh.length * 45 * mult;
          state.empCharge = Math.min(100, state.empCharge + 8);
          state.lockedTarget = null;

          // Purify mistake word on flawless strike in Mistake Demon Boss!
          if (lockedBoss.def.isMistakeBoss && !lockedBoss.wordHadError && profile.mistakeBook && profile.mistakeBook[lockedBoss.word.zh]) {
            delete profile.mistakeBook[lockedBoss.word.zh];
            saveProfile();
            lockedBoss.purifiedCount = (lockedBoss.purifiedCount || 0) + 1;
            addFloatingText(lockedBoss.x, lockedBoss.y - 54, `✨ 错词「${lockedBoss.word.zh}」已净化！`, "#4ade80");
            renderHeaderBadges();
          }
          if (lockedBoss.shieldActive) {
            lockedBoss.shieldActive = false;
            lockedBoss.vulnerableTimer = 6.0;
            lockedBoss.attackTimer = 0;
            sfx.playShieldBreak();
            showBossBanner("💥 破盾成功！6秒 1.8倍弱点暴击！");
            damageBoss(26 + mult * 6, "破盾重击");
          } else {
            sfx.playWordClear();
            const baseDmg = 10 + lockedBoss.word.zh.length * 6 + Math.min(18, Math.floor(state.combo / 4));
            damageBoss(baseDmg);
          }
          if (!state.running) return;
          assignNextBossWord(false);
        }
        updateBattleHud();
        refreshBattleTargetGuide();
      } else {
        registerWrongKey(ch, expected, lockedBoss.word);
      }
    }
  }
