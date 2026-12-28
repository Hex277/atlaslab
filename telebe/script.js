// ---------------------- GLOBAL SCRIPTS ----------------------
document.addEventListener("DOMContentLoaded", () => {
    const preloader = document.getElementById("preloader");
      
      if (preloader) {
          // 1000ms ulduzun tam 360 dərəcə fırlanmasına gedir.
          // +400ms ulduz dayandıqdan sonra ekranda sabit qalmasını görmək üçündür.
          // Ümumi: 1400ms (1.4 saniyə) sonra yüklənmə ekranı yox olur.
          setTimeout(() => {
              preloader.classList.add("hidden");
          }, 1600);
      }
  });
document.addEventListener("DOMContentLoaded", function () {

    // 1. Mövcud Menyu Kodunuz
    const telebeMenu = document.getElementById('telebe-menu');
    if (telebeMenu && telebeMenu.previousElementSibling) {
        telebeMenu.classList.add('open');
        telebeMenu.previousElementSibling.querySelector('.arrow').textContent = '';
    }

    // ==========================================
    // 2. QLOBAL PREMİUM YOXLANIŞI (Gecikməsiz & Ağıllı Yenilənmə)
    // ==========================================

    function setPremiumUI(isActive) {
        const premiumHref = document.getElementById('premium-href');
        if (isActive) {
            document.body.classList.add('premium-aktiv');
            if (premiumHref) premiumHref.style.display = 'none';
        } else {
            document.body.classList.remove('premium-aktiv');
            if (premiumHref) premiumHref.style.display = '';
        }
    }
    const DEFAULT_AVATAR = '../images/profile.webp';

    function setTopAvatar(url) {
        const img = document.querySelector('.profile-bg img');
        if (!img) return;
        img.onerror = () => { img.onerror = null; img.src = DEFAULT_AVATAR; };
        img.src = url || DEFAULT_AVATAR;
    }
    window.setTopAvatar = setTopAvatar;

    async function resolveAvatar(client, session) {
        const uid = session.user.id;
        let { data } = await client.from('profile_avatars')
            .select('avatar_url').eq('user_id', uid).maybeSingle();
        let url = data?.avatar_url || null;
        if (!url) {                                   // sətir yoxdur: OAuth şəklini sinxronlaşdır
            const { data: synced } = await client.rpc('sync_oauth_avatar');
            url = synced || null;
        }
        if (url) localStorage.setItem('avatar_' + uid, url);
        else localStorage.removeItem('avatar_' + uid);
        setTopAvatar(url);
    }
    if (window.supabase) {
        const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
        const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';

        // Supabase Tək İnstance Yoxlanışı
        if (!window.globalSupabaseClient) {
            window.globalSupabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
        }
        const supabaseGlobal = window.globalSupabaseClient;

        // --- ADDIM 1: SIFIR GECİKMƏ İLƏ LOCALSTORAGE YOXLANIŞI ---
        let userId = null;
        try {
            // Supabase-in öz qlobal tokenindən (gecikmə olmadan) User ID-ni çəkirik
            const sbSession = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
            if (sbSession) {
                userId = JSON.parse(sbSession).user.id;
            }
        } catch (e) { }

        const indi = new Date().getTime();

        if (userId) {
            setTopAvatar(localStorage.getItem('avatar_' + userId));
            // Hər istifadəçinin ÖZÜNƏ məxsus premium yaddaşını yoxlayırıq
            const cachedBitis = localStorage.getItem('premiumBitis_' + userId);

            if (cachedBitis && indi < parseInt(cachedBitis)) {
                setPremiumUI(true); // Gözləmədən anında Premium rəngləri ver
            } else {
                setPremiumUI(false); // Keş yoxdursa və ya bitibsə standart UI göstər
            }
        }

        // --- ADDIM 2: ARXA FONDA DƏQİQ BAZA YOXLANIŞI ---
        supabaseGlobal.auth.getSession().then(async ({ data: { session } }) => {
            if (session) {
                const currentUserId = session.user.id;
                resolveAvatar(supabaseGlobal, session);
                const { data: abuneData } = await supabaseGlobal
                    .from('abunelikler')
                    .select('bitis_tarixi')
                    .eq('user_id', currentUserId)
                    .maybeSingle();

                if (abuneData) {
                    const bitis = new Date(abuneData.bitis_tarixi).getTime();
                    const rightNow = new Date().getTime();

                    if (rightNow < bitis) {
                        // Baza təsdiqlədi: Hələ də premiumdur. Yaddaşı yeniləyirik.
                        localStorage.setItem('premiumBitis_' + currentUserId, bitis);
                        setPremiumUI(true);
                    } else {
                        // Baza dedi ki: Vaxtı BİTİB! Yaddaşı sil və UI-ı geri al.
                        localStorage.removeItem('premiumBitis_' + currentUserId);
                        setPremiumUI(false);
                    }
                } else {
                    // Cədvəldə bu istifadəçiyə aid heç nə yoxdur (Pulsuzdur). Yaddaşı sil və UI-ı geri al.
                    localStorage.removeItem('premiumBitis_' + currentUserId);
                    setPremiumUI(false);
                }
            }
        });
    } else {
        console.warn("Diqqət: Bu səhifədə Supabase yüklənməyib.");
    }
});

function showMessage(message, type = "alert", customConfirm = "Təsdiqlə", customCancel = "Ləğv et") {
    return new Promise((resolve) => {
        const overlay = document.getElementById("messageOverlay");
        const messageText = document.getElementById("messageText");
        const okBtn = document.getElementById("okBtn");
        const confirmBtn = document.getElementById("confirmBtn");
        const cancelBtn = document.getElementById("cancelBtn");

        if (!overlay) return resolve(false);

        // Mesajı qutuya yazırıq və ekranı açırıq
        messageText.innerHTML = message;
        overlay.style.display = "flex";

        // Əgər növ "confirm" (Sual) idisə:
        if (type === "confirm") {
            okBtn.style.display = "none";
            confirmBtn.style.display = "inline-block";
            cancelBtn.style.display = "inline-block";

            // YENİLİK: Düymə yazıları kənardan gələn adlarla dəyişdirilir
            confirmBtn.textContent = customConfirm;
            cancelBtn.textContent = customCancel;

            // "İndi al" və ya əsas təsdiq düyməsinə basıldıqda
            confirmBtn.onclick = () => {
                overlay.style.display = "none";
                resolve(true);
            };

            // "Sonra" və ya ləğv düyməsinə basıldıqda
            cancelBtn.onclick = () => {
                overlay.style.display = "none";
                resolve(false);
            };
        }
        // Əgər növ "alert" (Sadəcə bildiriş) idisə:
        else {
            okBtn.style.display = "inline-block";
            confirmBtn.style.display = "none";
            cancelBtn.style.display = "none";

            // Tək düyməli mesajlar üçün mətni dəyişə bilərik
            okBtn.textContent = customConfirm !== "Təsdiqlə" ? customConfirm : "OK";

            okBtn.onclick = () => {
                overlay.style.display = "none";
                resolve(true);
            };
        }
    });
}
function openActionModal(contentHTML) {
    const overlay = document.getElementById("actionOverlay");
    const modalContent = document.getElementById("actionModalContent");

    if (overlay && modalContent) {
        modalContent.innerHTML = contentHTML;
        overlay.style.display = "flex";
        document.body.style.overflow = "hidden";
    }
}
function closeActionModal() {
    const overlay = document.getElementById("actionOverlay");
    const modalContent = document.getElementById("actionModalContent");

    if (overlay) {
        // Modalı gizlədirik
        overlay.style.display = "none";
        // Səhifənin sürüşməsini (scroll) geri qaytarırıq
        document.body.style.overflow = "";
    }

    if (modalContent) {
        // Növbəti dəfə açılanda köhnə elementlər görünməsin deyə içini təmizləyirik
        modalContent.innerHTML = "";
    }
}

// ---------------------- FENNLER MENU ----------------------
if (window.location.pathname.endsWith("fennler-menu.html")) {
    const container = document.getElementById("subjects-bg");
    const searchInput = document.getElementById("search-input");
    const searchButton = document.getElementById("search-button");

    const filterContainer = document.getElementById("filter-container");
    const uniSelect = document.getElementById("university-select");
    const facultySelect = document.getElementById("faculty-select");

    const UNI_STORAGE_KEY = "atlaslab_selected_uni";
    const FAC_STORAGE_KEY = "atlaslab_selected_fac";

    const infoModal = document.getElementById("infoModal");
    const infoModalText = document.getElementById("infoModalText");
    const closeInfoModal = document.getElementById("closeInfoModal");
    let allSubjects = []; // Bütün fənnləri burada saxlayacağıq
    let globalSubjects = []; // Yalnız qlobal fənnlərin ID-lərini saxlamaq üçün (Info modalı üçün lazımdır)
    let universitiesData = {};
    let searchTimeout = null;
    const PAGE_SIZE = 21;    // bir səhifədə maksimum fənn sayı
    let currentList = [];     // hazırda göstərilən (filterlənmiş) siyahı
    let currentPage = 1;
    const WA_NUMBER = "994776247077";            // wa.me üçün (+ və boşluqsuz)
    const WA_DISPLAY = "+994 77 624 70 77";      // ekranda göstərilən
    const WA_TEXT = "Salam! AtlasLab.az saytında öz PDF faylımı əlavə etmək istəyirəm. Qeyd: PDF faylı cavablıdır (suallarla yanaşı düzgün cavablar da göstərilib).";

    fetch("subjects.json")
        .then(response => response.json())
        .then(data => {
            const global = data.subject_pool.global_subjects || [];
            const special = data.subject_pool.special_subjects || [];
            universitiesData = data.universities || {};

            // Global fənnlərin ID-lərini yadda saxlayaq (Reverse lookup üçün)
            globalSubjects = global.map(s => s.id);

            allSubjects = [...global, ...special].sort((a, b) =>
                a.title.localeCompare(b.title, 'az')
            );

            // Əgər universitet datası varsa, filteri göstər və doldur
            if (Object.keys(universitiesData).length > 0) {
                filterContainer.style.display = "flex";
                populateUniversities();
                restoreSavedFilters();
            } else {
                renderSubjects(allSubjects);
            }
        })
        .catch(error => console.error("JSON Error:", error));

    function populateUniversities() {
        for (const uniKey in universitiesData) {
            const option = document.createElement("option");
            option.value = uniKey;
            option.textContent = universitiesData[uniKey].name;
            uniSelect.appendChild(option);
        }
    }

    function populateFaculties(uniKey, preselectedFac = "") {
        facultySelect.innerHTML = '<option value="">Fakültə Seçin</option>';
        facultySelect.disabled = true;

        if (uniKey && universitiesData[uniKey]) {
            const faculties = universitiesData[uniKey].faculties || {};
            for (const facKey in faculties) {
                const option = document.createElement("option");
                option.value = facKey;
                option.textContent = faculties[facKey].name;
                facultySelect.appendChild(option);
            }
            facultySelect.disabled = false;

            // Əgər saxlanmış fakültə bu universitetə aiddirsə, onu seçili et
            if (preselectedFac && faculties[preselectedFac]) {
                facultySelect.value = preselectedFac;
            } else {
                localStorage.removeItem(FAC_STORAGE_KEY);
            }
        } else {
            localStorage.removeItem(FAC_STORAGE_KEY);
        }
    }

    function restoreSavedFilters() {
        const savedUni = localStorage.getItem(UNI_STORAGE_KEY) || "";
        const savedFac = localStorage.getItem(FAC_STORAGE_KEY) || "";

        if (savedUni && universitiesData[savedUni]) {
            uniSelect.value = savedUni;
            populateFaculties(savedUni, savedFac);
            applyFilters();
        } else {
            localStorage.removeItem(UNI_STORAGE_KEY);
            localStorage.removeItem(FAC_STORAGE_KEY);
            renderSubjects(allSubjects);
        }
    }

    // Fakültənin fənn ID-ləri = universitetin ümumi fənləri + fakültəyə məxsus fənlər
    function getFacultySubjectIds(uniKey, facKey) {
        const uni = universitiesData[uniKey];
        const fac = uni.faculties[facKey];
        return [...new Set([
            ...(uni.common_subjects || []),
            ...(fac.assigned_subjects || [])
        ])];
    }

    function getUniShort(uni) {
        return uni.short || uni.name;
    }

    function abbreviateFaculty(name) {
        return name.replace(/fakültəsi/gi, '').replace(/və/gi, '').trim()
            .split(/\s+/).filter(w => w.length > 0)
            .map(w => w.charAt(0).toUpperCase()).join('');
    }

    uniSelect.addEventListener("change", function () {
        const selectedUni = this.value;

        if (selectedUni) {
            localStorage.setItem(UNI_STORAGE_KEY, selectedUni);
        } else {
            localStorage.removeItem(UNI_STORAGE_KEY);
        }

        // Universitet dəyişəndə köhnə fakültə seçimini təmizlə
        localStorage.removeItem(FAC_STORAGE_KEY);
        populateFaculties(selectedUni);

        applyFilters(); // Universitet dəyişəndə filteri yenilə
    });

    facultySelect.addEventListener("change", function () {
        const selectedFac = this.value;

        if (selectedFac) {
            localStorage.setItem(FAC_STORAGE_KEY, selectedFac);
        } else {
            localStorage.removeItem(FAC_STORAGE_KEY);
        }

        applyFilters();
    });
    function applyFilters() {
        const selectedUni = uniSelect.value;
        const selectedFac = facultySelect.value;
        const searchTerm = searchInput.value.toLowerCase().trim();
        let filtered = [];

        if (selectedUni) {
            const uni = universitiesData[selectedUni] || {};
            const commonIds = [...new Set(uni.common_subjects || [])];

            let priorityIds = [];
            let secondaryIds = [];

            if (selectedFac && uni.faculties && uni.faculties[selectedFac]) {
                // SSENARİ A: Universitet + Fakültə seçilib
                // 1) Əvvəl sırf seçilmiş fakültəyə aid fənnlər
                priorityIds = [...new Set(uni.faculties[selectedFac].assigned_subjects || [])];
                // 2) Sonra universitetin ümumi fənnləri (fakültədə artıq olanlar təkrarlanmasın)
                secondaryIds = commonIds.filter(id => !priorityIds.includes(id));
            } else {
                // SSENARİ B: Yalnız Universitet seçilib
                priorityIds = [...commonIds];
                const faculties = uni.faculties || {};
                for (const facKey in faculties) {
                    const facIds = faculties[facKey].assigned_subjects || [];
                    for (const id of facIds) {
                        if (!priorityIds.includes(id)) {
                            priorityIds.push(id);
                        }
                    }
                }
            }

            const combinedPriorityIds = [...priorityIds, ...secondaryIds];

            // 1-ci yer: sırf fakültə fənnləri
            const facultySubjects = allSubjects.filter(subject => priorityIds.includes(subject.id));

            // 2-ci yer: universitetin ümumi fənnləri
            const commonSubjects = allSubjects.filter(subject => secondaryIds.includes(subject.id));

            // 3-cü yer: qlobal fənnlər (əvvəlkilərdə olmayanlar)
            const generalSubjects = allSubjects.filter(
                subject => globalSubjects.includes(subject.id) && !combinedPriorityIds.includes(subject.id)
            );

            filtered = [...facultySubjects, ...commonSubjects, ...generalSubjects];
        } else {
            // SSENARİ C: Heç bir universitet seçilməyib (Bütün fənnlər)
            filtered = allSubjects;
        }

        // Axtarış filteri
        if (searchTerm !== "") {
            filtered = filtered.filter(subject => isMatch(subject.title, searchTerm));
        }

        renderSubjects(filtered);
    }
    function isMatch(text, query) {
        text = text.toLowerCase();
        query = query.toLowerCase();

        // Əgər yazı fənnin daxilində varsa, dərhal tap
        if (text.includes(query)) return true;

        // Əgər axtarış sözü çox qısadırsa (3 hərfdən az), səhvə icazə vermə
        if (query.length < 3) return false;

        // Dinamik səhv limiti: Hər 4 hərfə 1 səhv icazə verək (maksimum 3)
        const allowedMistakes = Math.min(3, Math.floor(query.length / 3));

        let mistakes = 0;
        let j = 0;
        for (let i = 0; i < query.length; i++) {
            if (j < text.length && query[i] === text[j]) {
                j++;
            } else {
                mistakes++;
            }
        }

        return mistakes <= allowedMistakes;
    }
        function renderSubjects(data) {
        currentList = data || [];
        currentPage = 1;      // yeni filter/axtarış olduqda 1-ci səhifədən başla
        renderPage();
    }

    function renderPage() {
        const data = currentList;
        const paginationEl = document.getElementById("pagination");

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div style="width:100%; text-align:center; grid-column: 1 / -1; padding: 30px 10px;">
                    <p style="color:#666; margin: 0 0 12px;">Heç bir nəticə tapılmadı.</p>
                    <p style="margin: 0;">
                        Axtardığınız fənn yoxdur? Öz PDF faylınızı WhatsApp vasitəsilə bizə göndərib əlavə etdirə bilərsiniz:
                        <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(WA_TEXT)}" target="_blank" rel="noopener noreferrer" style="color:#B89A5A; font-weight:bold; text-decoration:none;">${WA_DISPLAY}</a>
                    </p>
                    <p style="font-size:13px; opacity:0.7; margin: 8px 0 0;">
                        PDF faylı <strong>cavablı</strong> olmalıdır (suallarla birlikdə düzgün cavablar da göstərilməlidir).
                    </p>
                </div>`;
            if (paginationEl) paginationEl.innerHTML = "";
            return;
        }

        const totalPages = Math.ceil(data.length / PAGE_SIZE);
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageData = data.slice(start, start + PAGE_SIZE);

        container.innerHTML = pageData.map((subject, index) => {
            let facultyText = "";
            // 1. Qlobal fənn yoxlanışı
            if (globalSubjects.includes(subject.id)) {
                facultyText = "Ümumi (Bütün fakültələr)";
            } else {
                // 2. Canlı axtarış (İnfo düyməsində olduğu kimi)
                const groups = [];
                for (const uniKey in universitiesData) {
                    const uni = universitiesData[uniKey];
                    const short = getUniShort(uni);

                    // Universitetin bütün fakültələrinə aid fənn: yalnız qısa ad
                    if ((uni.common_subjects || []).includes(subject.id)) {
                        groups.push(short);
                        continue;
                    }

                    // Yalnız müəyyən fakültələrə aid fənn: BDU (H, TRK)
                    const abbrs = [];
                    for (const facKey in uni.faculties) {
                        const fac = uni.faculties[facKey];
                        if ((fac.assigned_subjects || []).includes(subject.id)) {
                            abbrs.push(abbreviateFaculty(fac.name));
                        }
                    }
                    if (abbrs.length > 0) {
                        groups.push(`${short} (${abbrs.join(", ")})`);
                    }
                }

                facultyText = groups.length > 0 ? groups.join(" | ") : "Fakültə təyin edilməyib";
            }

            return `
                <div class="subject-card animate-card" 
                    onclick="startQuiz('${subject.id}')"
                    style="animation-delay: ${index * 0.05}s">
                    <button class="pdf-download-btn" onclick="event.stopPropagation(); downloadPdf(this, '${subject.id}')"><img src="../images/download.webp"></button>
                    <div class="info-btn" onclick="showSubjectInfo(event, '${subject.id}', '${subject.title}')">i</div>
                    <div class="card-icon">${subject.icon}</div>
                    <div class="card-title">${subject.title}</div>
                    <div class="card-faculty">${facultyText}</div>
                    <div class="card-meta">${subject.count} sual • Hər dəfə yenilənir</div>
                    <div class="card-arrow">→</div>
                </div>
            `;
        }).join("");

        renderPagination(totalPages);
    }

    function renderPagination(totalPages) {
        const el = document.getElementById("pagination");
        if (!el) return;
        if (totalPages <= 1) { el.innerHTML = ""; return; }

        // 1 ... 4 5 6 ... 20 formatı
        const pages = [];
        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1) {
                pages.push(p);
            } else if (pages[pages.length - 1] !== "...") {
                pages.push("...");
            }
        }

        el.innerHTML = `
            <button class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? "disabled" : ""}>‹</button>
            ${pages.map(p => p === "..."
                ? `<span class="page-dots">…</span>`
                : `<button class="page-btn ${p === currentPage ? "active" : ""}" data-page="${p}">${p}</button>`
            ).join("")}
            <button class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? "disabled" : ""}>›</button>
        `;
    }

    const paginationEl = document.getElementById("pagination");
    if (paginationEl) {
        paginationEl.addEventListener("click", (e) => {
            const btn = e.target.closest(".page-btn");
            if (!btn || btn.disabled) return;
            currentPage = parseInt(btn.dataset.page, 10);
            renderPage();
            container.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }
    const addPdfBtn = document.getElementById("add-pdf-btn");
    if (addPdfBtn) {
        addPdfBtn.addEventListener("click", async () => {
            const phoneNumber = "994776247077";       // wa.me üçün (+ və boşluqsuz)
            const displayNumber = "+994 77 624 70 77"; // ekranda göstərilən

            const send = await showMessage(
                `Öz PDF faylınızı əlavə etmək üçün bizə WhatsApp vasitəsilə yazın:<br><br>
                <a href="https://wa.me/${WA_NUMBER}" target="_blank" rel="noopener noreferrer">${WA_DISPLAY}</a><br><br>
                PDF faylı <strong>cavablı</strong> olmalıdır (suallarla birlikdə düzgün cavablar da göstərilməlidir).`,
                "confirm",
                "Göndər",
                "Sonra"
            );

            if (!send) return;

            const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(WA_TEXT)}`;
            const w = window.open(url, "_blank");
            if (!w) window.location.href = url;
        });
    }
    window.downloadPdf = async function(clickedBtn, subjectId) {
        const client = window.globalSupabaseClient || window.supabaseClient;
        if (!client) {
            showMessage("Sistem hələ hazır deyil, səhifəni yeniləyib yenidən cəhd edin.");
            return;
        }
        const { data: { session } } = await client.auth.getSession();
        if (!session) {
            showMessage("Zəhmət olmasa, əvvəlcə sistemə daxil olun.");
            return;
        }

        if (clickedBtn) {
            clickedBtn.innerText = "...";
            clickedBtn.disabled = true;
        }

        try {
            const response = await fetch('https://xoebhhdirsvjorjlrfzi.supabase.co/functions/v1/download-pdf', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + session.access_token
                },
                body: JSON.stringify({ subject_id: subjectId })
            });

            if (!response.ok) {
                const errBody = await response.json().catch(() => ({}));
                const messages = {
                    premium_required: "🔒 Bu fənnin PDF materialını yükləmək üçün Premium hesab əldə etməlisiniz.",
                    daily_limit: "Günlük limiti doldurdunuz (3/3). Sabah yenidən cəhd edin.",
                    not_found: "Bu fənnin pdf faylı mövcud deyil.",
                    unauthorized: "Sessiyanın vaxtı bitib, zəhmət olmasa yenidən daxil olun."
                };
                throw new Error(messages[errBody.error] || "PDF yüklənərkən xəta baş verdi.");
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = `${subjectId}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

        } catch (error) {
            console.error(error);
            showMessage(error.message);
        } finally {
            if (clickedBtn) {
                clickedBtn.innerHTML = '<img src="../images/download.webp" alt="Download">';
                clickedBtn.disabled = false;
            }
        }
    };
    searchInput.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();

        // Əgər köhnə taymer varsa, onu ləğv et
        clearTimeout(searchTimeout);

        // Yeni taymer başlat (istifadəçi 300ms susanda işləyəcək)
        searchTimeout = setTimeout(() => {
            if (searchTerm === "") {
                renderSubjects(allSubjects);
                return;
            }

            const filteredSubjects = allSubjects.filter(subject =>
                isMatch(subject.title, searchTerm)
            );

            renderSubjects(filteredSubjects);
        }, 300); // Gecikmə müddəti
    });

    // "Axtar" düyməsi üçün də (əlavə olaraq)
    searchButton.addEventListener("click", () => {
        const searchTerm = searchInput.value.toLowerCase();
        const filteredSubjects = allSubjects.filter(subject =>
            subject.title.toLowerCase().includes(searchTerm)
        );
        renderSubjects(filteredSubjects);
    });

    window.startQuiz = function (subjectId) {
        window.location.href = `quiz.html?subject=${subjectId}`;
    };  
    window.showSubjectInfo = function(event, subjectId, subjectTitle) {
        event.stopPropagation(); // Kartın kliklənməsinin (startQuiz) qarşısını alır

        // 1. Qlobal fənn yoxlanışı
        if (globalSubjects.includes(subjectId)) {
            infoModalText.innerHTML = `<strong>${subjectTitle}</strong><br><br>Bu qlobal fəndir və universitet/fakültədən asılı olmayaraq hər kəs üçün keçərlidir.`;
            infoModal.style.display = "flex";
            return;
        }

        // 2. Spesifik fənn yoxlanışı (Bütün aid olduğu yerləri tapmaq üçün)
        let foundList = [];
        
        for (const uniKey in universitiesData) {
            const uni = universitiesData[uniKey];
            if ((uni.common_subjects || []).includes(subjectId)) {
                foundList.push(`<li style="margin-bottom: 8px;"><span style="color:#B89A5A; font-weight:bold;">${uni.name}</span> - Bütün fakültələr</li>`);
                continue;
            }
            const faculties = universitiesData[uniKey].faculties;
            for (const facKey in faculties) {
                const assigned = faculties[facKey].assigned_subjects || [];
                if (assigned.includes(subjectId)) {
                    // Tapılan hər bir müəssisə və fakültəni siyahıya (Array) əlavə edirik
                    foundList.push(`<li style="margin-bottom: 8px;"><span style="color:#B89A5A; font-weight:bold;">${universitiesData[uniKey].name}</span> - ${faculties[facKey].name}</li>`);
                }
            }
        }

        // Əgər siyahıda nəsə varsa, hamısını alt-alta (<ul><li>) çap edirik
        if (foundList.length > 0) {
            infoModalText.innerHTML = `<strong>${subjectTitle}</strong><br><br>Bu fənn aşağıdakı müəssisə və fakültələrdə tədris olunur:<br>
                <ul style="text-align: left; margin-top: 15px; padding-left: 20px; font-size: 14px;">
                    ${foundList.join("")}
                </ul>`;
        } else {
            infoModalText.innerHTML = `<strong>${subjectTitle}</strong><br><br>Bu fənn hələ heç bir fakültəyə təyin edilməyib.`;
        }

        infoModal.style.display = "flex";
    };

    // Modalı bağlamaq üçün
    closeInfoModal.addEventListener("click", () => {
        infoModal.style.display = "none";
    });

    // Modaldan kənara klikləyəndə bağlansın
    window.addEventListener("click", (e) => {
        if (e.target === infoModal) {
            infoModal.style.display = "none";
        }
    });

    // --- GÜNDƏLİK LİMİT VƏ PREMİUM VİZUAL İDARƏETMƏSİ ---
    (async () => {
        try {
            const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
            const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
            const client = window.supabase.createClient(supabaseUrl, supabaseKey);

            // 1. İstifadəçi sessiyasını əldə edirik
            const sessionStr = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
            if (!sessionStr) return; // Funksiya daxilində olduğu üçün burada return xəta vermir

            const userData = JSON.parse(sessionStr).user;
            const uId = userData.id;

            // 2. Elementləri seçirik
            const display = document.getElementById('limit-text');
            const energyIcon = document.getElementById('energy-icon');

            // 3. Premium yoxlanışı
            const cachedBitis = localStorage.getItem('premiumBitis_' + uId);
            const isPremium = cachedBitis && new Date().getTime() < parseInt(cachedBitis);

            if (isPremium) {
                // Premium vizualları
                if (energyIcon) energyIcon.src = "../images/premium-thunder.webp";
                if (display) display.innerHTML = `<img src="../images/infinity.webp" alt="∞" style="width: 18px; vertical-align: middle;">`;

                return; // Premiumdursa, aşağıdakı kodları icra etmə və funksiyadan çıx
            }

            // 4. Standart istifadəçi üçün bazadan limit məlumatını alırıq
            const today = new Date().toISOString().split('T')[0];
            const { data: stats } = await client
                .from('user_stats')
                .select('daily_limit_count, last_quiz_date')
                .eq('user_id', uId)
                .maybeSingle();

            const usedToday = (stats && stats.last_quiz_date === today) ? (Number(stats.daily_limit_count) || 0) : 0;
            const totalLimit = 5;
            const remainingLimit = Math.max(0, totalLimit - usedToday);

            // 5. Standart vizualları göstəririk
            if (display) display.innerText = remainingLimit;
            if (energyIcon) energyIcon.src = "../images/thunder.webp";

        } catch (err) {
            console.error("Limit bölməsində xəta yarandı:", err.message);
        }
    })(); // Funksiya burada bağlanır
}
// ---------------------- STATISTICS PAGE ----------------------
if (window.location.pathname.endsWith("statistics.html")) {

    let myChart = null;
    let currentChartType = 'total'; // 'total' | 'code' | 'quiz'

    const getSupabase = () => window.globalSupabaseClient || window.supabaseClient;

        async function loadUserDashboard(userId) {
            const client = getSupabase();
            if (!client) return;

            const { data, error } = await client
                .from('user_stats')
                .select('*')
                .eq('user_id', userId)
                .maybeSingle();

            if (error || !data) return;

            document.getElementById('totalQuizzes').innerText = data.quizzes_completed || 0;
            document.getElementById('totalCode').innerText = data.totalCode || 0; // sütun adını öz DB-nlə tutuşdur
            document.getElementById('eloValue').innerText = data.elo_rating || 1000;
            document.getElementById('userStreak').innerText = `${data.current_streak || 0} Gün`;

            const total = data.total_answered_questions || 0;
            const correct = data.total_correct_answers || 0;
            const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
            document.getElementById('accuracyRate').innerText = `${percent}%`;

            const totalSec = Number(data.total_time_spent) || 0;
            let timeText;

            if (totalSec >= 3600) {
                // 1 saatdan çoxdursa: 1.5 saat, 2 saat, 12.3 saat
                const hours = Math.round((totalSec / 3600) * 10) / 10;
                timeText = `${hours} Saat`;
            } else {
                // 1 saatdan azdırsa: əvvəlki kimi dəq:san
                const minutes = Math.floor(totalSec / 60);
                const seconds = totalSec % 60;
                timeText = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
            }

            document.getElementById('avgTime').innerText = timeText;
        }

    function chartLabelFor(type) {
        if (type === 'code') return 'Kodlama Sayı';
        if (type === 'quiz') return 'Sınaq Sayı';
        return 'Ümumi Fəaliyyət';
    }

    async function fetchHistoryRows(client, table, dateCol, countCol, userId, startDateStr) {
        let query = client.from(table).select(`${dateCol}, ${countCol}`).eq('user_id', userId);
        if (startDateStr) query = query.gte(dateCol, startDateStr);
        const { data, error } = await query;
        if (error) { console.error(`${table} fetch error:`, error); return []; }
        return data || [];
    }

    async function loadActivityChart(userId, type = currentChartType) {
        const client = getSupabase();
        if (!client) return;

        const fixedLabels = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];
        let countsData = [0, 0, 0, 0, 0, 0, 0];

        const now = new Date();
        const currentDayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
        const monday = new Date(now);
        monday.setDate(now.getDate() - currentDayOfWeek + 1);
        const startOfWeekStr = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

        const addToCounts = (rows, dateCol, countCol) => {
            rows.forEach(item => {
                const parts = item[dateCol].split('-');
                const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                let dayIndex = dateObj.getDay();
                dayIndex = (dayIndex === 0) ? 6 : dayIndex - 1;
                countsData[dayIndex] += Number(item[countCol]) || 0;
            });
        };

        if (type === 'quiz' || type === 'total') {
            const rows = await fetchHistoryRows(client, 'quiz_history', 'quiz_date', 'quiz_count', userId, startOfWeekStr);
            addToCounts(rows, 'quiz_date', 'quiz_count');
        }
        if (type === 'code' || type === 'total') {
            const rows = await fetchHistoryRows(client, 'code_history', 'code_date', 'code_count', userId, startOfWeekStr);
            addToCounts(rows, 'code_date', 'code_count');
        }

        renderChart(fixedLabels, countsData, chartLabelFor(type));
    }
    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function closeLeaderboardUserModal() {
        const modal = document.getElementById('alUserModal');
        const backdrop = document.getElementById('alUserModalBackdrop');
        if (modal) modal.hidden = true;
        if (backdrop) backdrop.hidden = true;
        document.body.classList.remove('al-modal-lock');
    }

    function openLeaderboardUserModal({ row, avatarUrl, isPremium, isMe, rel, currentUserId, client, anchorEl, onUpdated }) {
        let backdrop = document.getElementById('alUserModalBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'alUserModalBackdrop';
            backdrop.className = 'al-user-modal-backdrop';
            backdrop.hidden = true;
            document.body.appendChild(backdrop);
            backdrop.addEventListener('click', closeLeaderboardUserModal);
        }

        let modal = document.getElementById('alUserModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'alUserModal';
            modal.className = 'al-user-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.hidden = true;
            document.body.appendChild(modal);
            modal.addEventListener('click', (e) => e.stopPropagation());
            document.addEventListener('click', (e) => {
                if (!modal.hidden && !modal.contains(e.target)) {
                    closeLeaderboardUserModal();
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !modal.hidden) closeLeaderboardUserModal();
            });
        }

        const AF = window.AtlasFriends;
        const accuracy = row.total_answered_questions > 0
            ? Math.round((row.total_correct_answers / row.total_answered_questions) * 100)
            : 0;
        const rawName = escapeHtml(row.display_name || 'İstifadəçi #' + row.user_id.slice(0, 5)) + (isMe ? ' (Siz)' : '');
        const nameHTML = isPremium ? `<span class="rgb-name">${rawName}</span>` : rawName;

        let actionsHTML = '';
        if (AF && currentUserId && !isMe) {
            if (rel?.state === 'accepted') {
                actionsHTML = `
                    <span class="al-btn al-btn-friend">Dostsunuz</span>
                    <button type="button" class="al-btn al-btn-remove" id="alModalRemoveBtn">Dostluqdan çıxar</button>
                `;
            } else if (rel?.state === 'pending_sent') {
                actionsHTML = `<button type="button" class="al-btn al-btn-pending" disabled>İstək göndərilib</button>`;
            } else if (rel?.state === 'pending_received') {
                actionsHTML = `
                    <button type="button" class="al-btn al-btn-accept" id="alModalAcceptBtn">Qəbul et</button>
                    <button type="button" class="al-btn al-btn-reject" id="alModalRejectBtn">Rədd et</button>
                `;
            } else {
                actionsHTML = `<button type="button" class="al-btn al-btn-add" id="alModalAddBtn">+ Dost ol</button>`;
            }
        }

        modal.innerHTML = `
            <button type="button" class="al-user-modal-close" id="alModalCloseBtn" aria-label="Bağla">&times;</button>
            <img class="al-user-modal-avatar" src="${escapeHtml(avatarUrl)}" alt="" onerror="this.onerror=null;this.src='../images/profile.webp'">
            <h4 class="al-user-modal-name">${nameHTML}</h4>
            <div class="al-user-modal-stats">
                <div class="al-user-stat-box">
                    <div class="al-user-stat-val">${row.elo_rating || 1000}</div>
                    <div class="al-user-stat-lbl">ELO Balı</div>
                </div>
                <div class="al-user-stat-box">
                    <div class="al-user-stat-val">${accuracy}%</div>
                    <div class="al-user-stat-lbl">Düzgünlük</div>
                </div>
                <div class="al-user-stat-box">
                    <div class="al-user-stat-val">${row.current_streak || 0} gün</div>
                    <div class="al-user-stat-lbl">Aktivlik seriyası</div>
                </div>
                <div class="al-user-stat-box">
                    <div class="al-user-stat-val">${row.quizzes_completed || 0}</div>
                    <div class="al-user-stat-lbl">Həll sayı</div>
                </div>
            </div>
            <div class="al-user-modal-actions">${actionsHTML}</div>
        `;

        backdrop.hidden = false;
        modal.hidden = false;
        document.body.classList.add('al-modal-lock');

        document.getElementById('alModalCloseBtn').addEventListener('click', closeLeaderboardUserModal);

        const addBtn = document.getElementById('alModalAddBtn');
        if (addBtn && AF) {
            addBtn.addEventListener('click', async () => {
                addBtn.disabled = true;
                addBtn.textContent = 'Gözləmədə...';
                addBtn.className = 'al-btn al-btn-pending';
                const { error } = await AF.sendRequest(client, currentUserId, row.user_id);
                if (error) {
                    addBtn.disabled = false;
                    addBtn.textContent = '+ Dost ol';
                    addBtn.className = 'al-btn al-btn-add';
                } else {
                    addBtn.textContent = 'İstək göndərilib';
                    if (onUpdated) onUpdated();
                }
            });
        }

        const acceptBtn = document.getElementById('alModalAcceptBtn');
        if (acceptBtn && AF && rel?.id) {
            acceptBtn.addEventListener('click', async () => {
                acceptBtn.disabled = true;
                const { error } = await AF.acceptRequest(client, rel.id);
                if (!error) {
                    await AF.refreshBell();
                    closeLeaderboardUserModal();
                    if (onUpdated) onUpdated();
                } else {
                    acceptBtn.disabled = false;
                }
            });
        }

        const rejectBtn = document.getElementById('alModalRejectBtn');
        if (rejectBtn && AF && rel?.id) {
            rejectBtn.addEventListener('click', async () => {
                rejectBtn.disabled = true;
                const { error } = await AF.removeFriendship(client, rel.id);
                if (!error) {
                    await AF.refreshBell();
                    closeLeaderboardUserModal();
                    if (onUpdated) onUpdated();
                } else {
                    rejectBtn.disabled = false;
                }
            });
        }

        const removeBtn = document.getElementById('alModalRemoveBtn');
        if (removeBtn && AF && rel?.id) {
            removeBtn.addEventListener('click', async () => {
                removeBtn.disabled = true;
                removeBtn.textContent = 'Çıxarılır...';
                const { error } = await AF.removeFriendship(client, rel.id);
                if (!error) {
                    await AF.refreshBell();
                    closeLeaderboardUserModal();
                    if (onUpdated) onUpdated();
                } else {
                    removeBtn.disabled = false;
                    removeBtn.textContent = 'Dostluqdan çıxar';
                }
            });
        }
    }

    let activeLeaderboardTab = 'all';
    async function loadLeaderboard(currentUserId) {
        const client = getSupabase();
        if (!client) return;

        const tabsEl = document.getElementById('leaderboardTabs');
        if (tabsEl && !tabsEl.dataset.bound) {
            tabsEl.dataset.bound = '1';
            tabsEl.querySelectorAll('.al-lb-tab').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeLeaderboardTab = btn.dataset.lbTab || 'all';
                    tabsEl.querySelectorAll('.al-lb-tab').forEach(b => {
                        const isAct = b === btn;
                        b.classList.toggle('active', isAct);
                        b.setAttribute('aria-selected', String(isAct));
                    });
                    loadLeaderboard(currentUserId);
                });
            });
            document.addEventListener('atlas:friends-updated', () => loadLeaderboard(currentUserId));
        }

        const AF = window.AtlasFriends;
        const friendships = (AF && currentUserId) ? await AF.fetchFriendships(client, currentUserId) : [];
        const relMap = AF ? AF.buildRelationMap(friendships, currentUserId) : new Map();

        let statsData = [];
        if (activeLeaderboardTab === 'friends') {
            if (!currentUserId) {
                const tbody = document.getElementById('leaderboardBody');
                if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;opacity:0.7;">Dostlarınızı görmək üçün hesabınıza daxil olun.</td></tr>`;
                return;
            }
            const friendIds = friendships
                .filter(r => r.status === 'accepted')
                .map(r => r.requester_id === currentUserId ? r.addressee_id : r.requester_id);
            const targetIds = Array.from(new Set([currentUserId, ...friendIds]));
            if (friendIds.length === 0) {
                const tbody = document.getElementById('leaderboardBody');
                if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;opacity:0.7;">Hələ dostunuz yoxdur. Ümumi reytinqdən və ya Profil səhifəsindən dost əlavə edin.</td></tr>`;
                return;
            }
            const { data, error } = await client
                .from('user_stats')
                .select('user_id, display_name, elo_rating, current_streak, total_answered_questions, total_correct_answers, quizzes_completed')
                .in('user_id', targetIds)
                .order('elo_rating', { ascending: false });
            if (error || !data) return;
            statsData = data;
        } else {
            const { data, error: statsError } = await client
                .from('user_stats')
                .select('user_id, display_name, elo_rating, current_streak, total_answered_questions, total_correct_answers, quizzes_completed')
                .gt('quizzes_completed', 0)
                .order('elo_rating', { ascending: false })
                .limit(30);
            if (statsError || !data) return;
            statsData = data.filter(row => (Number(row.quizzes_completed) || 0) > 0);
        }

        if (statsData.length === 0) {
            const tbody = document.getElementById('leaderboardBody');
            if (tbody) tbody.innerHTML = '';
            return;
        }
        const userIds = statsData.map(row => row.user_id);

        const { data: premiumData, error: premiumError } = await client
            .from('aktiv_premiumlar')
            .select('user_id')
            .in('user_id', userIds);

        const activePremiumUserIds = new Set();
        if (!premiumError && premiumData) {
            premiumData.forEach(p => activePremiumUserIds.add(p.user_id));
        }
        const { data: avatarData } = await client
            .from('profile_avatars').select('user_id, avatar_url').in('user_id', userIds);
        const avatarMap = new Map((avatarData || []).map(a => [a.user_id, a.avatar_url]));
        const tbody = document.getElementById('leaderboardBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        statsData.forEach((row, index) => {
            const accuracy = row.total_answered_questions > 0
                ? Math.round((row.total_correct_answers / row.total_answered_questions) * 100)
                : 0;

            const isMe = row.user_id === currentUserId;
            let nameToShow = escapeHtml(row.display_name || 'İstifadəçi #' + row.user_id.slice(0, 5));
            if (isMe) nameToShow += ' (Siz)';

            const isPremium = activePremiumUserIds.has(row.user_id);
            const nameHTML = isPremium
                ? `<span class="rgb-name">${nameToShow}</span>`
                : nameToShow;

            const avatarUrl = avatarMap.get(row.user_id) || '../images/profile.webp';

            const tr = document.createElement('tr');
            tr.className = isMe ? 'current-user al-lb-row-click' : 'al-lb-row-click';
            if (isMe) {
                tr.style.background = 'rgba(234, 207, 30, 0.077)';
            }
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>
                    <div class="lb-user">
                        <img class="lb-avatar" src="${escapeHtml(avatarUrl)}"
                            alt="" loading="lazy" onerror="this.onerror=null;this.src='../images/profile.webp'">
                        <span class="lb-name">${nameHTML}</span>
                    </div>
                </td>
                <td>${row.elo_rating || 1000}</td>
                <td>${accuracy}%</td>
            `;

            tr.addEventListener('click', (e) => {
                e.stopPropagation();
                openLeaderboardUserModal({
                    row,
                    avatarUrl,
                    isPremium,
                    isMe,
                    rel: relMap.get(row.user_id),
                    currentUserId,
                    client,
                    anchorEl: tr.querySelector('.lb-user') || tr,
                    onUpdated: () => loadLeaderboard(currentUserId)
                });
            });

            tbody.appendChild(tr);
        });
    }

    function renderChart(labels, counts, label = 'Ümumi Fəaliyyət') {
        const canvas = document.getElementById('weeklyActivityChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        if (typeof myChart !== 'undefined' && myChart) {
            myChart.destroy();
        }

        const isDarkMode = document.body.classList.contains('dark-theme') || document.body.classList.contains('dark-mode');
        const labelColor = isDarkMode ? '#ffffff' : '#333333';
        const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

        // Maksimum dəyərə baxıb avtomatik step (addım) təyin etmək üçün
        const maxCount = Math.max(...counts, 0);
        let calculatedStepSize = 1;
        if (maxCount > 10) {
            calculatedStepSize = 10; // 50-dən çoxdursa 10-luq artısın
        } else if (maxCount > 5) {
            calculatedStepSize = 5;  // 20-dən çoxdursa 5-lik artsın
        }

        myChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: label,
                    data: counts,
                    borderColor: '#B89A5A',
                    backgroundColor: 'rgba(54, 162, 235, 0.2)',
                    fill: true,
                    tension: 0,
                    pointRadius: 4,
                    pointBackgroundColor: '#B89A5A',
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: { legend: { display: false } },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { 
                            color: labelColor, 
                            stepSize: calculatedStepSize, // Dinamik olaraq 5, 10 və ya 1 təyin olunur
                            precision: 0 // Kəsr rəqəmlərin qarşısını alır (məs: 2.5 yox, tam rəqəm)
                        },
                        grid: { color: gridColor }
                    },
                    x: {
                        ticks: { color: labelColor },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    async function handleChartFilterChange(userId) {
        const filterSelect = document.getElementById('chart-filter-select');
        const typeSelect = document.getElementById('chart-type-select');
        const premiumOverlay = document.getElementById('premiumOverlay');
        const canvas = document.getElementById('weeklyActivityChart');
        if (!filterSelect) return;

        const cachedBitis = localStorage.getItem('premiumBitis_' + userId);
        const isPremium = cachedBitis && new Date().getTime() < parseInt(cachedBitis);

        async function reload() {
            const period = filterSelect.value;
            currentChartType = typeSelect ? typeSelect.value : 'total';

            if (period === 'all') {
                if (!isPremium) {
                    canvas?.classList.add('blurred-chart');
                    premiumOverlay?.classList.remove('hidden');
                } else {
                    canvas?.classList.remove('blurred-chart');
                    premiumOverlay?.classList.add('hidden');
                    await loadAllTimeActivityChart(userId, currentChartType);
                }
            } else {
                canvas?.classList.remove('blurred-chart');
                premiumOverlay?.classList.add('hidden');
                await loadActivityChart(userId, currentChartType);
            }
        }

        filterSelect.addEventListener('change', reload);
        if (typeSelect) typeSelect.addEventListener('change', reload);
    }

    async function loadAllTimeActivityChart(userId, type = currentChartType) {
        const client = getSupabase();
        if (!client) return;

        try {
            const { data: authData } = await client.auth.getUser();
            const user = authData?.user;
            if (!user) return;

            const startDate = new Date(user.created_at);
            const endDate = new Date();
            const monthNames = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun", "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"];
            const monthlyTotals = {};

            const startYear = startDate.getFullYear();
            const startMonth = startDate.getMonth();
            const endYear = endDate.getFullYear();
            const endMonth = endDate.getMonth();

            for (
                let year = startYear, month = startMonth;
                year < endYear || (year === endYear && month <= endMonth);
                month += 1
            ) {
                if (month > 11) {
                    month = 0;
                    year += 1;
                }
                const label = `${monthNames[month]} ${year}`;
                monthlyTotals[label] = 0;
            }

            const addMonthly = (rows, dateCol, countCol) => {
                rows.forEach(item => {
                    const d = new Date(item[dateCol]);
                    const label = `${monthNames[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
                    if (Object.hasOwn(monthlyTotals, label)) {
                        monthlyTotals[label] += Number(item[countCol]) || 0;
                    }
                });
            };

            if (type === 'quiz' || type === 'total') {
                const { data } = await client.from('quiz_history').select('quiz_date, quiz_count').eq('user_id', userId);
                addMonthly(data || [], 'quiz_date', 'quiz_count');
            }
            if (type === 'code' || type === 'total') {
                const { data } = await client.from('code_history').select('code_date, code_count').eq('user_id', userId);
                addMonthly(data || [], 'code_date', 'code_count');
            }

            renderChart(Object.keys(monthlyTotals), Object.values(monthlyTotals), chartLabelFor(type));

        } catch (err) {
            console.error("Aylıq statistika xətası:", err.message);
        }
    }

    setTimeout(async () => {
        const client = getSupabase();
        if (!client) return;

        const { data: { user } } = await client.auth.getUser();
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        const currentUserId = user.id;

        loadUserDashboard(currentUserId);
        loadActivityChart(currentUserId);
        loadLeaderboard(currentUserId);
        handleChartFilterChange(currentUserId);

    }, 100);
}
// ---------------------- QUIZ PAGE ----------------------
if (window.location.pathname.endsWith("quiz.html")) {
    const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
    const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
    const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
    document.addEventListener("DOMContentLoaded", async () => {
        const urlParams = new URLSearchParams(window.location.search);
        const subjectId = urlParams.get('subject');
        const currentSubjectId = urlParams.get('subject') || 'default';
        if (!subjectId) {
            console.error("No subject provided!");
            return;
        }
        // ==========================================
        // 1. AUTH VƏ GÜNDƏLİK LİMİT YOXLANIŞI
        // ==========================================

        // Sürətli olması üçün istifadəçi ID-sini birbaşa token-dən çəkirik
        const sbSessionStr = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
        if (!sbSessionStr) {
            const authHTML = `
                <div style="text-align: center;">
                    <h3 style="color: #B89A5A;">Giriş lazımdır</h3>
                    <p>Sual işləmək üçün zəhmət olmasa hesabınıza daxil olun.</p>
                </div>
            `;

            showMessage(authHTML, "alert", "Daxil ol").then(() => {
                window.location.href = "login.html";
            });

            return;
        }

        const userId = JSON.parse(sbSessionStr).user.id;
        const currentSessionId = Math.random().toString(36).substring(2, 15);
        localStorage.setItem('active_session_id', currentSessionId);

        async function syncSession() {
            const sbToken = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
            if (!sbToken) return;

            const uId = JSON.parse(sbToken).user.id;
            const sId = localStorage.getItem('active_session_id');

            // MÜHÜM: Update sorğusunda 'id' sütununa uyğunlaşırıq
            const { data, error } = await supabaseClient
                .from('user_stats')
                .update({ "last_session_id": sId }) // Sütun adını dırnaqda yazmaq bəzən xətanın qarşısını alır
                .match({ 'user_id': uId }); // .eq() yerinə .match() daha dəqiqdir

            if (error) {
                console.error("Supabase xətası:", error.message);
            }
        }

        syncSession();

        // Premium yoxlanışı
        const cachedBitis = localStorage.getItem('premiumBitis_' + userId);
        const isPremium = cachedBitis && new Date().getTime() < parseInt(cachedBitis);

        // --- LİMİT YOXLAMA MƏNTİQİ ---
        if (!isPremium) {
            // 1. Cari tarixi lokal vaxtla alırıq (YYYY-MM-DD formatında)
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

            let { data: stats } = await supabaseClient
                .from('user_stats')
                .select('daily_limit_count, last_quiz_date')
                .eq('user_id', userId)
                .maybeSingle();

            if (stats && stats.last_quiz_date === today && (Number(stats.daily_limit_count) || 0) >= 3) {
                const limitHTML = `
                    <div style="text-align: center;">
                        <img src="../images/freeplanreminder.webp" alt="Limit" style="width: 200px; margin-bottom: 15px;">
                        <h3 style="margin-bottom: 10px; color: #B89A5A;">Gündəlik limit doldu!</h3>
                        <p style="font-size: 15px; opacity: 0.9;">
                            Pulsuz hesabla gündə yalnız <b>5 fənn</b> (50 sual) işləyə bilərsiniz.
                             Pulsuz hesabla gündə yalnız <b>5 fənn</b> (50 sual) işləyə bilərsiniz.
                       </p>
                    </div>
                `;

                // showMessage funksiyasını gözləyirik (await)
                const userChoice = await showMessage(limitHTML, "confirm", "İndi al", "Sonra");

                // Seçimə görə yönləndirmə
                if (userChoice) {
                    window.location.href = "premium.html";
                } else {
                    window.location.href = "fennler-menu.html";
                }
                return; // Funksiyadan çıxırıq ki, quiz başlamasın
            }
        }
        // --- AI YÜKLƏMƏ MƏNTİQİ ---
        if (isPremium) {
            const isMobile = window.innerWidth <= 768;
            const fakeBtn = document.getElementById('fake-ai-btn');

            if (isMobile) {
                // --- 📱 MOBİL REJİM (Üzən Buton - Solda) ---
                window.chtlConfig = { chatbotId: "8752246377" };
                const script = document.createElement('script');
                script.async = true;
                script.dataset.id = "8752246377";
                script.id = "chtl-script";
                script.type = "text/javascript";
                script.src = "https://chatling.ai/js/embed.js";
                document.body.appendChild(script);
                if (fakeBtn) fakeBtn.style.display = 'flex';
            } else {
                // --- 💻 DESKTOP REJİM (Səhifə İçi / Inline - Sağda) ---
                window.chtlConfig = { chatbotId: "5844357538", display: "page_inline" };

                // Animasiyanın rəvan işləməsi üçün keçid effekti veririk
                if (document.querySelector('.main-content')) {
                    document.querySelector('.main-content').style.transition = "all 0.4s ease-in-out";
                }

                // 1. Inline bot üçün div yaradırıq (Əgər HTML-də yoxdursa)
                let inlineContainer = document.getElementById('chtl-inline-bot');
                if (!inlineContainer) {
                    inlineContainer = document.createElement('div');
                    inlineContainer.id = "chtl-inline-bot";
                    inlineContainer.style.width = "30%";
                    inlineContainer.style.height = "calc(100vh - 61px)"; // Öncəki turn təyin etdiyimiz hündürlük
                    inlineContainer.style.position = "fixed";
                    inlineContainer.style.right = "0";
                    inlineContainer.style.top = "61px";
                    inlineContainer.style.zIndex = "1000";
                    inlineContainer.style.backgroundColor = "#fff";
                    inlineContainer.style.boxShadow = "-2px 0px 10px rgba(0,0,0,0.1)";

                    // Başlanğıcda bağlı (gizli) olsun ki, düyməyə basanda açılsın
                    inlineContainer.style.display = "none";
                    document.body.appendChild(inlineContainer);
                }

                // Buton ilə Açıb-Bağlama Məntiqi
                const openAiBtn = document.getElementById('open-ai-btn');
                if (openAiBtn) {
                    openAiBtn.onclick = function () {
                        let inlineContainer = document.getElementById('chtl-inline-bot');

                        if (inlineContainer.style.display === "none") {
                            // --- AI PƏNCƏRƏSİNİ AÇIRIQ ---
                            inlineContainer.style.display = "block";
                            document.querySelector('.main-content').style.width = "70%";
                            document.querySelector('.main-content').style.maxWidth = "none";
                            document.querySelector('.main-content').style.marginLeft = "0";
                            document.querySelector('.main-background').style.justifyContent = "flex-start";
                        } else {
                            // --- AI PƏNCƏRƏSİNİ BAĞLAYIRIQ VƏ APARAT ANIMASIYALI MƏRKƏZƏ QAYIDIR ---
                            inlineContainer.style.display = "none";
                            document.querySelector('.main-content').style.width = "95%";
                            document.querySelector('.main-content').style.maxWidth = "1200px";
                            document.querySelector('.main-background').style.justifyContent = "center";
                        }
                    };
                }

                // 2. Skripti dinamik yükləyirik və data-display parametrini veririk
                const script = document.createElement('script');
                script.async = true;
                script.dataset.id = "5844357538";
                script.dataset.display = "page_inline";
                script.id = "chtl-script";
                script.type = "text/javascript";
                script.src = "https://chatling.ai/js/embed.js";
                document.body.appendChild(script);

                if (fakeBtn) fakeBtn.style.display = 'none';
            }
        } else {
            const fakeBtn = document.getElementById('fake-ai-btn');
            if (fakeBtn) fakeBtn.style.display = 'none';

            const inlineContainer = document.getElementById('chtl-inline-bot');
            if (inlineContainer) inlineContainer.style.display = 'none';

            showMessage("Qeyd: Pulsuz istifadəçilər üçün AI aktiv deyil.");
        }
        (async () => {
            // 1. Supabase Müştərisini təyin edirik (ReferenceError-un qarşısını almaq üçün)
            const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
            const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
            const client = window.supabase.createClient(supabaseUrl, supabaseKey);

            try {
                // 2. İstifadəçi sessiyasını yoxlayırıq
                const sessionStr = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
                if (!sessionStr) return;
                const uId = JSON.parse(sessionStr).user.id;

                // 3. Bazadan stats məlumatını çəkirik (stats burada təyin olunur)
                const today = new Date().toISOString().split('T')[0];
                const { data: stats } = await client
                    .from('user_stats')
                    .select('daily_limit_count, last_quiz_date')
                    .eq('user_id', uId)
                    .maybeSingle();

                // 4. Sənin istifadə etdiyin dəyişən məntiqi
                let currentLimitInDb = (stats && stats.last_quiz_date === today) ? (Number(stats.daily_limit_count) || 0) : 0;

                // 5. Ekrana yazdırma
                const display = document.getElementById('limit-text');
                if (display) display.innerText = currentLimitInDb;

            } catch (err) {
                console.error("Limit göstərilərkən xəta:", err.message);
            }
        })();
        // ==========================================
        // 2. QUIZ MƏNTİQİ (Sizin köhnə kodunuz)
        // ==========================================
        // LocalStorage-dan cari fənnin səhvlərini gətirən köməkçi funksiya
        function getWrongQuestions(subjectId) {
            let wrongData = JSON.parse(localStorage.getItem("wrong_questions")) || {};
            return wrongData[subjectId] || [];
        }

        // Səhv cavab verəndə ID-ni əlavə edən funksiya
        function addWrongQuestion(subjectId, questionId) {
            let wrongData = JSON.parse(localStorage.getItem("wrong_questions")) || {};

            // Əgər bu fənn üçün hələ array yoxdursa, yarat
            if (!wrongData[subjectId]) {
                wrongData[subjectId] = [];
            }

            // Əgər bu ID artıq siyahıda yoxdursa, əlavə et
            if (!wrongData[subjectId].includes(questionId)) {
                wrongData[subjectId].push(questionId);
                localStorage.setItem("wrong_questions", JSON.stringify(wrongData));
            }
        }

        // Düzgün cavab verəndə ID-ni siyahıdan silən funksiya
        function removeWrongQuestion(subjectId, questionId) {
            let wrongData = JSON.parse(localStorage.getItem("wrong_questions")) || {};

            if (wrongData[subjectId]) {
                // ID-ni tap və array-dən çıxar
                wrongData[subjectId] = wrongData[subjectId].filter(id => id !== questionId);
                localStorage.setItem("wrong_questions", JSON.stringify(wrongData));
            }
        }
        fetch("subjects.json")
            .then(res => res.json())
            .then(data => {
                // Hər iki massivi (global və special) bir yerə toplayırıq
                const allSubjects = [
                    ...(data.subject_pool.global_subjects || []),
                    ...(data.subject_pool.special_subjects || [])
                ];

                const subject = allSubjects.find(s => s.id === subjectId);

                if (subject) {
                    const titleEl = document.querySelector(".fenn-id h1");
                    if (titleEl) titleEl.textContent = subject.title;
                } else {
                    console.warn("Fənn tapılmadı: " + subjectId);
                }
            })
            .catch(err => console.error("Subject fetch error:", err));
        // Köhnə fetch blokunu sil və bunu əlavə et:
        async function loadQuestions() {
            try {
                // Supabase-dən subjectId-yə uyğun cədvəldən bütün sətirləri çəkirik
                const { data: allQuestions, error } = await supabaseClient
                    .from(subjectId) // Cədvəl adı fənnin ID-si ilə eyni olmalıdır
                    .select('*');

                if (error) throw error;

                if (!allQuestions || allQuestions.length === 0) {
                    console.error("Suallar tapılmadı!");
                    return;
                }

                // BURADA SUAL SAYINI 10 EDİRİK! (və ya test üçün slice(0, 2))
                const questions = pickAdaptiveQuestions(allQuestions, 10);
                if (questions.some(questionHasImages)) {
                    document.querySelector(".sual-bg")?.classList.add("has-images");
                    document.querySelector(".bottom-part")?.classList.add("has-images");
                }
                let isQuizFinished = false;
                let currentIndex = 0;
                let score = 0;
                let timerInterval;
                let secondsElapsed = 0;
                let userAnswers = {};
                let answersLog = [];

                const questionEl = document.getElementById("question-text");
                const optionsContainer = document.getElementById("options-container");
                const counterEl = document.getElementById("question-counter");
                const progressEl = document.getElementById("progress-fill");
                const prevBtn = document.getElementById("evvelki-btn");
                const nextBtn = document.getElementById("novbeti-btn");

                if (prevBtn) prevBtn.onclick = () => navigate(-1);
                if (nextBtn) nextBtn.onclick = () => navigate(1);
                function formatTime(seconds) {
                    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
                    const s = (seconds % 60).toString().padStart(2, '0');
                    return `${m}:${s}`;
                }

                function startTimer() {
                    if (timerInterval) clearInterval(timerInterval);
                    secondsElapsed = 0;
                    const timerEl = document.getElementById("quiz-timer");
                    if (timerEl) timerEl.textContent = "00:00";

                    timerInterval = setInterval(() => {
                        secondsElapsed++;
                        if (timerEl) timerEl.textContent = formatTime(secondsElapsed);
                    }, 1000);
                }
                function checkMultiLogin() {
                    const checkInterval = setInterval(async () => {
                        const sbToken = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
                        if (!sbToken) return;
                        const uId = JSON.parse(sbToken).user.id;

                        const { data, error } = await supabaseClient
                            .from('user_stats')
                            .select('last_session_id')
                            .match({ 'user_id': uId })
                            .single();
                        if (data && data.last_session_id !== localStorage.getItem('active_session_id')) {
                            clearInterval(checkInterval);
                            const limitHTML = `
                                <div style="text-align: center;">
                                    <img src="../images/matrix-looking.webp" alt="Alert" style="width: 200px; margin-bottom: 15px;">
                                    <h3 style="margin-bottom: 10px; color: #B89A5A;">Hesabınıza başqa cihazdan giriş edilib. Quiz dayandırıldı!</h3>
                                    <p style="font-size: 15px; opacity: 0.9;">
                                    Hesabınızın qorunması üçün şifrənizi dərhal yeniləməyiniz tövsiyə olunur.
                                    Bu halın təkrarlanması platforma qaydalarının manipulyasiyası kimi qiymətləndiriləcək. Bu zaman hesabınız avtomatik olaraq 'Yüksək Risk' kateqoriyasına keçəcək.
                                </p>
                                </div>
                            `;

                            // showMessage funksiyasını gözləyirik (await)
                            await showMessage(limitHTML, "Sonra");
                            window.location.href = "fennler-menu.html"; // İstifadəçini ana səhiffəyə at
                        }
                    }, 10000);
                }

                // Funksiyanı başlat
                checkMultiLogin();
                function formatQuestionText(text) {
                    if (!text) return "";

                    // Nömrələmə: 1-Muş, 2) Malatiya, 3. Otluqbeli (rəqəm + - və ya ) və ya . + hərf/simvol)
                    // Qarşısında boşluq və ya ":" olmalıdır ki, "1914-cü il" kimi yerlər pozulmasın
                    const itemRegex = /(?:^|[\s:;])(\d{1,2})\s*([\-–—\)\.])\s*(?=[^\d\s])/g;

                    // Nömrələnmiş elementləri tap
                    const matches = [...text.matchAll(itemRegex)];
                    if (matches.length < 2) return text; // 2-dən az nömrə varsa, toxunma

                    // Nömrələr 1-dən başlayıb ardıcıl artmalıdır (1,2,3...), əks halda toxunma
                    let expected = 1;
                    const validStarts = [];
                    for (const m of matches) {
                        if (parseInt(m[1], 10) === expected) {
                            // m.index boşluq/":" simvolunu da əhatə edə bilər, ona görə real başlanğıcı tapırıq
                            const numStart = m.index + m[0].indexOf(m[1]);
                            validStarts.push(numStart);
                            expected++;
                        }
                    }
                    if (validStarts.length < 2) return text;

                    // Mətni hissələrə bölürük: giriş hissəsi + hər bir nömrəli element
                    let result = text.slice(0, validStarts[0]).trimEnd();
                    for (let i = 0; i < validStarts.length; i++) {
                        const start = validStarts[i];
                        const end = i + 1 < validStarts.length ? validStarts[i + 1] : text.length;
                        const item = text.slice(start, end).trim();
                        result += `<br>${item}`;
                    }
                    return result;
                }
                function renderQuestion(index) {
                    const q = questions[index];
                    const qImgWrap = document.getElementById("question-image-wrap");
                    const qImg = document.getElementById("question-image");
                    if (!q) return;

                    // 1. Sual mətnini innerHTML-ə çevirdik
                    if (questionEl) questionEl.innerHTML = formatQuestionText(q.question);
                    
                    if (qImgWrap && qImg) {
                        const src = imageUrl(q.question_image);
                        if (src) { qImg.src = src; qImgWrap.style.display = "flex"; }
                        else { qImg.removeAttribute("src"); qImgWrap.style.display = "none"; }
                    }
                    if (counterEl) counterEl.textContent = `${index + 1} / ${questions.length}`;

                    if (progressEl) {
                        const progressPercent = ((index) / questions.length) * 100;
                        progressEl.style.width = `${progressPercent}%`;
                    }

                    if (optionsContainer) {
                        const currentOptions = {
                            "A": q.options__A,
                            "B": q.options__B,
                            "C": q.options__C,
                            "D": q.options__D,
                            "E": q.options__E
                        };

                        // 2. Variantların içindəki mətni də innerHTML ilə dinamik yaratdıq
                        optionsContainer.innerHTML = Object.entries(currentOptions)
                            .filter(([key, text]) => (text !== null && text !== undefined && text !== "") || optionImage(q, key))
                            .map(([key, text]) => {
                                const img = optionImage(q, key);
                                if (!img) {
                                    return `<button class="option-btn" data-key="${key}">${key}) <span>${text}</span></button>`;
                                }
                                const label = (text !== null && text !== undefined && text !== "") ? `<span>${text}</span>` : "";
                                return `<button class="option-btn has-img" data-key="${key}">${key}) <span class="option-body">${label}<img class="option-img" src="${escAttr(img)}" alt="Variant ${key}" loading="lazy"></span></button>`;
                            }).join("");

                        // növbəti sualın şəkillərini əvvəlcədən yüklə (gözləmə hiss olunmasın)
                        const nextQ = questions[index + 1];
                        if (nextQ) {
                            [imageUrl(nextQ.question_image), ...OPTION_KEYS.map(k => optionImage(nextQ, k))]
                                .filter(Boolean).forEach(u => { new Image().src = u; });
                        }
                    }

                    const optionBtns = document.querySelectorAll(".option-btn");

                    if (userAnswers[index]) {
                        const savedAnswer = userAnswers[index];
                        const correctAnswer = q.correct_answer;

                        optionsContainer.classList.add("disabled");

                        optionBtns.forEach(btn => {
                            const key = btn.dataset.key;
                            if (key === savedAnswer) {
                                btn.classList.add(key === correctAnswer ? "correct" : "wrong");
                            }
                            if (key === correctAnswer) {
                                btn.classList.add("correct");
                            }
                        });
                        if (nextBtn) nextBtn.disabled = false;
                    } else {
                        optionsContainer.classList.remove("disabled");
                        if (nextBtn) nextBtn.disabled = true;

                        optionBtns.forEach(btn => {
                            btn.onclick = () => handleOptionClick(btn, q, index);
                        });
                    }

                    if (prevBtn) prevBtn.disabled = (index === 0);
                    if (nextBtn) {
                        nextBtn.textContent = (index === questions.length - 1) ? "Nəticə" : "Növbəti";
                    }
                }
                function openChatling() {
                    if (window.chatling && typeof window.chatling.open === 'function') {
                        window.chatling.open();
                    } else {
                        // Əgər API hələ hazır deyilsə, gizli orijinal düyməni klikləyirik
                        const originalBtn = document.getElementById('chatling-embed-trigger');
                        if (originalBtn) {
                            // Chatling butonu daxilindəki əsl kliklənə bilən elementi tapırıq
                            const realClickable = originalBtn.querySelector('button') || originalBtn;
                            realClickable.click();
                        }
                    }
                }
                // Qısa səs effektləri (SFX) üçün obyektlər
                const soundsBase = new URL('../sounds/', window.location.href).href;
                // Qısa səs effektləri (SFX) üçün obyektlər
                const sfxCorrect = new Audio(`${soundsBase}correct.mp3`);
                const sfxWrong = new Audio(`${soundsBase}wrong.mp3`);
                sfxCorrect.preload = 'auto';
                sfxWrong.preload = 'auto';

                let isSfxEnabled = localStorage.getItem('quizSfxEnabled') !== 'false';
                async function handleOptionClick(btn, questionData, index) {
                    const selected = btn.dataset.key;
                    userAnswers[index] = selected;
                    answersLog.push({ id: questionData.id, selected });
                    const questionId = questionData.id;
                    const correctAnswer = questionData.correct_answer;

                    // YENİLİK: Butonları tək-tək bağlamırıq, bütöv qutunu dondururuq
                    optionsContainer.classList.add("disabled");

                    if (selected === correctAnswer) {
                        // 🔊 Doğru cavab səsini anında başladırıq
                        if (isSfxEnabled) {
                            sfxCorrect.currentTime = 0;
                            sfxCorrect.play().catch(err => console.log("Səs başladılarkən xəta baş verdi:", err));
                        }

                        btn.classList.add("correct");
                        if (nextBtn) nextBtn.disabled = false;
                        score++;
                        removeWrongQuestion(currentSubjectId, questionId);
                    } else {
                        // 🔊 Yanlış cavab səsini anında başladırıq
                        if (isSfxEnabled) {
                            sfxWrong.currentTime = 0;
                            sfxWrong.play().catch(err => console.log("Səs başladılarkən xəta baş verdi:", err));
                        }

                        btn.classList.add("wrong");
                        if (nextBtn) nextBtn.disabled = false;
                        addWrongQuestion(currentSubjectId, questionId);

                        setTimeout(() => {
                            const correctBtn = optionsContainer.querySelector(`[data-key="${correctAnswer}"]`);
                            if (correctBtn) correctBtn.classList.add("correct");
                        }, 500);
                    }

                    // Daxili checkAnswer funksiyan (toxunulmadı, olduğu kimi qalır)
                    function checkAnswer(selectedOptionButton, selectedAnswerKey) {
                        const correctAnswerKey = currentQuestion.correct_answer;
                        const questionId = currentQuestion.id;
                        const allOptions = document.querySelectorAll(".option-btn");

                        allOptions.forEach(btn => btn.disabled = true);

                        if (selectedAnswerKey === correctAnswerKey) {
                            selectedOptionButton.style.backgroundColor = "#4CAF50"; 
                            selectedOptionButton.style.color = "white";
                            removeWrongQuestion(currentSubjectId, questionId);
                        } else {
                            selectedOptionButton.style.backgroundColor = "#F44336"; 
                            selectedOptionButton.style.color = "white";

                            allOptions.forEach(btn => {
                                if (btn.getAttribute("data-key") === correctAnswerKey) {
                                    btn.style.backgroundColor = "#4CAF50";
                                    btn.style.color = "white";
                                }
                            });

                            addWrongQuestion(currentSubjectId, questionId);
                        }
                    }

                    const container = document.getElementById("options-container");
                    if (container) container.classList.add("disabled");
                    if (nextBtn) nextBtn.disabled = false;
                }

                function navigate(direction) {
                    const newIndex = currentIndex + direction;

                    if (newIndex >= 0 && newIndex < questions.length) {
                        currentIndex = newIndex;
                        renderQuestion(currentIndex);
                    } else if (newIndex >= questions.length) {
                        showResult();
                    }
                }
                
                async function showResult() {
                    clearInterval(timerInterval);
                    
                    if (isQuizFinished) return;
                    isQuizFinished = true;

                    // ==========================================
                    // 1. ADDIMS: UI-I DƏRHAL DƏYİŞDİRİK (DONMANI QABAQLAMAQ ÜÇÜN)
                    // ==========================================
                    const topPart = document.querySelector(".top-part");
                    const sualWord = document.querySelector(".sual-word");
                    const quizButtons = document.querySelector(".quiz-buttons-bg");
                    const sualTextBg = document.querySelector(".sual-text-bg");
                    const exitBg = document.querySelector(".exit-bg a");

                    if (topPart) topPart.style.display = "none";
                    if (sualWord) sualWord.style.display = "none";
                    if (quizButtons) quizButtons.style.display = "none";
                    if (sualTextBg) sualTextBg.style.display = "none";
                    if (exitBg) exitBg.style.display = "none";

                    const headerTitle = document.querySelector(".fenn-id h1");
                    let subjectTitle = "";
                    if (headerTitle) {
                        subjectTitle = headerTitle.textContent;
                        headerTitle.style.display = "none";
                    }
                    const isDarkTheme = document.body.classList.contains("dark-theme") || document.body.classList.contains("dark-mode");
                    const dynamicBorderSrc = isDarkTheme ? "../images/al-border-w.webp" : "../images/al-border-b.webp";
                    const dynamicCenterSrc = isDarkTheme ? "../images/al-center-w.webp" : "../images/al-center-b.webp";

                    // Seçimlər qutusunun içinə dərhal yumşaq animasiyalı yüklənmə ekranı qoyuruq
                    optionsContainer.innerHTML = `
                        <div class="loader-container sfx-fade-in" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 0;">
                            
                            <div class="logo-wrapper" style="width: 75px; height: 75px; margin-bottom: 20px;">
                                <img src="${dynamicBorderSrc}" class="al-border" style="animation: spinLogo 2s linear infinite;" alt="AtlasLab Border">
                                <img src="${dynamicCenterSrc}" class="al-center" alt="AtlasLab Center">
                            </div>
                            
                            <p class="loader-text" style="text-align: center; margin: 0;">Nəticələriniz yoxlanılır və Elo reytinqiniz hesablanır...</p>
                        </div>
                    `;
                    optionsContainer.classList.remove("disabled");
                    
                    // ==========================================
                    // 2. ADDIM: ARXA FONDA ASİNXRON SORĞUNUN GÖNDƏRİLMƏSİ
                    // ==========================================
                    let eloData = { diff: 0, newElo: 1000 };

                    if (userId) {
                        const { data, error } = await supabaseClient.functions.invoke('submit-quiz', {
                            body: { subject_id: subjectId, answers: answersLog, seconds: secondsElapsed }
                        });
                        if (!error && data) {
                            eloData = { diff: data.diff, newElo: data.newElo };
                        } else {
                            const errBody = await error?.context?.json?.().catch(() => null);
                            if (errBody?.error === 'daily_limit') {
                                // limit mesajını göstər / premium.html-ə yönləndir
                            }
                            console.error("submit-quiz xətası:", errBody || error);
                        }
                    }
                    // ==========================================
                    // 3. ADDIM: REYTİNQ HESABLANDIQDAN SONRA SƏS VƏ NƏTİCƏ
                    // ==========================================
                    const finalTime = formatTime(secondsElapsed);
                    let eloStatusClass = "elo-neutral";
                    let eloSign = eloData.diff > 0 ? "+" : "";

                    if (eloData.diff > 0) {
                        eloStatusClass = "elo-up";
                    } else if (eloData.diff < 0) {
                        eloStatusClass = "elo-down";
                    }

                    const percentage = Math.round((score / questions.length) * 100);
                    const wrongAnswers = questions.length - score;
                    const eloHTML = `${eloData.newElo} <span class="${eloStatusClass}" style="font-size: 0.9em; margin-left: 5px;">${eloSign}${eloData.diff}</span>`;

                    // Loader-i silib əvəzinə yekun nəticəni yumşaq fade-in animasiyası ilə daxil edirik
                    optionsContainer.innerHTML = `
                        <div class="result-container sfx-fade-in">
                            <div class="circle-progress-container">
                                <div class="circle-progress" style="--degrees: ${percentage * 3.6}deg;">
                                    <span class="progress-value">${percentage}%</span>
                                </div>
                            </div>

                            <h1 class="result-title">Yekun nəticə: ${score}/${questions.length}</h1>
                            <p class="result-subject">${subjectTitle}</p>

                            <div class="stats-card">
                                <div class="stat-row">
                                    <span class="stat-label"><span class="dot-blue">●</span> Düzgün cavablar</span>
                                    <span class="stat-count">${score}</span>
                                </div>
                                <div class="stat-row">
                                    <span class="stat-label"><span class="dot-red">●</span> Səhv cavablar</span>
                                    <span class="stat-count">${wrongAnswers}</span>
                                </div>
                                
                                <div class="stat-row">
                                    <span class="stat-label"><span class="dot-grey">●</span> Sərf olunan vaxt</span>
                                    <span class="stat-count">${finalTime}</span>
                                </div>

                                <div class="stat-row last-row">
                                    <span class="stat-label"><span class="dot-green">●</span> Keçmə faizi</span>
                                    <span class="stat-count green-text">${percentage}%</span>
                                </div>
                                <div class="stat-row">
                                    <span class="stat-label"><span class="dot-yellow">●</span> Reytinq (Elo)</span>
                                    <span class="stat-count" style="color: inherit; font-weight: bold;">${eloHTML}</span>
                                </div>
                            </div>

                            <div class="result-actions">
                                <a href="fennler-menu.html" class="link-blue">Əsas səhifə</a>
                                <button class="btn-blue" onclick="window.location.reload()">Yenidən sına</button>
                            </div>
                        </div>
                    `;
                }
                // ============================================================================
                // --- KƏSİNTİSİZ VƏ RƏVAN FOKUS SƏSLƏRİ (FADE-IN / FADE-OUT WEB AUDIO API) ---
                // ============================================================================
                const soundToggleBtn = document.getElementById('sound-toggle-btn');
                const customNoiseMenu = document.getElementById('custom-noise-menu');

                // Səs yollarını brauzerin cari domain ünvanına bağlayırıq (404 xətası almaması üçün)
                const noiseSources = {
                    white: `${soundsBase}white-noise.mp3`,
                    brown: `${soundsBase}brown-noise.mp3`,
                    rain: `${soundsBase}rain.mp3`
                };

                let audioCtx = null;
                let audioBuffer = null;
                let audioSourceNode = null;
                let gainNode = null;        // Səsin rəvan azalıb-çoxalmasını idarə edən modul
                let isAudioPlaying = false; // Səsin durumunu dəqiq izləmək üçün flag

                // Səsi rəvan şəkildə azaldaraq dayandıran funksiya (Fade-out)
                function stopCurrentNoise() {
                    if (audioSourceNode && gainNode && audioCtx) {
                        try {
                            const currentTime = audioCtx.currentTime;
                            
                            // 0.8 saniyə ərzində səsi cari səviyyədən 0-a qədər rəvan azaldırıq
                            gainNode.gain.setValueAtTime(gainNode.gain.value, currentTime);
                            gainNode.gain.linearRampToValueAtTime(0, currentTime + 0.8);
                            
                            // Səs tam batdıqdan sonra (0.8 saniyə sonra) oxutmanı tam dayandırırıq
                            const oldSource = audioSourceNode;
                            const oldGain = gainNode;
                            setTimeout(() => {
                                try {
                                    oldSource.stop();
                                    oldSource.disconnect();
                                    oldGain.disconnect();
                                } catch (e) { /* Artıq dayandırılıb */ }
                            }, 850);

                        } catch (e) {
                            console.error("Səs dayandırılarkən xəta:", e);
                        }
                    }
                    
                    // Node və statusları dərhal sıfırlayırıq ki, istifadəçi yeni səs seçə bilsin
                    audioSourceNode = null;
                    gainNode = null;
                    isAudioPlaying = false;
                }

                // Səsi yükləyən və rəvan şəkildə başladan funksiya (Fade-in)
                async function playNoise(url) {
                    // Əgər arxa fonda səs varsa, öncə onu rəvan dayandırırıq
                    stopCurrentNoise(); 

                    if (!audioCtx) {
                        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                    }

                    if (audioCtx.state === 'suspended') {
                        await audioCtx.resume();
                    }

                    try {
                        const response = await fetch(url);
                        const arrayBuffer = await response.arrayBuffer();
                        audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

                        // 1. Səs mənbəyini yaradırıq
                        audioSourceNode = audioCtx.createBufferSource();
                        audioSourceNode.buffer = audioBuffer;
                        audioSourceNode.loop = true; // Kəsintisiz dövr etsin

                        // 2. Səs səviyyəsi (Gain) tənzimləyicisini yaradırıq
                        gainNode = audioCtx.createGain();
                        
                        // Səsi sıfır (tam səssiz) səviyyəsindən başladırıq
                        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);

                        // 3. Bağlantıları qururuq: Mənbə -> Gain Modulu -> Səs Kartı
                        audioSourceNode.connect(gainNode);
                        gainNode.connect(audioCtx.destination);

                        // Səsi başladırıq
                        audioSourceNode.start(0);
                        isAudioPlaying = true;

                        // 🚀 FADE-IN EFFECT: 1 saniyə ərzində səsi 0-dan 1-ə (normal səviyyəyə) qaldırırıq
                        gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 1.0);

                    } catch (err) {
                        console.error("Web Audio xətası:", err);
                        isAudioPlaying = false;
                    }
                }

                // --- KLİK HADİSƏLƏRİ VƏ İNTERFEYS İDARƏETMƏSİ ---
                if (soundToggleBtn && customNoiseMenu) {
                    soundToggleBtn.onclick = function(e) {
                        e.stopPropagation(); 
                        const btnImg = soundToggleBtn.querySelector('img');

                        // 1. Əgər səs aktivdirsə, onu dərhal rəvan SÖNDÜRÜRÜK
                        if (isAudioPlaying) {
                            stopCurrentNoise();
                            
                            if (btnImg) btnImg.src = "../images/audio-off.png";
                            soundToggleBtn.classList.remove('sound-active');
                        } 

                        // 2. Səsin olub-olmamasından asılı olmayaraq, hər iki halda menyunu AÇIRIQ/BAĞLAYIRIQ
                        if (customNoiseMenu.style.display === "none" || customNoiseMenu.style.display === "") {
                            customNoiseMenu.style.display = "block";
                        } else {
                            customNoiseMenu.style.display = "none";
                        }
                    };

                    // Menyu daxilindəki fərqli səslərə kliklədikdə
                    const sfxToggleOption = document.getElementById('sfx-toggle-option');
                    function updateSfxToggleLabel() {
                        if (sfxToggleOption) {
                            sfxToggleOption.textContent = isSfxEnabled ? 'Səsləri deaktiv et' : 'Səsləri aktiv et';
                        }
                    }
                    updateSfxToggleLabel();

                    const options = customNoiseMenu.querySelectorAll('.noise-option');
                    options.forEach(option => {
                        option.onclick = async function(e) {
                            e.stopPropagation();
                            const selectedValue = this.getAttribute('data-value');
                            const btnImg = soundToggleBtn.querySelector('img');

                            if (selectedValue === "toggle-sfx") {
                                isSfxEnabled = !isSfxEnabled;
                                localStorage.setItem('quizSfxEnabled', isSfxEnabled ? 'true' : 'false');
                                updateSfxToggleLabel();
                                customNoiseMenu.style.display = "none";
                                return;
                            }
                            
                            if (selectedValue !== "none" && noiseSources[selectedValue]) {
                                // Seçilən kəsintisiz səs paketini rəvan başladırıq
                                await playNoise(noiseSources[selectedValue]);
                                
                                if (btnImg) btnImg.src = "../images/audio-on.png";
                                soundToggleBtn.classList.add('sound-active');
                            } else {
                                // Siyahıdan "Söndür" seçilərsə
                                stopCurrentNoise();
                                if (btnImg) btnImg.src = "../images/audio-off.png";
                                soundToggleBtn.classList.remove('sound-active');
                            }

                            customNoiseMenu.style.display = "none"; // Seçimdən sonra menyunu gizlət
                        };
                    });

                    // Səhifədə boş bir yerə kliklədikdə açıq olan menyunu bağla
                    document.addEventListener('click', function() {
                        customNoiseMenu.style.display = "none";
                    });
                }
                // ==========================================
                // SUALI REPORT ETMƏK (ŞİKAYƏT) FUNKSİYASI
                // ==========================================
                window.openReportFrame = function () {
                    const currentQuestionText = document.getElementById("question-text").innerText;

                    const reportHTML = `
                        <h2>Sualı Şikayət Et</h2>
                        <div>
                            <span class="report-label">Problemli sual:</span>
                            <div class="reported-question-box">${currentQuestionText}</div>
                        </div>
                        <div>
                            <span class="report-label">Problemin təsviri:</span>
                            <textarea id="reportReasonText" class="report-textarea" placeholder="Sualda hansı səhvi və ya problemi gördüyünüzü ətraflı yazın..."></textarea>
                        </div>
                        <div class="action-buttons">
                            <button class="btn-cancel" onclick="closeActionModal()">Ləğv et</button>
                            <button class="btn-continue" onclick="submitReport()">Göndər</button>
                        </div>
                    `;
                    openActionModal(reportHTML);
                };

                window.submitReport = async function () {
                    const reason = document.getElementById("reportReasonText").value.trim();
                    if (!reason) {
                        showMessage("Zəhmət olmasa problemin nə olduğunu qeyd edin!");
                        return;
                    }

                    try {
                        // 1. Giriş etmiş istifadəçinin emailini alırıq
                        const { data: { user } } = await supabaseClient.auth.getUser();
                        const userEmail = user ? user.email : "Anonim";

                        // 2. Hazırda ekranda görünən sualın mətni
                        const currentQuestionText = document.getElementById("question-text").innerText;

                        // 3. Fənnin adını DOM-dan oxuyuruq
                        const titleEl = document.querySelector(".fenn-id h1");
                        const fennAdi = titleEl ? titleEl.innerText.trim() : "Bilinməyən Fənn";

                        // 4. Supabase-ə məlumatı göndəririk
                        const { error: reportError } = await supabaseClient
                            .from('reported_questions')
                            .insert([
                                {
                                    email: userEmail,
                                    sual: currentQuestionText,
                                    comment: reason,
                                    fenn_adi: fennAdi // Yeni sütuna fənnin adını yazırıq
                                }
                            ]);

                        if (reportError) throw reportError;

                        closeActionModal();
                        showMessage("Şikayətiniz uğurla göndərildi. Təşəkkür edirik!");

                    } catch (err) {
                        console.error("Şikayət göndərilərkən xəta baş verdi:", err);
                        showMessage("Xəta baş verdi! Şikayət göndərilə bilmədi.");
                    }
                };
                // Quiz-i başlat
                renderQuestion(currentIndex);
                startTimer();
                // Quiz-i başlat
                renderQuestion(currentIndex);
                startTimer();

            } catch (err) {
                console.error("Supabase fetch error:", err.message);
            }
        }

        // Funksiyanı çağırırıq
        loadQuestions();
    });
    // Dopamin əyrisi: Asan, Asan, Orta, Orta, Orta, Çətin, Çətin, Orta, Orta, Asan
    const DOPAMINE_CURVE = [0.10, 0.20, 0.40, 0.50, 0.60, 0.80, 0.90, 0.55, 0.45, 0.15];

    function pickAdaptiveQuestions(all, count = 10) {
        const n = all.length;
        if (n <= count) return shuffleArray(all);

        // əvvəl qarışdırırıq ki, eyni balı olan suallar təsadüfi sıralansın
        const sorted = shuffleArray(all)
            .map(q => ({ q, d: Number(q.difficulty_score ?? 0.5) }))
            .sort((a, b) => a.d - b.d)
            .map(x => x.q);

        const used = new Set();
        const result = [];
        const win = Math.max(1, Math.floor(n * 0.08));

        for (let i = 0; i < count; i++) {
            const center = Math.round((DOPAMINE_CURVE[i] ?? 0.5) * (n - 1));
            const pool = [];
            for (let r = win; pool.length === 0; r += win) {
                for (let j = Math.max(0, center - r); j <= Math.min(n - 1, center + r); j++) {
                    if (!used.has(j)) pool.push(j);
                }
            }
            const pick = pool[Math.floor(Math.random() * pool.length)];
            used.add(pick);
            result.push(sorted[pick]);
        }
        return result;
    }
    function shuffleArray(array) {
        return array
            .map(a => [Math.random(), a])
            .sort((a, b) => a[0] - b[0])
            .map(a => a[1]);
    }
    // ---- Şəkilli suallar üçün köməkçilər ----
    const IMAGE_BUCKET = 'quiz-images';
    const OPTION_KEYS = ["A", "B", "C", "D", "E"];

    function imageUrl(value) {
        if (!value) return null;
        const v = String(value).trim();
        if (!v) return null;
        if (/^https?:\/\//i.test(v)) return v; // tam link yazılıbsa
        return supabaseClient.storage.from(IMAGE_BUCKET).getPublicUrl(v).data.publicUrl;
    }
    function optionImage(q, key) { return imageUrl(q["option_image_" + key.toLowerCase()]); }
    function questionHasImages(q) { return !!imageUrl(q.question_image) || OPTION_KEYS.some(k => optionImage(q, k)); }
    function escAttr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
}
// ---------------------- PROFILE PAGE ----------------------
if (window.location.pathname.includes("profile.html")) {
    const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
    const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
    const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
    document.addEventListener("DOMContentLoaded", async () => {
        // 1. İstifadəçi məlumatlarını Supabase-dən çəkirik
        const { data: { user }, error } = await supabaseClient.auth.getUser();

        if (error || !user) {
            // Əgər istifadəçi giriş etməyibsə, login səhifəsinə atırıq
            window.location.href = "login.html";
            return;
        }
        // ==========================================
        // İSTİFADƏÇİ ŞƏRTLƏRİNİN YOXLANIŞI
        // ==========================================
        if (!user.user_metadata?.terms_accepted) {
            const isTermsAccepted = await showMessage(
                "Sistemdən istifadəyə davam etmək üçün İstifadəçi Şərtlərini qəbul etməlisiniz.",
                "confirm"
            );

            if (isTermsAccepted) {
                // İstifadəçi təsdiqlədikdə metadata yenilənir
                const { error: updateTermsError } = await supabaseClient.auth.updateUser({
                    data: { terms_accepted: true }
                });

                if (updateTermsError) {
                    await showMessage("Xəta baş verdi: " + updateTermsError.message);
                } else {
                    await showMessage("Şərtlər uğurla qəbul edildi!");
                }
            } else {
                // İmtina etdikdə sistemdən çıxış olunur və giriş səhifəsinə yönləndirilir
                await supabaseClient.auth.signOut();
                window.location.href = "login.html";
                return;
            }
        }
        // 2. HTML-dəki inputları tapırıq və dəyərləri içinə yazırıq
        const usernameInput = document.getElementById('username');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const createdAtText = document.getElementById('createdat');

        if (usernameInput) {
            const { data: me } = await supabaseClient.from('user_stats')
                .select('display_name').eq('user_id', user.id).maybeSingle();
            usernameInput.value = me?.display_name || user.user_metadata?.full_name || "";
        }
        if (emailInput) emailInput.value = user.email || "";
        if (passwordInput) passwordInput.value = "********"; // Şifrə gizli qalmalıdır
        if (createdAtText && user.created_at) {
            const createdDate = new Date(user.created_at);
            const options = { day: 'numeric', month: 'long', year: 'numeric' };
            createdAtText.textContent = createdDate.toLocaleDateString('az-AZ', options);
        }
        // ---------- PROFİL ŞƏKLİ ----------
        const avatarPreview = document.getElementById('avatarPreview');
        const avatarFile = document.getElementById('avatarFile');
        const avatarPickBtn = document.getElementById('avatarPickBtn');
        const avatarActions = document.getElementById('avatarActions');

        const cachedAv = localStorage.getItem('avatar_' + user.id);
        if (cachedAv && avatarPreview) avatarPreview.src = cachedAv;
        supabaseClient.from('profile_avatars').select('avatar_url').eq('user_id', user.id).maybeSingle()
            .then(({ data }) => { if (data?.avatar_url && avatarPreview) avatarPreview.src = data.avatar_url; });

        // Yalnız email/şifrə istifadəçilərinə yükləmə düyməsi (hamıya açmaq üçün şərti sil)
        if (avatarActions) avatarActions.style.display = 'flex';

        function compressImage(file, size = 256, quality = 0.85) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                const objUrl = URL.createObjectURL(file);
                img.onload = () => {
                    URL.revokeObjectURL(objUrl);
                    const s = Math.min(img.width, img.height);          // mərkəzdən kvadrat kəsim
                    const canvas = document.createElement('canvas');
                    canvas.width = canvas.height = size;
                    canvas.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
                    canvas.toBlob(b => b ? resolve(b) : reject(new Error('Sıxışdırma alınmadı.')), 'image/webp', quality);
                };
                img.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error('Şəkil oxuna bilmədi.')); };
                img.src = objUrl;
            });
        }

        if (avatarPickBtn && avatarFile) {
            avatarPickBtn.addEventListener('click', () => avatarFile.click());
            avatarFile.addEventListener('change', async () => {
                const file = avatarFile.files[0];
                avatarFile.value = '';
                if (!file) return;
                if (!file.type.startsWith('image/')) { await showMessage('Yalnız şəkil faylı seçin.'); return; }
                if (file.size > 10 * 1024 * 1024) { await showMessage('Şəkil 10 MB-dan böyük ola bilməz.'); return; }

                const oldText = avatarPickBtn.textContent;
                avatarPickBtn.disabled = true;
                avatarPickBtn.textContent = 'Yüklənir...';
                try {
                    const blob = await compressImage(file);             // ~10-30 KB olur
                    const fd = new FormData();
                    fd.append('file', blob, 'avatar');
                    const { data, error } = await supabaseClient.functions.invoke('upload-avatar', { body: fd });
                    if (error) {
                        let msg = error.message;
                        try { msg = (await error.context.json()).error || msg; } catch (_) { }
                        throw new Error(msg);
                    }
                    avatarPreview.src = data.url;
                    localStorage.setItem('avatar_' + user.id, data.url);
                    if (window.setTopAvatar) window.setTopAvatar(data.url);
                    await showMessage('Profil şəkli yeniləndi!');
                } catch (e) {
                    await showMessage(e.message || 'Xəta baş verdi.');
                } finally {
                    avatarPickBtn.disabled = false;
                    avatarPickBtn.textContent = oldText;
                }
            });
        }
        // ==========================================
        // 3. ABUNƏLİK YOXLANIŞI VƏ EKRANA YAZDIRILMASI
        // ==========================================
        const abunelikBg = document.querySelector('.abunelik-bg');
        const premiumBg = document.querySelector('.premium-abunelik-bg');
        const premiumText = document.querySelector('#premium-text p');
        const bitmeTarixi = document.getElementById('bitme-tarixi');

        const { data: abuneData, error: abuneError } = await supabaseClient
            .from('abunelikler')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(); // Həmin istifadəçinin sətirini tapırıq

        if (abuneData) {
            const indi = new Date();
            const bitis = new Date(abuneData.bitis_tarixi);
            // Əgər vaxtı hələ bitməyibsə
            if (indi < bitis) {

                if (abunelikBg) abunelikBg.style.display = 'none';
                if (premiumBg) premiumBg.style.display = 'flex'; // və ya sizin css necə tələb edirsə

                // Planın adını və bitiş tarixini yaz
                if (premiumText) premiumText.textContent = abuneData.plan_adi;

                // Tarixi qəşəng və anlaşılan formata salırıq (məs: 20 Mart 2026)
                const options = { day: 'numeric', month: 'long', year: 'numeric' };
                if (bitmeTarixi) bitmeTarixi.textContent = bitis.toLocaleDateString('az-AZ', options);
            } else {
                abunelikBg.style.display = "flex"
            }
        } else {
            if (abunelikBg) abunelikBg.style.display = 'flex';
            if (premiumBg) premiumBg.style.display = 'none';
        }
        // ==========================================
        // DƏYİŞDİRMƏ MODALI (E-poçt və Şifrə üçün)
        // ==========================================
        // 1. Modalı açan funksiya
        window.openChangeFrame = function (type) {
            if (type === 'password') {
                // Şifrə üçün əvvəlcə e-poçtu təsdiqləməyə yönləndiririk
                openPasswordResetStep1();
            } else {
                // E-poçt dəyişmə köhnə qaydada qalır (link ilə)
                const modalHTML = `
                    <h2>E-poçtu yenilə</h2>
                    <p style="font-size: 14px; opacity: 0.8; margin-bottom: 15px;">Yeni e-poçt ünvanınızı daxil edin. Təsdiq linki göndəriləcək.</p>
                    <div class="input-group">
                        <label>Yeni e-poçt</label>
                        <input type="email" id="newActionValue" placeholder="yeni@mail.com">
                    </div>
                    <div class="action-buttons">
                        <button class="btn-cancel" onclick="closeActionModal()">Ləğv et</button>
                        <button class="btn-continue" id="modalSubmitBtn" onclick="submitChange('email')">Təsdiqlə</button>
                    </div>
                `;
                openActionModal(modalHTML);
            }
        };

        // 2. Şifrə dəyişmənin 1-ci mərhələsi: OTP göndərmək
        async function openPasswordResetStep1() {
            const { data: { user } } = await supabaseClient.auth.getUser();
            const email = user.email;

            const modalHTML = `
                <h2>Şifrəni yenilə</h2>
                <p style="font-size: 14px; opacity: 0.8; margin-bottom: 15px;">
                    Şifrəni dəyişmək üçün <b>${email}</b> ünvanına təsdiq kodu göndərilməlidir.
                </p>
                <div class="action-buttons">
                    <button class="btn-cancel" onclick="closeActionModal()">Ləğv et</button>
                    <button class="btn-continue" id="sendOtpBtn" onclick="sendProfileOtp('${email}')">Kod Göndər</button>
                </div>
            `;
            openActionModal(modalHTML);
        }

        // 3. OTP göndər və 2-ci mərhələyə keç
        window.sendProfileOtp = async function (email) {
            const btn = document.getElementById("sendOtpBtn");
            btn.textContent = "Göndərilir...";
            btn.disabled = true;

            const { error } = await supabaseClient.auth.resetPasswordForEmail(email);

            if (error) {
                await showMessage("Xəta: " + error.message);
                btn.disabled = false;
                btn.textContent = "Kod Göndər";
            } else {
                showProfileOtpEntry(email);
            }
        };

        // 4. OTP və Yeni Şifrə daxil etmə modalı
        function showProfileOtpEntry(email) {
            const modalContent = document.getElementById("actionModalContent");
            modalContent.innerHTML = `
                <h2>Təsdiqləmə</h2>
                <p style="font-size: 14px; opacity: 0.8; margin-bottom: 15px;">E-poçtunuza gələn kodu və yeni şifrəni daxil edin.</p>
                <div class="input-group">
                    <label>OTP Kod</label>
                    <input type="text" id="otpCodeInput" placeholder="12345678" maxlength="8">
                </div>
                <div class="input-group">
                    <label>Yeni Şifrə</label>
                    <input type="password" id="newProfilePassword" placeholder="Ən azı 8 simvol">
                </div>
                <div class="action-buttons">
                    <button class="btn-cancel" onclick="closeActionModal()">Ləğv et</button>
                    <button class="btn-continue" id="finalSubmitBtn" onclick="verifyAndFinish('${email}')">Yenilə</button>
                </div>
            `;
        }

        // 5. Kodu yoxla və bitir
        window.verifyAndFinish = async function (email) {
            const token = document.getElementById("otpCodeInput").value.trim();
            const password = document.getElementById("newProfilePassword").value.trim();
            const btn = document.getElementById("finalSubmitBtn");

            if (token.length < 8 || password.length < 6) {
                await showMessage("Kod və şifrə tam doldurulmalıdır!");
                return;
            }

            btn.textContent = "Gözləyin...";
            btn.disabled = true;

            // Kodu yoxlayırıq
            const { error: verifyError } = await supabaseClient.auth.verifyOtp({
                email,
                token,
                type: 'recovery'
            });

            if (verifyError) {
                await showMessage("Kod yanlışdır!");
                btn.disabled = false;
                btn.textContent = "Yenilə";
            } else {
                // Şifrəni yeniləyirik
                const { error: updateError } = await supabaseClient.auth.updateUser({ password });

                closeActionModal();
                if (updateError) {
                    await showMessage("Xəta: " + updateError.message);
                } else {
                    await showMessage("Şifrəniz uğurla yeniləndi!");
                }
            }
        };
        // ==========================================
        // DƏYİŞİKLİKLƏRİ SAXLA (Yalnız Ad üçün)
        // ==========================================
        const saveBtn = document.querySelector('.btn-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                const newName = usernameInput.value.trim();

                if (!newName) {
                    await showMessage("İstifadəçi adı boş ola bilməz!");
                    return;
                }

                const originalText = saveBtn.textContent;
                saveBtn.textContent = "Saxlanılır...";
                saveBtn.disabled = true;

                const { error } = await supabaseClient.rpc('change_display_name', { p_name: newName });

                saveBtn.textContent = originalText;
                saveBtn.disabled = false;

                if (error) {
                    const m = error.message || '';
                    if (m.includes('name_taken') || error.code === '23505') await showMessage("Bu istifadəçi adı artıq istifadədədir!");
                    else if (m.includes('invalid_name')) await showMessage("Ad 3–20 simvol olmalıdır; yalnız hərf, rəqəm, boşluq, _ və - istifadə edin.");
                    else await showMessage("Xəta: " + m);
                } else {
                    await showMessage("Profil məlumatlarınız uğurla yadda saxlanıldı!", "showMessage", "Tamam");
                }
            });
        }

        // ==========================================
        // HESABDAN ÇIX (Logout)
        // ==========================================
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                // Sizin yaratdığınız "confirm" tipli showMessage ilə soruşuruq
                const isConfirmed = await showMessage("Hesabdan çıxmaq istədiyinizə əminsiniz?", "confirm");

                if (isConfirmed) {
                    await supabaseClient.auth.signOut();
                    window.location.href = "login.html";
                }
            });
        }

        // ==========================================
        // HESABI SİL (Supabase Cədvəlinə Yazmaq - Spam qorumalı)
        // ==========================================
        const deleteBtn = document.querySelector('.btn-delete');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', async () => {
                const isConfirmed = await showMessage(
                    "Hesabınızı silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarılmaya bilər.",
                    "confirm"
                );

                if (!isConfirmed) return;

                const originalText = deleteBtn.textContent;
                deleteBtn.textContent = "Göndərilir...";
                deleteBtn.disabled = true;

                const { data: result, error: rpcError } = await supabaseClient.rpc('request_account_deletion');

                if (rpcError) {
                    await showMessage("Sorğu göndərilərkən xəta baş verdi: " + rpcError.message);
                    deleteBtn.textContent = originalText;
                    deleteBtn.disabled = false;
                    return;
                }

                if (result === 'already') {
                    await showMessage("Sizin hesab silmə istəyiniz artıq qeydə alınıb və hazırda icra olunur.", "showMessage", "Tamam");
                    deleteBtn.textContent = originalText;
                    deleteBtn.disabled = false;
                    return;
                }

                await showMessage("Hesab silmə tələbiniz qeydə alındı. 1 həftə içərisində hesabınız tamamilə silinəcək.", "showMessage", "Tamam");

                await supabaseClient.auth.signOut();
                window.location.href = "login.html";
            });
        }
    });
}
// ---------------------- PREMIUM PAGE ----------------------
if (window.location.pathname.includes("premium.html")) {
    const supabaseUrl = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
    const supabaseKey = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
    const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

    // --- 1. SƏHİFƏ AÇILANDA ABUNƏLİYİ YOXLA VƏ DÜYMƏLƏRİ KİLİDLƏ ---
    // DOMContentLoaded əvəzinə xüsusi asinxron funksiya yaradıb dərhal çağırırıq
    async function checkActivePlan() {
        const { data: { user } } = await supabaseClient.auth.getUser();

        if (user) {
            const { data: abuneData } = await supabaseClient
                .from('abunelikler')
                .select('*')
                .eq('user_id', user.id)
                .maybeSingle();

            if (abuneData) {
                const indi = new Date();
                const bitis = new Date(abuneData.bitis_tarixi);

                if (indi < bitis) {
                    // Bütün premium düymələrini tapırıq
                    const freePlanBtn = document.querySelector('.plan-free .btn-plan-current');
                    if (freePlanBtn) {
                        freePlanBtn.textContent = "Mövcud planınız var";
                        freePlanBtn.style.opacity = "0.5"
                    }
                    const btns = document.querySelectorAll('.btn-plan-active');

                    btns.forEach(btn => {
                        // Əgər bu düymə istifadəçinin aldığı plandırsa:
                        if (btn.getAttribute('onclick').includes(abuneData.plan_adi)) {
                            btn.textContent = "Aktivdir";
                            btn.disabled = true;
                            btn.style.backgroundColor = "#4CAF50"; // Yaşıl rəng
                            btn.style.cursor = "default";
                        }
                        // Digər planlardırsa:
                        else {
                            btn.textContent = "Mövcud planınız var";
                            btn.disabled = true;
                            btn.style.opacity = "0.5";
                            btn.style.cursor = "not-allowed";
                        }
                    });
                }
            }
        }
    }

    // Funksiyanı dərhal işə salırıq
    checkActivePlan();

    // --- YENİLƏNMİŞ: WhatsApp-a Yönləndirmə Funksiyası ---
    window.activatePlan = async function (planAdi, qiymet) {
        // 1. Azərbaycan nömrə formatı (Arada boşluq və ya + işarəsi olmadan 12 rəqəm)
        const phoneNumber = "994776247077"; // <-- Öz real nömrənlə əvəzlə

        let userEmail = "";
        try {
            // 2. Supabase-dən daxil olmuş istifadəçinin məlumatlarını alırıq
            const { data: { user } } = await supabaseClient.auth.getUser();
            if (user && user.email) {
                userEmail = user.email;
            }
        } catch (error) {
            console.error("İstifadəçi məlumatı alınarkən xəta:", error);
        }

        // 3. Mesaj şablonu (Email varsa mesaja daxil edilir)
        let rawMessage = `Salam, mən AtlasLab.az saytından ${planAdi} (${qiymet} AZN) premium planını almaq istəyirəm.`;
        
        if (userEmail) {
            rawMessage += ` Qeydiyyat emailim: ${userEmail}`;
        }

        // 4. URL üçün kodlaşdırma
        const encodedMessage = encodeURIComponent(rawMessage);
        
        // 5. WhatsApp rəsmi Click-to-Chat linki
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
        
        // 6. Linki yeni tabda açırıq
        window.open(whatsappUrl, '_blank');
    };
}

// ================================================
// AtlasLab — Dostluq Sistemi
// ================================================
(function (root) {
    'use strict';

    const SUPABASE_URL = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
    const DEFAULT_AVATAR = '../images/profile.webp';

    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function getClient() {
        if (root.globalSupabaseClient) return root.globalSupabaseClient;
        if (root.supabase) {
            root.globalSupabaseClient = root.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            return root.globalSupabaseClient;
        }
        return null;
    }

    async function getCurrentUserId(client) {
        try {
            const raw = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.user?.id) return parsed.user.id;
            }
        } catch (_) {}
        if (!client) return null;
        try {
            const { data } = await client.auth.getUser();
            return data?.user?.id || null;
        } catch (_) {
            return null;
        }
    }

    async function fetchFriendships(client, userId) {
        if (!client || !userId) return [];
        const { data, error } = await client
            .from('friendships')
            .select('id, requester_id, addressee_id, status, created_at')
            .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
        if (error || !data) return [];
        return data;
    }

    function buildRelationMap(rows, currentUserId) {
        const map = new Map();
        (rows || []).forEach((row) => {
            const otherId = row.requester_id === currentUserId ? row.addressee_id : row.requester_id;
            let state = 'none';
            if (row.status === 'accepted') state = 'accepted';
            else if (row.requester_id === currentUserId) state = 'pending_sent';
            else state = 'pending_received';
            map.set(otherId, { id: row.id, state, row });
        });
        return map;
    }

    async function sendRequest(client, requesterId, addresseeId) {
        if (!client || !requesterId || !addresseeId || requesterId === addresseeId) {
            return { error: { message: 'Etibarsız istifadəçi.' } };
        }
        return await client
            .from('friendships')
            .insert({ requester_id: requesterId, addressee_id: addresseeId, status: 'pending' })
            .select()
            .single();
    }

    async function acceptRequest(client, friendshipId) {
        if (!client || !friendshipId) return { error: { message: 'ID tapılmadı.' } };
        return await client
            .from('friendships')
            .update({ status: 'accepted' })
            .eq('id', friendshipId)
            .select()
            .single();
    }

    async function removeFriendship(client, friendshipId) {
        if (!client || !friendshipId) return { error: { message: 'ID tapılmadı.' } };
        return await client
            .from('friendships')
            .delete()
            .eq('id', friendshipId);
    }

    async function fetchUserProfiles(client, userIds) {
        if (!client || !userIds || userIds.length === 0) return new Map();
        const uniqueIds = Array.from(new Set(userIds));
        const [{ data: stats }, { data: avatars }] = await Promise.all([
            client.from('user_stats')
                .select('user_id, display_name, elo_rating, current_streak, total_answered_questions, total_correct_answers, quizzes_completed')
                .in('user_id', uniqueIds),
            client.from('profile_avatars')
                .select('user_id, avatar_url')
                .in('user_id', uniqueIds)
        ]);
        const avatarMap = new Map((avatars || []).map(a => [a.user_id, a.avatar_url]));
        const profileMap = new Map();
        (stats || []).forEach(s => {
            profileMap.set(s.user_id, {
                ...s,
                avatar_url: avatarMap.get(s.user_id) || DEFAULT_AVATAR
            });
        });
        uniqueIds.forEach(uid => {
            if (!profileMap.has(uid)) {
                profileMap.set(uid, {
                    user_id: uid,
                    display_name: 'İstifadəçi #' + uid.slice(0, 5),
                    elo_rating: 1000,
                    current_streak: 0,
                    total_answered_questions: 0,
                    total_correct_answers: 0,
                    quizzes_completed: 0,
                    avatar_url: avatarMap.get(uid) || DEFAULT_AVATAR
                });
            }
        });
        return profileMap;
    }

    function positionBellDropdown(wrap) {
        const btn = wrap.querySelector('#alBellBtn');
        const dropdown = wrap.querySelector('#alBellDropdown');
        if (!btn || !dropdown) return;

        const btnRect = btn.getBoundingClientRect();
        if (btnRect.width === 0) return;

        const btnCenterX = btnRect.left + btnRect.width / 2;
        const margin = 12;

        if (window.innerWidth <= 640) {
            dropdown.style.position = 'fixed';
            dropdown.style.top = Math.round(btnRect.bottom + 12) + 'px';
            dropdown.style.left = margin + 'px';
            dropdown.style.right = margin + 'px';
            dropdown.style.width = 'auto';
            const ddWidth = Math.max(200, window.innerWidth - margin * 2);
            const ddRight = window.innerWidth - margin;
            const tailRight = Math.round(ddRight - btnCenterX - 7);
            const clampedTail = Math.max(14, Math.min(ddWidth - 26, tailRight));
            dropdown.style.setProperty('--al-bell-tail-right', clampedTail + 'px');
        } else {
            dropdown.style.position = '';
            dropdown.style.top = '';
            dropdown.style.left = '';
            dropdown.style.right = '';
            dropdown.style.width = '';
            const ddWidth = Math.min(340, window.innerWidth - margin * 2);
            const overflowLeft = margin - (btnRect.right - ddWidth);
            if (overflowLeft > 0) {
                dropdown.style.right = (-overflowLeft) + 'px';
                const ddRight = btnRect.right + overflowLeft;
                const tailRight = Math.round(ddRight - btnCenterX - 7);
                const clampedTail = Math.max(14, Math.min(ddWidth - 26, tailRight));
                dropdown.style.setProperty('--al-bell-tail-right', clampedTail + 'px');
            } else {
                dropdown.style.setProperty('--al-bell-tail-right', '11px');
            }
        }
    }

    function positionBell(wrap) {
        const themeEl = document.querySelector('.theme-mode');
        const badgeEl = document.querySelector('.profile-badge-bg') || document.querySelector('.profile-bg');
        const anchor = themeEl || badgeEl;
        if (anchor) {
            const rect = anchor.getBoundingClientRect();
            if (rect.width > 0 && rect.left > 0) {
                const rightPx = Math.max(54, Math.round(window.innerWidth - rect.left + 10));
                wrap.style.right = rightPx + 'px';
            }
        }
        positionBellDropdown(wrap);
    }

    async function initHeaderBell(client, userId) {
        const topBar = document.querySelector('.top-bar');
        if (!topBar || document.getElementById('alBellWrap') || !userId) return;

        const wrap = document.createElement('div');
        wrap.className = 'al-bell-wrap';
        wrap.id = 'alBellWrap';
        wrap.innerHTML = `
            <button type="button" class="al-bell-btn" id="alBellBtn" aria-label="Dostluq bildirişləri" title="Dostluq istəkləri">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <span class="al-bell-badge" id="alBellBadge" hidden>0</span>
            </button>
            <div class="al-bell-dropdown" id="alBellDropdown" hidden>
                <div class="al-bell-header">
                    <span>Bildirişlər</span>
                </div>
                <div id="alBellList">
                    <div class="al-bell-empty">Yüklənir...</div>
                </div>
            </div>
        `;
        topBar.appendChild(wrap);
        positionBell(wrap);
        window.addEventListener('resize', () => positionBell(wrap));

        const btn = document.getElementById('alBellBtn');
        const dropdown = document.getElementById('alBellDropdown');

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.hidden = !dropdown.hidden;
            if (!dropdown.hidden) positionBellDropdown(wrap);
        });

        document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) dropdown.hidden = true;
        });

        await refreshBell(client, userId);
    }

    async function refreshBell(client, userId) {
        const badge = document.getElementById('alBellBadge');
        const list = document.getElementById('alBellList');
        if (!badge || !list || !client || !userId) return;

        const rows = await fetchFriendships(client, userId);
        const incoming = rows.filter(r => r.status === 'pending' && r.addressee_id === userId);

        if (incoming.length > 0) {
            badge.textContent = String(incoming.length);
            badge.hidden = false;
        } else {
            badge.hidden = true;
        }

        if (incoming.length === 0) {
            list.innerHTML = `<div class="al-bell-empty">Yeni bildiriş yoxdur.</div>`;
            return;
        }

        const requesterIds = incoming.map(r => r.requester_id);
        const profiles = await fetchUserProfiles(client, requesterIds);

        list.innerHTML = '';
        incoming.forEach((reqRow) => {
            const p = profiles.get(reqRow.requester_id);
            const item = document.createElement('div');
            item.className = 'al-req-item';
            item.innerHTML = `
                <img class="al-req-avatar" src="${escapeHtml(p?.avatar_url || DEFAULT_AVATAR)}" alt="" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}'">
                <div class="al-req-info">
                    <div class="al-req-text"><strong>${escapeHtml(p?.display_name || 'İstifadəçi')}</strong> sizə dostluq istəyi göndərdi</div>
                    <div class="al-req-elo">ELO: ${p?.elo_rating || 1000}</div>
                </div>
                <div class="al-req-actions">
                    <button type="button" class="al-btn al-btn-accept">Qəbul et</button>
                    <button type="button" class="al-btn al-btn-reject">Rədd et</button>
                </div>
            `;
            const acceptBtn = item.querySelector('.al-btn-accept');
            const rejectBtn = item.querySelector('.al-btn-reject');

            acceptBtn.addEventListener('click', async () => {
                acceptBtn.disabled = true;
                rejectBtn.disabled = true;
                const { error } = await acceptRequest(client, reqRow.id);
                if (!error) {
                    await refreshBell(client, userId);
                    document.dispatchEvent(new CustomEvent('atlas:friends-updated'));
                } else {
                    acceptBtn.disabled = false;
                    rejectBtn.disabled = false;
                }
            });

            rejectBtn.addEventListener('click', async () => {
                acceptBtn.disabled = true;
                rejectBtn.disabled = true;
                const { error } = await removeFriendship(client, reqRow.id);
                if (!error) {
                    await refreshBell(client, userId);
                    document.dispatchEvent(new CustomEvent('atlas:friends-updated'));
                } else {
                    acceptBtn.disabled = false;
                    rejectBtn.disabled = false;
                }
            });

            list.appendChild(item);
        });
    }

    async function initProfileFriends(client, userId) {
        const container = document.getElementById('friends-profile-section');
        if (!container || !client || !userId) return;

        container.innerHTML = `
            <div class="al-friends-section">
                <h2>Dost axtar</h2>
                <div class="al-search-row">
                    <input type="text" id="alFriendSearchInput" placeholder="Tələbə yoldaşının adını yaz...">
                    <button type="button" class="al-btn al-btn-add" id="alFriendSearchBtn">Axtar</button>
                </div>
                <div class="al-friends-list" id="alFriendSearchResults"></div>

                <h2>Dostlarım (<span id="alFriendsCount">0</span>)</h2>
                <div class="al-friends-list" id="alFriendsList">
                    <div class="al-friends-empty">Yüklənir...</div>
                </div>
            </div>
        `;

        const searchInput = document.getElementById('alFriendSearchInput');
        const searchBtn = document.getElementById('alFriendSearchBtn');
        const searchResults = document.getElementById('alFriendSearchResults');
        const friendsList = document.getElementById('alFriendsList');
        const friendsCount = document.getElementById('alFriendsCount');

        async function renderFriendsList() {
            const rows = await fetchFriendships(client, userId);
            const accepted = rows.filter(r => r.status === 'accepted');
            friendsCount.textContent = String(accepted.length);

            if (accepted.length === 0) {
                friendsList.innerHTML = `<div class="al-friends-empty">Hələ dostunuz yoxdur. Yuxarıdan axtarıb dostluq göndərə bilərsiniz.</div>`;
                return;
            }

            const friendIds = accepted.map(r => r.requester_id === userId ? r.addressee_id : r.requester_id);
            const profiles = await fetchUserProfiles(client, friendIds);

            friendsList.innerHTML = '';
            accepted.forEach((row) => {
                const fid = row.requester_id === userId ? row.addressee_id : row.requester_id;
                const p = profiles.get(fid);
                const card = document.createElement('div');
                card.className = 'al-friend-card';
                card.innerHTML = `
                    <div class="al-friend-card-left">
                        <img class="al-req-avatar" src="${escapeHtml(p?.avatar_url || DEFAULT_AVATAR)}" alt="" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}'">
                        <div>
                            <div class="al-friend-card-name">${escapeHtml(p?.display_name || 'İstifadəçi')}</div>
                            <div class="al-friend-card-sub">ELO: ${p?.elo_rating || 1000} · Seriya: ${p?.current_streak || 0} gün</div>
                        </div>
                    </div>
                    <button type="button" class="al-btn al-btn-remove">Dostluqdan çıxar</button>
                `;
                const removeBtn = card.querySelector('.al-btn-remove');
                removeBtn.addEventListener('click', async () => {
                    removeBtn.disabled = true;
                    removeBtn.textContent = 'Çıxarılır...';
                    const { error } = await removeFriendship(client, row.id);
                    if (!error) {
                        await renderFriendsList();
                        await refreshBell(client, userId);
                    } else {
                        removeBtn.disabled = false;
                        removeBtn.textContent = 'Dostluqdan çıxar';
                    }
                });
                friendsList.appendChild(card);
            });
        }

        async function runSearch() {
            const q = searchInput.value.trim();
            if (!q) {
                searchResults.innerHTML = '';
                return;
            }
            searchBtn.disabled = true;
            const [{ data: users }, rows] = await Promise.all([
                client.from('user_stats')
                    .select('user_id, display_name, elo_rating')
                    .ilike('display_name', `%${q}%`)
                    .neq('user_id', userId)
                    .limit(10),
                fetchFriendships(client, userId)
            ]);
            searchBtn.disabled = false;

            if (!users || users.length === 0) {
                searchResults.innerHTML = `<div class="al-friends-empty">Uyğun istifadəçi tapılmadı.</div>`;
                return;
            }

            const profiles = await fetchUserProfiles(client, users.map(u => u.user_id));
            const relMap = buildRelationMap(rows, userId);
            searchResults.innerHTML = '';

            users.forEach((u) => {
                const p = profiles.get(u.user_id);
                const rel = relMap.get(u.user_id);
                const card = document.createElement('div');
                card.className = 'al-friend-card';

                let actionHtml = `<button type="button" class="al-btn al-btn-add">+ Dost ol</button>`;
                if (rel?.state === 'accepted') {
                    actionHtml = `<span class="al-btn al-btn-friend">Dostsunuz</span>`;
                } else if (rel?.state === 'pending_sent') {
                    actionHtml = `<button type="button" class="al-btn al-btn-pending" disabled>İstək göndərilib</button>`;
                } else if (rel?.state === 'pending_received') {
                    actionHtml = `<button type="button" class="al-btn al-btn-accept">Qəbul et</button>`;
                }

                card.innerHTML = `
                    <div class="al-friend-card-left">
                        <img class="al-req-avatar" src="${escapeHtml(p?.avatar_url || DEFAULT_AVATAR)}" alt="" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}'">
                        <div>
                            <div class="al-friend-card-name">${escapeHtml(u.display_name || 'İstifadəçi')}</div>
                            <div class="al-friend-card-sub">ELO: ${u.elo_rating || 1000}</div>
                        </div>
                    </div>
                    ${actionHtml}
                `;

                const addBtn = card.querySelector('.al-btn-add');
                if (addBtn) {
                    addBtn.addEventListener('click', async () => {
                        addBtn.disabled = true;
                        addBtn.textContent = 'Gözləmədə...';
                        addBtn.className = 'al-btn al-btn-pending';
                        const { error } = await sendRequest(client, userId, u.user_id);
                        if (error) {
                            addBtn.disabled = false;
                            addBtn.textContent = '+ Dost ol';
                            addBtn.className = 'al-btn al-btn-add';
                        } else {
                            addBtn.textContent = 'İstək göndərilib';
                        }
                    });
                }

                const acceptBtn = card.querySelector('.al-btn-accept');
                if (acceptBtn && rel?.id) {
                    acceptBtn.addEventListener('click', async () => {
                        acceptBtn.disabled = true;
                        const { error } = await acceptRequest(client, rel.id);
                        if (!error) {
                            await renderFriendsList();
                            await refreshBell(client, userId);
                            await runSearch();
                        } else {
                            acceptBtn.disabled = false;
                        }
                    });
                }

                searchResults.appendChild(card);
            });
        }

        searchBtn.addEventListener('click', runSearch);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                runSearch();
            }
        });

        document.addEventListener('atlas:friends-updated', renderFriendsList);
        await renderFriendsList();
    }

    async function boot() {
        const client = getClient();
        if (!client) return;
        const userId = await getCurrentUserId(client);
        if (!userId) return;
        await initHeaderBell(client, userId);
        await initProfileFriends(client, userId);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    root.AtlasFriends = {
        getClient,
        getCurrentUserId,
        fetchFriendships,
        buildRelationMap,
        sendRequest,
        acceptRequest,
        removeFriendship,
        fetchUserProfiles,
        refreshBell: async () => {
            const client = getClient();
            const uid = await getCurrentUserId(client);
            return refreshBell(client, uid);
        }
    };
})(window);
