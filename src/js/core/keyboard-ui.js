  let achToastTimer = null;
  function showAchToast(meta) {
    document.getElementById("achToastIcon").textContent = meta.icon;
    document.getElementById("achToastTitle").textContent = meta.title + " · " + meta.desc;
    const toast = document.getElementById("achToast");
    toast.classList.add("show");
    sfx.levelUp();
    clearTimeout(achToastTimer);
    achToastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
  }

  let appToastTimer = null;
  function showToast(msg, type = "info", duration = 2600) {
    if (!el.appToast) return;
    el.appToast.textContent = msg;
    el.appToast.className = "app-toast show" + (type !== "info" ? ` toast-${type}` : "");
    clearTimeout(appToastTimer);
    appToastTimer = setTimeout(() => el.appToast.classList.remove("show"), duration);
  }

  let confirmCallback = null;
  function openConfirmModal({ title = "⚠️ 请确认操作", message = "", confirmText = "确定", danger = false, onConfirm = null }) {
    document.getElementById("confirmModalTitle").textContent = title;
    document.getElementById("confirmModalMsg").textContent = message;
    const okBtn = document.getElementById("confirmOkBtn");
    okBtn.textContent = confirmText;
    okBtn.style.background = danger ? "linear-gradient(135deg, #ef4444, #dc2626)" : "";
    confirmCallback = onConfirm;
    el.confirmModal.classList.remove("hidden");
  }

  function closeConfirmModal() {
    el.confirmModal.classList.add("hidden");
    confirmCallback = null;
  }


  /* =========================================================
     9. VIRTUAL KEYBOARD & FINGER HIGHLIGHTING
     ========================================================= */
  const keyElements = {};

  function buildKeyboard() {
    el.virtualKeyboard.innerHTML = "";
    KB_ROWS.forEach(row => {
      const rowDiv = document.createElement("div");
      rowDiv.className = "kb-row";
      row.forEach(item => {
        const div = document.createElement("div");
        div.className = "key";
        let code = "";
        if (typeof item === "string") {
          code = item;
          div.textContent = item.toUpperCase();
          if (item === "f" || item === "j") div.classList.add("home-key");
          if (item === "v") {
            const hint = document.createElement("span");
            hint.className = "v-hint";
            hint.textContent = "ü";
            div.appendChild(hint);
          }
        } else {
          div.textContent = item.k;
          if (item.cls) div.classList.add(item.cls);
          code = item.code || "";
        }
        if (code && KEY_FINGER[code]) {
          const fCode = KEY_FINGER[code];
          div.style.setProperty("--key-color", FINGER_META[fCode].color);
          div.dataset.key = code;
          keyElements[code] = div;
          div.addEventListener("pointerdown", (ev) => {
            ev.preventDefault();
            handleVirtualKeyTap(code);
          });
        }
        rowDiv.appendChild(div);
      });
      el.virtualKeyboard.appendChild(rowDiv);
    });
  }

  function highlightNextKey(letter) {
    Object.values(keyElements).forEach(k => k.classList.remove("target", "trap-choice"));
    document.querySelectorAll(".finger-shape").forEach(f => {
      f.classList.remove("active-finger");
      f.style.removeProperty("--active-finger-color");
    });

    if (!letter) {
      el.fingerText.textContent = "双手放回基准键位：左手 ASDF，右手 JKL;";
      el.fingerDot.style.background = "var(--accent-cyan)";
      return;
    }

    const ch = letter.toLowerCase();
    const keyEl = keyElements[ch];
    if (keyEl) keyEl.classList.add("target");

    const fCode = KEY_FINGER[ch];
    if (fCode && FINGER_META[fCode]) {
      const meta = FINGER_META[fCode];
      el.fingerDot.style.background = meta.color;
      el.fingerDot.style.color = meta.color;
      const extra = ch === "v" ? " (代替 ü)" : "";
      el.fingerText.innerHTML = `下一键：<strong style="color:${meta.color};font-size:16px;">${ch.toUpperCase()}${extra}</strong> &nbsp;→&nbsp; 推荐使用 <strong style="color:${meta.color}">${meta.name}</strong>`;
      const svgFinger = document.getElementById(meta.svgId);
      if (svgFinger) {
        svgFinger.classList.add("active-finger");
        svgFinger.style.setProperty("--active-finger-color", meta.color);
      }
    }
  }

  function highlightTrapChoiceKeys(chA, chB, item) {
    Object.values(keyElements).forEach(k => k.classList.remove("target", "trap-choice"));
    document.querySelectorAll(".finger-shape").forEach(f => {
      f.classList.remove("active-finger");
      f.style.removeProperty("--active-finger-color");
    });
    const a = chA.toLowerCase();
    const b = chB.toLowerCase();
    if (keyElements[a]) keyElements[a].classList.add("trap-choice");
    if (keyElements[b]) keyElements[b].classList.add("trap-choice");
    el.fingerDot.style.background = "#f59e0b";
    el.fingerDot.style.color = "#f59e0b";
    const polyChar = item.zh[item.polyIdx];
    el.fingerText.innerHTML = `🔀 多音字陷阱！请根据语境判断「<strong style="color:#fbbf24;">${polyChar}</strong>」该按 <strong style="color:#fbbf24;font-size:16px;">${a.toUpperCase()}</strong> 还是 <strong style="color:#fbbf24;font-size:16px;">${b.toUpperCase()}</strong>？（别踩雷！）`;
  }

  function flashKeyVisual(letter, isCorrect) {
    const keyEl = keyElements[letter.toLowerCase()];
    if (!keyEl) return;
    const cls = isCorrect ? "pressed" : "wrong-hit";
    keyEl.classList.add(cls);
    setTimeout(() => keyEl.classList.remove(cls), 140);
  }


  /* =========================================================
     17. INPUT HANDLER
     ========================================================= */
  let imeToastTimer = null;
  function showImeWarning() {
    el.imeToast.classList.add("show");
    clearTimeout(imeToastTimer);
    imeToastTimer = setTimeout(() => el.imeToast.classList.remove("show"), 3200);
  }

  function isAnyModalOpen() {
    return !el.resultModal.classList.contains("hidden") ||
           !el.profileModal.classList.contains("hidden") ||
           !el.skinModal.classList.contains("hidden") ||
           !el.bossEditorModal.classList.contains("hidden") ||
           !el.gachaModal.classList.contains("hidden") ||
           !el.tbEditorModal.classList.contains("hidden") ||
           !el.mistakeModal.classList.contains("hidden") ||
           !el.dailyModal.classList.contains("hidden") ||
           !el.eyeCareModal.classList.contains("hidden") ||
           !el.confirmModal.classList.contains("hidden") ||
           !el.onboardingModal.classList.contains("hidden");
  }


  function handleVirtualKeyTap(code) {
    if (!state.running || state.paused || isAnyModalOpen()) return;
    if (code === " ") {
      if ((state.mode === "defense" || state.mode === "boss") && state.empCharge >= 100) {
        triggerEmpBlast();
      } else if (state.mode === "kids") {
        triggerKidsUltimate();
      }
      return;
    }
    if (!/^[a-z]$/.test(code)) return;
    if (state.mode === "dojo" || state.mode === "sprint" || state.mode === "textbook") {
      handleTextInput(code);
    } else if (state.mode === "kids") {
      handleKidsInput(code);
    } else {
      handleBattleInput(code);
    }
  }
