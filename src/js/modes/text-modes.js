  /* =========================================================
     11. MODE SWITCHING
     ========================================================= */
  function switchMode(mode) {
    if (state.running) stopGameLoop();
    state.mode = mode;
    el.modeTabs.forEach(t => t.classList.toggle("active", t.dataset.mode === mode));

    const isCanvas = mode === "defense" || mode === "boss" || mode === "kids";
    el.textStage.style.display = isCanvas ? "none" : "flex";
    el.battleCanvas.style.display = isCanvas ? "block" : "none";
    el.stageWrapper.classList.toggle("canvas-active", isCanvas);
    el.stageLeftHud.style.display = (mode === "defense" || mode === "boss") ? "flex" : "none";
    el.packSelect.style.display = (mode === "boss" || mode === "textbook") ? "none" : "inline-block";
    el.diffSelect.style.display = mode === "defense" ? "inline-block" : "none";
    el.customBossBtn.style.display = mode === "boss" ? "inline-flex" : "none";
    el.bossStrip.classList.toggle("show", mode === "boss");
    el.kidsStrip.classList.toggle("show", mode === "kids");
    el.textbookStrip.classList.toggle("show", mode === "textbook");
    el.kidsUltBtn.classList.remove("show");
    el.polyChoicesBar.classList.remove("show");

    if (mode === "kids") {
      if (!state.linkedTbUnitId && el.packSelect.value === "daily") {
        el.packSelect.value = "kids";
        state.pack = "kids";
      }
      renderKidsStripUI();
      updateKidsOverlayPreview();
      el.hudTimerLabel.textContent = "用时";
    } else if (mode === "textbook") {
      el.hudTimerLabel.textContent = "用时";
      renderTextbookStrip();
      updateTextbookOverlayPreview();
    } else if (mode === "dojo") {
      el.hudTimerLabel.textContent = "用时";
      el.overlayTitle.textContent = "🥋 指法道场 · 精准拼音训练";
      el.overlayDesc.textContent = "完成本轮 20 个精选词条，无失败惩罚。跟着彩色键帽与双手指法图，养成标准盲打肌肉记忆！";
    } else if (mode === "defense") {
      el.hudTimerLabel.textContent = "坚持时间";
      el.overlayTitle.textContent = "🚀 星际防线 · 拼音激光拦截";
      el.overlayDesc.textContent = "携带汉字的战机正逼近基地！输入首字母自动锁定目标并倾泻激光，连击蓄满 ⚡震荡波 按空格清屏！";
    } else if (mode === "boss") {
      el.hudTimerLabel.textContent = "战斗用时";
      renderBossStrip();
      updateBossOverlayPreview();
    } else {
      el.hudTimerLabel.textContent = "倒计时";
      el.overlayTitle.textContent = "⚡ 60秒极限竞速 · 冲击王者段位";
      el.overlayDesc.textContent = "60 秒持续高密度词流挑战，冲击极限 WPM（字/分）与 4倍连击狂热得分！";
    }

    el.overlayStartBtn.textContent = mode === "boss"
      ? "⚔️ 开始 Boss 战 (Enter)"
      : (mode === "kids" ? "🎮 开始奇趣冒险 (Enter)" : (mode === "textbook" ? "📖 开始单元听写 (Enter)" : "🚀 立即开始 (Enter)"));
    el.stageOverlay.classList.remove("hidden");
    el.pauseBtn.disabled = true;

    const hasStrip = mode === "boss" || mode === "kids" || mode === "textbook";
    if (el.stripToggleBtn) {
      el.stripToggleBtn.style.display = hasStrip ? "inline-flex" : "none";
    }
    applyStripCollapseUI();
    resetHudValues();
    highlightNextKey(null);
    requestAnimationFrame(fitViewportLayout);
  }

  function resetHudValues() {
    el.hudWpm.textContent = "0";
    el.hudKpm.textContent = "0";
    el.hudAcc.textContent = "100%";
    el.hudScore.textContent = "0";
    el.hudTimer.textContent = state.mode === "sprint" ? "01:00" : "00:00";
    el.comboCount.textContent = "0";
    el.multTag.textContent = "x1";
    el.feverBadge.classList.remove("show");
    document.body.classList.remove("fever-mode");
    el.progressFill.style.width = "0%";
  }


  /* =========================================================
     12. WORD PICKERS & TEXT STAGE
     ========================================================= */
  // Shuffle-Bag (无放回洗牌抽词引擎): 一轮内遍历完整词库绝不重复
  const wordBags = {};
  const lastPickedZh = {};

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function resetWordBags() {
    for (const k in wordBags) delete wordBags[k];
    for (const k in lastPickedZh) delete lastPickedZh[k];
  }

  function pickRandomItem(packKey, customList = null, forbiddenLetters = null) {
    const hasCustom = Array.isArray(customList) && customList.length > 0;
    const bagKey = hasCustom
      ? ("custom_" + (state.boss && state.boss.def ? state.boss.def.id : "list"))
      : (WORD_BANKS[packKey] ? packKey : "daily");

    const source = hasCustom
      ? customList
      : (WORD_BANKS[bagKey] ? WORD_BANKS[bagKey].items : WORD_BANKS.daily.items);

    const refillBag = () => {
      const indices = source.map((_, i) => i);
      shuffleArray(indices);
      // Avoid immediate boundary repeat across reshuffle
      if (indices.length > 1 && lastPickedZh[bagKey] && source[indices[indices.length - 1]].zh === lastPickedZh[bagKey]) {
        [indices[0], indices[indices.length - 1]] = [indices[indices.length - 1], indices[0]];
      }
      wordBags[bagKey] = indices;
    };

    if (!wordBags[bagKey] || wordBags[bagKey].length === 0) {
      refillBag();
    }

    let chosenIdx = -1;
    const bag = wordBags[bagKey];

    if (forbiddenLetters && forbiddenLetters.size > 0) {
      // Search from top of bag for a non-colliding first letter
      for (let i = bag.length - 1; i >= 0; i--) {
        const cand = source[bag[i]];
        const full = cand.fullPy || cand.py.join("");
        if (!forbiddenLetters.has(full[0])) {
          chosenIdx = bag.splice(i, 1)[0];
          break;
        }
      }
      // If remaining items in current bag all collide, refill once and retry
      if (chosenIdx === -1 && bag.length < source.length) {
        refillBag();
        const freshBag = wordBags[bagKey];
        for (let i = freshBag.length - 1; i >= 0; i--) {
          const cand = source[freshBag[i]];
          const full = cand.fullPy || cand.py.join("");
          if (!forbiddenLetters.has(full[0])) {
            chosenIdx = freshBag.splice(i, 1)[0];
            break;
          }
        }
      }
    }

    if (chosenIdx === -1) {
      chosenIdx = wordBags[bagKey].pop();
    }

    const chosen = source[chosenIdx];
    lastPickedZh[bagKey] = chosen.zh;
    const pyArr = Array.isArray(chosen.py) ? [...chosen.py] : [chosen.fullPy];
    return {
      zh: chosen.zh,
      py: pyArr,
      fullPy: chosen.fullPy || pyArr.join(""),
      tip: chosen.tip || "自定义词条"
    };
  }

  function generateWordQueue(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push(pickRandomItem(state.pack));
    }
    return arr;
  }

  function renderTextQueue() {
    el.wordQueue.innerHTML = "";
    const curItem = state.queue[state.currentWordIdx];
    const isPolyActive = !!(curItem && curItem.isPolyphone);

    // Polyphone Context & 2-Choice Bar
    if (isPolyActive) {
      el.polyChoicesBar.classList.add("show");
      const polyChar = curItem.zh[curItem.polyIdx];
      el.polyContextLine.innerHTML = `📖 语境：<span style="color:var(--accent-cyan);">${curItem.tip.replace(curItem.zh, `<strong style="color:var(--accent-amber);text-decoration:underline;">${curItem.zh}</strong>`)}</span>`;
      el.polyOptionsRow.innerHTML = `<span style="font-size:12px;font-weight:800;color:var(--text-secondary);">「${polyChar}」读音二选一：</span>`;
      curItem.options.forEach((opt, oi) => {
        const pill = document.createElement("span");
        pill.className = "poly-opt-pill";
        if (curItem.revealed) {
          if (opt === curItem.py[curItem.polyIdx]) pill.classList.add("correct-reveal");
          else pill.classList.add("trap-reveal");
        }
        pill.textContent = opt;
        el.polyOptionsRow.appendChild(pill);
        if (oi === 0) {
          const vs = document.createElement("span");
          vs.style.cssText = "font-size:12px;font-weight:900;color:var(--text-secondary);";
          vs.textContent = "VS";
          el.polyOptionsRow.appendChild(vs);
        }
      });
    } else {
      el.polyChoicesBar.classList.remove("show");
    }

    const startIdx = Math.max(0, state.currentWordIdx - 1);
    const endIdx = Math.min(state.queue.length, startIdx + (isPolyActive ? 3 : 5));

    for (let idx = startIdx; idx < endIdx; idx++) {
      const item = state.queue[idx];
      const card = document.createElement("div");
      card.className = "word-card";
      if (idx < state.currentWordIdx) card.classList.add("done");
      if (idx === state.currentWordIdx) {
        card.classList.add("active");
        card.id = "activeWordCard";
      }

      const charRow = document.createElement("div");
      charRow.className = "char-row";
      let letterOffset = 0;
      const typedLen = idx === state.currentWordIdx ? state.typedInWord.length : (idx < state.currentWordIdx ? item.fullPy.length : 0);

      for (let c = 0; c < item.zh.length; c++) {
        const unit = document.createElement("div");
        const isPolyUnit = item.isPolyphone && c === item.polyIdx;
        unit.className = "hanzi-unit" + (isPolyUnit ? " poly-highlight" : "");
        const pyPart = item.py[c] || "";
        const unitEnd = letterOffset + pyPart.length;
        if (typedLen >= unitEnd) unit.classList.add("completed");

        if (isPolyUnit && idx === state.currentWordIdx) {
          const badge = document.createElement("span");
          badge.className = "poly-tag";
          badge.textContent = item.revealed ? (item.trapped ? "💥 踩雷" : "✨ 识破") : "⚠️ 陷阱";
          unit.appendChild(badge);
        }

        const hz = document.createElement("div");
        hz.className = "hanzi-char";
        hz.textContent = item.zh[c];

        const pyDiv = document.createElement("div");
        pyDiv.className = "pinyin-letters";
        const hidePolySyllable = isPolyUnit && !item.revealed && idx >= state.currentWordIdx;

        for (let l = 0; l < pyPart.length; l++) {
          const globalPos = letterOffset + l;
          const span = document.createElement("span");
          span.className = "py-char";
          if (hidePolySyllable && globalPos >= typedLen) {
            span.textContent = "?";
            span.style.color = "var(--accent-amber)";
          } else {
            span.textContent = pyPart[l];
          }
          if (globalPos < typedLen) span.classList.add("typed");
          else if (idx === state.currentWordIdx && globalPos === typedLen) span.classList.add("current");
          pyDiv.appendChild(span);
        }

        unit.appendChild(hz);
        unit.appendChild(pyDiv);
        charRow.appendChild(unit);
        letterOffset = unitEnd;
      }

      card.appendChild(charRow);
      el.wordQueue.appendChild(card);
    }

    if (curItem) {
      if (isPolyActive) {
        el.wordHintTag.textContent = curItem.revealed
          ? `💡 解析：${curItem.explainTip}`
          : `⚠️ 隐藏多音字读音：请直接根据上方语境盲拼正确拼音！`;
        const curPos = state.typedInWord.length;
        if (!curItem.revealed && curPos === curItem.divPos) {
          highlightTrapChoiceKeys(curItem.expectedDivChar, curItem.trapDivChar, curItem);
        } else {
          highlightNextKey(curItem.fullPy[curPos]);
        }
      } else {
        el.wordHintTag.textContent = `💡 ${curItem.tip}  |  完整拼音：${curItem.py.join(" ")}`;
        highlightNextKey(curItem.fullPy[state.typedInWord.length]);
      }
    }

    if (state.mode === "dojo" || state.mode === "textbook") {
      const denom = state.mode === "textbook" ? Math.max(1, state.queue.length) : state.dojoGoalWords;
      el.progressFill.style.width = Math.min(100, (state.completedWords / denom) * 100) + "%";
    }
  }


  function computePolyphoneDiv(py, polyIdx, trapPy) {
    const fullPy = py.join("");
    let sylStart = 0;
    for (let i = 0; i < polyIdx; i++) sylStart += py[i].length;
    const corrPy = py[polyIdx];
    const sylEnd = sylStart + corrPy.length;
    const minLen = Math.min(corrPy.length, trapPy.length);
    for (let d = 0; d < minLen; d++) {
      if (corrPy[d] !== trapPy[d]) {
        return { divPos: sylStart + d, expectedDivChar: corrPy[d], trapDivChar: trapPy[d] };
      }
    }
    if (corrPy.length > trapPy.length) {
      return { divPos: sylStart + trapPy.length, expectedDivChar: corrPy[trapPy.length], trapDivChar: fullPy[sylEnd] };
    }
    return { divPos: sylEnd, expectedDivChar: fullPy[sylEnd], trapDivChar: trapPy[corrPy.length] };
  }

  function buildTextbookQueue() {
    const unit = getSelectedTextbookUnit();
    if (!unit || !unit.items) return generateWordQueue(15);
    if (unit.isPolyphone) {
      state.polyDefused = 0;
      state.polyTrapped = 0;
      const list = unit.items.map(it => {
        const [zh, py, polyIdx, trapPy, ctxTip, explainTip] = it;
        const div = computePolyphoneDiv(py, polyIdx, trapPy);
        const options = Math.random() < 0.5 ? [py[polyIdx], trapPy] : [trapPy, py[polyIdx]];
        return {
          zh,
          py: [...py],
          fullPy: py.join(""),
          tip: ctxTip,
          explainTip,
          isPolyphone: true,
          polyIdx,
          trapPy,
          options,
          divPos: div.divPos,
          expectedDivChar: div.expectedDivChar,
          trapDivChar: div.trapDivChar,
          revealed: false,
          trapped: false
        };
      });
      return shuffleArray(list);
    }
    const list = unit.items.map(it => {
      if (Array.isArray(it)) {
        return { zh: it[0], py: [...it[1]], fullPy: it[1].join(""), tip: it[2] };
      }
      return { zh: it.zh, py: [...it.py], fullPy: it.py.join(""), tip: it.tip || "自建课本听写词" };
    });
    return shuffleArray(list);
  }


  /* =========================================================
     15. GAME LIFECYCLE & LOOP
     ========================================================= */
  let rafId = null;

  function startGame() {
    sfx.init();
    state.pack = el.packSelect.value;
    state.difficulty = el.diffSelect.value;
    state.running = true;
    state.paused = false;
    state.elapsedMs = 0;
    state.lastTick = performance.now();

    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctKeys = 0;
    state.wrongKeys = 0;
    state.completedChars = 0;
    state.completedWords = 0;
    state.keyErrors = {};
    resetWordBags();

    el.stageOverlay.classList.add("hidden");
    el.resultModal.classList.add("hidden");
    el.pauseBtn.disabled = false;
    el.pauseBtn.textContent = "⏸ 暂停";
    el.startBtn.textContent = "🔄 重新开始";
    resetHudValues();

    state.lastKeyTs = performance.now();
    state.keyStatDirty = 0;
    state.dailySaveAccum = 0;
    state.dailyUiAccum = 0;

    if (state.mode === "dojo") {
      if (Array.isArray(state.weakDrillWords) && state.weakDrillWords.length > 0) {
        state.queue = state.weakDrillWords.map(w => ({ ...w, py: [...w.py] }));
        state.dojoGoalWords = state.queue.length;
        state.weakDrillWords = null;
      } else {
        state.dojoGoalWords = 20;
        state.queue = generateWordQueue(state.dojoGoalWords);
      }
      state.currentWordIdx = 0;
      state.typedInWord = "";
      renderTextQueue();
    } else if (state.mode === "sprint") {
      state.queue = generateWordQueue(80);
      state.currentWordIdx = 0;
      state.typedInWord = "";
      renderTextQueue();
    } else if (state.mode === "defense") {
      initDefenseMode();
    } else if (state.mode === "boss") {
      initBossMode();
    } else if (state.mode === "kids") {
      initKidsMode();
    } else if (state.mode === "textbook") {
      state.queue = buildTextbookQueue();
      state.currentWordIdx = 0;
      state.typedInWord = "";
      renderTextQueue();
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function stopGameLoop() {
    state.running = false;
    state.paused = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function togglePause() {
    if (!state.running) return;
    state.paused = !state.paused;
    if (state.paused) {
      el.pauseBtn.textContent = "▶ 继续";
      el.overlayTitle.textContent = "⏸ 游戏已暂停";
      el.overlayDesc.textContent = "活动一下手指，放回基准键位 (F / J)，随时继续战斗！";
      el.overlayStartBtn.textContent = "▶ 继续游戏 (Enter)";
      el.stageOverlay.classList.remove("hidden");
    } else {
      el.pauseBtn.textContent = "⏸ 暂停";
      el.stageOverlay.classList.add("hidden");
      state.lastTick = performance.now();
      state.lastKeyTs = performance.now();
    }
  }

  function finishGame(reasonTitle = "🎯 挑战完成！", bossVictory = false) {
    stopGameLoop();
    el.kidsUltBtn.classList.remove("show");
    el.pauseBtn.disabled = true;

    const mins = Math.max(state.elapsedMs / 60000, 0.05);
    const wpm = Math.round(state.completedChars / mins);
    const totalKeys = state.correctKeys + state.wrongKeys;
    const acc = totalKeys > 0 ? Math.round((state.correctKeys / totalKeys) * 100) : 100;

    let grade = "C";
    let subtitle = "稳步练习，指法会越来越顺滑！";
    if (acc >= 93 && (wpm >= 48 || bossVictory || state.score >= 4000)) {
      grade = "S";
      subtitle = bossVictory ? "完美压制！你是真正的拼音战神！" : "炉火纯青！指尖如飞！";
    } else if (acc >= 86 && (wpm >= 32 || bossVictory || state.score >= 2200)) {
      grade = "A";
      subtitle = "手感火热，节奏与准确度都非常出色！";
    } else if (acc >= 78 && (wpm >= 18 || state.score >= 900)) {
      grade = "B";
      subtitle = "表现不错，继续强化薄弱键位可冲击 A 级！";
    }

    const xpGain = Math.max(30, Math.round((state.score / 22 + state.completedChars * 2 + (bossVictory ? 120 : 20)) * getSkillEffects().xpMult));
    profile.gamesPlayed++;
    profile.totalChars += state.completedChars;
    const dEnd = ensureDailyState();
    dEnd.gamesDone = (dEnd.gamesDone || 0) + 1;
    if (state.mode === "textbook") dEnd.tbDone = (dEnd.tbDone || 0) + 1;
    if (state.maxCombo > (dEnd.maxComboToday || 0)) dEnd.maxComboToday = state.maxCombo;
    checkDailyCheckinStamp();
    renderDailyHeaderBadge();
    if (wpm > profile.bestWpm) profile.bestWpm = wpm;
    if (state.maxCombo > profile.bestCombo) profile.bestCombo = state.maxCombo;
    addXp(xpGain);
    if (state.mode !== "kids") addCoins(Math.max(15, Math.round(state.completedChars * 1.2)));

    unlockAchievement("first_win");
    if (state.maxCombo >= 30) unlockAchievement("combo_30");
    if (state.maxCombo >= 80) unlockAchievement("combo_80");
    if (acc >= 98 && totalKeys >= 50) unlockAchievement("acc_98");
    if (wpm >= 50) unlockAchievement("wpm_50");
    if (profile.totalChars >= 500) unlockAchievement("total_500");

    document.getElementById("resTitle").textContent = reasonTitle;
    document.getElementById("resGrade").textContent = grade;
    document.getElementById("resSubtitle").textContent = subtitle;
    document.getElementById("resXpGain").textContent = `+${xpGain} EXP 经验值`;
    document.getElementById("resWpm").textContent = wpm;
    document.getElementById("resAcc").textContent = acc + "%";
    document.getElementById("resCombo").textContent = state.maxCombo;
    document.getElementById("resScore").textContent = state.score;

    // Show "Next Boss" or "Next Textbook Unit" button if applicable
    const allBosses = getAllBosses();
    const curBossIdx = allBosses.findIndex(b => b.id === state.selectedBossId);
    const hasNextBoss = state.mode === "boss" && bossVictory && curBossIdx >= 0 && curBossIdx < allBosses.length - 1;
    const allTb = getAllTextbookUnits();
    const curTbIdx = allTb.findIndex(u => u.id === state.selectedTbUnitId);
    const hasNextTb = state.mode === "textbook" && bossVictory && curTbIdx >= 0 && curTbIdx < allTb.length - 1;

    if (hasNextBoss) {
      el.resNextBossBtn.textContent = "👑 挑战下一关 Boss";
      el.resNextBossBtn.style.display = "inline-flex";
    } else if (hasNextTb) {
      el.resNextBossBtn.textContent = "📚 挑战下一单元生字";
      el.resNextBossBtn.style.display = "inline-flex";
    } else {
      el.resNextBossBtn.style.display = "none";
    }

    // Weak keys diagnostics
    const sortedErrors = Object.entries(state.keyErrors).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const chipsWrap = document.getElementById("weakKeyChips");
    const summaryEl = document.getElementById("weakKeysSummary");
    chipsWrap.innerHTML = "";
    if (sortedErrors.length === 0) {
      summaryEl.textContent = "完美无瑕！本局没有任何误按的薄弱键位。";
    } else {
      const topL = sortedErrors[0][0];
      const fm = FINGER_META[KEY_FINGER[topL]];
      summaryEl.textContent = `最常按错字母为「${topL.toUpperCase()}」(${fm ? fm.name : ""})，建议刻意放慢强化对应手指肌肉记忆。`;
      sortedErrors.forEach(([k, cnt]) => {
        const m = FINGER_META[KEY_FINGER[k]];
        const chip = document.createElement("span");
        chip.className = "weak-chip";
        chip.textContent = `${k.toUpperCase()} (${m ? m.name : ""}) ×${cnt}`;
        chipsWrap.appendChild(chip);
      });
    }

    el.resultModal.classList.remove("hidden");
    sfx.levelUp();
  }

  function gameLoop(now) {
    if (!state.running) return;
    const dt = Math.min(0.1, (now - state.lastTick) / 1000);
    state.lastTick = now;

    if (!state.paused) {
      state.elapsedMs += dt * 1000;
      tickDailyEyeCare(dt);
      if (state.paused) {
        rafId = requestAnimationFrame(gameLoop);
        return;
      }
      if (state.mode === "sprint" && state.elapsedMs >= state.sprintDurationSec * 1000) {
        updateHud();
        finishGame("⚡ 60秒极限竞速 · 时间到！");
        return;
      }
      if (state.mode === "defense" || state.mode === "boss") {
        updateBattle(dt);
        if (!state.running) return;
        renderBattle(dt);
      } else if (state.mode === "kids") {
        updateKids(dt);
        if (!state.running) return;
        renderKids(dt);
      }
      updateHud();
    }
    rafId = requestAnimationFrame(gameLoop);
  }

  /* =========================================================
     16. COMBO, SCORE & HUD
     ========================================================= */
  function getMultiplier() {
    if (state.combo >= 50) return 4;
    if (state.combo >= 30) return 3;
    if (state.combo >= 15) return 2;
    return 1;
  }

  function registerCorrectKey(letter) {
    state.correctKeys++;
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    recordKeyHeatmapHit(letter);
    const dToday = ensureDailyState();
    if (state.combo > dToday.maxComboToday) {
      dToday.maxComboToday = state.combo;
      if (state.combo === 20) renderDailyHeaderBadge();
    }
    const sk = getSkillEffects();
    const mult = getMultiplier();
    state.score += Math.round(10 * mult * sk.scoreMult);

    el.comboCount.textContent = state.combo;
    el.comboCount.classList.remove("pop");
    void el.comboCount.offsetWidth;
    el.comboCount.classList.add("pop");
    el.multTag.textContent = "x" + mult;

    const isFever = state.combo >= sk.feverThreshold;
    if (sk.goldParticles && (state.mode === "defense" || state.mode === "boss" || state.mode === "kids")) {
      spawnExplosion(el.battleCanvas.width / 2 + (Math.random() - 0.5) * 180, el.battleCanvas.height - 40, "#fbbf24", 3);
    }
    el.feverBadge.classList.toggle("show", isFever);
    document.body.classList.toggle("fever-mode", isFever);

    flashKeyVisual(letter, true);
    if (state.mode === "defense" || state.mode === "boss" || (state.mode === "kids" && state.kidsSubMode === "ultra")) sfx.playLaser();
    else if (state.mode === "kids" && state.kidsSubMode === "mining") sfx.playMineHit();
    else if (state.mode === "kids" && state.kidsSubMode === "pvz") sfx.playPeaPop();
    else sfx.playKey(state.combo);
  }

  function registerWrongKey(pressedLetter, expectedLetter, wordObj = null) {
    if (wordObj) recordWordMistake(wordObj);
    if (state.mode === "boss" && state.boss && state.lockedTarget && state.lockedTarget.type === "boss") {
      state.boss.wordHadError = true;
    }
    state.wrongKeys++;
    state.combo = 0;
    el.comboCount.textContent = "0";
    el.multTag.textContent = "x1";
    el.feverBadge.classList.remove("show");
    document.body.classList.remove("fever-mode");

    if (expectedLetter) {
      const k = expectedLetter.toLowerCase();
      state.keyErrors[k] = (state.keyErrors[k] || 0) + 1;
      recordKeyHeatmapMiss(k);
    }

    flashKeyVisual(pressedLetter, false);
    sfx.playError();

    const activeCard = document.getElementById("activeWordCard");
    if (activeCard) {
      activeCard.classList.remove("error-flash");
      void activeCard.offsetWidth;
      activeCard.classList.add("error-flash");
    }
  }

  function updateHud() {
    const mins = Math.max(state.elapsedMs / 60000, 0.016);
    const wpm = Math.round(state.completedChars / mins);
    const kpm = Math.round(state.correctKeys / mins);
    const total = state.correctKeys + state.wrongKeys;
    const acc = total > 0 ? Math.round((state.correctKeys / total) * 100) : 100;

    el.hudWpm.textContent = wpm;
    el.hudKpm.textContent = kpm;
    el.hudAcc.textContent = acc + "%";
    el.hudScore.textContent = state.score;

    let displaySec = Math.floor(state.elapsedMs / 1000);
    if (state.mode === "sprint") {
      displaySec = Math.max(0, state.sprintDurationSec - displaySec);
      el.progressFill.style.width = Math.min(100, (state.elapsedMs / (state.sprintDurationSec * 1000)) * 100) + "%";
    }
    el.hudTimer.textContent = `${String(Math.floor(displaySec / 60)).padStart(2, "0")}:${String(displaySec % 60).padStart(2, "0")}`;
  }


  function handleTextInput(ch) {
    const cur = state.queue[state.currentWordIdx];
    if (!cur) return;
    const pos = state.typedInWord.length;
    const expected = cur.fullPy[pos];

    // Check Polyphone Trap divergence point!
    if (cur.isPolyphone && !cur.revealed && pos === cur.divPos) {
      if (ch === cur.trapDivChar && ch !== expected) {
        cur.revealed = true;
        cur.trapped = true;
        state.polyTrapped = (state.polyTrapped || 0) + 1;
        showBossBanner(`💥 踩中陷阱！${cur.explainTip}`);
        registerWrongKey(ch, expected, cur);
        renderTextQueue();
        return;
      }
      if (ch === expected) {
        cur.revealed = true;
      }
    }

    if (ch === expected) {
      state.typedInWord += ch;
      registerCorrectKey(ch);
      if (state.typedInWord.length >= cur.fullPy.length) {
        state.completedWords++;
        state.completedChars += cur.zh.length;
        state.score += Math.round(cur.zh.length * 25 * getMultiplier() * getSkillEffects().scoreMult);
        if (cur.isPolyphone && !cur.trapped) {
          state.polyDefused = (state.polyDefused || 0) + 1;
          addCoins(18);
          showBossBanner(`✨ 识破多音字陷阱！「${cur.zh}」+18金币`);
        }
        sfx.playWordClear();
        state.currentWordIdx++;
        state.typedInWord = "";
        if (state.mode === "dojo" && state.currentWordIdx >= state.queue.length) {
          renderTextQueue(); updateHud();
          finishGame("🥋 指法道场 · 课程通关！");
          return;
        }
        if (state.mode === "textbook" && state.currentWordIdx >= state.queue.length) {
          renderTextQueue(); updateHud();
          const unit = getSelectedTextbookUnit();
          const totalK = state.correctKeys + state.wrongKeys;
          const accNow = totalK > 0 ? Math.round((state.correctKeys / totalK) * 100) : 100;
          let stars = accNow >= 95 ? 3 : (accNow >= 85 ? 2 : 1);
          if (unit.isPolyphone) {
            stars = (state.polyTrapped || 0) === 0 ? 3 : ((state.polyTrapped || 0) <= 2 ? 2 : 1);
            if (stars === 3) unlockAchievement("poly_master");
          }
          if (!profile.textbookStars) profile.textbookStars = {};
          if (stars > (profile.textbookStars[unit.id] || 0)) {
            profile.textbookStars[unit.id] = stars;
            saveProfile();
          }
          if (Object.keys(profile.textbookStars).length >= 3) unlockAchievement("tb_scholar");
          addCoins(45 + stars * 15);
          renderTextbookStrip();
          const titleStr = unit.isPolyphone
            ? `🔀 多音字陷阱通关：识破 ${state.polyDefused}/${state.queue.length} 题（${"★".repeat(stars)}）`
            : `📚 课本生字通关：${unit.gradeName}·${unit.title}（${"★".repeat(stars)}）`;
          finishGame(titleStr, true);
          return;
        }
        if (state.mode === "sprint" && state.queue.length - state.currentWordIdx < 12) {
          state.queue.push(...generateWordQueue(30));
        }
      }
      renderTextQueue();
    } else {
      registerWrongKey(ch, expected, cur);
    }
  }
