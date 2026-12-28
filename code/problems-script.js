/* ================================================
   AtlasLab Code — problems-script.js
   Məsələlər menyusu üçün skript
   ================================================ */

'use strict';

// ─── Supabase Config ──────────────────────────────────────────
const SUPABASE_URL = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
const SUPABASE_KEY = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── State ────────────────────────────────────────────────────
let allProblems = [];
let solvedIds   = new Set();
let activeFilter = 'all';
let searchQuery  = '';

// ─── DOM refs ─────────────────────────────────────────────────
const tbody        = document.getElementById('problems-tbody');
const searchInput  = document.getElementById('search-input');
const diffBtns     = document.querySelectorAll('.diff-btn[data-diff]');

const statTotal    = document.getElementById('stat-total');
const statSolved   = document.getElementById('stat-solved');
const statEasy     = document.getElementById('stat-easy');
const statMedium   = document.getElementById('stat-medium');
const statHard     = document.getElementById('stat-hard');
const aforizmler = [
    { text: "Təhsil dünyanı dəyişdirmək üçün istifadə edə biləcəyiniz ən güclü silahdır.", author: "Nelson Mandela" },
    { text: "Biliyə qoyulan sərmayə həmişə ən yüksək gəliri gətirir.", author: "Benjamin Franklin" },
    { text: "Təhsilin məqsədi boş bir ağlı açıq bir ağılla əvəz etməkdir.", author: "Malcolm Forbes" },
    { text: "Elm öyrənmək hər bir müsəlman üçün fərzdir.", author: "Hədisi-şərif" },
    { text: "Bilmək kifayət deyil, tətbiq etmək lazımdır; istəmək kifayət deyil, əməl etmək lazımdır.", author: "Iohan Volfqanq Höte" },
    { text: "Təxəyyül biliyin özündən daha vacibdir, çünki bilik məhduddur, təxəyyül isə bütün dünyanı əhatə edir.", author: "Albert Eynşteyn" },
    { text: "Mən yalnız onu bilirəm ki, heç nə bilmirəm.", author: "Sokrat" },
    { text: "Mütaliə zehin üçün nədirsə, idman bədən üçün odur.", author: "Riçard Stil" },
    { text: "Yeni bir şey öyrənməyi dayandıran insan qocalmışdır, istər iyirmi yaşında olsun, istər səksən.", author: "Henri Ford" },
    { text: "Kitabsız ev pəncərəsiz otaq kimidir.", author: "Horace Mann" },
    { text: "Bilik güclüdür, çünki o insana yeni imkanlar və yeni yollar açır.", author: "Frensis Bekon" },
    { text: "Öyrətmək öyrənməyin ikinci dəfə təkrarıdır.", author: "Jozef Juber" },
    { text: "Bir uşaq, bir müəllim, bir kitab və bir qələm dünyanı dəyişə bilər.", author: "Malala Yusufzai" },
    { text: "Həyatda ən həqiqi yol göstərən elm və fəndir.", author: "Mustafa Kamal Atatürk" },
    { text: "Təhsilli insan təhsilsiz insandan yaşayan ölüdən fərqləndiyi qədər fərqlənir.", author: "Aristotel" },
    { text: "Kim bir məktəb açırsa, əslində bir həbsxananın qapısını bağlayır.", author: "Viktor Hüqo" },
    { text: "Ağıl doldurulası qab deyil, alovlandırılası oddur.", author: "Plutarx" },
    { text: "Təhsil həyata hazırlıq deyil, təhsil həyatın özüdür.", author: "Con Dyui" },
    { text: "Mən heç vaxt məktəbdə oxumağımın öz təhsilimə mane olmasına icazə verməmişəm.", author: "Mark Tven" },
    { text: "Nə qədər yavaş getsən də, dayanmadığın müddətcə önəmli deyil.", author: "Konfutsi" },
    { text: "İnsan öyrəndikcə yaşayır, öyrənməyi dayandıran insan isə yalnız nəfəs alır.", author: "Seneka"},
    { text: "Kim nə qədər irəli gedirsə getsin, əsas olan sənin dayanmamağındır.", author: "Konfutsi"},
    { text: "Gələcəyi proqnozlaşdırmağın ən yaxşı yolu onu icad etməkdir.", author: "Alan Kay"}
];  

function showRandomQuote() {
    const headerParagraph = document.querySelector(".page-header p");
    
    if (headerParagraph) {
        // Riyazi olaraq təsadüfi (random) bir indeks seçirik
        const randomIndex = Math.floor(Math.random() * aforizmler.length);
        const secilmisSitat = aforizmler[randomIndex];
        
        // Mətni və müəllifi HTML daxilinə yerləşdiririk
        headerParagraph.innerHTML = `"${secilmisSitat.text}" <span class="quote-author">- ${secilmisSitat.author}</span>`;
    }
}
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

const kodlamaMenu = document.getElementById('kodlama-menu');
    if (kodlamaMenu && kodlamaMenu.previousElementSibling) {
        kodlamaMenu.classList.add('open');
        kodlamaMenu.previousElementSibling.querySelector('.arrow').textContent = '';
    }
let CURRENT_USER_ID = null;
let energyRemaining = null;

function getCurrentUserId() {
  const sessionStr = localStorage.getItem('sb-xoebhhdirsvjorjlrfzi-auth-token');
  if (!sessionStr) return null;
  try { return JSON.parse(sessionStr).user.id; } catch (_) { return null; }
}

function setTopAvatar(url) {
  const profileImg = document.querySelector('.profile-bg img');
  if (!profileImg) return;
  profileImg.onerror = () => { profileImg.onerror = null; profileImg.src = '../images/profile.webp'; };
  profileImg.src = url || '../images/profile.webp';
}

async function resolveTopAvatar(uId) {
  if (!uId || typeof db === 'undefined') return;
  const cached = localStorage.getItem('avatar_' + uId);
  if (cached) setTopAvatar(cached);
  const { data } = await db.from('profile_avatars')
    .select('avatar_url').eq('user_id', uId).maybeSingle();
  let url = data?.avatar_url || null;
  if (!url) {
    const { data: synced } = await db.rpc('sync_oauth_avatar');
    url = synced || null;
  }
  if (url) {
    localStorage.setItem('avatar_' + uId, url);
    setTopAvatar(url);
  } else {
    localStorage.removeItem('avatar_' + uId);
  }
}

async function refreshEnergyBadge(uId) {
  const display = document.getElementById('limit-text');
  const energyIcon = document.getElementById('energy-icon');
  const premiumAds = document.getElementById('premium-href');
  
  if (!uId) { 
    if (display) display.innerText = '—'; 
    return; 
  }

  resolveTopAvatar(uId);

  const cachedBitis = localStorage.getItem('premiumBitis_' + uId);
  const isPremium = cachedBitis && new Date().getTime() < parseInt(cachedBitis);
  const profileImg = document.querySelector('.profile-bg img');
  if (isPremium) {
    if (energyIcon) energyIcon.src = '../images/premium-thunder.webp';
    if (display) display.innerHTML = `<img src="../images/infinity.webp" alt="∞" style="width:18px;vertical-align:middle;">`;
    if (premiumAds) premiumAds.style.display = 'none'; // Fixed: properties are assigned, not called as functions
    if (profileImg && !localStorage.getItem('avatar_' + uId)) profileImg.src = '../images/premium-profile.webp';
    let energyRemaining = Infinity; // Fixed: declared variable scope
    return;
  }


  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const { data: stats } = await db.from('user_stats')
    .select('daily_limit_count, last_quiz_date').eq('user_id', uId).maybeSingle();

  const usedToday = (stats && stats.last_quiz_date === todayStr) ? (Number(stats.daily_limit_count) || 0) : 0;
  energyRemaining = Math.max(0, 5 - usedToday);
  if (display) display.innerText = energyRemaining;
  if (energyIcon) energyIcon.src = '../images/thunder.webp';
}
// ─── Toast ────────────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✓', error: '✕', info: 'ℹ', warn: '⚠' };
  el.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('hiding');
    el.addEventListener('animationend', () => el.remove());
  }, duration);
}

// ─── Difficulty helper ────────────────────────────────────────
function diffBadge(diff) {
  const map = {
    easy:   { label: 'Asan',  cls: 'easy'   },
    medium: { label: 'Orta',  cls: 'medium' },
    hard:   { label: 'Çətin', cls: 'hard'   },
  };
  const d = (diff || '').toLowerCase();
  const item = map[d] || { label: diff || '—', cls: '' };
  return `<span class="diff-badge ${item.cls}">${item.label}</span>`;
}

// ─── Load problems from Supabase ──────────────────────────────
async function loadProblems() {
  try {
    const { data: problems, error: pErr } = await db
      .from('coding_problems')
      .select('id, title, difficulty');

    if (pErr) throw pErr;
    allProblems = problems || [];

    const { data: subs, error: sErr } = await db
      .from('user_submissions')
      .select('problem_id')
      .eq('user_id', CURRENT_USER_ID)
      .eq('status', 'solved');

    if (!sErr && subs) {
      solvedIds = new Set(subs.map(s => String(s.problem_id)));
    }

    updateStats();
    renderTable(filteredProblems());

  } catch (err) {
    console.error('[AtlasLab Code] loadProblems:', err);
    tbody.innerHTML = `
      <tr><td colspan="4">
        <div class="table-empty">
          ⚠ Məsələlər yüklənərkən xəta baş verdi.<br>
          <small style="opacity:0.6;">Supabase konfiqurasiyanı yoxlayın.</small>
        </div>
      </td></tr>`;
    showToast('Məsələlər yüklənmədi. Supabase-i yoxla.', 'error');
  }
}

// ─── Stats ────────────────────────────────────────────────────
function updateStats() {
  const total  = allProblems.length;
  const solved = allProblems.filter(p => solvedIds.has(String(p.id))).length;
  const easy   = allProblems.filter(p => p.difficulty?.toLowerCase() === 'easy').length;
  const medium = allProblems.filter(p => p.difficulty?.toLowerCase() === 'medium').length;
  const hard   = allProblems.filter(p => p.difficulty?.toLowerCase() === 'hard').length;

  statTotal.textContent  = total;
  statSolved.textContent = solved;
  statEasy.textContent   = easy;
  statMedium.textContent = medium;
  statHard.textContent   = hard;
}

// ─── Filter ───────────────────────────────────────────────────
function filteredProblems() {
  return allProblems.filter(p => {
    const matchDiff = activeFilter === 'all' ||
      (p.difficulty || '').toLowerCase() === activeFilter;

    const matchSearch = !searchQuery ||
      (p.title || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchDiff && matchSearch;
  });
}

// ─── Render table ─────────────────────────────────────────────
function renderTable(problems) {
  if (!problems.length) {
    tbody.innerHTML = `
      <tr><td colspan="4">
        <div class="table-empty">Heç bir məsələ tapılmadı 🔍</div>
      </td></tr>`;
    return;
  }

  // Find global index (keep numbering relative to allProblems)
  tbody.innerHTML = problems.map((p, localIdx) => {
    const globalIdx = allProblems.indexOf(p) + 1;
    const solved    = solvedIds.has(String(p.id));
    const statusIc  = solved
      ? `<span class="status-ic solved" title="Həll edilib">✓</span>`
      : `<span class="status-ic unsolved" title="Həll edilməyib">○</span>`;

    return `
      <tr data-id="${escHtml(p.id)}" tabindex="0" role="button"
          aria-label="${escHtml(p.title)} məsələsini aç">
        <td class="col-num">
          <span class="problem-num">${globalIdx}</span>
        </td>
        <td class="col-status">${statusIc}</td>
        <td>
          <span class="problem-title-link">${escHtml(p.title)}</span>
        </td>
        <td class="col-diff">${diffBadge(p.difficulty)}</td>
      </tr>`;
  }).join('');

  // Row click → navigate to problem page
  tbody.querySelectorAll('tr[data-id]').forEach(row => {
    const navigate = async () => {
      if (!CURRENT_USER_ID) {
        const accountHTML = `
          <div style="text-align: center;">
            <img src="../images/whoisthis.webp" alt="Hesab" style="width: 200px; margin-bottom: 15px;">
            <h3 style="margin-bottom: 10px; color: #B89A5A;">Hesabınız yoxdur</h3>
            <p style="font-size: 15px; opacity: 0.9;">
              Məsələləri həll etmək üçün əvvəlcə qeydiyyatdan keçməlisiniz.
            </p>
          </div>
        `;
        const userChoice = await showMessage(accountHTML, "confirm", "Qeydiyyat", "Bağla");
        if (userChoice) {
          window.location.href = "register.html";
        }
        return;
      }
      window.location.href = `problem.html?id=${encodeURIComponent(row.dataset.id)}`;
    };
    row.addEventListener('click', navigate);
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(); }
    });
  });
}

// ─── Helpers ─────────────────────────────────────────────────
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Event Listeners ─────────────────────────────────────────
// Difficulty filter buttons
diffBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.diff;
    diffBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTable(filteredProblems());
  });
});

// Search
let searchDebounce;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    searchQuery = searchInput.value.trim();
    renderTable(filteredProblems());
  }, 280);
});

// ─── Init ─────────────────────────────────────────────────────
loadProblems();
CURRENT_USER_ID = getCurrentUserId();
refreshEnergyBadge(CURRENT_USER_ID);
showRandomQuote();

// ================================================
// AtlasLab — Header Dostluq Bildiriş Zəngi
// ================================================
(function () {
    'use strict';

    const SUPABASE_URL = 'https://xoebhhdirsvjorjlrfzi.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_FpT1VBCd5NKEnrYQbmx9Gw_MqWxVMvN';
    const DEFAULT_AVATAR = '../images/profile.webp';

    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function getClient() {
        if (window.globalSupabaseClient) return window.globalSupabaseClient;
        if (window.supabase) {
            window.globalSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            return window.globalSupabaseClient;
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
        const anchor = document.querySelector('.theme-mode') || document.querySelector('.profile-badge-bg') || document.querySelector('.profile-bg');
        if (anchor) {
            const rect = anchor.getBoundingClientRect();
            if (rect.width > 0 && rect.left > 0) {
                wrap.style.right = Math.max(54, Math.round(window.innerWidth - rect.left + 10)) + 'px';
            }
        }
        positionBellDropdown(wrap);
    }

    async function refreshBell(client, userId) {
        const badge = document.getElementById('alBellBadge');
        const list = document.getElementById('alBellList');
        if (!badge || !list || !client || !userId) return;

        const { data: incoming } = await client
            .from('friendships')
            .select('id, requester_id')
            .eq('addressee_id', userId)
            .eq('status', 'pending');

        const reqs = incoming || [];
        if (reqs.length > 0) {
            badge.textContent = String(reqs.length);
            badge.hidden = false;
        } else {
            badge.hidden = true;
        }

        if (reqs.length === 0) {
            list.innerHTML = `<div class="al-bell-empty">Yeni dostluq istəyi yoxdur.</div>`;
            return;
        }

        const requesterIds = reqs.map(r => r.requester_id);
        const [{ data: stats }, { data: avatars }] = await Promise.all([
            client.from('user_stats').select('user_id, display_name, elo_rating').in('user_id', requesterIds),
            client.from('profile_avatars').select('user_id, avatar_url').in('user_id', requesterIds)
        ]);
        const statsMap = new Map((stats || []).map(s => [s.user_id, s]));
        const avatarMap = new Map((avatars || []).map(a => [a.user_id, a.avatar_url]));

        list.innerHTML = '';
        reqs.forEach((reqRow) => {
            const s = statsMap.get(reqRow.requester_id);
            const avatarUrl = avatarMap.get(reqRow.requester_id) || DEFAULT_AVATAR;
            const item = document.createElement('div');
            item.className = 'al-req-item';
            item.innerHTML = `
                <img class="al-req-avatar" src="${escapeHtml(avatarUrl)}" alt="" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}'">
                <div class="al-req-info">
                    <div class="al-req-text"><strong>${escapeHtml(s?.display_name || 'İstifadəçi')}</strong> sizə dostluq istəyi göndərdi</div>
                    <div class="al-req-elo">ELO: ${s?.elo_rating || 1000}</div>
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
                const { error } = await client.from('friendships').update({ status: 'accepted' }).eq('id', reqRow.id);
                if (!error) await refreshBell(client, userId);
                else { acceptBtn.disabled = false; rejectBtn.disabled = false; }
            });

            rejectBtn.addEventListener('click', async () => {
                acceptBtn.disabled = true;
                rejectBtn.disabled = true;
                const { error } = await client.from('friendships').delete().eq('id', reqRow.id);
                if (!error) await refreshBell(client, userId);
                else { acceptBtn.disabled = false; rejectBtn.disabled = false; }
            });

            list.appendChild(item);
        });
    }

    async function boot() {
        const topBar = document.querySelector('.top-bar');
        const client = getClient();
        if (!topBar || !client || document.getElementById('alBellWrap')) return;
        const userId = await getCurrentUserId(client);
        if (!userId) return;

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
                <div class="al-bell-header"><span>Dostluq istəkləri</span></div>
                <div id="alBellList"><div class="al-bell-empty">Yüklənir...</div></div>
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
        document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) dropdown.hidden = true; });

        await refreshBell(client, userId);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
