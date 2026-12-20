  /* =========================================================
     21. 26-KEY FINGER HEATMAP & SMART DIAGNOSIS ENGINE (v7)
     ========================================================= */
  const HEATMAP_ROWS = [
    ["q","w","e","r","t","y","u","i","o","p"],
    ["a","s","d","f","g","h","j","k","l"],
    ["z","x","c","v","b","n","m"]
  ];

  function ensureKeyStat(k) {
    if (!profile.keyStats) profile.keyStats = {};
    if (!profile.keyStats[k]) profile.keyStats[k] = { hits: 0, misses: 0, totalMs: 0, timedHits: 0 };
    return profile.keyStats[k];
  }

  function recordKeyHeatmapHit(letter) {
    const k = (letter || "").toLowerCase();
    if (!/^[a-z]$/.test(k)) return;
    const ks = ensureKeyStat(k);
    ks.hits++;
    const now = performance.now();
    if (state.lastKeyTs > 0) {
      const dtMs = now - state.lastKeyTs;
      if (dtMs >= 45 && dtMs <= 3200) {
        ks.totalMs += Math.round(dtMs);
        ks.timedHits++;
      }
    }
    state.lastKeyTs = now;
    state.keyStatDirty++;
    if (state.keyStatDirty >= 10) {
      state.keyStatDirty = 0;
      saveProfile();
    }
  }

  function recordKeyHeatmapMiss(expectedLetter) {
    const k = (expectedLetter || "").toLowerCase();
    if (!/^[a-z]$/.test(k)) return;
    const ks = ensureKeyStat(k);
    ks.misses++;
    state.lastKeyTs = performance.now();
    state.keyStatDirty++;
    if (state.keyStatDirty >= 5) {
      state.keyStatDirty = 0;
      saveProfile();
    }
  }

  function getKeyMetrics(k) {
    const ks = (profile.keyStats && profile.keyStats[k]) || { hits: 0, misses: 0, totalMs: 0, timedHits: 0 };
    const total = ks.hits + ks.misses;
    const acc = total > 0 ? Math.round((ks.hits / total) * 100) : null;
    const avgMs = ks.timedHits > 0 ? Math.round(ks.totalMs / ks.timedHits) : null;
    return { ...ks, total, acc, avgMs };
  }

  function getHeatmapLevelClass(m, mode) {
    if (m.total === 0) return "hm-lvl-none";
    if (mode === "speed") {
      if (m.avgMs === null) return "hm-lvl-none";
      if (m.avgMs <= 520) return "hm-lvl-great";
      if (m.avgMs <= 760) return "hm-lvl-good";
      if (m.avgMs <= 1080) return "hm-lvl-warn";
      return "hm-lvl-weak";
    }
    if (m.acc >= 95) return "hm-lvl-great";
    if (m.acc >= 88) return "hm-lvl-good";
    if (m.acc >= 78) return "hm-lvl-warn";
    return "hm-lvl-weak";
  }

  function getWeakestKeysRanked() {
    const all = [];
    for (let c = 97; c <= 122; c++) {
      const k = String.fromCharCode(c);
      const m = getKeyMetrics(k);
      if (m.total >= 2) {
        // Composite weakness score: higher = weaker
        const errRate = (100 - m.acc);
        const speedPenalty = m.avgMs ? Math.max(0, (m.avgMs - 500) / 35) : 0;
        const weakness = errRate * 2.2 + m.misses * 3.5 + speedPenalty;
        all.push({ k, ...m, weakness });
      }
    }
    return all.sort((a, b) => b.weakness - a.weakness);
  }

  function renderHeatmapPanel() {
    const kbWrap = document.getElementById("heatmapKb");
    if (!kbWrap) return;
    kbWrap.innerHTML = "";
    const mode = state.heatmapMode || "acc";

    document.querySelectorAll(".hm-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.hmode === mode));
    const legend = document.getElementById("hmLegend");
    if (legend) {
      legend.innerHTML = mode === "speed"
        ? `<span><i class="hm-dot" style="background:#10b981;"></i>极速 ≤520ms</span>
           <span><i class="hm-dot" style="background:#06b6d4;"></i>流畅 ≤760ms</span>
           <span><i class="hm-dot" style="background:#f59e0b;"></i>偏慢 ≤1.0s</span>
           <span><i class="hm-dot" style="background:#ef4444;"></i>卡壳 >1.0s</span>`
        : `<span><i class="hm-dot" style="background:#10b981;"></i>熟练 ≥95%</span>
           <span><i class="hm-dot" style="background:#06b6d4;"></i>良好 88-94%</span>
           <span><i class="hm-dot" style="background:#f59e0b;"></i>易错 78-87%</span>
           <span><i class="hm-dot" style="background:#ef4444;"></i>薄弱 <78%</span>`;
    }

    HEATMAP_ROWS.forEach((row, rIdx) => {
      const rDiv = document.createElement("div");
      rDiv.className = "hm-row";
      rDiv.style.paddingLeft = (rIdx * 14) + "px";
      row.forEach(k => {
        const m = getKeyMetrics(k);
        const btn = document.createElement("div");
        const lvlCls = getHeatmapLevelClass(m, mode);
        btn.className = `hm-key ${lvlCls}` + (state.heatmapSelectedKey === k ? " selected" : "");
        const valText = m.total === 0
          ? "--"
          : (mode === "speed" ? (m.avgMs ? `${m.avgMs}ms` : "--") : `${m.acc}%`);
        btn.innerHTML = `<span class="hm-key-letter">${k.toUpperCase()}</span><span class="hm-key-val">${valText}</span>`;
        btn.addEventListener("click", () => {
          state.heatmapSelectedKey = k;
          renderHeatmapPanel();
          renderHeatmapKeyDetail(k);
        });
        rDiv.appendChild(btn);
      });
      kbWrap.appendChild(rDiv);
    });

    if (state.heatmapSelectedKey) {
      renderHeatmapKeyDetail(state.heatmapSelectedKey);
    }

    // Aggregate 8-finger accuracy bars
    const fingerAgg = {};
    ["lp","lr","lm","li","ri","rm","rr","rp"].forEach(fc => {
      fingerAgg[fc] = { hits: 0, misses: 0, keys: [] };
    });
    for (let c = 97; c <= 122; c++) {
      const k = String.fromCharCode(c);
      const fc = KEY_FINGER[k];
      if (fingerAgg[fc]) {
        const m = getKeyMetrics(k);
        fingerAgg[fc].hits += m.hits;
        fingerAgg[fc].misses += m.misses;
        fingerAgg[fc].keys.push(k.toUpperCase());
      }
    }

    const fGrid = document.getElementById("fingerBarsGrid");
    fGrid.innerHTML = "";
    let weakestFinger = null;
    ["lp","lr","lm","li","ri","rm","rr","rp"].forEach(fc => {
      const ag = fingerAgg[fc];
      const tot = ag.hits + ag.misses;
      const acc = tot > 0 ? Math.round((ag.hits / tot) * 100) : null;
      const meta = FINGER_META[fc];
      if (tot >= 3 && (!weakestFinger || acc < weakestFinger.acc || (acc === weakestFinger.acc && ag.misses > weakestFinger.misses))) {
        weakestFinger = { fc, name: meta.name, acc, misses: ag.misses, keys: ag.keys };
      }
      const box = document.createElement("div");
      box.className = "finger-mini-stat";
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:800;color:${meta.color};">${meta.name}</span>
          <span style="font-family:'JetBrains Mono',monospace;font-weight:800;">${acc !== null ? acc + "%" : "--"}</span>
        </div>
        <div class="finger-mini-track">
          <div class="finger-mini-fill" style="width:${acc !== null ? acc : 0}%;background:${acc !== null && acc < 85 ? "#ef4444" : meta.color};"></div>
        </div>
      `;
      fGrid.appendChild(box);
    });

    // Plain-language parent/kid diagnostic advice
    const ranked = getWeakestKeysRanked();
    const adviceEl = document.getElementById("hmAdviceText");
    if (ranked.length === 0) {
      adviceEl.innerHTML = "还没有积累足够的击键数据哦！快去任意模式打满 1 局，系统就会自动点亮你的 26 键指法热力图并生成专属提升建议！";
    } else {
      const weakTop = ranked.filter(x => x.acc < 95 || (x.avgMs && x.avgMs > 780)).slice(0, 3);
      if (weakTop.length === 0) {
        adviceEl.innerHTML = `🌟 太厉害了！已统计的 ${ranked.length} 个字母键全部达到熟练标准（正确率 ≥95% 且反应敏捷），可以挑战「60秒竞速」或「多音字陷阱」冲刺更高段位！`;
      } else {
        const keyNames = weakTop.map(x => `<strong style="color:var(--accent-red);">${x.k.toUpperCase()}</strong>(${x.acc}%${x.avgMs ? "/" + x.avgMs + "ms" : ""})`).join("、");
        const fingerTip = weakestFinger && weakestFinger.acc < 95
          ? `其中 <strong style="color:var(--accent-amber);">${weakestFinger.name}</strong>（负责 ${weakestFinger.keys.join("/")}）目前正确率为 ${weakestFinger.acc}%，`
          : "";
        adviceEl.innerHTML = `${fingerTip}最需要加强的键位是 ${keyNames}。建议先放慢 10% 手速看清对应彩色指法，或点击右侧「一键特训薄弱键」定向攻克！`;
      }
    }
  }

  function renderHeatmapKeyDetail(k) {
    const bar = document.getElementById("hmDetailBar");
    if (!bar) return;
    const m = getKeyMetrics(k);
    const meta = FINGER_META[KEY_FINGER[k]];
    bar.innerHTML = `
      <div>
        <strong style="font-size:15px;color:${meta.color};font-family:'JetBrains Mono',monospace;">[ ${k.toUpperCase()} ]</strong>
        &nbsp;归属手指：<strong style="color:${meta.color};">${meta.name}</strong>
        ${k === "v" ? '<span style="color:var(--accent-amber);font-weight:800;">（兼任拼音 ü）</span>' : ""}
      </div>
      <div style="font-family:'JetBrains Mono',monospace;font-weight:700;">
        正确 <span style="color:var(--accent-green);">${m.hits}</span> ·
        误按 <span style="color:var(--accent-red);">${m.misses}</span> ·
        正确率 <span style="color:var(--accent-cyan);">${m.acc !== null ? m.acc + "%" : "--"}</span> ·
        均速 <span style="color:var(--accent-amber);">${m.avgMs !== null ? m.avgMs + "ms" : "--"}</span>
      </div>
    `;
  }

  function launchWeakKeyDrill() {
    const ranked = getWeakestKeysRanked();
    const targetLetters = ranked.length > 0
      ? ranked.slice(0, 4).map(x => x.k)
      : ["z", "c", "s", "v"]; // Default common hard letters if fresh save

    const targetSet = new Set(targetLetters);
    const pool = [];
    const seen = new Set();
    ["kids", "daily", "initials", "finals", "home"].forEach(pk => {
      if (!WORD_BANKS[pk]) return;
      WORD_BANKS[pk].items.forEach(it => {
        if (seen.has(it.zh)) return;
        seen.add(it.zh);
        const full = it.py.join("");
        let hits = 0;
        for (const ch of full) if (targetSet.has(ch)) hits++;
        if (hits > 0) {
          pool.push({ zh: it.zh, py: [...it.py], fullPy: full, tip: `🎯 薄弱键特训 (${targetLetters.map(x => x.toUpperCase()).join("/")}) · ${it.tip}`, hits });
        }
      });
    });

    pool.sort((a, b) => b.hits - a.hits + (Math.random() - 0.5) * 1.8);
    const chosen = shuffleArray(pool.slice(0, 28)).slice(0, 15);
    if (chosen.length === 0) return;

    state.weakDrillWords = chosen;
    el.profileModal.classList.add("hidden");
    switchMode("dojo");
    startGame();
    showBossBanner(`🎯 专属薄弱键特训：[${targetLetters.map(x => x.toUpperCase()).join(" / ")}]`);
  }

  function switchProfileTab(tabName) {
    document.getElementById("ptabHeatmapBtn").classList.toggle("active", tabName === "heatmap");
    document.getElementById("ptabOverviewBtn").classList.toggle("active", tabName === "overview");
    document.getElementById("profTabHeatmap").style.display = tabName === "heatmap" ? "flex" : "none";
    document.getElementById("profTabOverview").style.display = tabName === "overview" ? "flex" : "none";
    if (tabName === "heatmap") renderHeatmapPanel();
  }

  /* =========================================================
     22. DAILY 15-MIN CHECK-IN & 20-SEC EYE-CARE GUARD (v7)
     ========================================================= */
  const DAILY_GOAL_SEC = 15 * 60; // 15 minutes = 900 seconds

  function formatMMSS(secTotal) {
    const s = Math.max(0, Math.floor(secTotal));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function getCheckinStreak() {
    const set = new Set(profile.checkinDates || []);
    let streak = 0;
    let offset = set.has(getTodayDateStr(0)) ? 0 : -1;
    while (set.has(getTodayDateStr(offset))) {
      streak++;
      offset--;
    }
    return streak;
  }

  function checkDailyCheckinStamp() {
    const d = ensureDailyState();
    const today = getTodayDateStr();
    if (d.activeSec >= DAILY_GOAL_SEC && !d.checkedIn) {
      d.checkedIn = true;
      if (!profile.checkinDates.includes(today)) {
        profile.checkinDates.push(today);
      }
      saveProfile();
      if (profile.checkinDates.length >= 3) unlockAchievement("streak_3");
      showBossBanner("🎉 今日 15 分钟打卡达成！快领盲盒大奖！");
    }
  }

  function getDailyTaskList() {
    const d = ensureDailyState();
    const t1Done = d.activeSec >= DAILY_GOAL_SEC;
    const studyProg = Math.min(2, (d.tbDone >= 1 ? 2 : d.gamesDone));
    const t2Done = d.tbDone >= 1 || d.gamesDone >= 2;
    const t3Done = (d.maxComboToday || 0) >= 20;
    const all3Done = t1Done && t2Done && t3Done;

    return [
      {
        id: "time15",
        icon: "⏱️",
        title: "今日专心练习满 15 分钟",
        sub: `当前已练 ${formatMMSS(d.activeSec)} / 15:00（自动点亮今日打卡印章）`,
        pct: Math.min(100, (d.activeSec / DAILY_GOAL_SEC) * 100),
        done: t1Done,
        reward: 50
      },
      {
        id: "study1",
        icon: "📚",
        title: "完成 1 局课本生字/多音字（或任意 2 局挑战）",
        sub: d.tbDone >= 1 ? "已完成课本/多音字闯关！" : `今日已完成 ${d.gamesDone} / 2 局`,
        pct: Math.min(100, (studyProg / 2) * 100),
        done: t2Done,
        reward: 40
      },
      {
        id: "combo20",
        icon: "🔥",
        title: "今日单局达成 1 次 20 连击",
        sub: `今日最高连击 ${Math.min(20, d.maxComboToday || 0)} / 20`,
        pct: Math.min(100, ((d.maxComboToday || 0) / 20) * 100),
        done: t3Done,
        reward: 30
      },
      {
        id: "all3",
        icon: "🎁",
        title: "每日三连全勤大奖（送 1 个免费盲盒金币！）",
        sub: all3Done ? "今日全部目标达成！快领取 100 金币拆盲盒吧！" : "完成上方 3 项小任务即可解锁",
        pct: ((t1Done ? 1 : 0) + (t2Done ? 1 : 0) + (t3Done ? 1 : 0)) / 3 * 100,
        done: all3Done,
        reward: 100
      }
    ];
  }

  function renderDailyHeaderBadge() {
    const d = ensureDailyState();
    const mins = Math.floor(d.activeSec / 60);
    const tasks = getDailyTaskList();
    const hasClaimable = tasks.some(t => t.done && !(d.claimedTasks || []).includes(t.id));
    if (el.hdrDailyTime) {
      el.hdrDailyTime.textContent = d.activeSec >= DAILY_GOAL_SEC ? `已打卡 ${mins}分` : `${mins}/15分`;
    }
    if (el.dailyQuickBtn) {
      el.dailyQuickBtn.classList.toggle("done-today", d.activeSec >= DAILY_GOAL_SEC);
      el.dailyQuickBtn.classList.toggle("has-reward", hasClaimable);
    }
  }

  function tickDailyEyeCare(dt) {
    const d = ensureDailyState();
    d.activeSec += dt;
    state.dailySaveAccum += dt;
    state.dailyUiAccum += dt;

    if (state.dailyUiAccum >= 1.0) {
      state.dailyUiAccum = 0;
      checkDailyCheckinStamp();
      renderDailyHeaderBadge();
    }
    if (state.dailySaveAccum >= 12.0) {
      state.dailySaveAccum = 0;
      saveProfile();
    }

    // Check Eye-Care auto-pause reminder interval
    const intervalMin = typeof profile.eyeCareIntervalMin === "number" ? profile.eyeCareIntervalMin : 15;
    if (intervalMin > 0) {
      const intervalSec = intervalMin * 60;
      if (d.activeSec - (d.lastRestAtSec || 0) >= intervalSec) {
        d.lastRestAtSec = Math.floor(d.activeSec);
        saveProfile();
        openEyeCareModal(true, intervalMin);
      }
    }
  }

  function openDailyModal() {
    const d = ensureDailyState();
    const today = getTodayDateStr();
    const pct = Math.min(100, (d.activeSec / DAILY_GOAL_SEC) * 100);
    const streak = getCheckinStreak();

    document.getElementById("dailyDateLabel").textContent = `${today} · 每日科学护眼练字计划`;
    document.getElementById("dailyProgressHeadline").textContent = d.activeSec >= DAILY_GOAL_SEC
      ? `✅ 今日已打卡！（累计练习 ${formatMMSS(d.activeSec)}）`
      : `今日已专心练习 ${formatMMSS(d.activeSec)} / 15:00`;
    document.getElementById("dailyMainFill").style.width = pct + "%";
    document.getElementById("dailyStreakLine").textContent = `🔥 已连续打卡 ${streak} 天 · 累计打卡 ${profile.checkinDates.length} 天 · 今日护眼远眺 ${d.eyeRestsDone || 0} 次`;
    document.getElementById("dailyMainBadge").textContent = d.activeSec >= DAILY_GOAL_SEC ? "🏅" : (pct >= 50 ? "🌿" : "🌱");
    document.getElementById("dailyBadgeSub").textContent = d.activeSec >= DAILY_GOAL_SEC ? "今日已达标" : `还差 ${Math.max(1, Math.ceil((DAILY_GOAL_SEC - d.activeSec) / 60))} 分钟`;

    // 7-Day Calendar Strip
    const weekStrip = document.getElementById("dailyWeekStrip");
    weekStrip.innerHTML = "";
    const wkNames = ["日", "一", "二", "三", "四", "五", "六"];
    const stampSet = new Set(profile.checkinDates || []);
    for (let off = -6; off <= 0; off++) {
      const dtObj = new Date();
      dtObj.setDate(dtObj.getDate() + off);
      const ds = getTodayDateStr(off);
      const isToday = off === 0;
      const stamped = stampSet.has(ds);
      const cell = document.createElement("div");
      cell.className = "day-cell" + (isToday ? " today" : "") + (stamped ? " stamped" : "");
      cell.innerHTML = `
        <span class="day-lbl">${isToday ? "今天" : "周" + wkNames[dtObj.getDay()]}</span>
        <span class="day-stamp">${stamped ? "✅" : (isToday ? "⏳" : "⚪")}</span>
        <span class="day-date-num">${dtObj.getMonth() + 1}/${dtObj.getDate()}</span>
      `;
      weekStrip.appendChild(cell);
    }

    // 3 Tasks + All-Clear Bonus
    const listWrap = document.getElementById("dailyTasksList");
    listWrap.innerHTML = "";
    const tasks = getDailyTaskList();
    tasks.forEach(t => {
      const claimed = (d.claimedTasks || []).includes(t.id);
      const row = document.createElement("div");
      row.className = "daily-task-card" + (claimed ? " claimed" : (t.done ? " ready" : ""));
      let actionHtml = "";
      if (claimed) {
        actionHtml = `<span style="font-size:12px;font-weight:800;color:var(--accent-green);white-space:nowrap;">✓ 已领取</span>`;
      } else if (t.done) {
        actionHtml = `<button class="btn btn-gold" data-claim="${t.id}" style="padding:6px 13px;font-size:12px;white-space:nowrap;">领 +${t.reward}🪙</button>`;
      } else {
        actionHtml = `<span style="font-size:12px;font-weight:800;color:var(--accent-amber);white-space:nowrap;">+${t.reward} 🪙</span>`;
      }
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:11px;flex:1;min-width:0;">
          <div style="font-size:26px;">${t.icon}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:800;">${t.title}</div>
            <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">${t.sub}</div>
            <div class="task-prog-track"><div class="task-prog-fill" style="width:${t.pct}%;"></div></div>
          </div>
        </div>
        <div>${actionHtml}</div>
      `;
      const claimBtn = row.querySelector("[data-claim]");
      if (claimBtn) {
        claimBtn.addEventListener("click", () => {
          if (!Array.isArray(d.claimedTasks)) d.claimedTasks = [];
          if (!d.claimedTasks.includes(t.id)) {
            d.claimedTasks.push(t.id);
            const earned = addCoins(t.reward);
            saveProfile();
            sfx.playGachaReveal(t.id === "all3");
            renderDailyHeaderBadge();
            openDailyModal();
            showBossBanner(`🎁 领取每日任务奖励 +${earned} 金币！`);
          }
        });
      }
      listWrap.appendChild(row);
    });

    const sel = document.getElementById("eyeCareIntervalSel");
    if (sel) sel.value = String(profile.eyeCareIntervalMin ?? 15);
    el.dailyModal.classList.remove("hidden");
  }

  let eyeRestTimer = null;
  let eyeRestLeft = 20;
  let eyeRestPausedGame = false;

  function openEyeCareModal(autoTriggered = false, minsReached = 15) {
    eyeRestPausedGame = false;
    if (state.running && !state.paused) {
      state.paused = true;
      eyeRestPausedGame = true;
      el.pauseBtn.textContent = "▶ 继续";
    }
    el.dailyModal.classList.add("hidden");

    document.getElementById("eyeCareTitle").textContent = autoTriggered
      ? `🌿 已专心练习满 ${minsReached} 分钟，护眼休息时间到！`
      : "👀 20 秒远眺护眼放松";
    document.getElementById("eyeCareDesc").innerHTML = autoTriggered
      ? `你已经专心练习满 <strong>${minsReached} 分钟</strong> 啦！游戏已贴心为你自动暂停。<br>现在请把视线移开屏幕，<strong>眺望窗外远景或绿色植物 20 秒</strong>，轻轻眨眼保护明亮大眼睛～`
      : `遵循眼科 <strong>20-20-20 护眼法则</strong>：现在请把视线移开屏幕，<strong>眺望 6 米外远景或绿植 20 秒</strong>，轻轻眨眼放松睫状肌！`;

    eyeRestLeft = 20;
    document.getElementById("eyeCareCountdown").textContent = "20";
    document.getElementById("eyeCareBarFill").style.width = "0%";
    document.getElementById("eyeCareRewardMsg").textContent = "完成 20 秒远眺护眼，立即领取 +25 护眼小卫士金币！";
    document.getElementById("eyeCareDoneBtn").style.display = "none";
    document.getElementById("eyeCareSkipBtn").style.display = "inline-flex";

    el.eyeCareModal.classList.remove("hidden");
    sfx.playWordClear();

    clearInterval(eyeRestTimer);
    eyeRestTimer = setInterval(() => {
      eyeRestLeft--;
      const elapsed = 20 - Math.max(0, eyeRestLeft);
      document.getElementById("eyeCareCountdown").textContent = Math.max(0, eyeRestLeft);
      document.getElementById("eyeCareBarFill").style.width = (elapsed / 20 * 100) + "%";
      if (eyeRestLeft <= 0) {
        clearInterval(eyeRestTimer);
        eyeRestTimer = null;
        const d = ensureDailyState();
        d.eyeRestsDone = (d.eyeRestsDone || 0) + 1;
        const earned = addCoins(25);
        saveProfile();
        unlockAchievement("eye_guardian");
        renderDailyHeaderBadge();
        sfx.levelUp();
        document.getElementById("eyeCareRewardMsg").textContent = `✨ 太棒啦！眼睛充能完毕，奖励 +${earned} 护眼金币！`;
        document.getElementById("eyeCareDoneBtn").style.display = "inline-flex";
        document.getElementById("eyeCareSkipBtn").style.display = "none";
      }
    }, 1000);
  }

  function closeEyeCareModal() {
    clearInterval(eyeRestTimer);
    eyeRestTimer = null;
    el.eyeCareModal.classList.add("hidden");
    if (eyeRestPausedGame && state.running && state.paused) {
      state.paused = false;
      state.lastTick = performance.now();
      state.lastKeyTs = performance.now();
      el.pauseBtn.textContent = "⏸ 暂停";
      eyeRestPausedGame = false;
    }
  }

  // Wire v7 UI Events
  document.getElementById("ptabHeatmapBtn").addEventListener("click", () => switchProfileTab("heatmap"));
  document.getElementById("ptabOverviewBtn").addEventListener("click", () => switchProfileTab("overview"));
  document.querySelectorAll(".hm-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.heatmapMode = btn.dataset.hmode;
      renderHeatmapPanel();
    });
  });
  document.getElementById("heatQuickBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    openProfileModal("heatmap");
  });
  document.getElementById("resOpenHeatmapBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    el.resultModal.classList.add("hidden");
    openProfileModal("heatmap");
  });
  document.getElementById("clearHeatmapBtn").addEventListener("click", () => {
    openConfirmModal({
      title: "🔥 重置 26 键热力图",
      message: "确定清空 26 键指法热力图的正确率与反应速度历史数据吗？（不影响等级与金币）",
      confirmText: "确认重置",
      danger: true,
      onConfirm: () => {
        profile.keyStats = {};
        state.heatmapSelectedKey = null;
        saveProfile();
        renderHeatmapPanel();
        document.getElementById("hmDetailBar").innerHTML = `<span style="color:var(--text-secondary);">已重置热力图数据，开始新一轮练习即可重新记录！</span>`;
        showToast("已重置 26 键热力图数据", "info");
      }
    });
  });
  document.getElementById("trainWeakKeysBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    launchWeakKeyDrill();
  });

  el.dailyQuickBtn.addEventListener("click", e => { e.currentTarget.blur(); openDailyModal(); });
  document.getElementById("closeDailyBtn").addEventListener("click", () => el.dailyModal.classList.add("hidden"));
  document.getElementById("closeDailyOkBtn").addEventListener("click", () => el.dailyModal.classList.add("hidden"));
  document.getElementById("eyeCareIntervalSel").addEventListener("change", e => {
    profile.eyeCareIntervalMin = parseInt(e.target.value, 10);
    saveProfile();
  });
  document.getElementById("startEyeRestNowBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    openEyeCareModal(false, profile.eyeCareIntervalMin || 15);
  });
  document.getElementById("eyeCareDoneBtn").addEventListener("click", closeEyeCareModal);
  document.getElementById("eyeCareSkipBtn").addEventListener("click", closeEyeCareModal);
