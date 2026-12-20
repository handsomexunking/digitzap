  /* Header Toolbox Popover Controller */
  function isToolboxOpen() {
    return !!(el.toolboxPopover && !el.toolboxPopover.classList.contains("hidden"));
  }

  function closeToolboxPopover() {
    if (!el.toolboxPopover) return;
    el.toolboxPopover.classList.add("hidden");
    if (el.toolboxToggleBtn) {
      el.toolboxToggleBtn.classList.remove("open");
      el.toolboxToggleBtn.setAttribute("aria-expanded", "false");
    }
  }

  function toggleToolboxPopover() {
    if (!el.toolboxPopover) return;
    if (isToolboxOpen()) {
      closeToolboxPopover();
    } else {
      el.toolboxPopover.classList.remove("hidden");
      if (el.toolboxToggleBtn) {
        el.toolboxToggleBtn.classList.add("open");
        el.toolboxToggleBtn.setAttribute("aria-expanded", "true");
      }
    }
  }

  if (el.toolboxToggleBtn) {
    el.toolboxToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      toggleToolboxPopover();
    });
  }

  if (el.toolboxPopover) {
    el.toolboxPopover.addEventListener("click", (e) => {
      if (e.target.closest("button")) {
        closeToolboxPopover();
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (isToolboxOpen() && el.toolboxWrap && !el.toolboxWrap.contains(e.target)) {
      closeToolboxPopover();
    }
  });

  /* Narrow-screen Mode Bar Edge Fade Indicators */
  function updateModeTabsFade() {
    if (!el.modeTabsWrap || !el.modeTabsBar) return;
    const bar = el.modeTabsBar;
    const overflow = bar.scrollWidth > bar.clientWidth + 2;
    el.modeTabsWrap.classList.toggle("fade-left", overflow && bar.scrollLeft > 4);
    el.modeTabsWrap.classList.toggle("fade-right", overflow && (bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 4));
  }

  if (el.modeTabsBar) {
    el.modeTabsBar.addEventListener("scroll", updateModeTabsFade, { passive: true });
    el.modeTabsBar.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.modeTabsBar.scrollWidth > el.modeTabsBar.clientWidth + 2) {
        e.preventDefault();
        el.modeTabsBar.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  window.addEventListener("compositionstart", () => {
    if (state.running && !state.paused && !isAnyModalOpen()) showImeWarning();
  });

  window.addEventListener("keydown", (e) => {
    const inTextField = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);

    // 0. Toolbox Popover Escape close (does not pause game or block typing)
    if (isToolboxOpen()) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeToolboxPopover();
        return;
      }
      if (e.key === "Enter" && !state.running) {
        e.preventDefault();
        return;
      }
      if (state.running && !state.paused && !e.ctrlKey && !e.metaKey && !e.altKey && /^[a-zA-Z]$/.test(e.key)) {
        closeToolboxPopover();
      }
    }

    // 1. Confirm Modal keyboard shortcuts
    if (!el.confirmModal.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); closeConfirmModal(); }
      else if (e.key === "Enter") { e.preventDefault(); document.getElementById("confirmOkBtn").click(); }
      return;
    }

    // 2. Onboarding Modal Escape skip
    if (!el.onboardingModal.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); document.getElementById("skipOnboardingBtn").click(); }
      return;
    }

    // 3. Result Modal Enter -> Retry seamlessly!
    if (!el.resultModal.classList.contains("hidden") && !inTextField) {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("resRetryBtn").click();
        return;
      }
    }

    // 4. Do not intercept typing when inside modals / text inputs
    if (isAnyModalOpen() || inTextField) {
      if (e.key === "Escape") {
        el.resultModal.classList.add("hidden");
        el.profileModal.classList.add("hidden");
        el.skinModal.classList.add("hidden");
        el.bossEditorModal.classList.add("hidden");
        el.gachaModal.classList.add("hidden");
        el.tbEditorModal.classList.add("hidden");
        el.mistakeModal.classList.add("hidden");
        el.dailyModal.classList.add("hidden");
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Process" || e.keyCode === 229) {
      if (state.running && !state.paused) showImeWarning();
      return;
    }

    if (e.key === "Escape") {
      if (state.running) togglePause();
      return;
    }

    // 5. Full-keyboard Enter shortcut to Start or Resume game directly!
    if (e.key === "Enter" && (!state.running || state.paused)) {
      e.preventDefault();
      if (state.running && state.paused) togglePause();
      else startGame();
      return;
    }

    if (!state.running || state.paused) return;

    if (e.code === "Space") {
      e.preventDefault();
      if ((state.mode === "defense" || state.mode === "boss") && state.empCharge >= 100) {
        triggerEmpBlast();
      } else if (state.mode === "kids") {
        triggerKidsUltimate();
      }
      return;
    }

    if (!/^[a-zA-Z]$/.test(e.key)) return;
    e.preventDefault();
    const ch = e.key.toLowerCase();

    if (state.mode === "dojo" || state.mode === "sprint" || state.mode === "textbook") {
      handleTextInput(ch);
    } else if (state.mode === "kids") {
      handleKidsInput(ch);
    } else {
      handleBattleInput(ch);
    }
  });


  el.modeTabs.forEach(tab => {
    tab.addEventListener("click", () => { tab.blur(); switchMode(tab.dataset.mode); });
  });

  el.startBtn.addEventListener("click", e => { e.currentTarget.blur(); startGame(); });
  el.overlayStartBtn.addEventListener("click", e => {
    e.currentTarget.blur();
    if (state.running && state.paused) togglePause();
    else startGame();
  });
  el.pauseBtn.addEventListener("click", e => { e.currentTarget.blur(); togglePause(); });
  el.empBtn.addEventListener("click", e => { e.currentTarget.blur(); triggerEmpBlast(); });

  el.packSelect.addEventListener("change", e => {
    e.currentTarget.blur();
    state.pack = e.target.value;
    if (state.running) startGame();
  });
  el.diffSelect.addEventListener("change", e => {
    e.currentTarget.blur();
    state.difficulty = e.target.value;
    if (state.running) startGame();
  });

  document.getElementById("skinBtn").addEventListener("click", e => { e.currentTarget.blur(); openSkinModal(); });
  document.getElementById("soundBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    sfx.enabled = !sfx.enabled;
    e.currentTarget.textContent = sfx.enabled ? "🔊" : "🔇";
  });
  document.getElementById("kbToggleBtn").addEventListener("click", e => {
    e.currentTarget.blur();
    el.keyboardPanel.style.display = el.keyboardPanel.style.display === "none" ? "flex" : "none";
    requestAnimationFrame(fitViewportLayout);
  });


  /* =========================================================
     23. MULTI-RESOLUTION ADAPTIVE LAYOUT ENGINE (v8)
     ========================================================= */

  function applyStripCollapseUI() {
    const collapsed = !!state.stripCollapsed;
    el.bossStrip.classList.toggle("strip-collapsed", collapsed);
    el.kidsStrip.classList.toggle("strip-collapsed", collapsed);
    el.textbookStrip.classList.toggle("strip-collapsed", collapsed);
    if (el.stripToggleBtn) {
      el.stripToggleBtn.textContent = collapsed ? "🔽" : "🔼";
      el.stripToggleBtn.title = collapsed ? "展开上方选关与玩法栏" : "折叠上方选关与玩法栏（腾出更大游戏画面）";
    }
  }

  function fitViewportLayout() {
    const vw = window.innerWidth;
    const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    const root = document.documentElement;

    // 1. Height-based compact classes for 1366x768, 1440x900, 1080p@125%/150% DPI scaling
    document.body.classList.toggle("compact-vh", vh <= 840);
    document.body.classList.toggle("ultra-compact-vh", vh <= 710);

    // 2. Compute optimal keyboard unit width (--u) and key height (--kh)
    const kbVisible = el.keyboardPanel.style.display !== "none";
    const mainWidth = Math.min(vw >= 1680 ? 1460 : 1380, vw * 0.97) - (vw <= 560 ? 20 : 36);
    const handsVisible = vw > 1160 && vh > 710;
    const availKbW = handsVisible ? (mainWidth - 295) : (mainWidth - 16);

    // Row 3 has 10 regular keys + 2 shifts (10 + 4.16 = 14.16u) + 11 gaps
    const unitDenom = vw <= 560 ? 10.6 : 15.2;
    const maxUByWidth = Math.floor((availKbW - 60) / unitDenom);
    let maxUByHeight = 50;
    if (vh <= 710) maxUByHeight = 38;
    else if (vh <= 840) maxUByHeight = 44;
    else if (vw >= 1680 && vh >= 1000) maxUByHeight = 56;

    const u = Math.max(24, Math.min(maxUByWidth, maxUByHeight));
    const kh = Math.max(28, Math.min(Math.round(u * 0.88), vh <= 710 ? 32 : (vh <= 840 ? 37 : 46)));
    const kgap = u <= 34 ? 3 : (u <= 44 ? 5 : 6);

    root.style.setProperty("--u", u + "px");
    root.style.setProperty("--kh", kh + "px");
    root.style.setProperty("--kgap", kgap + "px");

    // 3. Measure chrome heights and allocate exact remaining viewport height to stageWrapper
    const hdrH = el.appHeader ? el.appHeader.getBoundingClientRect().height : 56;
    const bridgeH = (el.mobileBridgeBar && el.mobileBridgeBar.classList.contains("show")) ? el.mobileBridgeBar.getBoundingClientRect().height : 0;
    const footerH = (el.appFooter && getComputedStyle(el.appFooter).display !== "none") ? el.appFooter.getBoundingClientRect().height : 0;
    const hudH = el.hudBar ? el.hudBar.getBoundingClientRect().height : 54;
    let stripH = 0;
    [el.bossStrip, el.kidsStrip, el.textbookStrip].forEach(s => {
      if (s && getComputedStyle(s).display !== "none") {
        stripH = Math.max(stripH, s.getBoundingClientRect().height);
      }
    });
    const kbH = kbVisible ? el.keyboardPanel.getBoundingClientRect().height : 0;

    // Reserve vertical paddings + flex gaps cleanly
    const chromeGaps = (stripH > 0 ? 44 : 34) + (kbVisible ? 12 : 4);
    const availStageH = Math.floor(vh - hdrH - bridgeH - footerH - hudH - stripH - kbH - chromeGaps);

    const isCanvas = state.mode === "defense" || state.mode === "boss" || state.mode === "kids";
    const idealCanvasH = Math.round((mainWidth) * (390 / 1160));
    const minStageH = vw <= 560 ? 220 : (vh <= 720 ? 215 : 260);
    const maxStageH = isCanvas
      ? Math.max(minStageH, Math.min(540, Math.max(idealCanvasH, 320)))
      : Math.max(minStageH, 460);

    const finalStageH = Math.max(minStageH, Math.min(maxStageH, availStageH));
    root.style.setProperty("--stage-h", finalStageH + "px");
    updateModeTabsFade();
  }

  let resizeRaf = null;
  function scheduleLayoutFit() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(fitViewportLayout);
  }

  window.addEventListener("resize", scheduleLayoutFit);
  window.addEventListener("orientationchange", () => setTimeout(fitViewportLayout, 180));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleLayoutFit);
  }

  // Strip collapse toggle button
  if (el.stripToggleBtn) {
    el.stripToggleBtn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      state.stripCollapsed = !state.stripCollapsed;
      applyStripCollapseUI();
      scheduleLayoutFit();
    });
  }

  // Fullscreen toggle button
  function updateFullscreenIcon() {
    if (!el.fullscreenBtn) return;
    const isFs = !!document.fullscreenElement;
    el.fullscreenBtn.textContent = isFs ? "🗗" : "⛶";
    el.fullscreenBtn.title = isFs ? "退出全屏模式" : "切换全屏沉浸模式";
  }

  if (el.fullscreenBtn) {
    el.fullscreenBtn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      updateFullscreenIcon();
      setTimeout(fitViewportLayout, 80);
    });
  }



  /* =========================================================
     24. v1.0 RELEASE: ONBOARDING, MOBILE BRIDGE, SAVE BACKUP & CONFIRM
     ========================================================= */
  // Confirm Modal Wiring
  document.getElementById("closeConfirmBtn").addEventListener("click", closeConfirmModal);
  document.getElementById("confirmCancelBtn").addEventListener("click", closeConfirmModal);
  document.getElementById("confirmOkBtn").addEventListener("click", () => {
    const fn = confirmCallback;
    closeConfirmModal();
    if (typeof fn === "function") fn();
  });

  // Mobile / WeChat -> PC Bridge Banner
  function initMobileBridgeBanner() {
    if (!el.mobileBridgeBar) return;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem("pinyin_bridge_dismissed") === "1"; } catch {}
    if (dismissed) return;
    const isMobileLike = window.innerWidth <= 900 || (/MicroMessenger|Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && window.innerWidth <= 1080);
    if (isMobileLike) {
      el.mobileBridgeBar.classList.add("show");
    }
  }

  document.getElementById("closeBridgeBarBtn").addEventListener("click", () => {
    el.mobileBridgeBar.classList.remove("show");
    try { sessionStorage.setItem("pinyin_bridge_dismissed", "1"); } catch {}
    scheduleLayoutFit();
  });

  document.getElementById("copyPageUrlBtn").addEventListener("click", () => {
    const url = window.location.href;
    if (url.startsWith("file://")) {
      showToast("📂 当前为本地离线文件，可将此 HTML 文件直接发给电脑微信打开！", "info", 3400);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => showToast("✅ 网址已复制！快发到微信「文件传输助手」在电脑端打开吧", "success", 3200))
        .catch(() => showToast("请点微信右上角「…」转发给文件传输助手即可在电脑打开", "info", 3200));
    } else {
      showToast("请点微信右上角「…」转发给文件传输助手即可在电脑打开", "info", 3200);
    }
  });

  // Grade Onboarding Selector
  function applySelectedGrade(gradeKey, silent = false) {
    if (TEXTBOOK_CURRICULUM[gradeKey]) {
      state.selectedTbGrade = gradeKey;
      const units = TEXTBOOK_CURRICULUM[gradeKey].units;
      if (units && units.length > 0) state.selectedTbUnitId = units[0].id;
      renderTextbookStrip();
      if (!state.running && state.mode === "textbook") updateTextbookOverlayPreview();
      if (!silent) {
        const gLabel = TEXTBOOK_CURRICULUM[gradeKey].gradeName.slice(0, 3);
        showToast(`🎓 已为你匹配小学${gLabel}语文课本！随时点「📚 课本生字」同步听写`, "success", 3200);
      }
    }
  }

  function openOnboardingModal() {
    el.onboardingModal.classList.remove("hidden");
  }

  document.querySelectorAll("[data-onb-grade]").forEach(btn => {
    btn.addEventListener("click", () => {
      const gk = btn.dataset.onbGrade;
      profile.userGrade = gk;
      saveProfile();
      el.onboardingModal.classList.add("hidden");
      applySelectedGrade(gk, false);
    });
  });

  document.getElementById("skipOnboardingBtn").addEventListener("click", () => {
    if (!profile.userGrade) {
      profile.userGrade = "skipped";
      saveProfile();
    }
    el.onboardingModal.classList.add("hidden");
  });


  // Footer quick links
  document.getElementById("footerGradeBtn").addEventListener("click", (e) => {
    e.currentTarget.blur();
    openOnboardingModal();
  });
  document.getElementById("footerBackupBtn").addEventListener("click", (e) => {
    e.currentTarget.blur();
    openProfileModal("overview");
  });

  // Boot
  ensureDailyState();
  initMobileBridgeBanner();
  applySkin(currentSkin);
  wireSkinInputs();
  buildKeyboard();
  if (profile.userGrade && TEXTBOOK_CURRICULUM[profile.userGrade]) {
    applySelectedGrade(profile.userGrade, true);
  }
  renderHeaderProfile();
  renderHeaderBadges();
  renderDailyHeaderBadge();
  renderBossStrip();
  renderKidsCoinUI();
  renderTextbookStrip();
  switchMode("kids");
  fitViewportLayout();
  setTimeout(fitViewportLayout, 120);
  if (!profile.userGrade) {
    setTimeout(openOnboardingModal, 220);
  }
