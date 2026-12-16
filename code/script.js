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
    const kodlamaMenu = document.getElementById('kodlama-menu');
    if (kodlamaMenu && kodlamaMenu.previousElementSibling) {
        kodlamaMenu.classList.add('open');
        kodlamaMenu.previousElementSibling.querySelector('.arrow').textContent = '';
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
