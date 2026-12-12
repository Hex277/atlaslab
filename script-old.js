/* ================================================
   AtlasLab Code — admin.js
   Problem Creator: Funksiya İmzası + Supabase inteqrasiyası
   ================================================ */

'use strict';

// ─── Supabase Config ──────────────────────────────────────────
const API = 'https://xoebhhdirsvjorjlrfzi.supabase.co/functions/v1/admin-api';
let token = sessionStorage.getItem('adm_t');

async function adminApi(action, body = {}) {
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': token || '' },
    body: JSON.stringify({ action, ...body }),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && action !== 'login') {
    token = null; sessionStorage.removeItem('adm_t'); gate();
    throw new Error('Sessiya bitdi, yenidən daxil olun');
  }
  if (!r.ok) {
    const msg = { invalid: 'Şifrə yanlışdır', locked: 'Çox cəhd edildi, 15 dəqiqə gözləyin', invalid_data: 'Məlumatlarda xəta var' };
    const e = new Error(msg[j.error] || j.error || 'Xəta ' + r.status);
    e.details = j.details;
    throw e;
  }
  return j;
}

// ─── DOM Refs ─────────────────────────────────────────────────
const form           = document.getElementById('problem-form');
const paramsContainer = document.getElementById('params-container');
const btnAddParam    = document.getElementById('btn-add-param');
const templatePreview = document.getElementById('template-preview');

const tcContainer    = document.getElementById('tc-container');
const btnAddTc       = document.getElementById('btn-add-tc');
const btnSave        = document.getElementById('btn-save');
const statusMsg      = document.getElementById('status-msg');

const classInput      = document.getElementById('prob-class');
const funcNameInput   = document.getElementById('prob-func-name');
const returnTypeSelect = document.getElementById('prob-return-type');

let paramCount = 0;
let activeTemplateLang = 'python';
let tcCount = 0;

const TYPE_OPTIONS = ['int', 'float', 'str', 'bool', 'List[int]', 'List[str]', 'List[float]', 'List[bool]', 'List[List[int]]'];

// ─── Status mesajı göstər ─────────────────────────────────────
function showStatus(msg, type = 'success') {
  statusMsg.textContent  = msg;
  statusMsg.className    = type;
  statusMsg.style.display = 'block';
  statusMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ═══════════════════════════════════════════════════════════════
// PARAMETRLƏR
// ═══════════════════════════════════════════════════════════════
function createParamRow() {
  paramCount++;
  const row = document.createElement('div');
  row.className = 'param-row';
  row.dataset.paramId = paramCount;

  const typeOptionsHTML = TYPE_OPTIONS.map(t => `<option value="${t}">${t}</option>`).join('');

  row.innerHTML = `
    <input type="text" class="param-name" placeholder="ad (məs. x)">
    <select class="param-type">${typeOptionsHTML}</select>
    <button type="button" class="btn-remove-param" title="Sil">✕</button>
  `;

  row.querySelector('.btn-remove-param').addEventListener('click', () => {
    row.remove();
    updateTemplatePreview();
  });
  row.querySelector('.param-name').addEventListener('input', updateTemplatePreview);
  row.querySelector('.param-type').addEventListener('change', updateTemplatePreview);

  return row;
}

function getCurrentParams() {
  const rows = paramsContainer.querySelectorAll('.param-row');
  return Array.from(rows).map(row => ({
    name: row.querySelector('.param-name').value.trim() || 'param',
    type: row.querySelector('.param-type').value,
  }));
}

btnAddParam.addEventListener('click', () => {
  paramsContainer.appendChild(createParamRow());
  updateTemplatePreview();
});
document.querySelectorAll('.tpl-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    activeTemplateLang = tab.dataset.tpl;
    document.querySelectorAll('.tpl-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    updateTemplatePreview();
  });
});
[classInput, funcNameInput, returnTypeSelect].forEach(el => {
  el.addEventListener('input', updateTemplatePreview);
  el.addEventListener('change', updateTemplatePreview);
});

// ═══════════════════════════════════════════════════════════════
// ŞABLON ÖNİZLƏMƏSİ (Python)
// ═══════════════════════════════════════════════════════════════
function buildPythonTemplate() {
  const className = classInput.value.trim() || 'Solution';
  const funcName  = funcNameInput.value.trim() || 'functionName';
  const returnType = returnTypeSelect.value;
  const params = getCurrentParams();

  const needsTyping = params.some(p => p.type.startsWith('List')) || returnType.startsWith('List');
  const paramStr = params.map(p => `${p.name}: ${p.type}`).join(', ');

  let code = '';
  if (needsTyping) code += 'from typing import List\n\n';
  code += `class ${className}:\n`;
  code += `    def ${funcName}(self${paramStr ? ', ' + paramStr : ''}) -> ${returnType}:\n`;
  code += `        `;
  return code;
}
function jsTypeOf(t) {
  if (t === 'int' || t === 'float') return 'number';
  if (t === 'str') return 'string';
  if (t === 'bool') return 'boolean';
  const m = /^List\[(.+)\]$/.exec(t || '');
  if (m) return jsTypeOf(m[1]) + '[]';
  return t || '';
}

function buildJsTemplate() {
  const funcName = funcNameInput.value.trim() || 'functionName';
  const returnType = returnTypeSelect.value;
  const params = getCurrentParams();

  let doc = '/**\n';
  params.forEach(p => { doc += ` * @param {${jsTypeOf(p.type)}} ${p.name}\n`; });
  doc += ` * @return {${jsTypeOf(returnType)}}\n */\n`;
  const paramNames = params.map(p => p.name).join(', ');
  return `${doc}var ${funcName} = function(${paramNames}) {\n    \n};`;
}
function updateTemplatePreview() {
  templatePreview.textContent = activeTemplateLang === 'javascript'
    ? buildJsTemplate()
    : buildPythonTemplate();
}

// ═══════════════════════════════════════════════════════════════
// TEST KEYSLƏRİ
// ═══════════════════════════════════════════════════════════════
function createTcGroup() {
  tcCount++;
  const idx = tcCount;
  const params = getCurrentParams();

  const group = document.createElement('div');
  group.className = 'tc-group';
  group.dataset.tcId = idx;
  group.dataset.params = JSON.stringify(params); // bu test case-in öz parametr "snapshot"u

  const inputsHTML = params.length
    ? params.map(p => `
        <div class="field">
          <label>${escHtml(p.name)} (${escHtml(p.type)})</label>
          <input type="text" class="tc-param-input" data-param="${escHtml(p.name)}" data-type="${escHtml(p.type)}" placeholder="dəyər">
        </div>`).join('')
    : `<p class="hint" style="margin:0;">Əvvəlcə yuxarıda parametr əlavə et.</p>`;

  group.innerHTML = `
    <h3>Test ${idx}</h3>
    <button type="button" class="btn-remove-tc" title="Bu testi sil">✕</button>
    <div class="tc-inputs">${inputsHTML}</div>
    <div class="field">
      <label>Gözlənilən Nəticə</label>
      <input type="text" class="tc-expected" placeholder="məs. false">
    </div>
  `;

  group.querySelector('.btn-remove-tc').addEventListener('click', () => {
    group.remove();
    renumberGroups();
  });

  return group;
}

function renumberGroups() {
  tcContainer.querySelectorAll('.tc-group').forEach((g, i) => {
    const h3 = g.querySelector('h3');
    if (h3) h3.textContent = `Test ${i + 1}`;
  });
}

btnAddTc.addEventListener('click', () => {
  const group = createTcGroup();
  tcContainer.appendChild(group);
  const firstInput = group.querySelector('input');
  if (firstInput) firstInput.focus();
});

// ═══════════════════════════════════════════════════════════════
// DƏYƏR PARSE ETMƏ
// ═══════════════════════════════════════════════════════════════
function parseValueByType(raw, type) {
  raw = (raw ?? '').trim();
  if (type === 'int') return parseInt(raw, 10);
  if (type === 'float') return parseFloat(raw);
  if (type === 'bool') return raw.toLowerCase() === 'true';
  if (type === 'str') return raw;
  if (type.startsWith('List')) return JSON.parse(raw); // [1,2,3] və ya ["a","b"]
  return raw;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ═══════════════════════════════════════════════════════════════
// KÖMƏKÇİ ADDIMLAR
// ═══════════════════════════════════════════════════════════════
const stepsContainer = document.getElementById('steps-container');
const typeOpts = TYPE_OPTIONS.map(t => `<option>${t}</option>`).join('');

function stepParams(box) {
  return [...box.querySelectorAll('.sp-row')].map(r => ({ name: r.querySelector('.sp-name').value.trim(), type: r.querySelector('.sp-type').value }));
}
function addStepParam(box) {
  const r = document.createElement('div');
  r.className = 'param-row sp-row';
  r.innerHTML = `<input type="text" class="param-name sp-name" placeholder="ad (məs. x)"><select class="param-type sp-type">${typeOpts}</select><button type="button" class="btn-remove-param">✕</button>`;
  r.querySelector('button').onclick = () => r.remove();
  box.querySelector('.sp-list').appendChild(r);
}
function addStepTest(box) {
  const ps = stepParams(box);
  if (!ps.length || ps.some(p => !p.name)) { alert('Əvvəlcə bu addımın parametrlərini doldur.'); return; }
  const g = document.createElement('div');
  g.className = 'tc-group';
  g.innerHTML = `<button type="button" class="btn-remove-tc">✕</button>
    <div class="tc-inputs">${ps.map(p => `<div class="field"><label>${escHtml(p.name)} (${escHtml(p.type)})</label><input type="text" class="st-in" data-param="${escHtml(p.name)}" data-type="${escHtml(p.type)}"></div>`).join('')}</div>
    <div class="field"><label>Gözlənilən Nəticə</label><input type="text" class="st-exp"></div>`;
  g.querySelector('.btn-remove-tc').onclick = () => g.remove();
  box.querySelector('.st-list').appendChild(g);
}
function numberSteps() {
  stepsContainer.querySelectorAll(':scope > .tc-group > h3').forEach((h, i) => { h.textContent = 'Addım ' + (i + 1); });
}
function addStep() {
  const box = document.createElement('div');
  box.className = 'tc-group';
  box.innerHTML = `<h3></h3><button type="button" class="btn-remove-tc">✕</button>
    <div class="field"><label>Başlıq *</label><input type="text" class="s-title"></div>
    <div class="field"><label>İzah *</label><textarea class="s-desc"></textarea></div>
    <div class="field"><label>Funksiya adı *</label><input type="text" class="s-fn"></div>
    <div class="field"><label>Qaytarma tipi *</label><select class="s-rt">${typeOpts}</select></div>
    <label>Parametrlər</label><div class="sp-list"></div><button type="button" class="btn-add-small sp-add">+ Parametr</button>
    <label style="margin-top:12px">Testlər</label><div class="st-list"></div><button type="button" class="btn-add-small st-add">+ Test</button>`;
  box.querySelector('.btn-remove-tc').onclick = () => { box.remove(); numberSteps(); };
  box.querySelector('.sp-add').onclick = () => addStepParam(box);
  box.querySelector('.st-add').onclick = () => addStepTest(box);
  stepsContainer.appendChild(box);
  addStepParam(box);
  numberSteps();
}
document.getElementById('btn-add-step').addEventListener('click', addStep);

function collectSteps() {
  return [...stepsContainer.querySelectorAll(':scope > .tc-group')].map((box, i) => {
    const rt = box.querySelector('.s-rt').value;
    const tests = [...box.querySelectorAll('.st-list > .tc-group')].map((g, j) => {
      try {
        const input_data = {};
        g.querySelectorAll('.st-in').forEach(el => { input_data[el.dataset.param] = parseValueByType(el.value, el.dataset.type); });
        const exp = g.querySelector('.st-exp').value;
        if (!exp.trim()) throw new Error('gözlənilən nəticə boşdur');
        return { input_data, expected_output: parseValueByType(exp, rt) };
      } catch (e) { throw new Error(`Addım ${i + 1}, test ${j + 1}: ${e.message}`); }
    });
    return {
      title: box.querySelector('.s-title').value.trim(), description: box.querySelector('.s-desc').value.trim(),
      function_name: box.querySelector('.s-fn').value.trim(), return_type: rt, params: stepParams(box), tests,
    };
  });
}

// ═══════════════════════════════════════════════════════════════
// GİRİŞ
// ═══════════════════════════════════════════════════════════════
function gate() {
  document.getElementById('login-box').hidden = !!token;
  form.hidden = !token;
}
document.getElementById('adm-login').addEventListener('click', async () => {
  const err = document.getElementById('adm-err');
  err.textContent = '';
  try {
    const j = await adminApi('login', { password: document.getElementById('adm-pw').value });
    token = j.token; sessionStorage.setItem('adm_t', token);
    document.getElementById('adm-pw').value = '';
    gate();
  } catch (e) { err.textContent = e.message; }
});
gate();

// ─── İlkin sətirlər ────────────────────────────────────────────
paramsContainer.appendChild(createParamRow());
updateTemplatePreview();

// ═══════════════════════════════════════════════════════════════
// FORM SUBMIT
// ═══════════════════════════════════════════════════════════════
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const title = document.getElementById('prob-title').value.trim();
  const desc  = document.getElementById('prob-desc').value.trim();
  const diff  = document.getElementById('prob-diff').value;
  const className = classInput.value.trim() || 'Solution';
  const funcName  = funcNameInput.value.trim();
  const returnType = returnTypeSelect.value;
  const params = getCurrentParams();

  if (!title) { alert('Başlıq boş ola bilməz!'); return; }
  if (!desc)  { alert('İzah/Şərt boş ola bilməz!'); return; }
  if (!funcName) { alert('Funksiya adı boş ola bilməz!'); funcNameInput.focus(); return; }
  if (!params.length) { alert('Ən azı 1 parametr əlavə et!'); return; }

  const groups = tcContainer.querySelectorAll('.tc-group');
  if (!groups.length) { alert('Ən azı 1 test keysi əlavə et!'); return; }

  // ── Test keyslərini qur ──
  const testCasesArray = [];
  try {
    for (const group of groups) {
      const groupParams = JSON.parse(group.dataset.params || '[]');
      const inputData = {};

      group.querySelectorAll('.tc-param-input').forEach(inputEl => {
        const pName = inputEl.dataset.param;
        const pType = inputEl.dataset.type;
        inputData[pName] = parseValueByType(inputEl.value, pType);
      });

      const expectedRaw = group.querySelector('.tc-expected').value;
      if (!expectedRaw || !expectedRaw.trim()) {
        throw new Error(`Test ${group.dataset.tcId}: "Gözlənilən Nəticə" boş qala bilməz.`);
      }
      const expectedOutput = parseValueByType(expectedRaw, returnType);

      testCasesArray.push({ input_data: inputData, expected_output: expectedOutput });
    }
  } catch (err) {
    alert('Test keysi xətası: ' + err.message + '\n\nDəyərlərin tipə uyğun yazıldığından əmin ol (List üçün JSON massiv formatı, məs. [1,2,3]).');
    return;
  }

  btnSave.disabled = true;
  btnSave.textContent = '⏳ Yadda saxlanılır...';
  statusMsg.style.display = 'none';

  try {
    const payload = {
      title, description: desc, difficulty: diff,
      function_name: funcName, class_name: className,
      return_type: returnType, params,
      tests: testCasesArray,
      steps: collectSteps(),
    };
    const { data } = await adminApi('problems.create', payload);

    alert(`✅ Uğurla saxlandı!\n\nSual: "${title}"\nTest sayı: ${testCasesArray.length}\nAddım sayı: ${payload.steps.length}\nProblem ID: ${data.id}`);
    showStatus(`✅ "${title}" sualı, ${testCasesArray.length} test və ${payload.steps.length} addım əlavə olundu. ID: ${data.id}`, 'success');

    resetForm();

  } catch (err) {
    console.error('[Admin] Xəta:', err);
    const full = err.message + (err.details && err.details.length ? '\n' + err.details.join('\n') : '');
    alert('❌ Xəta baş verdi:\n\n' + full);
    showStatus('❌ Xəta: ' + full.replace(/\n/g, ' | '), 'error');

  } finally {
    btnSave.disabled = false;
    btnSave.textContent = '💾 Sualı və Testləri Yadda Saxla';
  }
});

// ─── Formu Sıfırla ────────────────────────────────────────────
function resetForm() {
  document.getElementById('prob-title').value = '';
  document.getElementById('prob-desc').value  = '';
  document.getElementById('prob-diff').value  = 'medium';
  classInput.value = 'Solution';
  funcNameInput.value = '';
  returnTypeSelect.value = 'int';

  paramsContainer.innerHTML = '';
  paramCount = 0;
  paramsContainer.appendChild(createParamRow());

  tcContainer.innerHTML = '';
  tcCount = 0;
  stepsContainer.innerHTML = '';

  updateTemplatePreview();
}