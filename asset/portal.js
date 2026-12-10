    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycby7igZwLMvjvnzLLV_HghmN0gmxSt4b9OE_m2LOH45FxpB6_MQwhTXcOr1dp-Uztsuzsw/exec";
    
    // TOKEN IPAPI RESMI (SAMA SEPERTI WCAPTCHA V2.7 - AKTIF S.D. 12 SEPT 2026)
    const IPAPI_TOKEN = "PEX29yL3AOpQy4J05eM8k94oR8YOnpA2xR9j5SrtX0eSTh9JqP";

    let currentTab = "FREE";
    let userIp = "Unknown";
    let userCountry = "Unknown";
    let pageLoadTime = 0;
    let rawDriveUrl = "";         // Lama (kompatibilitas)
    let rawDriveUrlAndroid = "";  // SMART DOWNLOAD: URL direct Android/JoiPlay
    let rawDriveUrlPc = "";       // SMART DOWNLOAD: URL direct PC/MTool
    let currentTipeStorage = "FILE"; 
    let activeEmail = "";
    let activeGameId = "";
    let activeToken = ""; 
    let isTokenBurned = false; // Flag status token
    let isProtectionActive = false; // Flag kontrol utama cegah exit tab
    let isFormDirty = false; // Flag status interaksi input/form user
    let countdownInterval = null;
    let masterGamesData = [];

    // =========================================================================
    // INLINE PROGRESS BAR UI LOGIC
    // =========================================================================
    function updateProgressUI(percent, titleText, stepText, isSuccess = false) {
      const box = document.getElementById("inlineProgressBox");
      const fill = document.getElementById("progressFillBar");
      const percentTxt = document.getElementById("progressPercentText");
      const titleTxt = document.getElementById("progressTitleText");
      const stepTxt = document.getElementById("progressStepText");

      if (!box || !fill) return;

      box.style.display = "block";
      fill.style.width = percent + "%";
      if (percentTxt) percentTxt.innerText = percent + "%";

      if (titleText && titleTxt) titleTxt.innerHTML = titleText;
      if (stepText && stepTxt) stepTxt.innerHTML = stepText;

      const noticeCard = document.getElementById("progressNoticeCard");
      if (noticeCard) {
        noticeCard.style.display = isSuccess ? "none" : "block";
      }

      if (isSuccess) {
        fill.classList.add("success");
      } else {
        fill.classList.remove("success");
      }
    }

    function hideProgressUI() {
      const box = document.getElementById("inlineProgressBox");
      if (box) box.style.display = "none";
      const noticeCard = document.getElementById("progressNoticeCard");
      if (noticeCard) noticeCard.style.display = "none";
    }

    // =========================================================================
    // CLIENT-SIDE TOKEN SHIELD (PENCEKAL TUTUP TAB / REFRESH)
    // =========================================================================
    function handleBeforeUnload(e) {
      // Defender HANYA aktif jika proteksi di-lock DAN user sudah berinteraksi/mengisi form
      if (isProtectionActive && isFormDirty) {
        e.preventDefault();
        e.returnValue = ""; // Wajib ada untuk memicu pop-up dialog bawaan browser
        return "";
      }
    }

    function lockUserExit() {
      isProtectionActive = true;
      window.addEventListener("beforeunload", handleBeforeUnload);
    }

    function unlockUserExit() {
      isProtectionActive = false;
      window.removeEventListener("beforeunload", handleBeforeUnload);
    }

    // Catatan: Token tetap ACTIVE ketika tab/browser ditutup agar user dapat me-resume sesi dalam kurun 1 jam.

    // SISTEM STORAGE SESI
    function saveSessionData(data) {
      const strData = JSON.stringify(data);
      try { localStorage.setItem('portal_session', strData); } catch(e){}
      try { sessionStorage.setItem('portal_session', strData); } catch(e){}
    }

    function getSessionData() {
      let data = null;
      try { data = localStorage.getItem('portal_session'); } catch(e){}
      if (!data) {
        try { data = sessionStorage.getItem('portal_session'); } catch(e){}
      }
      return data ? JSON.parse(data) : null;
    }

    function removeSessionData() {
      try { localStorage.removeItem('portal_session'); } catch(e){}
      try { sessionStorage.removeItem('portal_session'); } catch(e){}
    }

    function copyPassword(elementId, btnElem) {
      const textElement = document.getElementById(elementId);
      if (!textElement) return;
      const text = textElement.innerText;
      
      if (!navigator.clipboard) {
        fallbackCopyText(text, () => showCopyFeedback(btnElem));
        return;
      }

      navigator.clipboard.writeText(text).then(() => {
        showCopyFeedback(btnElem);
      }).catch(() => {
        fallbackCopyText(text, () => showCopyFeedback(btnElem));
      });
    }

    function showCopyFeedback(btnElem) {
      const originalHTML = btnElem.innerHTML;
      btnElem.innerHTML = "&#10003; Tersalin!";
      btnElem.style.background = "#16a34a";
      setTimeout(() => {
        btnElem.innerHTML = originalHTML;
        btnElem.style.background = "#f59e0b";
      }, 2000);
    }

    async function fetchPaymentGateway(paymentId, btnElem, onSuccess) {
      if (!btnElem) return;
      if (btnElem.dataset.loading === "true") return;

      btnElem.dataset.loading = "true";
      const originalHTML = btnElem.innerHTML;
      btnElem.innerHTML = "Memuat...";
      btnElem.style.opacity = "0.7";
      btnElem.style.pointerEvents = "none";

      const restoreBtn = () => {
        btnElem.dataset.loading = "false";
        btnElem.innerHTML = originalHTML;
        btnElem.style.opacity = "";
        btnElem.style.pointerEvents = "";
      };

      try {
        const url = SCRIPT_URL + "?action=get_payment_info&paymentId=" + encodeURIComponent(paymentId);
        const res = await fetch(url);
        const data = await res.json();

        if (data && data.success && data.content) {
          restoreBtn();
          onSuccess(data.content, data.namaInfo || paymentId);
        } else {
          restoreBtn();
          alert("Gagal mengambil info pembayaran: " + (data && data.message ? data.message : "Error tidak diketahui"));
        }
      } catch (err) {
        restoreBtn();
        alert("Gagal terhubung ke server payment: " + err.message);
      }
    }

    function copyDana(btnElem) {
      fetchPaymentGateway("PAY_DANA", btnElem, (danaNum) => {
        const copyAction = () => {
          const originalHTML = btnElem.innerHTML;
          btnElem.innerHTML = "&#10003; Disalin!";
          btnElem.style.background = "#16a34a";
          btnElem.style.color = "#ffffff";
          btnElem.style.borderColor = "#16a34a";
          alert("Nomor Dana (" + danaNum + ") berhasil disalin!");
          setTimeout(() => {
            btnElem.innerHTML = originalHTML;
            btnElem.style.background = "";
            btnElem.style.color = "";
            btnElem.style.borderColor = "";
          }, 2000);
        };

        if (navigator.clipboard) {
          navigator.clipboard.writeText(danaNum).then(copyAction).catch(() => {
            fallbackCopyText(danaNum, copyAction);
          });
        } else {
          fallbackCopyText(danaNum, copyAction);
        }
      });
    }

    function copyShopeePay(btnElem) {
      fetchPaymentGateway("PAY_SHOPEEPAY", btnElem, (shopeeNum) => {
        const copyAction = () => {
          const originalHTML = btnElem.innerHTML;
          btnElem.innerHTML = "&#10003; Disalin!";
          btnElem.style.background = "#16a34a";
          alert("Nomor ShopeePay (" + shopeeNum + ") berhasil disalin!");
          setTimeout(() => {
            btnElem.innerHTML = originalHTML;
            btnElem.style.background = "#ee4d2d";
          }, 2000);
        };

        if (navigator.clipboard) {
          navigator.clipboard.writeText(shopeeNum).then(copyAction).catch(() => {
            fallbackCopyText(shopeeNum, copyAction);
          });
        } else {
          fallbackCopyText(shopeeNum, copyAction);
        }
      });
    }

    function openSaweria(btnElem) {
      fetchPaymentGateway("PAY_SAWERIA", btnElem, (saweriaUrl) => {
        window.open(saweriaUrl, "_blank", "noopener");
      });
    }

    function fallbackCopyText(text, callback) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        if (callback) callback();
      } catch (err) {
        console.error("Fallback copy failed", err);
      }
      document.body.removeChild(textarea);
    }

    // Helper Generator Device Fingerprint ID (Ringan & Unik)
    function generateDeviceFingerprint() {
      try {
        const nav = navigator;
        const scr = window.screen;
        const components = [
          nav.userAgent || "",
          nav.language || "",
          scr.colorDepth || "",
          scr.width + "x" + scr.height,
          new Date().getTimezoneOffset(),
          nav.hardwareConcurrency || "",
          nav.maxTouchPoints || 0
        ];
        let hash = 0x811c9dc5;
        const str = components.join("|||");
        for (let i = 0; i < str.length; i++) {
          hash ^= str.charCodeAt(i);
          hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
        }
        return "FP_" + (hash >>> 0).toString(16);
      } catch (e) {
        return "FP_UNKNOWN";
      }
    }

    // =========================================================================
    // 3-TIER SMART IP DETECTOR LOGIC (SAMA PERSIS DENGAN WCAPTCHA V2.7)
    // =========================================================================
    function getSmartUserIp() {
      // TIER 1: Gunakan IPAPI + Token Resmi (Prioritas Utama)
      fetch(`https://ipapi.co/json/?key=${IPAPI_TOKEN}`)
        .then(res => {
          if (!res.ok) throw new Error("Tier 1 Limit/Error");
          return res.json();
        })
        .then(data => {
          if (data.ip) userIp = data.ip;
          if (data.country_code) userCountry = data.country_code;
          console.log("🌐 GeoIP Loaded (Tier 1):", userIp, userCountry);
        })
        .catch(() => {
          // TIER 2: Fallback ke IPAPI Publik tanpa Token
          fetch("https://ipapi.co/json/")
            .then(res => {
              if (!res.ok) throw new Error("Tier 2 Limit/Error");
              return res.json();
            })
            .then(data => {
              if (data.ip) userIp = data.ip;
              if (data.country_code) userCountry = data.country_code;
              console.log("🌐 GeoIP Loaded (Tier 2):", userIp, userCountry);
            })
            .catch(() => {
              // TIER 3: Fallback akhir ke Ipify (Khusus IP saja)
              fetch("https://api.ipify.org?format=json")
                .then(res => res.json())
                .then(data => {
                  if (data.ip) userIp = data.ip;
                  console.log("🌐 GeoIP Loaded (Tier 3 - IP Only):", userIp);
                })
                .catch(err => console.error("❌ All GeoIP Tiers Failed:", err));
            });
        });
    }

    // =========================================================================
    // 🛰️ REMOTE PORTAL CONTROL UI ENGINE (QUERY_PORTAL_REMOTE)
    // =========================================================================
    let remoteServerState = {
      status: "ACTIVE",
      kondisiServer: "STABLE SYSTEM",
      pesan: ""
    };

    function checkRemoteServerStatus() {
      // Dinonaktifkan agar tidak memanggil API get_server_config
      return;
    }

    function renderSystemStatusUI(state) {
      const card = document.getElementById("systemStatusCard");
      const badge = document.getElementById("systemStatusBadge");
      const msg = document.getElementById("systemStatusMessage");
      const btn = document.getElementById("btnSubmit");
      const selectCat = document.getElementById("selectCategory");
      const selectGame = document.getElementById("selectGame");
      const emailInput = document.getElementById("emailUser");

      if (!card || !badge || !msg) return;

      const st = state.status;
      const kondisi = state.kondisiServer || "STABLE SYSTEM";
      const pesan = state.pesan || "Sistem berjalan normal.";

      // Reset style variant classes
      card.className = "system-status-card";
      badge.className = "status-badge";

      if (st === "ACTIVE") {
        card.classList.add("status-active");
        badge.classList.add("badge-stable");
        badge.innerHTML = "🟢 " + kondisi;
        msg.innerHTML = pesan || "Sistem berjalan normal.";

        if (btn && btn.innerText.includes("Server")) {
          btn.disabled = false;
          btn.innerText = "KLAIM AKSES";
        }
      } else if (st === "UPDATE") {
        card.classList.add("status-update");
        badge.classList.add("badge-update");
        badge.innerHTML = "🔵 " + kondisi;
        msg.innerHTML = pesan || "Sistem backend sedang dalam pemeliharaan ringan/update.";

        if (btn) {
          btn.disabled = true;
          btn.innerText = "🔒 Server Sedang Dalam Update Backend";
        }
      } else if (st === "REPAIR") {
        card.classList.add("status-repair");
        badge.classList.add("badge-repair");
        badge.innerHTML = "🟠 " + kondisi;
        msg.innerHTML = pesan || "Sistem portal sedang dalam perbaikan (REPAIR). Token & klaim ditahan sementara.";

        if (btn) {
          btn.disabled = true;
          btn.innerText = "🛠️ Server Dalam Perbaikan (REPAIR)";
        }
        if (selectCat) selectCat.disabled = true;
        if (selectGame) selectGame.disabled = true;
        if (emailInput) emailInput.disabled = true;
      } else if (st === "DISABLE") {
        card.classList.add("status-disable");
        badge.classList.add("badge-down");
        badge.innerHTML = "🔴 " + kondisi;
        msg.innerHTML = pesan || "Server portal dinonaktifkan (OFF SERVER DOWN). Portal hanya tampilan statis.";

        if (btn) {
          btn.disabled = true;
          btn.innerText = "⛔ Server Portal Nonaktif (OFF)";
        }
        if (selectCat) selectCat.disabled = true;
        if (selectGame) selectGame.disabled = true;
        if (emailInput) emailInput.disabled = true;
      }
    }

    /**
     * [OPTIMIZED] Helper: Tampilkan kartu status (dari hidden) lalu render datanya.
     * Dipanggil setelah validasi token berhasil atau saat restore session.
     */
        function showPaymentButtonsUI() {
      const area = document.getElementById("paymentButtonsArea");
      if (area) area.style.display = "block";

      // Tampilkan card checker akses halaman cek (hanya untuk user ber-token valid)
      const checkerCard = document.getElementById("checkerCard");
      if (checkerCard) checkerCard.style.display = "block";
    }

    function showAndRenderServerStatus(serverConfig) {
      const card = document.getElementById("systemStatusCard");
      if (card) card.style.display = "flex";
      renderSystemStatusUI(serverConfig);
    }

    // =========================================================================
    // INITIALIZATION & LIFECYCLE MANAGEMENT
    // =========================================================================
    document.addEventListener("DOMContentLoaded", async function() {
      pageLoadTime = Date.now();
      
      // [OPTIMIZED] Status server TIDAK lagi di-fetch otomatis di sini.
      // Data status server kini dikirim bersama respons validasi token (action=validate),
      // sehingga kunjungan tanpa token (portal ompong) tidak membuang kuota GAS API.

      // MENGAMBIL DATA GEO IP DENGAN LOGIKA 3-TIER SMART IP
      getSmartUserIp();


      // MEMASANG LISTENER UTAMA PENANDA FORM DIRTY
      attachFormDirtyListeners();

      // BroadcastChannel untuk Sinkronisasi Kunci Dual Tab Real-time
      const tabChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("rynet_portal_tab_lock") : null;
      let currentTabId = sessionStorage.getItem("portal_tab_id");
      if (!currentTabId) {
        currentTabId = "TAB_PORTAL_" + Math.random().toString(36).substr(2, 9) + "_" + Date.now();
        sessionStorage.setItem("portal_tab_id", currentTabId);
      }

      if (tabChannel) {
        tabChannel.onmessage = function(event) {
          if (event.data && event.data.type === "PING_ACTIVE_TAB") {
            // Beri tahu tab baru bahwa tab ini sedang aktif
            tabChannel.postMessage({ type: "PONG_TAB_ACTIVE", tabId: currentTabId });
          } else if (event.data && event.data.type === "PONG_TAB_ACTIVE" && event.data.tabId !== currentTabId) {
            // Jika ada tab lain yang membalas, kunci tab saat ini!
            lockPortalState("⛔ **Akses Terkunci (Dual Tab Detected):** Portal ini sudah aktif berjalan di Tab Browser lain. Harap selesaikan atau tutup tab pertama terlebih dahulu.");
            hideLoadingModal();
          }
        };
        // Kirim PING saat dimuat untuk cek tab lain
        tabChannel.postMessage({ type: "PING_ACTIVE_TAB" });
      }

      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');
      const urlTabId = urlParams.get('tabId');
      const sessionData = getSessionData();

      // SKENARIO A: KUNJUNGAN DENGAN TOKEN DARI WCAPTCHA (PRIORITAS UTAMA)
      if (token) {
        try {
          // Hapus data sesi lama agar token baru di URL diproses segar
          removeSessionData();
          activeToken = token;
          isTokenBurned = false;
          
          setLoadingText("Memverifikasi & Mengamankan Sesi...", "Mohon jangan tutup atau refresh halaman ini agar token Anda tidak hangus.");
          lockUserExit();

          const fpId = generateDeviceFingerprint();
          const validateUrl = `${SCRIPT_URL}?action=validate&token=${encodeURIComponent(token)}&tabId=${encodeURIComponent(urlTabId || currentTabId)}&fingerprintId=${encodeURIComponent(fpId)}`;
          const res = await fetch(validateUrl);
          const data = await res.json();

          if (data.status === "success" || data.success || data.status === "burned_fallback") {
            isTokenBurned = false; // Token aktif belum di-burn

            const durationSec = data.remainingSeconds !== undefined ? data.remainingSeconds : (data.durationSeconds || 300);
            const durationMs = Math.max(1, durationSec) * 1000;
            const targetTime = Date.now() + durationMs;

            masterGamesData = data.games || [];
            populateCategoryDropdown();

            // [OPTIMIZED] Render status server real dari respons validate (tanpa fetch terpisah)
            const serverConfig = {
              status: data.serverStatus || "ACTIVE",
              kondisiServer: data.kondisiServer || "STABLE SYSTEM",
              pesan: data.pesan || "Sistem berjalan normal."
            };
            showAndRenderServerStatus(serverConfig);

            saveSessionData({
              token: token,
              tabId: currentTabId,
              games: masterGamesData,
              stats: data.stats || {},
              serverConfig: serverConfig,
              targetTime: targetTime
            });

            window.history.replaceState({}, document.title, window.location.pathname);

            updateStatsUI(data.stats);
            // Tampilkan widget statistik setelah data real tersedia
            const statsBox = document.querySelector(".stats-box");
            if (statsBox) statsBox.style.display = "grid";

            // Tampilkan 3 tombol pembayaran untuk user dengan token valid
            showPaymentButtonsUI();
            if (typeof showAdCarousel === "function") showAdCarousel();

            startCountdownTimer(targetTime);
            
            lockUserExit();
          } else {
            isTokenBurned = true;
            unlockUserExit();

            // [OPTIMIZED] Jika backend mengirim data server status (misal DISABLE/REPAIR), render ke UI
            if (data.serverStatus) {
              showAndRenderServerStatus({
                status: data.serverStatus,
                kondisiServer: data.kondisiServer || data.serverStatus,
                pesan: data.pesan || data.message || ""
              });
            }

            lockPortalState("⚠️ Akses Ditolak: " + (data.message || "Token WCaptcha tidak valid, sudah digunakan, atau kedaluwarsa!"));
          }
        } catch (err) {
          console.error("Error Validasi Token:", err);
          isTokenBurned = true;
          unlockUserExit();
          lockPortalState("⚠️ Gagal terhubung ke server verifikasi. Silakan coba lagi nanti.");
        } finally {
          hideLoadingModal();
        }
        return;
      }

      // SKENARIO B: REFRESH / AKSED RIWAYAT BROWSER / COOKIE (TANPA PARAMETER TOKEN DI URL)
      if (sessionData) {
        try {
          const remainingMs = sessionData.targetTime - Date.now();

          if (remainingMs > 0) {
            if (sessionData.token) activeToken = sessionData.token;
            isTokenBurned = false;

            masterGamesData = sessionData.games || [];
            populateCategoryDropdown();

            // [OPTIMIZED] Restore status server dari session storage
            if (sessionData.serverConfig) {
              showAndRenderServerStatus(sessionData.serverConfig);
            }

            updateStatsUI(sessionData.stats);
            // Tampilkan widget statistik dari data session
            const statsBox = document.querySelector(".stats-box");
            if (statsBox) statsBox.style.display = "grid";

            // Tampilkan 3 tombol pembayaran untuk user dengan token valid
            showPaymentButtonsUI();
            if (typeof showAdCarousel === "function") showAdCarousel();

            startCountdownTimer(sessionData.targetTime);
            
            lockUserExit();
            hideLoadingModal();
            return;
          } else {
            removeSessionData();
            unlockUserExit();
            lockPortalState("⏰ Sesi aktif telah habis (EXPIRED). Silakan verifikasi ulang melalui WCaptcha di blog.");
            hideLoadingModal();
            return;
          }
        } catch (e) {
          removeSessionData();
        }
      }

      // TANPA TOKEN & SESI KEDALUWARSA / DIBUN
      isTokenBurned = true;
      unlockUserExit();
      lockPortalState("⚠️ Akses Ditolak: Anda belum menyelesaikan verifikasi WCaptcha di postingan blog atau sesi telah berakhir!");
      hideLoadingModal();
    });

    function attachFormDirtyListeners() {
      const inputs = ["emailUser", "kodeAkses"];
      inputs.forEach(id => {
        const elem = document.getElementById(id);
        if (elem) {
          elem.addEventListener("input", function() {
            if (this.value.trim() !== "") {
              isFormDirty = true;
            }
            evalSubmitButtonState();
          });
        }
      });

      const selects = ["selectCategory", "selectGame", "selectPlatform"];
      selects.forEach(id => {
        const elem = document.getElementById(id);
        if (elem) {
          elem.addEventListener("change", function() {
            if (this.value !== "") {
              isFormDirty = true;
            }
            evalSubmitButtonState();
          });
        }
      });
    }

    function setLoadingText(title, subtext) {
      const t = document.getElementById("loadingModalTitle");
      const s = document.getElementById("loadingModalSubtext");
      if (t) t.innerText = title;
      if (s) s.innerText = subtext;
    }

    function hideLoadingModal() {
      const modal = document.getElementById("loadingModal");
      if (modal) {
        modal.style.opacity = "0";
        setTimeout(() => {
          modal.style.display = "none";
        }, 300);
      }
    }

    // Safety Watchdog: Pastikan modal loading lepas maksimal dalam 8 detik dalam kondisi apa pun
    setTimeout(function() {
      const modal = document.getElementById("loadingModal");
      if (modal && (modal.style.display !== "none" || modal.style.opacity !== "0")) {
        console.warn("Safety Watchdog: Memaksa lepas loading modal karena batas waktu inisialisasi tercapai.");
        hideLoadingModal();
      }
    }, 8000);

    // =========================================================================
    // DYNAMIC CATEGORY POPULATOR & DEPENDENT DROPDOWN LOGIC (KATEGORI -> GAME)
    // =========================================================================
    function populateCategoryDropdown() {
      const categorySelect = document.getElementById("selectCategory");
      if (!categorySelect || !Array.isArray(masterGamesData)) return;

      const categoryLabelMap = {
        "RPG": "RPG (Role-Playing Game)",
        "RVN": "RVN (Raising Visual Novel)",
        "VN": "VN (Visual Novel)",
        "BAKA": "BAKA (Baka Archive)"
      };

      const categoriesSet = new Set();
      masterGamesData.forEach(g => {
        let cat = g.kategori ? String(g.kategori).trim().toUpperCase() : "";
        if (!cat && g.id) {
          const parts = String(g.id).split("_");
          if (parts.length > 1) {
            cat = parts[1].replace(/[0-9]/g, "").toUpperCase();
          }
        }
        if (cat) categoriesSet.add(cat);
      });

      categorySelect.innerHTML = '<option value="">-- Pilih Kategori Arsip --</option>';

      // Urutkan kategori agar Tampilan Dropdown Konsisten
      const sortedCategories = Array.from(categoriesSet).sort();

      sortedCategories.forEach(cat => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = categoryLabelMap[cat] || `${cat} (Kategori Arsip)`;
        categorySelect.appendChild(opt);
      });
    }

    let isQuotaFull = false;

    function evalSubmitButtonState() {
      const btn = document.getElementById("btnSubmit");
      if (!btn) return;

      // Jangan matikan/ubah tombol jika sedang dalam proses submit / polling antrean
      const currentText = btn.innerText || "";
      if (currentText.includes("Memproses") || currentText.includes("Loading") || currentText.includes("Mengirim")) {
        return;
      }

      // ── LAYER 1: Ambil nilai semua input form ────────────────────────────────
      const catVal      = (document.getElementById("selectCategory")?.value || "").trim();
      const gameVal     = (document.getElementById("selectGame")?.value || "").trim();
      const emailVal    = (document.getElementById("emailUser")?.value || "").trim();
      const kodeVal     = (document.getElementById("kodeAkses")?.value || "").trim();
      const platformArea = document.getElementById("platformSelectArea");
      const platformVal = (document.getElementById("selectPlatform")?.value || "").trim();
      const isPlatformAreaVisible = platformArea && platformArea.style.display !== "none";

      // ── LAYER 2: Validasi Statis (prasyarat input per tab) ───────────────────
      const isCatValid      = catVal !== "";
      const isGameValid     = gameVal !== "";
      const isEmailValid    = emailVal !== "" && emailVal.includes("@") && emailVal.includes(".");
      const isKodeValid     = kodeVal.length === 10; // Tepat 10 karakter kode akses premium
      // Platform wajib dipilih jika area platform tampil (dan tidak di-lock/disabled)
      const platformSelect = document.getElementById("selectPlatform");
      const isPlatformLocked = platformSelect && platformSelect.disabled;
      const isPlatformValid = !isPlatformAreaVisible || isPlatformLocked || platformVal !== "";

      // Cek apakah game yang dipilih berlabel PREMIUM_ONLY
      const selectedGameObj = (gameVal && Array.isArray(masterGamesData))
        ? masterGamesData.find(g => String(g.id || "").trim() === gameVal)
        : null;
      const selectedAksesLevel = selectedGameObj
        ? String(selectedGameObj.accessLevel || selectedGameObj.aksesLevel || selectedGameObj.akses || selectedGameObj.access || selectedGameObj.akses_level || selectedGameObj.access_level || "").toUpperCase()
        : "";
      const isPremiumOnly = selectedAksesLevel === "PREMIUM_ONLY";

      // ── LAYER 3: Evaluasi Gabungan Statis + Dinamis (Kuota) per Tab ──────────
      if (currentTab === "FREE") {
        if (isPremiumOnly) {
          // [PREMIUM_ONLY] Game khusus premium: Tombol FREE dimatikan & label diubah
          btn.disabled = true;
          btn.innerText = "KHUSUS PREMIUM";
        } else if (isQuotaFull) {
          // [DINAMIS] Kuota Gratis FULL (3/3): Tombol FREE dimatikan, user diarahkan ke Tab PREMIUM
          btn.disabled = true;
          btn.innerText = "KLAIM AKSES";
        } else {
          // [STATIS] Kuota masih ada: Tombol ENABLE jika Kategori + Game + Platform + Email sudah diisi
          btn.disabled = !(isCatValid && isGameValid && isPlatformValid && isEmailValid);
          btn.innerText = "KLAIM AKSES";
        }
      } else if (currentTab === "PREMIUM") {
        // [STATIS] Status kuota gratis DIABAIKAN di Tab PREMIUM
        // Tombol ENABLE jika Kategori + Game + Platform + Email + Kode Akses (10 digit) sudah diisi
        btn.disabled = !(isCatValid && isGameValid && isPlatformValid && isEmailValid && isKodeValid);
        btn.innerText = "KLAIM AKSES";
      }
    }

    function onCategoryChange() {
      const categorySelect = document.getElementById("selectCategory");
      const gameSelect = document.getElementById("selectGame");
      const warningCard = document.getElementById("premiumWarningCard");
      const platformArea = document.getElementById("platformSelectArea");
      const platformSelect = document.getElementById("selectPlatform");
      const selectedCategory = categorySelect.value.trim().toUpperCase();

      if (warningCard) warningCard.style.display = "none";
      if (platformArea) platformArea.style.display = "none";
      if (platformSelect) {
        platformSelect.value = "";
        platformSelect.disabled = false;
        platformSelect.innerHTML = '<option value="">-- Pilih Platform --</option><option value="ANDROID">Android</option><option value="PC">PC / Windows</option>';
      }

      if (selectedCategory !== "") {
        isFormDirty = true;
      }

      gameSelect.innerHTML = "";

      if (!selectedCategory) {
        gameSelect.disabled = true;
        gameSelect.innerHTML = '<option value="">-- Pilih Kategori Terlebih Dahulu --</option>';
        evalSubmitButtonState();
        return;
      }

      if (!Array.isArray(masterGamesData) || masterGamesData.length === 0) {
        gameSelect.disabled = true;
        gameSelect.innerHTML = '<option value="">-- Data Game Belum Dimuat --</option>';
        evalSubmitButtonState();
        return;
      }

      const filteredGames = masterGamesData.filter(g => {
        let gameCat = g.kategori ? String(g.kategori).trim().toUpperCase() : "";

        // Fallback ekstraksi presisi dari ID Game jika kolom kategori di sheet kosong (cth: RYNET_RVN001 -> RVN)
        if (!gameCat && g.id) {
          const parts = String(g.id).split("_");
          if (parts.length > 1) {
            gameCat = parts[1].replace(/[0-9]/g, "").toUpperCase();
          }
        }

        // Strict Exact Match: Hanya cocokkan jika kategori persis sama
        return gameCat === selectedCategory;
      });

      if (filteredGames.length === 0) {
        gameSelect.disabled = true;
        gameSelect.innerHTML = '<option value="">-- Tidak Ada Game Tersedia di Kategori Ini --</option>';
        evalSubmitButtonState();
        return;
      }

      gameSelect.disabled = false;
      gameSelect.innerHTML = '<option value="">-- Pilih Game / Visual Novel --</option>';
      
      filteredGames.forEach(g => {
        const opt = document.createElement("option");
        opt.value = String(g.id).trim();
        opt.textContent = g.title || g.namaGame || g.id;
        gameSelect.appendChild(opt);
      });

      evalSubmitButtonState();
    }

    function onGameChange() {
      const gameSelect = document.getElementById("selectGame");
      const warningCard = document.getElementById("premiumWarningCard");
      const platformArea = document.getElementById("platformSelectArea");
      const platformSelect = document.getElementById("selectPlatform");

      if (!gameSelect || !warningCard) {
        evalSubmitButtonState();
        return;
      }

      const selectedGameId = gameSelect.value.trim();
      if (!selectedGameId || !Array.isArray(masterGamesData)) {
        warningCard.style.display = "none";
        if (platformArea) platformArea.style.display = "none";
        if (platformSelect) {
          platformSelect.value = "";
          platformSelect.disabled = false;
          platformSelect.innerHTML = '<option value="">-- Pilih Platform --</option><option value="ANDROID">Android</option><option value="PC">PC / Windows</option>';
        }
        evalSubmitButtonState();
        return;
      }

      isFormDirty = true;

      const gameObj = masterGamesData.find(g => String(g.id || "").trim() === selectedGameId);
      const aksesLevel = gameObj ? String(gameObj.accessLevel || gameObj.aksesLevel || gameObj.akses || gameObj.access || gameObj.akses_level || gameObj.access_level || "").toUpperCase() : "";

      // [SMART DOWNLOAD] Gunakan effectivePlatformMode dari backend (berbasis ISI LINK NYATA)
      // Fallback ke targetPlatform lama jika effectivePlatformMode belum tersedia (backward compat)
      const effectiveMode = gameObj ? String(gameObj.effectivePlatformMode || "").toUpperCase() : "";
      const targetPlatform = gameObj ? String(gameObj.targetPlatform || "ALL_DEVICE").toUpperCase() : "ALL_DEVICE";

      // TAMPILKAN CARD WARN HANYA JIKA GAME BERLABEL PREMIUM_ONLY
      if (aksesLevel === "PREMIUM_ONLY") {
        warningCard.style.display = "block";
      } else {
        warningCard.style.display = "none";
      }

      // [SMART DOWNLOAD] Kelola dropdown platform berdasarkan effectivePlatformMode
      if (platformArea && platformSelect) {
        if (effectiveMode === "ALL_DEVICE_LOCKED" || (effectiveMode === "" && targetPlatform === "ALL_DEVICE" && gameObj && gameObj.hasAllDevice)) {
          // 1 File Universal: Auto-lock ke "Mendukung Android & PC" - user tidak perlu memilih
          platformArea.style.display = "block";
          platformSelect.innerHTML = '<option value="ALL_DEVICE">Mendukung Android & PC (Universal)</option>';
          platformSelect.value = "ALL_DEVICE";
          platformSelect.disabled = true;
        } else if (effectiveMode === "ANDROID_ONLY" || (effectiveMode === "" && targetPlatform === "ANDROID")) {
          // Hanya Android tersedia - Auto-lock ke Android
          platformArea.style.display = "block";
          platformSelect.innerHTML = '<option value="ANDROID">Hanya tersedia untuk Android</option>';
          platformSelect.value = "ANDROID";
          platformSelect.disabled = true;
        } else if (effectiveMode === "PC_ONLY" || (effectiveMode === "" && targetPlatform === "PC")) {
          // Hanya PC tersedia - Auto-lock ke PC
          platformArea.style.display = "block";
          platformSelect.innerHTML = '<option value="PC">Hanya tersedia untuk PC / Windows</option>';
          platformSelect.value = "PC";
          platformSelect.disabled = true;
        } else if (effectiveMode === "NO_LINK") {
          // Semua link kosong (admin belum setup) - sembunyikan dropdown
          platformArea.style.display = "none";
          platformSelect.value = "";
          platformSelect.disabled = true;
        } else {
          // SPLIT_CHOICE atau fallback ALL_DEVICE lama tanpa hasAllDevice: user memilih Android / PC
          platformArea.style.display = "block";
          platformSelect.innerHTML = '<option value="">-- Pilih Platform Target --</option><option value="ANDROID">Android</option><option value="PC">PC / Windows</option>';
          platformSelect.value = "";
          platformSelect.disabled = false;
        }
      }

      evalSubmitButtonState();
    }

    function updateStatsUI(stats) {
      if (!stats) return;
      const elTotal = document.getElementById("valTotalUser");
      const elQuota = document.getElementById("valQuotaFree");
      
      if (elTotal) elTotal.innerText = (stats.totalUser || 0) + " User";
      if (elQuota) elQuota.innerText = (stats.freeToday || 0) + " / " + (stats.maxFree || 3);

      const freeToday = Number(stats.freeToday || 0);
      const maxFree = Number(stats.maxFree || 3);
      isQuotaFull = (freeToday >= maxFree);

      evalSubmitButtonState();
    }

    function switchTab(type) {
      currentTab = type;
      
      const freeBtn = document.getElementById("tabFreeBtn");
      const premBtn = document.getElementById("tabPremBtn");

      if (freeBtn && premBtn) {
        freeBtn.className = type === "FREE" ? "tab-btn active" : "tab-btn";
        premBtn.className = type === "PREMIUM" ? "tab-btn active" : "tab-btn";

        freeBtn.setAttribute("aria-selected", type === "FREE");
        premBtn.setAttribute("aria-selected", type === "PREMIUM");
      }

      document.getElementById("freeInfoArea").style.display = type === "FREE" ? "block" : "none";
      document.getElementById("premInfoArea").style.display = type === "PREMIUM" ? "block" : "none";
      
      const kodeElem = document.getElementById("kodeAkses");
      if (kodeElem) {
        kodeElem.required = (type === "PREMIUM");
      }

      evalSubmitButtonState();
    }

    let currentSessionTargetTime = null;
    let savedRemainingSeconds = null;
    let isTimerPaused = false;
    let flowPollingInterval = null;

    function startCountdownTimer(targetTime) {
      const statusBox = document.getElementById("tokenStatusBox");
      const timerDisplay = document.getElementById("timerDisplay");

      currentSessionTargetTime = targetTime;
      isTimerPaused = false;

      if (statusBox) statusBox.style.display = "block";

      function updateTimer() {
        if (isTimerPaused) return;

        const remaining = currentSessionTargetTime - Date.now();

        if (remaining <= 0) {
          clearInterval(countdownInterval);
          removeSessionData();
          unlockUserExit(); // Buka proteksi jika waktu habis
          if (timerDisplay) timerDisplay.innerText = "00:00";
          lockPortalState("⏰ Sesi WCaptcha telah kadaluwarsa. Silakan lewati captcha dari blog kembali!");
          return;
        }

        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        const formatted = String(minutes).padStart(2, '0') + ":" + String(seconds).padStart(2, '0');

        if (timerDisplay) timerDisplay.innerText = formatted;
      }

      updateTimer();
      if (countdownInterval) clearInterval(countdownInterval);
      countdownInterval = setInterval(updateTimer, 1000);
    }

    // ⏸️ JEDA / FREEZE TIMER SESI (MENDUKUNG SUBPROSES TIDAK DIHAPUS)
    function pauseSessionTimer() {
      if (!currentSessionTargetTime || isTimerPaused) return;
      isTimerPaused = true;
      const remainingMs = Math.max(0, currentSessionTargetTime - Date.now());
      savedRemainingSeconds = Math.ceil(remainingMs / 1000);
      
      const timerDisplay = document.getElementById("timerDisplay");
      if (timerDisplay) {
        timerDisplay.innerHTML = `<span style="font-size:0.85rem; color:#2563eb;">⏸️ DITAHAN (${savedRemainingSeconds}s)</span>`;
      }
      try {
        localStorage.setItem("RYNET_SAVED_SESSION_REMAINING", String(savedRemainingSeconds));
      } catch(e){}
    }

    // ▶️ LANJUTKAN / RESUME TIMER SESI
    function resumeSessionTimer() {
      if (!isTimerPaused) return;
      let remSec = savedRemainingSeconds;
      if (!remSec) {
        try {
          remSec = parseInt(localStorage.getItem("RYNET_SAVED_SESSION_REMAINING") || "0", 10);
        } catch(e){}
      }
      if (!remSec || remSec <= 0) remSec = 180; // Default fallback 3 menit
      
      const newTarget = Date.now() + (remSec * 1000);
      try {
        localStorage.removeItem("RYNET_SAVED_SESSION_REMAINING");
      } catch(e){}
      
      startCountdownTimer(newTarget);
    }

    // =========================================================================
    // 🛡️ PERSISTENT SUBPROCESS LOCKING & POLLING SYSTEM
    // =========================================================================
    function savePendingSubprocess(flowInfo) {
      try {
        localStorage.setItem("RYNET_PENDING_SUBPROCESS", JSON.stringify(flowInfo));
      } catch(e){}
    }

    function getPendingSubprocess() {
      try {
        const raw = localStorage.getItem("RYNET_PENDING_SUBPROCESS");
        return raw ? JSON.parse(raw) : null;
      } catch(e) {
        return null;
      }
    }

    function clearPendingSubprocess() {
      try {
        localStorage.removeItem("RYNET_PENDING_SUBPROCESS");
      } catch(e){}
      if (flowPollingInterval) {
        clearInterval(flowPollingInterval);
        flowPollingInterval = null;
      }
    }

    // 📡 POLLING STATUS SUBPROSES KE MASTER SETIAP 6 DETIK
    function startFlowPolling(flowId, email, gameId, tipeAkses) {
      if (flowPollingInterval) clearInterval(flowPollingInterval);

      const btn = document.getElementById("btnSubmit");
      if (btn) {
        btn.disabled = true;
        btn.innerText = "⏳ Memproses Antrean...";
      }

      const noticeCard = document.getElementById("progressNoticeCard");
      if (noticeCard) noticeCard.style.display = "block";

      flowPollingInterval = setInterval(() => {
        const pending = getPendingSubprocess();
        if (!pending) {
          clearInterval(flowPollingInterval);
          return;
        }

        const ageMs = Date.now() - (pending.timestamp || Date.now());
        // Jika sudah lebih dari 5 Menit -> Timeout
        if (ageMs > 5 * 60 * 1000) {
          clearPendingSubprocess();
          hideProgressUI();
          resumeSessionTimer();
          if (btn) {
            btn.disabled = false;
            btn.innerText = "KLAIM AKSES";
          }
          showMsg("⏰ Permintaan akses mengalami timeout (>5 menit). Silakan coba klik Klaim Akses kembali.", false);
          return;
        }

        // Fetch status ke backend
        const pollPayload = {
          action: "check_flow_status",
          flowId: flowId || pending.flowId || "",
          emailUser: email || pending.email || "",
          gameId: gameId || pending.gameId || ""
        };

        fetch(SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(pollPayload)
        })
        .then(r => r.json())
        .then(res => {
          if (res && res.success) {
            if (res.status === "SUCCESS") {
              // SUKSES TERVERIFIKASI
              clearPendingSubprocess();
              updateProgressUI(100, "🎉 Akses Terbuka Sempurna!", "✓ Step 4 dari 4: Link Google Drive Siap!", true);
              
              setTimeout(() => {
                if (btn) {
                  btn.disabled = false;
                  btn.innerText = "KLAIM AKSES";
                }
                if (countdownInterval) clearInterval(countdownInterval);
                removeSessionData();
                showMsg("Klaim Akses Berhasil!", true);
                document.getElementById("portalForm").style.display = "none";
                document.getElementById("downloadArea").style.display = "block";
            const selectGameElem = document.getElementById("selectGame");
            const gameTitleText = selectGameElem && selectGameElem.selectedIndex >= 0 ? selectGameElem.options[selectGameElem.selectedIndex].text : "";
            try {
              renderQuickAccessInfo({
                email: email,
                gameTitle: gameTitleText,
                isPremium: currentTab === "PREMIUM",
                vipCode: kode,
                tanggalAkses: res.tanggalAkses || res.tanggalKlaim,
                tanggalExpired: res.tanggalExpired,
                tanggalMasaTunggu: res.tanggalMasaTunggu || res.batasTunggu,
                jumlahAkses: res.jumlahAkses || "0 / 3",
                jumlahSlot: res.jumlahSlot || "1 / 1 TERPAKAI",
                gamesList: res.gamesList || (res.aksesGame ? [res.aksesGame] : null)
              });
            } catch (infoErr) {
              console.warn("renderQuickAccessInfo warning:", infoErr);
            }
          // Smart Download: tampilan tombol dikelola oleh renderSmartDownloadButtons()
                
                rawDriveUrl = res.driveUrlAll || res.driveUrl || "#"; // All Device / fallback
                rawDriveUrlAndroid = res.driveUrlAndroid || "";
                rawDriveUrlPc = res.driveUrlPc || "";
                currentTipeStorage = "FILE";
                renderSmartDownloadButtons(res.hasAndroid, res.hasPc);

                if (res.passwordZip) {
                  const passElem = document.getElementById("passText2");
                  if (passElem) passElem.innerText = res.passwordZip;
                }

                lockUserExit();
              }, 600);
            } else if (res.status === "FAILED" || res.status === "BLOCKED") {
              clearPendingSubprocess();
              hideProgressUI();
              resumeSessionTimer();
              if (btn) {
                btn.disabled = false;
                btn.innerText = "KLAIM AKSES";
              }
              showMsg("⛔ " + (res.message || "Proses antrean gagal atau dibatalkan oleh server."), false);
            }
          }
        })
        .catch(err => {
          console.warn("Polling retry error:", err);
        });
      }, 6000);
    }

    function lockPortalState(errorMessage) {
      showMsg(errorMessage, false);
      
      const submitBtn = document.getElementById("btnSubmit");
      const selectCategory = document.getElementById("selectCategory");
      const selectGame = document.getElementById("selectGame");
      const emailUser = document.getElementById("emailUser");
      const kodeAkses = document.getElementById("kodeAkses");

      if (submitBtn) submitBtn.disabled = true;
      if (selectCategory) selectCategory.disabled = true;
      if (selectGame) selectGame.disabled = true;
      if (emailUser) emailUser.disabled = true;
      if (kodeAkses) kodeAkses.disabled = true;

      const statusBox = document.getElementById("tokenStatusBox");
      const payArea = document.getElementById("paymentButtonsArea");
      if (payArea) payArea.style.display = "none";

      // Sembunyikan card checker akses karena user tidak memiliki token valid
      const checkerCard = document.getElementById("checkerCard");
      if (checkerCard) checkerCard.style.display = "none";
      if (typeof hideAdCarousel === "function") hideAdCarousel();

      if (statusBox) {
        statusBox.style.background = "#fee2e2";
        statusBox.style.borderColor = "#fecaca";
        statusBox.style.color = "#dc2626";
        statusBox.innerHTML = "🔴 <strong>Akses Terkunci:</strong> Silakan verifikasi ulang melalui tombol download di blog.";
      }
    }

    // =========================================================================
    // CHECKER ACCESS GRANT — Tulis kunci sesi sementara sebelum navigasi ke halaman cek
    // Dipanggil via onclick pada tombol "Cek Akses Terdaftar".
    // Halaman cek akan memvalidasi kunci ini untuk mencegah akses link mentah.
    // =========================================================================
    function grantCheckerAccess() {
      sessionStorage.setItem("ry_portal_access_key", Date.now().toString());
    }

    function getDevicePayload() {
      try {
        const ua = navigator.userAgent || "";
        let device = "Desktop";
        if (/mobile/i.test(ua)) device = "Mobile";
        else if (/tablet|ipad/i.test(ua)) device = "Tablet";

        let browser = "Unknown Browser";
        if (ua.includes("Firefox")) browser = "Firefox";
        else if (ua.includes("SamsungBrowser")) browser = "Samsung Internet";
        else if (ua.includes("Opera") || ua.includes("OPR")) browser = "Opera";
        else if (ua.includes("Edge") || ua.includes("Edg")) browser = "Edge";
        else if (ua.includes("Chrome")) browser = "Chrome";
        else if (ua.includes("Safari")) browser = "Safari";

        return { device: device, browser: browser };
      } catch (err) {
        return { device: "Unknown Device", browser: "Unknown Browser" };
      }
    }

    function submitClaim() {
      const warningCard = document.getElementById("premiumWarningCard");
      if (warningCard) warningCard.style.display = "none";

      const selectCategory = document.getElementById("selectCategory");
      const selectGame = document.getElementById("selectGame");
      
      const categoryVal = selectCategory ? selectCategory.value : "";
      const gameId = selectGame ? selectGame.value : "";
      const rawEmail = document.getElementById("emailUser").value.trim().toLowerCase();
      const email = rawEmail.slice(0, 64);
      
      const kodeInput = document.getElementById("kodeAkses");
      const rawKode = kodeInput ? kodeInput.value.trim() : "";
      const kode = rawKode.slice(0, 10);
      
      const botTrap = document.getElementById("websiteUrlTrap").value;
      const btn = document.getElementById("btnSubmit");
      const submitDuration = Date.now() - pageLoadTime;

      if (!categoryVal) {
        showMsg("Silakan pilih Kategori Arsip terlebih dahulu!", false);
        return;
      }

      if (!gameId) {
        showMsg("Silakan pilih Game / Visual Novel terlebih dahulu!", false);
        return;
      }

      if (rawEmail.includes(",") || rawEmail.includes(" ")) {
        showMsg("Pengisian email ganda atau mengandung koma/spasi tidak diizinkan!", false);
        return;
      }

      const emailRegex = /^[a-zA-Z0-9._%+-]{1,50}@gmail\.com$/;
      if (!emailRegex.test(email)) {
        showMsg("Email wajib menggunakan alamat @gmail.com yang valid (maksimal 64 karakter)!", false);
        return;
      }

      if (currentTab === "PREMIUM") {
        const lockUntil = localStorage.getItem("RYNET_PREMIUM_LOCK_UNTIL");
        if (lockUntil && Date.now() < Number(lockUntil)) {
          const remainingMins = Math.ceil((Number(lockUntil) - Date.now()) / (60 * 1000));
          showMsg(`🔒 Isian dikunci, coba lagi nanti (${remainingMins} menit lagi).`, false);
          return;
        }

        if (!kode) {
          showMsg("Kode Akses Premium wajib diisi!", false);
          return;
        }
        if (kode.length > 10) {
          showMsg("Kode Akses Premium maksimal 10 karakter!", false);
          return;
        }
        const kodeRegex = /^\S{1,10}$/;
        if (!kodeRegex.test(kode)) {
          showMsg("Kode Akses Premium harus berupa 1 s.d. 10 karakter non-spasi!", false);
          return;
        }
      }

      // SET DIRTY DAN KUNCI TAB SAAT PROSES LOADING BERLANGSUNG
      isFormDirty = true;
      lockUserExit();

      // ⏸️ HENTIKAN SEMENTARA TIMER SESI SELAMA SUBPROSES BERJALAN
      pauseSessionTimer();

      // SIMPAN STATE SUBPROSES PENDING
      savePendingSubprocess({
        email: email,
        gameId: gameId,
        tipeAkses: currentTab,
        timestamp: Date.now()
      });

      btn.disabled = true;
      btn.innerText = "⏳ Memproses Klaim...";

      // ANIMASI INLINE PROGRESS BAR (4 STEP INDICATOR)
      updateProgressUI(25, "⚡ Memverifikasi Keamanan Sesi...", "📌 Step 1 dari 4: Mengecek token captcha &amp; validasi IP...");

      setTimeout(() => {
        updateProgressUI(50, "🌐 Menghubungkan Storage Node...", "📌 Step 2 dari 4: Menentukan Node Storage...");
      }, 500);

      setTimeout(() => {
        updateProgressUI(75, "🔑 Mengirimkan Izin Silent Viewer...", "📌 Step 3 dari 4: Eksekusi Drive API Worker Node...");
      }, 1000);

      let devInfo = { device: "Unknown Device", browser: "Unknown Browser" };
      try {
        devInfo = getDevicePayload();
      } catch (e) {
        console.warn("Device info fallback:", e);
      }

      // [SMART DOWNLOAD] Ambil nilai platform yang dipilih user
      const platformSelectElem = document.getElementById("selectPlatform");
      const selectedPlatform = platformSelectElem ? platformSelectElem.value.trim().toUpperCase() : "";

      const payload = {
        action: "claim_access",
        token: activeToken,
        wcaptchaToken: activeToken,
        sessionToken: activeToken,
        tipeAkses: currentTab,
        emailUser: email,
        idGame: gameId,
        platformTarget: selectedPlatform, // [SMART DOWNLOAD] Platform yang dipilih user: ANDROID | PC | ""
        ipPublic: userIp,
        userCountry: userCountry,
        userDevice: devInfo.device,
        userBrowser: devInfo.browser,
        device: devInfo.device,
        browser: devInfo.browser,
        kodeAkses: kode,
        botTrap: botTrap,
        submitDuration: submitDuration
      };

      // Safety controller with 35s timeout to prevent script from hanging indefinitely
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 35000) : null;

      const fetchOptions = {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      };
      if (controller) fetchOptions.signal = controller.signal;

      fetch(SCRIPT_URL, fetchOptions)
      .then(async res => {
        if (timeoutId) clearTimeout(timeoutId);
        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch (jsonErr) {
          throw new Error("Respon server bukan format JSON yang valid.");
        }

        if (!data || typeof data !== "object") {
          throw new Error("Respon server kosong atau format tidak valid.");
        }

        if (data.success) {
          clearPendingSubprocess();
          if (currentTab === "PREMIUM") {
            localStorage.removeItem("RYNET_PREMIUM_FAILED_ATTEMPTS");
            localStorage.removeItem("RYNET_PREMIUM_LOCK_UNTIL");
          }

          // STEP 4: SUKSES 100%
          updateProgressUI(100, "🎉 Akses Terbuka Sempurna!", "✓ Step 4 dari 4: Link Google Drive Siap!", true);

          setTimeout(() => {
            btn.disabled = false;
            btn.innerText = "KLAIM AKSES";

            if (countdownInterval) clearInterval(countdownInterval);
            removeSessionData(); 
            const successMsg = data.message || "Klaim Akses Berhasil!";
            showMsg(successMsg, true);
            document.getElementById("portalForm").style.display = "none";
            document.getElementById("downloadArea").style.display = "block";
            const selectGameElem = document.getElementById("selectGame");
            const gameTitleText = selectGameElem && selectGameElem.selectedIndex >= 0 ? selectGameElem.options[selectGameElem.selectedIndex].text : "";
            renderQuickAccessInfo({
              email: email,
              gameTitle: gameTitleText,
              isPremium: currentTab === "PREMIUM",
              vipCode: kode,
              tanggalAkses: data.tanggalAkses || data.tanggalKlaim,
              tanggalExpired: data.tanggalExpired,
              tanggalMasaTunggu: data.tanggalMasaTunggu || data.batasTunggu,
              jumlahAkses: data.jumlahAkses || "0 / 3",
              jumlahSlot: data.jumlahSlot || "1 / 1 TERPAKAI",
              gamesList: data.gamesList || (data.aksesGame ? [data.aksesGame] : null)
            });
          // Smart Download: tampilan tombol dikelola oleh renderSmartDownloadButtons()

            rawDriveUrl = data.driveUrlAll || data.driveUrl || "#"; // All Device / fallback
            rawDriveUrlAndroid = data.driveUrlAndroid || "";
            rawDriveUrlPc = data.driveUrlPc || "";
            currentTipeStorage = "FILE";
            renderSmartDownloadButtons(data.hasAndroid, data.hasPc);
            
            // MAP PASSWORD ZIP DARI BACKEND
            if (data.passwordZip) {
              const passElem = document.getElementById("passText2");
              if (passElem) passElem.innerText = data.passwordZip;
            }

            activeEmail = email;
            activeGameId = gameId;
            
            // TETAP JAGA PROTEKSI SAAT HALAMAN DOWNLOAD MUNCUL (AGAR USER BISA MENGAMBIL PASSWORD ZIP)
            lockUserExit();
          }, 800);
        } else if (data.status === "PENDING_IN_PROGRESS" || data.status === "PENDING") {
          // ⏳ SUBPROSES SEDANG BERJALAN DI MASTER NODE (JANGAN RE-SUBMIT, TAMPILKAN PROGRESS & POLLING)
          showMsg(data.message || "Permintaan Anda sedang dalam antrean pemrosesan...", false);
          updateProgressUI(75, "⏳ Menunggu Antrean Node...", "📌 Menghubungkan ke Storage Worker...");
          savePendingSubprocess({
            flowId: data.flowId || "",
            email: email,
            gameId: gameId,
            tipeAkses: currentTab,
            timestamp: Date.now()
          });
          startFlowPolling(data.flowId || "", email, gameId, currentTab);
        } else {
          clearPendingSubprocess();
          hideProgressUI();
          resumeSessionTimer();
          btn.disabled = false;
          btn.innerText = "KLAIM AKSES";

          if (currentTab === "PREMIUM") {
            let attempts = parseInt(localStorage.getItem("RYNET_PREMIUM_FAILED_ATTEMPTS") || "0", 10) + 1;
            localStorage.setItem("RYNET_PREMIUM_FAILED_ATTEMPTS", attempts.toString());

            if (attempts >= 6) {
              const lockTime = Date.now() + (15 * 60 * 1000); // Kunci selama 15 menit
              localStorage.setItem("RYNET_PREMIUM_LOCK_UNTIL", lockTime.toString());
              showMsg("🔒 Percobaan tebak kode gagal 6x. Isian dikunci, coba lagi nanti.", false);
              return;
            } else {
              const sisa = 6 - attempts;
              const errorMsg = (data.message || "Kode Akses tidak cocok dengan database.") + ` (Sisa percobaan: ${sisa}x)`;
              showMsg(errorMsg, false);
              return;
            }
          }

          const errorMsg = data.message || "Gagal memproses klaim akses. Silakan coba lagi.";
          showMsg(sanitizeErrorMessage(errorMsg, data.code || ""), false);
          // IP Lock Exemption: Jika gagal karena email restricted, buka kembali input email
          if (data.code === "EMAIL_FIRST_FAILED" || data.code === "EMAIL_CACHED_INVALID_30_DAYS") {
            const emailInput = document.getElementById("emailUser");
            if (emailInput) { emailInput.disabled = false; emailInput.value = ""; emailInput.focus(); }
          }
        }
      })
      .catch(err => {
        if (timeoutId) clearTimeout(timeoutId);
        hideProgressUI();
        btn.disabled = false;
        btn.innerText = "KLAIM AKSES";
        if (err.name === "AbortError") {
          showMsg("⏱️ Respon server membutuhkan waktu terlalu lama (Timeout). Silakan coba beberapa saat lagi.", false);
        } else {
          showMsg("⚠️ Terjadi gangguan koneksi jaringan saat menerima balasan server.<br><small style='font-size:0.82rem; font-weight:normal;'>Karena sistem diproses di latar belakang server, klaim Anda mungkin sudah sukses terdaftar. Silakan cek status di menu <strong>Cek Akses Terdaftar</strong>.</small>", false);
        }
        console.error("Error Claim:", err);
      });
    }

        function extractDriveId(url) {
      if (!url) return "";
      const trimmed = url.trim();
      if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) {
        return trimmed;
      }
      const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || 
                    trimmed.match(/id=([a-zA-Z0-9_-]+)/) || 
                    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      return match ? match[1] : "";
    }

    function updateDownloadSubtext() {
      const subtextElem = document.getElementById("downloadSubtext");
      if (subtextElem) {
        // Smart Download: selalu direct unduhan, tidak pernah folder
        subtextElem.innerText = "Buka Tab Unduhan Langsung di Browser Anda";
      }
    }

    /**

     * SMART DOWNLOAD: Render & tampilkan tombol sesuai ketersediaan link

     * @param {boolean} hasAndroid - apakah link Android tersedia

     * @param {boolean} hasPc - apakah link PC tersedia

     */

    function renderSmartDownloadButtons(hasAndroid, hasPc) {
      const btnAndroid = document.getElementById("btnDlAndroid");
      const btnPc      = document.getElementById("btnDlPc");
      const btnGroup   = document.getElementById("downloadButtonsGroup");
      const hasFallbackAll = !hasAndroid && !hasPc && !!rawDriveUrl && rawDriveUrl !== "#";

      if (btnAndroid) {
        if (hasFallbackAll) {
          btnAndroid.style.display = "flex";
          btnAndroid.setAttribute("onclick", "handleDriveClick('all')");
          const titleEl = btnAndroid.querySelector(".download-title");
          if (titleEl) titleEl.innerText = "UNDUH FILE (ALL DEVICE)";
        } else {
          btnAndroid.style.display = hasAndroid ? "flex" : "none";
          btnAndroid.setAttribute("onclick", "handleDriveClick('android')");
          const titleEl = btnAndroid.querySelector(".download-title");
          if (titleEl) titleEl.innerHTML = 'UNDUH VERSI ANDROID <span class="platform-pill">JOIPLAY</span>';
        }
      }

      if (btnPc) btnPc.style.display = hasPc ? "flex" : "none";

      // Mode dual: tambahkan class mode-dual agar layout desktop berdampingan
      if (btnGroup) {
        if (hasAndroid && hasPc) {
          btnGroup.classList.add("mode-dual");
        } else {
          btnGroup.classList.remove("mode-dual");
        }
        btnGroup.style.display = (hasAndroid || hasPc || hasFallbackAll) ? "flex" : "none";
      }
    }





    function handleDriveClick(type) {
      // === SMART DOWNLOAD: Pilih URL berdasarkan platform yang diklik ===
      let targetUrl = "";
      if (type === "android") {
        targetUrl = rawDriveUrlAndroid;
      } else if (type === "pc") {
        targetUrl = rawDriveUrlPc;
      } else {
        // Fallback ke URL lama jika type tidak dikenal
        if (!rawDriveUrl) {
          alert("Akses link sudah dibuka/di-reset. Silakan lakukan verifikasi ulang jika ingin membuka kembali.");
          return;
        }
        const driveId = extractDriveId(rawDriveUrl);
        targetUrl = driveId
          ? `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`
          : rawDriveUrl;
      }

      if (!targetUrl) {
        alert("Link unduhan tidak tersedia atau sudah dibuka. Silakan verifikasi ulang.");
        return;
      }

      // === ATURAN EKSKLUSIF PILIH SATU: Burn kedua URL & sembunyikan semua tombol seketika ===
      rawDriveUrlAndroid = "";
      rawDriveUrlPc = "";
      rawDriveUrl = "";

      const btnA = document.getElementById("btnDlAndroid");
      const btnP = document.getElementById("btnDlPc");
      const btnGroup = document.getElementById("downloadButtonsGroup");
      if (btnA) btnA.style.display = "none";
      if (btnP) btnP.style.display = "none";
      if (btnGroup) btnGroup.style.display = "none";

      // Bebaskan exit guard saat user sudah memilih dan membuka link
      if (typeof unlockUserExit === 'function') {
        unlockUserExit(); 
      }

      const trackPayload = {
        action: "track_click",
        emailUser: typeof activeEmail !== "undefined" ? activeEmail : "",
        idGame: typeof activeGameId !== "undefined" ? activeGameId : "",
        ipPublic: typeof userIp !== "undefined" ? userIp : "",
        userCountry: typeof userCountry !== "undefined" ? userCountry : "",
        clickType: type || "download"
      };

      if (navigator.sendBeacon && typeof SCRIPT_URL !== "undefined") {
        navigator.sendBeacon(SCRIPT_URL, JSON.stringify(trackPayload));
      } else if (typeof SCRIPT_URL !== "undefined") {
        fetch(SCRIPT_URL, { 
          method: "POST", 
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(trackPayload) 
        }).catch(err => console.error("Track click error:", err));
      }

      window.open(targetUrl, '_blank', 'noopener,noreferrer');

      // Jika kedua tombol sudah disembunyikan, sembunyikan seluruh group juga
      const btnA2 = document.getElementById("btnDlAndroid");
      const btnP2 = document.getElementById("btnDlPc");
      const allHidden = (!btnA2 || btnA2.style.display === "none") && (!btnP2 || btnP2.style.display === "none");
      if (btnGroup && allHidden) {
        btnGroup.style.display = "none";
      }

      showMsg("✅ Tab unduhan resource telah dipicu/dibuka di browser Anda.", true);
    }

    /**
     * Menerjemahkan pesan error teknis / native exception Google Drive
     * menjadi pesan yang ramah dan mudah dipahami oleh pengguna.
     * @param {string} msg - Pesan error asli dari backend / catch block
     * @returns {string} Pesan yang sudah disanitasi
     */
    function sanitizeErrorMessage(msg, code) {
      if (!msg) return "";
      const strMsg = String(msg);
      const lowerMsg = strMsg.toLowerCase();

      // Smart Gatekeeper: Email Pertama Kali Gagal
      if (code === "EMAIL_FIRST_FAILED") {
        return "Email anda tidak dapat diproses. Pastikan email anda benar dan tidak sedang mengalami penangguhan/banned email. Silahkan gunakan email lainnya.";
      }

      // Smart Gatekeeper: Email Masih Dalam Masa Negative Cache 30 Hari
      if (code === "EMAIL_CACHED_INVALID_30_DAYS") {
        return "Email anda tidak dapat diproses. Pengecekan email anda dihitung 30 hari dari masa awal pengecekan. Silahkan gunakan email lainnya.";
      }

      // Pattern: Exception item ID / Permission Google Drive (ID / EN)
      if (
        lowerMsg.includes("item dengan id yang ditetapkan tidak dapat ditemukan") ||
        lowerMsg.includes("no item with the given id could be found") ||
        (lowerMsg.includes("exception:") && lowerMsg.includes("tidak dapat ditemukan"))
      ) {
        return "Email anda tidak dapat diproses. Pastikan email anda benar dan tidak sedang mengalami penangguhan/banned email. Silahkan gunakan email lainnya.";
      }

      return strMsg;
    }

    function showMsg(text, isSuccess, isPremiumOnly = false) {
      const msg = document.getElementById("portalMsg");
      if (!msg) return;

      const isPremOnly = isPremiumOnly || (typeof text === "string" && text.includes("KHUSUS untuk Akses Premium"));

      if (isPremOnly) {
        msg.innerHTML = '<div style="font-size: 28px; line-height: 1; margin-bottom: 4px;">👑</div><div style="font-weight: 700; color: #78350f; font-size: 0.92rem;">Arsip Ini Khusus Untuk Akses Premium.<br>Silahkan Klaim Menggunakan Kode Akses!</div>';
        msg.className = "msg-premium-only";
      } else {
        const cleanText = isSuccess ? text : sanitizeErrorMessage(text);
        msg.innerHTML = cleanText;
        msg.className = isSuccess ? "msg-success" : "msg-error";
      }
      msg.style.display = "block";
    }
  
    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function renderQuickAccessInfo(params) {
      const container = document.getElementById("quickAccessInfoArea");
      if (!container) return;

      const now = params.timestamp ? new Date(params.timestamp) : new Date();
      
      function formatDate(d) {
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        const hours = String(d.getHours()).padStart(2, '0');
        const mins = String(d.getMinutes()).padStart(2, '0');
        return `${day}/${month}/${year} ${hours}:${mins} WIB`;
      }

      const tanggalAksesStr = params.tanggalAkses || formatDate(now);
      
      // Expired: 1 hari (FREE) / 15 hari (PREMIUM)
      const expDate = params.tanggalExpired ? new Date(params.tanggalExpired) : new Date(now.getTime() + (params.isPremium ? 15 : 1) * 24 * 60 * 60 * 1000);
      const tanggalExpiredStr = params.tanggalExpired || formatDate(expDate);

      // Cooldown: 3 hari dari Expired (FREE)
      const coolDate = params.tanggalMasaTunggu ? new Date(params.tanggalMasaTunggu) : new Date(expDate.getTime() + 3 * 24 * 60 * 60 * 1000);
      const tanggalMasaTungguStr = params.tanggalMasaTunggu || formatDate(coolDate);

      const email = params.email || "-";
      const gameTitle = params.gameTitle || "-";
      const isPremium = params.isPremium || false;
      const vipCode = params.vipCode || ("VIP" + now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + "RYNET" + email.split('@')[0]);

      let html = `<div class="quick-info-header"><span>🛡️ INFORMASI AKSES CEPAT</span></div>`;

      if (!isPremium) {
        html += `
          <div class="quick-access-card">
            <div class="data-row">
              <span class="data-label">Nama Email:</span>
              <span class="data-value">${escapeHtml(email)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Akses:</span>
              <span class="data-value">${escapeHtml(tanggalAksesStr)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Expired:</span>
              <span class="data-value">${escapeHtml(tanggalExpiredStr)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Batas Tunggu (Cooldown):</span>
              <span class="data-value">${escapeHtml(tanggalMasaTungguStr)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Akses Game:</span>
              <span class="data-value" style="color: var(--primary);">${escapeHtml(gameTitle)}</span>
            </div>
          </div>
        `;
      } else {
        const gamesList = params.gamesList && params.gamesList.length > 0 ? params.gamesList : [gameTitle];
        let gameItemsHtml = gamesList.map(g => `<li>• ${escapeHtml(g)}</li>`).join('');

        html += `
          <div class="quick-access-card">
            <div class="data-row" style="align-items: center;">
              <span class="data-label">Kode Transaksi VIP:</span>
              <span class="data-value">
                <div class="vip-code-box">
                  <span class="vip-code-text">${escapeHtml(vipCode)}</span>
                </div>
              </span>
            </div>
            <div class="data-row">
              <span class="data-label">Nama Email:</span>
              <span class="data-value">${escapeHtml(email)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Klaim Akses:</span>
              <span class="data-value">${escapeHtml(tanggalAksesStr)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Expired Tiket:</span>
              <span class="data-value">${escapeHtml(tanggalExpiredStr)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Jumlah Akses (24Jam):</span>
              <span class="data-value">
                <span class="badge badge-active">${escapeHtml(params.jumlahAkses || "0 / 3")}</span>
                <a href="javascript:void(0)" onclick="if(typeof checkRemoteServerStatus==='function')checkRemoteServerStatus();" class="btn-action-sm">⚡ + Aksi</a>
              </span>
            </div>
            <div class="data-row">
              <span class="data-label">Jumlah Slot Premium:</span>
              <span class="data-value"><span class="badge badge-full">${escapeHtml(params.jumlahSlot || "1 / 1 TERPAKAI")}</span></span>
            </div>
            <div class="data-row">
              <span class="data-label">Akses Game:</span>
              <span class="data-value">
                <ul class="game-list">
                  ${gameItemsHtml}
                </ul>
              </span>
            </div>
          </div>
        `;
      }

      container.innerHTML = html;
    }


// === BANNER IKLAN CAROUSEL (10 DETIK AUTO-SLIDE, KHUSUS USER BERToken) ===
let adCarouselIndex = 0;
let adCarouselTimer = null;
const AD_SLIDE_COUNT = 3;
const AD_SLIDE_INTERVAL_MS = 15000;

function updateAdCarouselUI() {
  const track = document.getElementById("adCarouselTrack");
  if (track) {
    track.style.transform = `translateX(-${adCarouselIndex * 100}%)`;
  }
  const dots = document.querySelectorAll("#adCarouselDots .ad-dot");
  dots.forEach((dot, idx) => {
    if (idx === adCarouselIndex) {
      dot.classList.add("active");
    } else {
      dot.classList.remove("active");
    }
  });
}

function goToAdSlide(index) {
  adCarouselIndex = ((index % AD_SLIDE_COUNT) + AD_SLIDE_COUNT) % AD_SLIDE_COUNT;
  updateAdCarouselUI();
  restartAdCarouselTimer();
}

function restartAdCarouselTimer() {
  if (adCarouselTimer) clearInterval(adCarouselTimer);
  adCarouselTimer = setInterval(() => {
    adCarouselIndex = (adCarouselIndex + 1) % AD_SLIDE_COUNT;
    updateAdCarouselUI();
  }, AD_SLIDE_INTERVAL_MS);
}

function showAdCarousel() {
  const wrapper = document.getElementById("adCarousel");
  if (!wrapper) return;
  wrapper.style.display = "block";
  updateAdCarouselUI();
  restartAdCarouselTimer();
}

function hideAdCarousel() {
  const wrapper = document.getElementById("adCarousel");
  if (wrapper) wrapper.style.display = "none";
  if (adCarouselTimer) {
    clearInterval(adCarouselTimer);
    adCarouselTimer = null;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const wrapper = document.getElementById("adCarousel");
  const submitBtn = document.getElementById("btnSubmit");
  // Tampilkan hanya jika portal tidak dalam kondisi terkunci (user memiliki token valid)
  if (wrapper && (!submitBtn || !submitBtn.disabled)) {
    showAdCarousel();
  }
  if (wrapper) {
    wrapper.addEventListener("mouseenter", () => {
      if (adCarouselTimer) clearInterval(adCarouselTimer);
    });
    wrapper.addEventListener("mouseleave", () => {
      if (wrapper.style.display !== "none") restartAdCarouselTimer();
    });
  }
});
