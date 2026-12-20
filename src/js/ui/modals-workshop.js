  function toggleEquipCard(cardId) {
    if (!profile.gachaCards || !profile.gachaCards.includes(cardId)) return;
    if (!Array.isArray(profile.equippedCards)) profile.equippedCards = [];
    const idx = profile.equippedCards.indexOf(cardId);
    if (idx >= 0) {
      profile.equippedCards.splice(idx, 1);
    } else {
      if (profile.equippedCards.length >= 2) {
        profile.equippedCards.shift(); // Replace oldest slot smoothly
      }
      profile.equippedCards.push(cardId);
      unlockAchievement("card_equip");
    }
    saveProfile();
    sfx.playWordClear();
    renderGachaAlbum();
    renderHeaderBadges();
    if (!state.running && state.mode === "kids") updateKidsOverlayPreview();
  }

  function renderEquipSlots() {
    const bar = document.getElementById("equipSlotsBar");
    if (!bar) return;
    const eq = profile.equippedCards || [];
    bar.innerHTML = "";
    for (let i = 0; i < 2; i++) {
      const cid = eq[i];
      const card = cid ? GACHA_CATALOG.find(c => c.id === cid) : null;
      const slot = document.createElement("div");
      slot.className = "equip-slot" + (card ? " filled" : "");
      if (card) {
        slot.title = "点击卸下该技能卡";
        slot.innerHTML = `
          <div style="font-size:28px;">${card.emoji}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;font-weight:800;display:flex;align-items:center;gap:5px;">
              <span>${card.name}</span>
              <span class="rarity-badge rar-${card.rar}" style="font-size:9px;padding:1px 6px;">${card.rar}</span>
            </div>
            <div style="font-size:11px;color:var(--accent-cyan);font-weight:700;margin-top:2px;">⚡ ${card.skillTitle}</div>
          </div>
          <span style="font-size:11px;color:var(--text-secondary);">卸下✕</span>
        `;
        slot.addEventListener("click", () => toggleEquipCard(card.id));
      } else {
        slot.innerHTML = `
          <div style="font-size:22px;opacity:0.45;">➕</div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">技能槽 ${i + 1}（空闲）</div>
            <div style="font-size:11px;color:var(--text-secondary);opacity:0.8;">点击下方已拥有卡片即可装备</div>
          </div>
        `;
      }
      bar.appendChild(slot);
    }
  }

  function syncToolboxAlertBadge() {
    if (!el.toolboxAlertBadge || !el.toolboxToggleBtn) return;
    const mCnt = Object.keys(profile.mistakeBook || {}).length;
    const canDraw = (profile.coins || 0) >= 100;
    const badge = el.toolboxAlertBadge;
    badge.classList.remove("mode-dot", "mode-count", "urgent");
    badge.textContent = "";

    const tips = [];
    if (canDraw) tips.push("🎁 金币满100可拆免费盲盒");
    if (mCnt > 0) tips.push(`📕 错词本待复习 ${mCnt} 词`);

    if (mCnt > 0) {
      badge.textContent = mCnt > 99 ? "99+" : String(mCnt);
      badge.classList.add("mode-count");
      if (canDraw || mCnt >= 6) badge.classList.add("urgent");
    } else if (canDraw) {
      badge.classList.add("mode-dot");
    }

    el.toolboxToggleBtn.title = tips.length > 0
      ? `学习工具箱 · ${tips.join(" · ")}`
      : "学习工具箱（26键热力图 / 错词本 / 盲盒技能 / 皮肤工坊）";
  }

  function renderHeaderBadges() {
    const mCnt = Object.keys(profile.mistakeBook || {}).length;
    if (el.hdrMistakeCnt) el.hdrMistakeCnt.textContent = mCnt;
    if (el.mistakeQuickBtn) el.mistakeQuickBtn.classList.toggle("awakened", mCnt >= 6);
    if (el.hdrEquipCnt) el.hdrEquipCnt.textContent = (profile.equippedCards || []).length;
    syncToolboxAlertBadge();
  }


  function openMistakeModal() {
    const list = getMistakeListSorted();
    const isAwakened = list.length >= 6;
    document.getElementById("mistakeStatusTitle").textContent = isAwakened
      ? `🔥 错词大魔王已觉醒！（捕获 ${list.length} 个错词 · 2倍金币奖励）`
      : `当前已捕获 ${list.length} 个错词`;
    document.getElementById("mistakeStatusSub").textContent = isAwakened
      ? "立即讨伐错词大魔王！无失误拼出词条即可当场净化并清空错词本！"
      : (list.length > 0
          ? `再记录 ${6 - list.length} 个错词即可觉醒 2 倍金币奖励，现在也可以直接进副本提前净化！`
          : "目前错词本干干净净！点击下方按钮可用小学易错词（ü/v、多音字）进行模拟演练。");

    const wrap = document.getElementById("mistakeList");
    wrap.innerHTML = "";
    if (list.length === 0) {
      wrap.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--text-secondary);font-size:13px;">✨ 太棒了！错词本里还没有错词，继续保持高正确率！</div>`;
    } else {
      list.forEach(item => {
        const div = document.createElement("div");
        div.className = "mistake-item";
        div.innerHTML = `
          <div style="min-width:0;">
            <div><span class="mistake-item-zh">${item.zh}</span> &nbsp;<span class="mistake-item-py">${item.fullPy}</span></div>
            <div style="font-size:11px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;">${item.tip || ""}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="mistake-cnt-badge">错 ${item.count} 次</span>
            <button class="icon-btn" style="width:26px;height:26px;min-width:26px;padding:0;font-size:11px;" title="移出错词本">✕</button>
          </div>
        `;
        div.querySelector("button").addEventListener("click", () => {
          delete profile.mistakeBook[item.zh];
          saveProfile();
          renderHeaderBadges();
          renderBossStrip();
          openMistakeModal();
        });
        wrap.appendChild(div);
      });
    }
    el.mistakeModal.classList.remove("hidden");
  }


  /* Blind-Box Gacha Modal Logic */
  let gachaDrawing = false;

  function renderGachaAlbum() {
    renderKidsCoinUI();
    renderEquipSlots();
    const owned = new Set(profile.gachaCards || []);
    const equipped = new Set(profile.equippedCards || []);
    document.getElementById("albumProgressText").textContent = `已收集 ${owned.size} / ${GACHA_CATALOG.length} · 已装备 ${equipped.size}/2`;
    const grid = document.getElementById("albumGrid");
    grid.innerHTML = "";
    GACHA_CATALOG.forEach(card => {
      const has = owned.has(card.id);
      const isEq = equipped.has(card.id);
      const div = document.createElement("div");
      div.className = "album-card" + (has ? ` owned border-${card.rar}` : "") + (isEq ? " equipped" : "");
      div.innerHTML = `
        <span class="rarity-badge rar-${card.rar}">${card.rar}</span>
        <div class="album-icon">${has ? card.emoji : "❓"}</div>
        <div class="album-name">${has ? card.name : "未解锁"}</div>
        <div class="album-skill-tag">${has ? ("⚡ " + card.skillTitle) : "拆盲盒解锁技能"}</div>
        ${has ? `<div class="album-equip-pill">${isEq ? "✓ 已出战" : "点击装备"}</div>` : `<div class="album-desc">${card.desc}</div>`}
      `;
      if (has) {
        div.addEventListener("click", () => toggleEquipCard(card.id));
      }
      grid.appendChild(div);
    });
  }

  function openGachaModal() {
    document.getElementById("gachaRevealBox").classList.remove("show");
    document.getElementById("mysteryBoxIcon").textContent = "🎁";
    renderGachaAlbum();
    el.gachaModal.classList.remove("hidden");
  }

  function drawOneBlindBox() {
    if (gachaDrawing) return;
    const cost = 100;
    if ((profile.coins || 0) < cost) {
      showToast(`🪙 冒险金币不足！还差 ${cost - (profile.coins || 0)} 金币，快去打字赚金币吧！`, "warn");
      return;
    }
    gachaDrawing = true;
    addCoins(-cost, false);

    const box = document.getElementById("mysteryBoxIcon");
    const rev = document.getElementById("gachaRevealBox");
    rev.classList.remove("show");
    box.classList.add("shaking");
    sfx.playBoing();

    setTimeout(() => {
      box.classList.remove("shaking");
      box.textContent = "🎉";
      // Weighted rarity roll: R 48%, SR 30%, SSR 15%, UR 7%
      const r = Math.random();
      const targetRar = r < 0.07 ? "UR" : (r < 0.22 ? "SSR" : (r < 0.52 ? "SR" : "R"));
      const pool = GACHA_CATALOG.filter(c => c.rar === targetRar);
      const pulled = pool[Math.floor(Math.random() * pool.length)];

      if (!Array.isArray(profile.gachaCards)) profile.gachaCards = [];
      const isNew = !profile.gachaCards.includes(pulled.id);
      if (isNew) {
        profile.gachaCards.push(pulled.id);
        saveProfile();
        if (profile.gachaCards.length >= 6) unlockAchievement("gacha_collector");
      } else {
        addCoins(35, false);
      }

      const rarBadge = document.getElementById("gachaRevealRar");
      rarBadge.textContent = pulled.rar;
      rarBadge.className = "rarity-badge rar-" + pulled.rar;
      document.getElementById("gachaRevealEmoji").textContent = pulled.emoji;
      document.getElementById("gachaRevealName").textContent = pulled.name;
      document.getElementById("gachaRevealDesc").textContent = `${pulled.desc}  |  ⚡被动技能：${pulled.skillTitle}`;
      document.getElementById("gachaRevealStatus").textContent = isNew
        ? "🌟 恭喜抽到全新图鉴卡片！"
        : "🔁 重复卡片，自动返还 +35 冒险金币！";
      rev.classList.add("show");
      sfx.playGachaReveal(pulled.rar === "SSR" || pulled.rar === "UR");
      renderGachaAlbum();
      gachaDrawing = false;
    }, 620);
  }



  /* =========================================================
     18. SKIN WORKSHOP LOGIC
     ========================================================= */
  function openSkinModal() {
    renderSkinPresets();
    syncSkinInputs();
    el.skinModal.classList.remove("hidden");
  }

  function renderSkinPresets() {
    const grid = document.getElementById("skinPresetsGrid");
    grid.innerHTML = "";
    Object.values(SKIN_PRESETS).forEach(p => {
      const card = document.createElement("div");
      card.className = "skin-preset-card" + (currentSkin.id === p.id ? " active" : "");
      card.innerHTML = `
        <div class="swatch-strip">
          <span style="background:${p.bgMain}"></span>
          <span style="background:${p.bgPanel}"></span>
          <span style="background:${p.accent1}"></span>
          <span style="background:${p.accent2}"></span>
        </div>
        <div class="skin-preset-name">${p.name}</div>
        <div class="skin-preset-sub">${p.sub}</div>
      `;
      card.addEventListener("click", () => {
        currentSkin = { ...p };
        applySkin(currentSkin);
        syncSkinInputs();
        renderSkinPresets();
        saveSkin();
      });
      grid.appendChild(card);
    });
  }

  function syncSkinInputs() {
    const bind = (id, val) => {
      document.getElementById(id).value = val;
      const hex = document.getElementById(id + "Hex");
      if (hex) hex.textContent = val.toUpperCase();
    };
    bind("skBgMain", currentSkin.bgMain);
    bind("skBgPanel", currentSkin.bgPanel);
    bind("skBgCard", currentSkin.bgCard);
    bind("skAccent1", currentSkin.accent1);
    bind("skAccent2", currentSkin.accent2);
    bind("skText", currentSkin.text);
    document.getElementById("skKeycap").value = currentSkin.keycap || "mechanical";
    document.getElementById("skCanvasFx").value = currentSkin.canvasFx || "stars";
    document.getElementById("skTurret").value = currentSkin.turret || "plasma";
  }

  function wireSkinInputs() {
    const colorMap = [
      ["skBgMain", "bgMain"],
      ["skBgPanel", "bgPanel"],
      ["skBgCard", "bgCard"],
      ["skAccent1", "accent1"],
      ["skAccent2", "accent2"],
      ["skText", "text"]
    ];
    colorMap.forEach(([id, prop]) => {
      document.getElementById(id).addEventListener("input", (e) => {
        currentSkin.id = "custom";
        currentSkin[prop] = e.target.value;
        currentSkin.textSub = isLightColor(currentSkin.bgPanel) ? "#475569" : "#94a3b8";
        document.getElementById(id + "Hex").textContent = e.target.value.toUpperCase();
        applySkin(currentSkin);
        renderSkinPresets();
      });
    });

    ["skKeycap", "skCanvasFx", "skTurret"].forEach((id, idx) => {
      const prop = ["keycap", "canvasFx", "turret"][idx];
      document.getElementById(id).addEventListener("change", (e) => {
        currentSkin[prop] = e.target.value;
        applySkin(currentSkin);
        if (prop === "canvasFx") initCanvasBg();
      });
    });

    document.getElementById("resetSkinBtn").addEventListener("click", () => {
      currentSkin = { ...SKIN_PRESETS.cyber };
      applySkin(currentSkin);
      syncSkinInputs();
      renderSkinPresets();
      saveSkin();
    });

    document.getElementById("copySkinBtn").addEventListener("click", () => {
      const code = JSON.stringify(currentSkin);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code)
          .then(() => showToast("✅ 已复制当前皮肤配置码，可发给好友导入！", "success"))
          .catch(() => showToast("📋 皮肤配置已生成，请使用 HTTPS 或手动复制", "info"));
      } else {
        showToast("📋 当前浏览器不支持剪贴板直写", "warn");
      }
    });

    const skinImpBox = document.getElementById("skinImportBox");
    const skinImpInput = document.getElementById("skinImportInput");
    document.getElementById("toggleImportSkinBtn").addEventListener("click", () => {
      skinImpBox.classList.toggle("show");
      if (skinImpBox.classList.contains("show")) {
        skinImpInput.value = "";
        skinImpInput.focus();
      }
    });
    document.getElementById("cancelImportSkinBtn").addEventListener("click", () => {
      skinImpBox.classList.remove("show");
    });
    document.getElementById("applyImportSkinBtn").addEventListener("click", () => {
      const raw = skinImpInput.value.trim();
      if (!raw) { showToast("请先粘贴皮肤配置码！", "warn"); return; }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !/^#[0-9a-fA-F]{6}$/.test(parsed.bgMain || "")) {
          throw new Error("invalid");
        }
        currentSkin = { ...SKIN_PRESETS.cyber, ...parsed, id: "custom" };
        applySkin(currentSkin);
        syncSkinInputs();
        renderSkinPresets();
        saveSkin();
        initCanvasBg();
        unlockAchievement("skin_diy");
        skinImpBox.classList.remove("show");
        showToast("🎨 皮肤配置导入成功，已即时生效！", "success");
      } catch {
        showToast("❌ 皮肤配置码格式无效，请检查是否复制完整", "error");
      }
    });

    document.getElementById("saveSkinOkBtn").addEventListener("click", () => {
      saveSkin();
      if (currentSkin.id === "custom") unlockAchievement("skin_diy");
      el.skinModal.classList.add("hidden");
    });

    document.getElementById("closeSkinBtn").addEventListener("click", () => {
      saveSkin();
      el.skinModal.classList.add("hidden");
    });
  }


  function parseCustomWords(rawText) {
    const lines = rawText.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const out = [];
    for (const line of lines) {
      const parts = line.split(/[=：:\s]+/);
      if (parts.length >= 2) {
        const zh = parts[0].trim();
        const py = parts.slice(1).join("").toLowerCase().replace(/[^a-z]/g, "");
        if (zh && py.length >= 1) {
          out.push({ zh, py: [py], fullPy: py, tip: "自定义 Boss 词条" });
        }
      }
    }
    return out;
  }

  document.getElementById("cbColor").addEventListener("input", (e) => {
    document.getElementById("cbColorHex").textContent = e.target.value.toUpperCase();
  });

  el.customBossBtn.addEventListener("click", (e) => {
    e.currentTarget.blur();
    el.bossEditorModal.classList.remove("hidden");
  });

  document.getElementById("closeBossEditorBtn").addEventListener("click", () => el.bossEditorModal.classList.add("hidden"));
  document.getElementById("cancelBossEditorBtn").addEventListener("click", () => el.bossEditorModal.classList.add("hidden"));

  document.getElementById("saveCustomBossBtn").addEventListener("click", () => {
    const name = document.getElementById("cbName").value.trim() || "暗影魔王";
    const title = document.getElementById("cbTitle").value.trim() || "玩家自制关卡";
    const archetype = document.getElementById("cbArchetype").value;
    const maxHp = Math.max(80, Math.min(800, parseInt(document.getElementById("cbHp").value, 10) || 220));
    const color = document.getElementById("cbColor").value;
    const pack = document.getElementById("cbPack").value;
    const attackInterval = parseFloat(document.getElementById("cbSpeed").value) || 6.5;
    const parsedWords = parseCustomWords(document.getElementById("cbWords").value);

    const newBoss = {
      id: "custom_" + Date.now(),
      isCustom: true,
      name,
      title,
      avatar: ARCHETYPE_EMOJI[archetype] || "👾",
      archetype,
      color,
      maxHp,
      attackInterval,
      pack,
      minionPack: "home",
      phases: maxHp >= 250 ? 3 : 2,
      customWords: parsedWords.length > 0 ? parsedWords : null,
      desc: parsedWords.length > 0
        ? `玩家自制 Boss！包含 ${parsedWords.length} 条专属自定义词条！`
        : `玩家自制 Boss！使用词库「${WORD_BANKS[pack].name}」进行迎战！`
    };

    customBosses.push(newBoss);
    saveCustomBosses();
    state.selectedBossId = newBoss.id;
    renderBossStrip();
    el.bossEditorModal.classList.add("hidden");
    startGame();
  });


  /* =========================================================
     20. PROFILE & GENERAL UI EVENTS
     ========================================================= */
  function renderHeaderProfile() {
    const rankTitle = getRankTitle(profile.level);
    el.hdrLevel.textContent = "LV." + profile.level;
    el.hdrRank.textContent = rankTitle;
    el.hdrXpFill.style.width = Math.min(100, (profile.xp / xpForNextLevel(profile.level)) * 100) + "%";
    if (el.profileBtn) {
      el.profileBtn.title = `LV.${profile.level} · ${rankTitle}（点击查看成就与生涯战绩）`;
    }
  }

  function openProfileModal(defaultTab = "overview") {
    document.getElementById("profBestWpm").textContent = profile.bestWpm;
    document.getElementById("profBestCombo").textContent = profile.bestCombo;
    document.getElementById("profTotalChars").textContent = profile.totalChars;
    document.getElementById("profBossKills").textContent = profile.bossKills || 0;

    const grid = document.getElementById("achievementsGrid");
    grid.innerHTML = "";
    ACHIEVEMENTS.forEach(a => {
      const unlocked = profile.achievements.includes(a.id);
      const card = document.createElement("div");
      card.className = "ach-card" + (unlocked ? " unlocked" : "");
      card.innerHTML = `
        <div class="ach-icon">${unlocked ? a.icon : "🔒"}</div>
        <div class="ach-info">
          <h4>${a.title}</h4>
          <p>${a.desc}</p>
        </div>
      `;
      grid.appendChild(card);
    });
    switchProfileTab(defaultTab === "heatmap" ? "heatmap" : "overview");
    el.profileModal.classList.remove("hidden");
  }


  document.getElementById("profileBtn").addEventListener("click", () => openProfileModal("overview"));
  document.getElementById("closeProfileBtn").addEventListener("click", () => el.profileModal.classList.add("hidden"));
  document.getElementById("closeProfileOkBtn").addEventListener("click", () => el.profileModal.classList.add("hidden"));
  document.getElementById("resetSaveBtn").addEventListener("click", () => {
    openConfirmModal({
      title: "⚠️ 清空全部本地存档",
      message: "确定要清空本地等级、金币、盲盒图鉴、神宠进度、26键热力图、自制Boss与自建听写包吗？此操作无法撤销（建议先点击「导出备份存档」）。",
      confirmText: "确认清空",
      danger: true,
      onConfirm: () => {
        profile = defaultProfile();
        profile.userGrade = "skipped";
        customBosses = [];
        saveProfile();
        saveCustomBosses();
        customTbPacks = [];
        saveCustomTbPacks();
        renderTextbookStrip();
        renderHeaderProfile();
        renderHeaderBadges();
        renderDailyHeaderBadge();
        renderKidsCoinUI();
        renderBossStrip();
        openProfileModal();
        showToast("已清空全部本地存档", "info");
      }
    });
  });

  document.getElementById("closeResultBtn").addEventListener("click", () => el.resultModal.classList.add("hidden"));
  document.getElementById("resCloseOnlyBtn").addEventListener("click", () => {
    el.resultModal.classList.add("hidden");
    switchMode(state.mode);
  });
  document.getElementById("resRetryBtn").addEventListener("click", () => {
    el.resultModal.classList.add("hidden");
    startGame();
  });
  el.resNextBossBtn.addEventListener("click", () => {
    if (state.mode === "boss") {
      const list = getAllBosses();
      const idx = list.findIndex(b => b.id === state.selectedBossId);
      if (idx >= 0 && idx < list.length - 1) {
        state.selectedBossId = list[idx + 1].id;
        renderBossStrip();
      }
    } else if (state.mode === "textbook") {
      const list = getAllTextbookUnits();
      const idx = list.findIndex(u => u.id === state.selectedTbUnitId);
      if (idx >= 0 && idx < list.length - 1) {
        const nextU = list[idx + 1];
        state.selectedTbGrade = nextU.gradeKey;
        state.selectedTbUnitId = nextU.id;
        renderTextbookStrip();
      }
    }
    el.resultModal.classList.add("hidden");
    startGame();
  });


  document.getElementById("openGachaBtn").addEventListener("click", e => { e.currentTarget.blur(); openGachaModal(); });
  document.getElementById("closeGachaBtn").addEventListener("click", () => el.gachaModal.classList.add("hidden"));
  document.getElementById("closeGachaOkBtn").addEventListener("click", () => el.gachaModal.classList.add("hidden"));
  document.getElementById("drawGachaBtn").addEventListener("click", e => { e.currentTarget.blur(); drawOneBlindBox(); });
  document.getElementById("mysteryBoxIcon").addEventListener("click", drawOneBlindBox);


  // v6: Header Skill & Mistake Book Modal Events
  document.getElementById("equipQuickBtn").addEventListener("click", e => { e.currentTarget.blur(); openGachaModal(); });
  el.mistakeQuickBtn.addEventListener("click", e => { e.currentTarget.blur(); openMistakeModal(); });
  document.getElementById("closeMistakeBtn").addEventListener("click", () => el.mistakeModal.classList.add("hidden"));
  document.getElementById("closeMistakeOkBtn").addEventListener("click", () => el.mistakeModal.classList.add("hidden"));
  document.getElementById("clearMistakeBtn").addEventListener("click", () => {
    openConfirmModal({
      title: "🧹 清空错词本",
      message: "确定清空错词本中的所有易错词记录吗？",
      confirmText: "确认清空",
      danger: true,
      onConfirm: () => {
        profile.mistakeBook = {};
        saveProfile();
        renderHeaderBadges();
        renderBossStrip();
        openMistakeModal();
        showToast("已清空错词本", "info");
      }
    });
  });
  document.getElementById("fightMistakeBossBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    el.mistakeModal.classList.add("hidden");
    state.selectedBossId = "boss_mistake";
    switchMode("boss");
    startGame();
  });



  // Local Save Backup Export & Import (Cross-device / Offline->Online migration)
  document.getElementById("exportSaveBtn").addEventListener("click", () => {
    try {
      const payload = {
        app: "digitzap",
        version: "1.1",
        exportedAt: new Date().toISOString(),
        profile,
        skin: currentSkin,
        customBosses,
        customTbPacks
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `digitzap-save-${getTodayDateStr().replace(/-/g, "")}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("💾 存档备份文件已导出下载，换电脑可随时一键恢复！", "success", 3200);
    } catch {
      showToast("❌ 导出存档失败，请重试", "error");
    }
  });

  const importSaveFile = document.getElementById("importSaveFile");
  document.getElementById("importSaveBtn").addEventListener("click", () => {
    importSaveFile.value = "";
    importSaveFile.click();
  });

  importSaveFile.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        if (!data || !data.profile || typeof data.profile.level !== "number") {
          throw new Error("bad_save");
        }
        openConfirmModal({
          title: "📂 恢复本地存档",
          message: `检测到存档备份（LV.${data.profile.level} · 累计 ${data.profile.totalChars || 0} 字 · 金币 ${data.profile.coins || 0}）。确认覆盖当前浏览器存档吗？`,
          confirmText: "确认恢复",
          danger: false,
          onConfirm: () => {
            const base = defaultProfile();
            profile = {
              ...base,
              ...data.profile,
              pets: { ...base.pets, ...(data.profile.pets || {}) },
              textbookStars: { ...(data.profile.textbookStars || {}) },
              equippedCards: Array.isArray(data.profile.equippedCards) ? data.profile.equippedCards.slice(0, 2) : [],
              mistakeBook: { ...(data.profile.mistakeBook || {}) },
              keyStats: { ...(data.profile.keyStats || {}) },
              checkinDates: Array.isArray(data.profile.checkinDates) ? data.profile.checkinDates : []
            };
            saveProfile();
            if (data.skin && typeof data.skin === "object" && data.skin.bgMain) {
              currentSkin = { ...SKIN_PRESETS.cyber, ...data.skin };
              saveSkin();
              applySkin(currentSkin);
            }
            if (Array.isArray(data.customBosses)) {
              customBosses = data.customBosses;
              saveCustomBosses();
            }
            if (Array.isArray(data.customTbPacks)) {
              customTbPacks = data.customTbPacks;
              saveCustomTbPacks();
            }
            ensureDailyState();
            renderHeaderProfile();
            renderHeaderBadges();
            renderDailyHeaderBadge();
            renderKidsCoinUI();
            renderBossStrip();
            renderTextbookStrip();
            openProfileModal("overview");
            showToast("✅ 存档恢复成功！欢迎继续冒险！", "success", 3000);
          }
        });
      } catch {
        showToast("❌ 无效的存档文件，请选择打个字撒导出的 JSON 备份文件", "error");
      }
    };
    reader.readAsText(file);
  });
