    // 🔗 SCRIPT ENDPOINT GAS MASTER NODE RESMI
    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycby7igZwLMvjvnzLLV_HghmN0gmxSt4b9OE_m2LOH45FxpB6_MQwhTXcOr1dp-Uztsuzsw/exec";
    let detectedIp = "Unknown";

    let isDataFetched = false;
    let cdInterval = null;

    // =========================================================================
    // NAVIGATION ORIGIN GUARD
    // Halaman ini hanya boleh diakses melalui klik tombol resmi di portal utama.
    // Proteksi ini mencegah akses langsung via link mentah / copy-paste URL.
    // Metode: sessionStorage key "ry_portal_access_key" yang ditulis portal utama.
    // =========================================================================
    function verifyNavigationOrigin() {
      const accessKey = sessionStorage.getItem("ry_portal_access_key");

      if (!accessKey) {
        // Tidak ada kunci → akses mentah terdeteksi → tampilkan pesan ditolak
        const container = document.querySelector(".container");
        if (container) {
          container.innerHTML = `
            <div style="
              background: #fef2f2;
              border: 1.5px solid #fecaca;
              border-radius: 14px;
              padding: 36px 28px;
              text-align: center;
              max-width: 480px;
              margin: 0 auto;
              box-shadow: 0 8px 24px rgba(220,38,38,0.08);
            ">
              <div style="margin-bottom: 14px; display: flex; justify-content: center; align-items: center;">
                <img
                  src="./warning_img.ico"
                  alt="Warning Icon"
                  style="width: 48px; height: 48px; object-fit: contain; filter: drop-shadow(0 4px 8px rgba(220, 38, 38, 0.18));"
                  onerror="this.onerror=null; this.src='https://raw.githubusercontent.com/Rynetsysid/portal-akses-visual-novel-bahasa-indonesia/refs/heads/main/halaman_cek/warning_img.ico';"
                />
              </div>
              <div style="font-size: 1.1rem; font-weight: 800; color: #dc2626; margin-bottom: 10px;">
                Akses Ditolak
              </div>
              <p style="font-size: 0.88rem; color: #7f1d1d; line-height: 1.6; margin: 0 0 20px 0;">
                Halaman ini hanya dapat diakses melalui tombol resmi
                <strong>"Cek Akses Terdaftar"</strong> di Portal Utama Rynet.<br /><br />
                Silakan selesaikan verifikasi WCaptcha dari postingan blog terlebih dahulu,
                lalu klik tombol tersebut untuk melanjutkan.
              </p>
              <a href="../" style="
                display: inline-block;
                padding: 10px 24px;
                background: linear-gradient(135deg, #ea580c, #c2410c);
                color: #fff;
                border-radius: 8px;
                font-size: 0.88rem;
                font-weight: 700;
                text-decoration: none;
              ">← Kembali ke Portal Utama</a>
            </div>
          `;
        }
        return; // Hentikan eksekusi lebih lanjut
      }

      // Kunci ditemukan → navigasi sah. Hapus kunci agar tidak bisa dipakai ulang
      // (mis. bookmark atau copy URL setelah masuk). Refresh di tab yang sama tetap aman
      // karena sessionStorage bertahan selama tab tidak ditutup.
      // Kita TIDAK hapus kuncinya di sini agar refresh tab masih bisa diakses.
      // Kunci hanya akan hilang jika tab ditutup (perilaku default sessionStorage).
    }

    // 1. OTOMATIS AMBIL IP PUBLIC PENGGUNA UNTUK SHIELD BACKEND & MONITOR INPUT EMAIL
    window.addEventListener("DOMContentLoaded", () => {
      // Jalankan guard navigasi di baris paling pertama
      verifyNavigationOrigin();

      fetch("https://api.ipify.org?format=json")
        .then(res => res.json())
        .then(data => {
          if (data && data.ip) {
            detectedIp = data.ip;
          }
        })
        .catch(() => {});

      const emailInput = document.getElementById("userEmailInput");
      if (emailInput) {
        emailInput.addEventListener("input", () => {
          if (isDataFetched) {
            resetButtonToDefault();
          }
        });
      }
    });

    function resetButtonToDefault() {
      if (cdInterval) clearInterval(cdInterval);
      isDataFetched = false;
      const btnCheck = document.getElementById("btnCheck");
      const btnSpinner = document.getElementById("btnSpinner");
      const btnText = document.getElementById("btnText");
      if (btnCheck) btnCheck.disabled = false;
      if (btnSpinner) btnSpinner.style.display = "none";
      if (btnText) btnText.innerText = "CARI DATA AKSES";
    }

    // 2. SWITCH TAB SYSTEM
    function switchTab(type) {
      const freeBtn = document.getElementById("tabFreeBtn");
      const premBtn = document.getElementById("tabPremBtn");
      const contentFree = document.getElementById("contentFree");
      const contentPrem = document.getElementById("contentPrem");

      if (type === 'FREE') {
        freeBtn.classList.add("active");
        premBtn.classList.remove("active");
        contentFree.classList.add("active");
        contentPrem.classList.remove("active");
      } else {
        premBtn.classList.add("active");
        freeBtn.classList.remove("active");
        contentPrem.classList.add("active");
        contentFree.classList.remove("active");
      }
    }

    // 3. SUBMIT PENCARIAN STATUS EMAIL WITH CLIENT-SIDE CACHE & MULTI-STRATEGY FETCH
    function handleCheckSubmit(e) {
      e.preventDefault();
      
      const rawEmailInput = document.getElementById("userEmailInput").value.trim().toLowerCase();
      const emailInput = rawEmailInput.slice(0, 64);
      const btnCheck = document.getElementById("btnCheck");
      const btnSpinner = document.getElementById("btnSpinner");
      const btnText = document.getElementById("btnText");
      const alertBox = document.getElementById("alertBox");
      const resultContainer = document.getElementById("resultContainer");

      if (rawEmailInput.includes(",") || rawEmailInput.includes(" ")) {
        showAlert("error", "Akses Ditolak! Pengisian email ganda atau mengandung koma/spasi tidak diizinkan.");
        return;
      }

      const emailRegex = /^[a-zA-Z0-9._%+-]{1,50}@gmail\.com$/;
      if (!emailRegex.test(emailInput)) {
        showAlert("error", "Akses Ditolak! Alamat email harus menggunakan @gmail.com yang valid (maksimal 64 karakter).");
        return;
      }

      const cacheKey = "cache_status_" + emailInput;
      const CACHE_TTL_MS = 60000; // 60 Detik TTL Cache

      // JIKA MODUS REFRESH: Hapus cache session agar mengambil data terbaru dari server
      if (isDataFetched) {
        try { sessionStorage.removeItem(cacheKey); } catch(eCache){}
      } else {
        // CLIENT-SIDE SESSION CACHE (Dengan TTL 60s): Cek apakah email yang sama pernah dicari pada tab ini
        const cachedDataStr = sessionStorage.getItem(cacheKey);
        if (cachedDataStr) {
          try {
            const cacheObj = JSON.parse(cachedDataStr);
            // Cek keabsahan struktur data & umur cache (harus < 60 detik)
            if (cacheObj && cacheObj.timestamp && (Date.now() - cacheObj.timestamp < CACHE_TTL_MS)) {
              alertBox.style.display = "none";
              renderResults(cacheObj.data || cacheObj);
              enableButtonWithCooldown(btnCheck, btnSpinner, btnText, true);
              return;
            } else {
              // Cache sudah kadaluwarsa (expired > 60s), hapus cache
              sessionStorage.removeItem(cacheKey);
            }
          } catch(eCache) {}
        }
      }

      // UI Loading state & Cooldown
      btnCheck.disabled = true;
      btnSpinner.style.display = "block";
      btnText.innerText = isDataFetched ? "MEMUAT ULANG DATA..." : "MEMERIKSA DATA...";
      alertBox.style.display = "none";
      resultContainer.style.display = "none";

      // STRATEGI 1: FETCH POST (Tambahkan Cache-Buster _t agar HTTP Cache Browser Selalu Fresh)
      const payload = {
        action: "check_user_status",
        emailUser: emailInput,
        ipPublic: detectedIp
      };

      const fetchPostUrl = SCRIPT_URL + (SCRIPT_URL.includes("?") ? "&" : "?") + "_t=" + Date.now();

      fetch(fetchPostUrl, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      })
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          enableButtonWithCooldown(btnCheck, btnSpinner, btnText, false);
          showAlert("error", data.message || "Email tidak terdaftar.");
          return;
        }

        enableButtonWithCooldown(btnCheck, btnSpinner, btnText, true);

        // Cache hasil sukses ke sessionStorage beserta timestamp pemuatan
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: data }));
        } catch(e){}

        renderResults(data);
      })
      .catch(errPost => {
        // STRATEGI 2: FALLBACK TO GET
        fetchViaGetFallback(emailInput, detectedIp, btnCheck, btnSpinner, btnText, cacheKey);
      });
    }

    function enableButtonWithCooldown(btnCheck, btnSpinner, btnText, success = true) {
      btnSpinner.style.display = "none";
      btnCheck.disabled = true;

      if (success) {
        isDataFetched = true;
      }

      const targetLabel = isDataFetched ? "REFRESH DATA AKSES" : "CARI DATA AKSES";
      btnText.innerText = `${targetLabel} (5s)`;

      if (cdInterval) clearInterval(cdInterval);
      let cooldownSec = 5;
      cdInterval = setInterval(() => {
        cooldownSec--;
        if (cooldownSec > 0) {
          btnText.innerText = `${targetLabel} (${cooldownSec}s)`;
        } else {
          clearInterval(cdInterval);
          cdInterval = null;
          btnCheck.disabled = false;
          btnText.innerText = targetLabel;
        }
      }, 1000);
    }

    // STRATEGI 2: GET FALLBACK FOR GAS REDIRECTIONS (DENGAN CACHE BUSTER _t)
    function fetchViaGetFallback(emailInput, ip, btnCheck, btnSpinner, btnText, cacheKey) {
      const getUrl = `${SCRIPT_URL}?action=check_user_status&emailUser=${encodeURIComponent(emailInput)}&ipPublic=${encodeURIComponent(ip)}&_t=${Date.now()}`;

      fetch(getUrl, { method: "GET" })
      .then(res => res.json())
      .then(data => {
        enableButtonWithCooldown(btnCheck, btnSpinner, btnText);

        if (!data.success) {
          showAlert("error", data.message || "Email tidak terdaftar.");
          return;
        }

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: data }));
        } catch(e){}
        renderResults(data);
      })
      .catch(errGet => {
        fetchViaJsonp(emailInput, ip, btnCheck, btnSpinner, btnText, cacheKey);
      });
    }

    // STRATEGI 3: JSONP SCRIPT INJECTION (DENGAN CACHE BUSTER _t)
    function fetchViaJsonp(emailInput, ip, btnCheck, btnSpinner, btnText, cacheKey) {
      const callbackName = "gasCallback_" + Math.round(Math.random() * 1000000);
      const jsonpUrl = `${SCRIPT_URL}?action=check_user_status&emailUser=${encodeURIComponent(emailInput)}&ipPublic=${encodeURIComponent(ip)}&prefix=${callbackName}&_t=${Date.now()}`;

      window[callbackName] = function(data) {
        delete window[callbackName];
        if (scriptElem && scriptElem.parentNode) {
          scriptElem.parentNode.removeChild(scriptElem);
        }

        enableButtonWithCooldown(btnCheck, btnSpinner, btnText);

        if (!data.success) {
          showAlert("error", data.message || "Email tidak terdaftar.");
          return;
        }

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: data }));
        } catch(e){}
        renderResults(data);
      };

      const scriptElem = document.createElement("script");
      scriptElem.src = jsonpUrl;
      scriptElem.onerror = function() {
        delete window[callbackName];
        if (scriptElem && scriptElem.parentNode) {
          scriptElem.parentNode.removeChild(scriptElem);
        }
        enableButtonWithCooldown(btnCheck, btnSpinner, btnText);
        showAlert("error", "Gagal menghubungkan ke server Master Node! Silakan pastikan skrip ggss.ks pada Master Node sudah di-Deploy sebagai Web App dengan akses 'Anyone'.");
      };

      document.body.appendChild(scriptElem);
    }

    // 4. RENDER RESULT TO DOM
    function renderResults(data) {
      const resultContainer = document.getElementById("resultContainer");
      const freeWrapper = document.getElementById("freeDataWrapper");
      const premWrapper = document.getElementById("premDataWrapper");
      const freeNotes = document.getElementById("freeStaticNotes");
      const premNotes = document.getElementById("premStaticNotes");

      freeWrapper.innerHTML = "";
      premWrapper.innerHTML = "";

      // --- TAB FREE RENDER ---
      if (data.hasFreeData && data.freeData) {
        const fd = data.freeData;
        
        let badgeClass = "badge-active";
        if (fd.kondisiAkses === "EXPIRED") badgeClass = "badge-expired";
        if (fd.kondisiAkses === "BLOCKED") badgeClass = "badge-blocked";

        freeWrapper.innerHTML = `
          <div class="data-card">
            <div class="data-row">
              <span class="data-label">Nama Email:</span>
              <span class="data-value">${escapeHtml(fd.emailUser)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Akses:</span>
              <span class="data-value">${escapeHtml(fd.tanggalAkses)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Expired:</span>
              <span class="data-value">${escapeHtml(fd.tanggalExpired)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Batas Tunggu (Cooldown):</span>
              <span class="data-value">${escapeHtml(fd.tanggalMasaTunggu)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Akses Game:</span>
              <span class="data-value" style="color: var(--primary);">${escapeHtml(fd.aksesGame)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Kondisi Akses:</span>
              <span class="data-value"><span class="badge ${badgeClass}">${escapeHtml(fd.kondisiAkses)}</span></span>
            </div>
            <div class="data-row">
              <span class="data-label">Status Deskripsi:</span>
              <span class="data-value" style="color: ${fd.isUpgradedToPremium ? '#ea580c' : 'inherit'}; font-style: ${fd.isUpgradedToPremium ? 'italic' : 'normal'};">
                ${escapeHtml(fd.statusDeskripsi)}
              </span>
            </div>
          </div>
        `;
        freeNotes.style.display = "block";
      } else if (data.hasPremiumData) {
        const pd = data.premiumData;
        const statusUpper = pd ? String(pd.status || "").toUpperCase() : "";
        if (statusUpper.includes("ACTIVE") || statusUpper.includes("AKTIF")) {
          freeWrapper.innerHTML = `
            <div class="empty-card" style="border-left: 4px solid var(--primary);">
              User berstatus <strong>ACTIVE PREMIUM</strong>. Tab Akses Gratis (FREE) non-aktif.
            </div>
          `;
        } else {
          freeWrapper.innerHTML = `
            <div class="empty-card">
              <span class="empty-icon">📭</span>
              Tidak ada riwayat data Akses Gratis (FREE) untuk email ini.
            </div>
          `;
        }
        freeNotes.style.display = "none";
      } else {
        freeWrapper.innerHTML = `
          <div class="empty-card">
            <span class="empty-icon">📭</span>
            Tidak ada riwayat data Akses Gratis (FREE) untuk email ini.
          </div>
        `;
        freeNotes.style.display = "none";
      }

      // --- TAB PREMIUM RENDER ---
      if (data.hasPremiumData && data.premiumData) {
        const pd = data.premiumData;

        let badgeClass = "badge-active";
        if (pd.status === "EXPIRED PREMIUM") badgeClass = "badge-expired";
        if (pd.status === "BANNED") badgeClass = "badge-blocked";

        let gamesHtml = '<span class="data-value">-</span>';
        if (pd.aksesGameList && pd.aksesGameList.length > 0) {
          gamesHtml = pd.aksesGameList.map(g => `<div style="padding: 3px 0; color: var(--primary); font-weight: 600; text-align: left;">• ${escapeHtml(g)}</div>`).join('');
        }

        premWrapper.innerHTML = `
          <div class="data-card">
            <div class="data-row">
              <span class="data-label">Kode Transaksi VIP:</span>
              <span class="data-value" style="font-weight: 700;">${escapeHtml(pd.kodeTransaksi)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Nama Email:</span>
              <span class="data-value">${escapeHtml(pd.emailUser)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Klaim Akses:</span>
              <span class="data-value">${escapeHtml(pd.tanggalKlaim)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Expired Tiket:</span>
              <span class="data-value" id="premExpiredText">${escapeHtml(pd.tanggalExpired)}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Jumlah Akses (24Jam):</span>
              <span class="data-value">
                <span class="badge ${pd.isFullQuota ? 'badge-full' : 'badge-active'}">${escapeHtml(pd.jumlahAkses24Jam)}</span>
              </span>
            </div>
            <div class="data-row">
              <span class="data-label">Jumlah Slot Premium:</span>
              <span class="data-value">
                <span class="badge ${pd.isSlotFull ? 'badge-full' : 'badge-active'}">${escapeHtml(pd.jumlahSlotPremium || '0/1 terpakai')}</span>
              </span>
            </div>
            <div class="data-row" style="flex-direction: column; align-items: flex-start; background: #fafafa; padding: 10px 12px; border-radius: 8px; margin: 6px 0;">
              <span class="data-label" style="margin-bottom: 4px; font-weight: 700;">Akses Game:</span>
              <div style="width: 100%;">${gamesHtml}</div>
            </div>
            <div class="data-row">
              <span class="data-label">Status Premium:</span>
              <span class="data-value"><span class="badge ${badgeClass}">${escapeHtml(pd.status)}</span></span>
            </div>
            <div class="data-row">
              <span class="data-label">Kondisi Akses:</span>
              <span class="data-value">${escapeHtml(pd.kondisiAkses)}</span>
            </div>
          </div>
        `;
        premNotes.style.display = "block";

        // SIMPAN EMAIL DAN ATUR KETERLIHATAN KOTAK TOP-UP
        currentExtendEmail = pd.emailUser || "";
        const topupSection = document.getElementById("topupCardSection");
        const statusUpper = String(pd.status || "").toUpperCase();
        const kondisiUpper = String(pd.kondisiAkses || "").toUpperCase();

        const isPremStatusActive = statusUpper.includes("ACTIVE") || statusUpper.includes("AKTIF");
        const isPremKondisiExpired = kondisiUpper.includes("EXPIRED");
        const isPremKondisiBlocked = kondisiUpper.includes("BLOCKED") || kondisiUpper.includes("BANNED");

        if (topupSection) {
          if (isPremStatusActive && !isPremKondisiExpired && !isPremKondisiBlocked) {
            topupSection.style.display = "block";
          } else {
            topupSection.style.display = "none";
          }
        }

      } else {
        premWrapper.innerHTML = `
          <div class="empty-card">
            <span class="empty-icon">🔕</span>
            Tidak ada data Akses Premium untuk email ini.
          </div>
        `;
        premNotes.style.display = "none";
        const topupSection = document.getElementById("topupCardSection");
        if (topupSection) topupSection.style.display = "none";
      }

      // Auto Switch ke tab yang sesuai
      if (data.hasPremiumData && data.premiumData) {
        const premStatus = String(data.premiumData.status || "").toUpperCase();
        if (premStatus.includes("ACTIVE") || premStatus.includes("AKTIF")) {
          switchTab('PREMIUM');
        } else if (data.hasFreeData && data.freeData) {
          switchTab('FREE');
        } else {
          switchTab('PREMIUM');
        }
      } else {
        switchTab('FREE');
      }

      // RENDER GIFT CARD SPESIAL JIKA ADA VOUCHER GIFT ELIGIBLE
      renderGiftCardIfAvailable(data);

      resultContainer.style.display = "block";
    }

    // 5. HANDLER GIFT VOUCHER SPESIAL
    let currentGiftData = null;

    function renderGiftCardIfAvailable(data) {
      const giftSection = document.getElementById("giftVoucherSection");
      const promptBox = document.getElementById("giftPromptBox");
      const resultBox = document.getElementById("giftResultBox");

      if (data && data.giftVoucher && data.giftVoucher.hasGift) {
        currentGiftData = data.giftVoucher;
        if (giftSection) giftSection.style.display = "block";
        if (promptBox) {
          promptBox.style.display = "block";
          promptBox.innerHTML = `
            <div class="gift-btn-group">
              <button type="button" class="btn-gift-claim" onclick="claimGiftVoucherAction()">
                🎁 AMBIL GIFT
              </button>
              <button type="button" class="btn-gift-dismiss" onclick="dismissGiftVoucher()">
                NANTI
              </button>
            </div>
          `;
        }
        if (resultBox) {
          resultBox.style.display = "none";
          resultBox.innerHTML = "";
        }
      } else {
        if (giftSection) giftSection.style.display = "none";
        currentGiftData = null;
      }
    }

    function dismissGiftVoucher() {
      const giftSection = document.getElementById("giftVoucherSection");
      if (giftSection) giftSection.style.display = "none";
    }

    function claimGiftVoucherAction() {
      if (!currentGiftData || !currentGiftData.kodeGift) return;

      const emailUser = document.getElementById("userEmailInput").value.trim();
      const promptBox = document.getElementById("giftPromptBox");
      const resultBox = document.getElementById("giftResultBox");

      if (promptBox) {
        promptBox.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 700; color: var(--primary); margin: 14px 0;">
            <div class="spinner" style="display: block; border-top-color: var(--primary);"></div>
            <span>MEMPROSES KLAIM GIFT VOUCHER...</span>
          </div>
        `;
      }

      const payload = {
        action: "claim_gift_voucher",
        emailUser: emailUser,
        kodeGift: currentGiftData.kodeGift,
        ipPublic: detectedIp
      };

      fetch(SCRIPT_URL, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      })
      .then(res => res.json())
      .then(resData => {
        if (!resData.success) {
          if (promptBox) {
            promptBox.innerHTML = `
              <div class="alert-box alert-error" style="display: block; margin-top: 10px;">
                ${escapeHtml(resData.message || "Gagal mengklaim gift voucher.")}
              </div>
            `;
          }
          return;
        }

        if (promptBox) promptBox.style.display = "none";

        const giftTipeStorage = resData.tipeStorage || "FILE";
        const giftSubtext = (giftTipeStorage === "FOLDER")
          ? "Buka Tab Folder Google Drive di Browser Anda"
          : "Buka Tab Unduhan Langsung di Browser Anda";

        const driveLinkHtml = resData.driveUrl
          ? `<div class="download-btn-group-gift">
               <button type="button" class="btn-download-gift" onclick="handleDriveClickGift('${escapeHtml(resData.driveUrl)}', '${giftTipeStorage}')">
                 <div style="width: 36px; height: 36px; background: rgba(255,255,255,0.2); border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                   <svg class="svg-icon-gift-dl" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                     <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                   </svg>
                 </div>
                 <div style="flex: 1; text-align: left;">
                   <div class="download-title-gift">BUKA GOOGLE DRIVE</div>
                   <div class="download-subtext-gift">${giftSubtext}</div>
                 </div>
                 <svg style="width: 16px; height: 16px; flex-shrink: 0; opacity: 0.8;" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                   <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
                 </svg>
               </button>
             </div>`
          : '';

        const passZipHtml = resData.passwordZip 
          ? `<div class="vip-code-box" style="margin-top: 10px;">
               <span class="data-label" style="width: auto;">Password Zip:</span>
               <span class="vip-code-text">${escapeHtml(resData.passwordZip)}</span>
               <button type="button" class="btn-copy" onclick="copyVipCode('${escapeHtml(resData.passwordZip)}', this)">Salin</button>
             </div>` 
          : '';

        if (resultBox) {
          resultBox.innerHTML = `
            <div style="font-weight: 800; color: #166534; font-size: 0.95rem; margin-bottom: 12px; text-align: center;">
              🎉 Selamat! Gift Voucher Berhasil Diklaim!
            </div>
            <div class="data-row">
              <span class="data-label">Tanggal Klaim:</span>
              <span class="data-value">${escapeHtml(resData.claimedAtStr || "-")}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Masa Aktif:</span>
              <span class="data-value" style="color: var(--primary);">${escapeHtml(resData.masaAktifStr || "-")} (Sampai ${escapeHtml(resData.expiresAtStr || "-")})</span>
            </div>
            <div class="data-row">
              <span class="data-label">Jenis Arsip:</span>
              <span class="data-value" style="color: var(--primary); font-weight: 800;">${escapeHtml(resData.gameTitle || "-")}</span>
            </div>
            <div class="data-row" style="flex-direction: column; align-items: flex-start; background: #fff7ed; padding: 10px 12px; border-radius: 8px; margin: 8px 0; border: 1px solid #ffedd5;">
              <span class="data-label" style="font-weight: 800; color: #c2410c; margin-bottom: 4px;">Catatan Mimin:</span>
              <span class="data-value" style="width: 100%; text-align: left; color: #7c2d12; font-weight: 600;">${escapeHtml(resData.catatan || "-")}</span>
            </div>
            ${passZipHtml}
            ${driveLinkHtml}
          `;
          resultBox.style.display = "block";
        }

        try { sessionStorage.removeItem("cache_status_" + emailUser); } catch(eCache){}
      })
      .catch(err => {
        if (promptBox) {
          promptBox.innerHTML = `
            <div class="alert-box alert-error" style="display: block; margin-top: 10px;">
              Gagal menghubungkan ke server! Silakan periksa koneksi Anda.
            </div>
          `;
        }
      });
    }

    // 6. HANDLER TOP-UP EXTEND PREMIUM VOUCHER
    let currentExtendEmail = "";

    function handleExtendSubmit(e) {
      e.preventDefault();

      const tokenInputElem = document.getElementById("tokenVoucherInput");
      const rawTokenInput = tokenInputElem ? tokenInputElem.value.trim() : "";
      const tokenInput = rawTokenInput.slice(0, 10);
      const btnSubmit = document.getElementById("btnExtendSubmit");
      const spinner = document.getElementById("extendSpinner");
      const btnText = document.getElementById("extendBtnText");
      const alertBox = document.getElementById("extendAlertBox");

      if (!tokenInput) {
        showExtendAlert("error", "Silakan masukkan Token Voucher Top-Up!");
        return;
      }

      if (tokenInput.length > 10) {
        showExtendAlert("error", "Token Voucher Top-Up maksimal 10 karakter!");
        return;
      }

      const tokenRegex = /^\S{1,10}$/;
      if (!tokenRegex.test(tokenInput)) {
        showExtendAlert("error", "Token Voucher Top-Up harus berupa 1 s.d. 10 karakter non-spasi!");
        return;
      }

      const emailUser = currentExtendEmail || document.getElementById("userEmailInput").value.trim();

      btnSubmit.disabled = true;
      if (spinner) spinner.style.display = "block";
      if (btnText) btnText.innerText = "MEMPROSES TOP-UP...";
      if (alertBox) alertBox.style.display = "none";

      const payload = {
        action: "claim_extend_premium",
        emailUser: emailUser,
        tokenAdd: tokenInput,
        ipPublic: detectedIp
      };

      fetch(SCRIPT_URL, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      })
      .then(res => res.json())
      .then(resData => {
        btnSubmit.disabled = false;
        if (spinner) spinner.style.display = "none";
        if (btnText) btnText.innerText = "🚀 TAMBAH MASA AKTIF";

        if (!resData.success) {
          showExtendAlert("error", resData.message || "Gagal memproses Token Voucher Top-Up.");
          return;
        }

        showExtendAlert("success", resData.message);
        if (tokenInputElem) tokenInputElem.value = "";

        // LIVE UPDATE TANGGAL EXPIRED TIKET & CENTANG ACCENT
        if (resData.newExpiresAtStr) {
          const expiredElem = document.getElementById("premExpiredText");
          if (expiredElem) {
            expiredElem.innerHTML = `${escapeHtml(resData.newExpiresAtStr)} <span class="badge-updated">✔️ Masa aktif diperbarui!</span>`;
          }
        }

        // Hapus cache session agar pencarian berikutnya mengambil data terbaru
        try { sessionStorage.removeItem("cache_status_" + emailUser); } catch(eCache){}
      })
      .catch(err => {
        btnSubmit.disabled = false;
        if (spinner) spinner.style.display = "none";
        if (btnText) btnText.innerText = "TAMBAH MASA AKTIF";
        showExtendAlert("error", "Gagal memproses request! Periksa koneksi internet Anda.");
      });
    }

    /**
     * Menerjemahkan pesan error teknis / native exception Google Drive
     * menjadi pesan yang ramah dan mudah dipahami oleh pengguna.
     * @param {string} msg - Pesan error asli dari backend / catch block
     * @returns {string} Pesan yang sudah disanitasi
     */
    function sanitizeErrorMessage(msg) {
      if (!msg) return "";
      const strMsg = String(msg);
      const lowerMsg = strMsg.toLowerCase();

      // Pattern: Exception item ID / Permission Google Drive (ID / EN)
      if (
        lowerMsg.includes("item dengan id yang ditetapkan tidak dapat ditemukan") ||
        lowerMsg.includes("no item with the given id could be found") ||
        (lowerMsg.includes("exception:") && lowerMsg.includes("tidak dapat ditemukan"))
      ) {
        return "Email anda tidak valid, permintaan akses tidak dapat dilakukan. Silahkan cek kembali email anda.";
      }

      return strMsg;
    }

    function showExtendAlert(type, msg) {
      const alertBox = document.getElementById("extendAlertBox");
      if (!alertBox) return;
      const finalMsg = type === "error" ? sanitizeErrorMessage(msg) : msg;
      alertBox.className = "alert-box " + (type === "error" ? "alert-error" : "alert-success");
      alertBox.innerText = finalMsg;
      alertBox.style.display = "block";
    }

    // 6. HELPER SHOW ALERT
    function showAlert(type, msg) {
      const alertBox = document.getElementById("alertBox");
      const finalMsg = type === "error" ? sanitizeErrorMessage(msg) : msg;
      alertBox.className = "alert-box " + (type === "error" ? "alert-error" : "alert-warning");
      alertBox.innerText = finalMsg;
      alertBox.style.display = "block";
    }

    // 7. HELPER COPY SHOPEEPAY & PAYMENT GATEWAY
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

    function copyVipCode(code, btn) {
      navigator.clipboard.writeText(code).then(() => {
        const oldText = btn.innerText;
        btn.innerText = "Tersalin! ✓";
        btn.style.background = "#16a34a";
        setTimeout(() => {
          btn.innerText = oldText;
          btn.style.background = "var(--primary)";
        }, 2000);
      });
    }

    // =====================================================
    // HELPER EXTRACT DRIVE ID - IDENTIK DENGAN PORTAL UTAMA
    // =====================================================
    function extractDriveId(url) {
      if (!url) return "";
      const trimmed = url.trim();
      if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) return trimmed;
      const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
                    trimmed.match(/id=([a-zA-Z0-9_-]+)/) ||
                    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      return match ? match[1] : "";
    }

    // =====================================================
    // HANDLER KLIK DRIVE GIFT - IDENTIK DENGAN PORTAL UTAMA
    // (Smart URL Conversion + Telemetry track_click)
    // =====================================================
    function handleDriveClickGift(rawDriveUrl, tipeStorage) {
      if (!rawDriveUrl) return;

      const driveId = extractDriveId(rawDriveUrl);
      let targetUrl = rawDriveUrl;

      if (driveId) {
        if (tipeStorage === "FOLDER") {
          targetUrl = `https://drive.google.com/drive/folders/${driveId}`;
        } else {
          targetUrl = `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`;
        }
      }

      // Telemetry click tracking via sendBeacon (identik dengan portal utama)
      try {
        const emailElem = document.getElementById("userEmailInput");
        const trackPayload = {
          action: "track_click",
          emailUser: emailElem ? emailElem.value.trim() : "",
          clickType: "gift_voucher"
        };
        if (navigator.sendBeacon && typeof SCRIPT_URL !== "undefined") {
          navigator.sendBeacon(SCRIPT_URL, JSON.stringify(trackPayload));
        } else if (typeof SCRIPT_URL !== "undefined") {
          fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(trackPayload)
          }).catch(function(){});
        }
      } catch(eTrack) { /* silent fail - non-blocking */ }

      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }

    // HELPER ESCAPE HTML
    function escapeHtml(str) {
      if (!str) return "-";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }
