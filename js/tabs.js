let tabs = [
  { id: 1, name: 'main.js', language: 'javascript', content: STARTER_CODE['javascript'] }
];
let activeTabId = 1;
let tabCounter  = 1;

function renderTabs() {
  const bar = document.getElementById('tabsBar');
  bar.innerHTML = '';
  tabs.forEach(t => {
    const div = document.createElement('div');
    div.className = 'tab' + (t.id === activeTabId ? ' active' : '');
    div.innerHTML = `
      <span onclick="switchTab(${t.id})">${t.name}</span>
      <span class="close-tab" onclick="closeTab(event,${t.id})">✕</span>`;
    bar.appendChild(div);
  });
  const addBtn = document.createElement('button');
  addBtn.className   = 'add-tab-btn';
  addBtn.textContent = '+';
  addBtn.onclick     = addTab;
  bar.appendChild(addBtn);
}

function switchTab(id) {
  if (window.editor) {
    const cur = tabs.find(t => t.id === activeTabId);
    if (cur) cur.content = window.editor.getValue();
  }
  activeTabId = id;
  const t = tabs.find(t => t.id === id);
  if (!t) return;
  document.getElementById('language').value = t.language;
  if (window.editor) {
    window.editor.setValue(t.content);
    monaco.editor.setModelLanguage(window.editor.getModel(), getMonacoLang(t.language));
  }
  updateStatusLang(t.language);
  renderTabs();
}

function addTab() {
  tabCounter++;
  const lang = document.getElementById('language').value;
  const ext  = LANG_EXT[lang] || 'js';
  tabs.push({
    id:       tabCounter,
    name:     `file${tabCounter}.${ext}`,
    language: lang,
    content:  STARTER_CODE[lang] || '',
  });
  switchTab(tabCounter);
}

function closeTab(e, id) {
  e.stopPropagation();
  if (tabs.length === 1) return;
  tabs = tabs.filter(t => t.id !== id);
  if (activeTabId === id) switchTab(tabs[tabs.length - 1].id);
  else renderTabs();
}

function getMonacoLang(lang) {
  return (lang === 'cpp' || lang === 'c') ? 'cpp' : lang;
}

function changeLanguage() {
  const lang = document.getElementById('language').value;
  const cur  = tabs.find(t => t.id === activeTabId);
  if (!cur) return;
  cur.language  = lang;
  cur.name      = cur.name.replace(/\.[^.]+$/, '') + '.' + (LANG_EXT[lang] || 'js');
  cur.content   = STARTER_CODE[lang] || '';
  if (window.editor) {
    window.editor.setValue(cur.content);
    monaco.editor.setModelLanguage(window.editor.getModel(), getMonacoLang(lang));
  }
  updateStatusLang(lang);
  renderTabs();
}

function updateStatusLang(lang) {
  document.getElementById('st-lang').textContent = LANG_NAMES[lang] || lang;
}

// ── Auto Save ──
function saveToLocalStorage() {
  if (window.editor) {
    const cur = tabs.find(t => t.id === activeTabId);
    if (cur) cur.content = window.editor.getValue();
  }
  localStorage.setItem('autoSave_tabs',      JSON.stringify(tabs));
  localStorage.setItem('autoSave_activeTab', String(activeTabId));
  showAutoSaveIndicator();
}

function loadFromLocalStorage() {
  const savedTabs   = localStorage.getItem('autoSave_tabs');
  const savedActive = localStorage.getItem('autoSave_activeTab');
  if (savedTabs) {
    try {
      tabs        = JSON.parse(savedTabs);
      activeTabId = parseInt(savedActive) || 1;
      tabCounter  = Math.max(...tabs.map(t => t.id));
    } catch(e) {}
  }
}

function showAutoSaveIndicator() {
  const el = document.getElementById('st-autosave');
  if (!el) return;
  el.textContent = '💾 Saved ' + new Date().toLocaleTimeString();
  setTimeout(() => { el.textContent = ''; }, 3000);
}

setInterval(saveToLocalStorage, 30000);

document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault();
    saveToLocalStorage();
  }
});