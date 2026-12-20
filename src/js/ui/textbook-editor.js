  function getTextbookUnitsForGrade(gradeKey) {
    if (gradeKey === "custom") return customTbPacks;
    if (gradeKey === "poly") return POLYPHONE_LEVELS.map(u => ({ ...u, isPolyphone: true }));
    return TEXTBOOK_CURRICULUM[gradeKey] ? TEXTBOOK_CURRICULUM[gradeKey].units : [];
  }

  function getAllTextbookUnits() {
    const out = [];
    TEXTBOOK_GRADE_ORDER.forEach(gk => {
      if (TEXTBOOK_CURRICULUM[gk]) {
        TEXTBOOK_CURRICULUM[gk].units.forEach(u => out.push({ ...u, gradeKey: gk, gradeName: TEXTBOOK_CURRICULUM[gk].gradeName }));
      }
    });
    POLYPHONE_LEVELS.forEach(u => out.push({ ...u, gradeKey: "poly", gradeName: "多音字陷阱", isPolyphone: true }));
    customTbPacks.forEach(u => out.push({ ...u, gradeKey: "custom", gradeName: "自建听写包", isCustom: true }));
    return out;
  }

  function getSelectedTextbookUnit() {
    const all = getAllTextbookUnits();
    return all.find(u => u.id === state.selectedTbUnitId) || all[0];
  }


  /* =========================================================
     14C. ELEMENTARY TEXTBOOK VOCABULARY CHALLENGES & PARENT EDITOR
     ========================================================= */
  function renderTextbookStrip() {
    let activeTabBtn = null;
    el.tbGradeTabs.forEach(btn => {
      const isAct = btn.dataset.grade === state.selectedTbGrade;
      btn.classList.toggle("active", isAct);
      if (isAct) activeTabBtn = btn;
    });
    if (activeTabBtn && el.textbookStrip && el.textbookStrip.classList.contains("show")) {
      activeTabBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
    const units = getTextbookUnitsForGrade(state.selectedTbGrade);
    el.tbUnitsRow.innerHTML = "";

    if (units.length === 0) {
      el.tbUnitsRow.innerHTML = `
        <div class="tb-unit-card custom-unit" style="align-items:center;justify-content:center;text-align:center;min-height:82px;" id="emptyCustomTbCard">
          <div style="font-weight:800;font-size:13px;">📝 还没有自建听写包</div>
          <div style="font-size:11px;color:var(--text-secondary);">点击右上角「➕ 家长录入听写词」，把孩子本周语文听写词做成闯关游戏！</div>
        </div>`;
      const emptyCard = document.getElementById("emptyCustomTbCard");
      if (emptyCard) emptyCard.addEventListener("click", () => openTbEditorModal());
      return;
    }

    // Ensure selectedTbUnitId belongs to current grade if clicking grade tabs
    if (!units.some(u => u.id === state.selectedTbUnitId)) {
      state.selectedTbUnitId = units[0].id;
    }

    units.forEach(u => {
      const card = document.createElement("div");
      const isSelected = u.id === state.selectedTbUnitId;
      const stars = (profile.textbookStars && profile.textbookStars[u.id]) || 0;
      const starStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "未通关";
      card.className = "tb-unit-card" + (isSelected ? " selected" : "") + (state.selectedTbGrade === "custom" ? " custom-unit" : "");
      const isCustomTb = state.selectedTbGrade === "custom";
      card.innerHTML = `
        <div class="tb-unit-title" style="padding-right:${isCustomTb ? "20px" : "0"};">
          <span>${u.title}</span>
          <span style="font-size:11px;color:var(--accent-cyan);">${u.items.length}词</span>
        </div>
        <div class="tb-unit-lessons" title="${u.lessons}">${u.lessons}</div>
        <div class="tb-unit-foot">
          <span style="color:var(--accent-amber);font-weight:800;">${starStr}</span>
          <span style="color:var(--text-secondary);">${isSelected ? "已选中" : "点击选择"}</span>
        </div>
        ${isCustomTb ? `<button class="chip-del-btn" title="删除该自建听写包">✕</button>` : ""}
      `;
      const delTbBtn = card.querySelector(".chip-del-btn");
      if (delTbBtn) {
        delTbBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openConfirmModal({
            title: "🗑️ 删除自建听写包",
            message: `确定要删除自建听写包「${u.title}」吗？`,
            confirmText: "确认删除",
            danger: true,
            onConfirm: () => {
              customTbPacks = customTbPacks.filter(x => x.id !== u.id);
              saveCustomTbPacks();
              if (state.linkedTbUnitId === u.id) {
                state.linkedTbUnitId = null;
                updateLinkedTbBanner();
              }
              if (state.selectedTbUnitId === u.id) {
                state.selectedTbUnitId = customTbPacks[0] ? customTbPacks[0].id : "g3a_u1";
              }
              renderTextbookStrip();
              if (!state.running) updateTextbookOverlayPreview();
              showToast(`已删除听写包「${u.title}」`, "info");
            }
          });
        });
      }
      card.addEventListener("click", () => {
        state.selectedTbUnitId = u.id;
        renderTextbookStrip();
        if (state.running) startGame();
        else updateTextbookOverlayPreview();
      });
      el.tbUnitsRow.appendChild(card);
    });
  }

  function updateTextbookOverlayPreview() {
    const unit = getSelectedTextbookUnit();
    if (!unit) return;
    if (unit.isPolyphone) {
      el.overlayTitle.textContent = `🔀 ${unit.title}`;
      el.overlayDesc.innerHTML = `专项攻克小学 1–6 年级易错多音字：<strong>${unit.lessons}</strong>（共 ${unit.items.length} 道语境陷阱题）。<br>多音字拼音将被隐藏，请根据语境直接盲拼正确读音！<strong>踩中陷阱</strong>将触发警告并收入错词本，<strong>识破陷阱</strong>额外赢 +18 金币！`;
      return;
    }
    el.overlayTitle.textContent = `📚 ${unit.gradeName} · ${unit.title}`;
    el.overlayDesc.innerHTML = `涵盖课文：<strong>${unit.lessons}</strong>（共 ${unit.items.length} 个课本核心生字词）。<br>逐词听写闯关并提示多音字与易错音；也可以点击上方 <strong>「🎮 带去奇趣冒险玩！」</strong>，拿这组课本生字去打植物僵尸或奥特曼打怪兽！`;
  }


  function openTbEditorModal() {
    document.getElementById("tbAutoHint").textContent = "";
    el.tbEditorModal.classList.remove("hidden");
  }

  function autoFillTextbookPinyin() {
    const ta = document.getElementById("tbCustomWords");
    const lines = ta.value.split(/\r?\n/);
    let filled = 0;
    let missingChars = new Set();
    const outLines = lines.map(raw => {
      const line = raw.trim();
      if (!line) return "";
      if (/[=：:]/.test(line)) return line; // Already has pinyin
      const hanziOnly = line.replace(/[^\u4e00-\u9fa5]/g, "");
      if (!hanziOnly) return line;
      const pys = [];
      let allFound = true;
      for (const ch of hanziOnly) {
        if (CHAR_PINYIN_DICT[ch]) {
          pys.push(CHAR_PINYIN_DICT[ch]);
        } else {
          pys.push("?");
          missingChars.add(ch);
          allFound = false;
        }
      }
      filled++;
      return `${hanziOnly}=${pys.join(" ")}`;
    });
    ta.value = outLines.filter(Boolean).join("\n");
    const hint = document.getElementById("tbAutoHint");
    if (missingChars.size > 0) {
      hint.style.color = "var(--accent-amber)";
      hint.textContent = `已自动标注 ${filled} 条！其中【${Array.from(missingChars).join("、")}】未在常用字库中，请把对应的 ? 替换为正确拼音（ü 用 v）。`;
    } else if (filled > 0) {
      hint.style.color = "var(--accent-green)";
      hint.textContent = `✅ 成功为 ${filled} 条生字词自动标注拼音！请检查多音字后点击保存。`;
    } else {
      hint.style.color = "var(--text-secondary)";
      hint.textContent = "请先在文本框中每行输入一个汉字词语（例如：观察），再点自动注音。";
    }
  }

  function saveParentTextbookPack() {
    const title = document.getElementById("tbCustomName").value.trim() || `听写包 ${customTbPacks.length + 1}`;
    const lessons = document.getElementById("tbCustomNote").value.trim() || "家长自定义课本听写";
    const rawLines = document.getElementById("tbCustomWords").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const items = [];
    for (const line of rawLines) {
      const m = line.split(/[=：:]+/);
      if (m.length >= 2) {
        const zh = m[0].trim();
        const pyRaw = m[1].trim().toLowerCase();
        // Split by spaces if provided, else keep whole string
        let pyParts = pyRaw.split(/\s+/).map(s => s.replace(/[^a-z]/g, "")).filter(Boolean);
        if (pyParts.length === 0) continue;
        if (pyParts.length !== zh.length) {
          // Fallback: store as single combined pinyin chunk matched to whole word cleanly
          const joined = pyParts.join("");
          pyParts = [joined];
          for (let i = 1; i < zh.length; i++) pyParts.push("");
        }
        items.push({ zh, py: pyParts, tip: lessons });
      }
    }
    if (items.length === 0) {
      showToast("⚠️ 请至少输入 1 条有效生字词（可先填纯汉字再点「常见字自动注音」）", "warn");
      return;
    }
    const newUnit = {
      id: "tb_custom_" + Date.now(),
      title,
      lessons,
      items
    };
    customTbPacks.push(newUnit);
    saveCustomTbPacks();
    state.selectedTbGrade = "custom";
    state.selectedTbUnitId = newUnit.id;
    renderTextbookStrip();
    el.tbEditorModal.classList.add("hidden");
    startGame();
  }


  // Textbook Strip & Parent Dictation Modal Events
  const tbGradeTabsBar = document.getElementById("tbGradeTabs");
  if (tbGradeTabsBar) {
    tbGradeTabsBar.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tbGradeTabsBar.scrollWidth > tbGradeTabsBar.clientWidth) {
        e.preventDefault();
        tbGradeTabsBar.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }
  el.tbGradeTabs.forEach(btn => {
    btn.addEventListener("click", () => {
      btn.blur();
      state.selectedTbGrade = btn.dataset.grade;
      renderTextbookStrip();
      if (state.running) startGame();
      else updateTextbookOverlayPreview();
    });
  });

  document.getElementById("openTbEditorBtn").addEventListener("click", e => { e.currentTarget.blur(); openTbEditorModal(); });
  document.getElementById("closeTbEditorBtn").addEventListener("click", () => el.tbEditorModal.classList.add("hidden"));
  document.getElementById("cancelTbEditorBtn").addEventListener("click", () => el.tbEditorModal.classList.add("hidden"));
  document.getElementById("tbAutoPinyinBtn").addEventListener("click", autoFillTextbookPinyin);
  document.getElementById("saveTbPackBtn").addEventListener("click", saveParentTextbookPack);

  document.getElementById("playTbInKidsBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    const unit = getSelectedTextbookUnit();
    if (!unit) return;
    state.linkedTbUnitId = unit.id;
    switchMode("kids");
    startGame();
  });
