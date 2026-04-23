// ── Buttons ──
function clearAll() {
  if (window.editor) window.editor.setValue('');
  clearOutput();
}

function clearOutput() {
  const output    = document.getElementById('output');
  const htmlFrame = document.getElementById('html-frame');
  output.style.display    = 'block';
  htmlFrame.style.display = 'none';
  output.innerHTML = '<span class="empty-msg">Output will appear here... Click ▶ Run</span>';
  hideInputBox();
}

function copyCode() {
  const code = window.editor ? window.editor.getValue() : '';
  navigator.clipboard.writeText(code).then(() => showToast('✅ Code copied!'));
}

function downloadCode() {
  const cur  = tabs.find(t => t.id === activeTabId);
  const code = window.editor ? window.editor.getValue() : '';
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
  a.download = cur ? cur.name : 'code.js';
  a.click();
}

function setRunBtn(enabled) {
  const btn       = document.getElementById('runBtn');
  btn.disabled    = !enabled;
  const span      = btn.querySelector('span');
  if (span) span.textContent = enabled ? 'Run' : 'Running...';
}

function showToast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = `position:fixed;bottom:40px;right:24px;background:#a6e3a1;
    color:#1e1e2e;padding:8px 18px;border-radius:8px;font-size:13px;font-weight:600;z-index:9999`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}

// ── Theme Toggle ──
let isLight = false;

function toggleTheme() {
  isLight = !isLight;
  const btn = document.getElementById('themeBtn');
  if (isLight) {
    document.body.classList.add('light');
    btn.textContent = '☀️';
    if (window.monaco) monaco.editor.setTheme('vs');
  } else {
    document.body.classList.remove('light');
    btn.textContent = '🌙';
    if (window.monaco) monaco.editor.setTheme('catppuccin');
  }
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
}

window.addEventListener('load', () => {
  if (localStorage.getItem('theme') === 'light') toggleTheme();
});

// ── Font Size ──
let currentFontSize = 14;

function increaseFontSize() {
  if (currentFontSize >= 24) return;
  currentFontSize++;
  if (window.editor) window.editor.updateOptions({ fontSize: currentFontSize });
  showToast('Font: ' + currentFontSize + 'px');
}

function decreaseFontSize() {
  if (currentFontSize <= 10) return;
  currentFontSize--;
  if (window.editor) window.editor.updateOptions({ fontSize: currentFontSize });
  showToast('Font: ' + currentFontSize + 'px');
}

// ── Full Screen ──
function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
    document.getElementById('fsBtn').textContent = '🗗';
  } else {
    document.exitFullscreen();
    document.getElementById('fsBtn').textContent = '⛶';
  }
}

// ── Shortcuts Panel ──
function toggleShortcuts() {
  const panel     = document.getElementById('shortcutsPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
}

// ── History ──
let executionHistory = JSON.parse(localStorage.getItem('execHistory') || '[]');

function toggleHistory() {
  const panel     = document.getElementById('historyPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) renderHistory();
}

function addToHistory(lang, code, output, error, time) {
  const entry = {
    id:        Date.now(),
    lang,
    code:      code.slice(0, 200),
    output:    output || '',
    error:     error  || '',
    time,
    timestamp: new Date().toLocaleString(),
  };
  executionHistory.unshift(entry);
  if (executionHistory.length > 50) executionHistory.pop();
  localStorage.setItem('execHistory', JSON.stringify(executionHistory));
}

function renderHistory() {
  const list = document.getElementById('historyList');
  if (!executionHistory.length) {
    list.innerHTML = '<div style="color:#45475a;font-size:13px;text-align:center;margin-top:40px">No history yet.</div>';
    return;
  }
  list.innerHTML = executionHistory.map(e => `
    <div style="background:#1e1e2e;border:0.5px solid #313244;border-radius:8px;padding:10px;margin-bottom:8px;cursor:pointer"
         onclick="loadFromHistory(${e.id})">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span style="font-size:11px;background:#313244;color:#cba6f7;padding:2px 8px;border-radius:20px">${e.lang.toUpperCase()}</span>
        <span style="font-size:11px;color:#45475a">${e.timestamp}</span>
      </div>
      <div style="font-family:monospace;font-size:11px;color:#6c7086;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e.code}</div>
      <div style="font-size:11px;color:${e.error ? '#f38ba8' : '#a6e3a1'};margin-top:4px">${e.error ? '✖ Error' : '✓ Success'} · ${e.time}</div>
    </div>
  `).join('');
}

function loadFromHistory(id) {
  const entry = executionHistory.find(e => e.id === id);
  if (!entry || !window.editor) return;
  window.editor.setValue(entry.code);
  toggleHistory();
  showToast('✅ Code loaded!');
}

function clearHistory() {
  executionHistory = [];
  localStorage.removeItem('execHistory');
  renderHistory();
  showToast('🗑 History cleared!');
}

// ── Snippets ──
const SNIPPETS = {
  javascript: [
    { name: 'Console Log',    code: 'console.log("Hello, World!");' },
    { name: 'For Loop',       code: 'for (let i = 0; i < 10; i++) {\n  console.log(i);\n}' },
    { name: 'Arrow Function', code: 'const greet = (name) => {\n  return `Hello, ${name}!`;\n};' },
    { name: 'Array Map',      code: 'const nums = [1,2,3,4,5];\nconst doubled = nums.map(n => n * 2);\nconsole.log(doubled);' },
    { name: 'Fetch API',      code: 'fetch("https://api.example.com/data")\n  .then(res => res.json())\n  .then(data => console.log(data));' },
  ],
  cpp: [
    { name: 'Hello World', code: '#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}' },
    { name: 'For Loop',    code: 'for (int i = 0; i < 10; i++) {\n    cout << i << endl;\n}' },
    { name: 'Vector',      code: '#include <vector>\nvector<int> v = {1,2,3};\nfor (int x : v) cout << x << " ";' },
    { name: 'Function',    code: 'int add(int a, int b) {\n    return a + b;\n}' },
  ],
  python: [
    { name: 'Hello World',       code: 'print("Hello, World!")' },
    { name: 'For Loop',          code: 'for i in range(10):\n    print(i)' },
    { name: 'List Comprehension',code: 'nums = [x**2 for x in range(10)]\nprint(nums)' },
    { name: 'Function',          code: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("World"))' },
  ],
  java: [
    { name: 'Hello World', code: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}' },
    { name: 'For Loop',    code: 'for (int i = 0; i < 10; i++) {\n    System.out.println(i);\n}' },
  ],
  c: [
    { name: 'Hello World', code: '#include <stdio.h>\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}' },
    { name: 'For Loop',    code: 'for (int i = 0; i < 10; i++) {\n    printf("%d\\n", i);\n}' },
  ],
  html: [
    { name: 'Basic Page', code: '<!DOCTYPE html>\n<html>\n<head><title>My Page</title></head>\n<body>\n  <h1>Hello!</h1>\n</body>\n</html>' },
    { name: 'Form',       code: '<form>\n  <input type="text" placeholder="Name">\n  <button>Submit</button>\n</form>' },
  ],
  css: [
    { name: 'Flexbox Center', code: '.container {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}' },
    { name: 'Card Style',     code: '.card {\n  background: white;\n  border-radius: 12px;\n  padding: 20px;\n  box-shadow: 0 4px 20px rgba(0,0,0,0.1);\n}' },
  ],
};

function toggleSnippets() {
  const panel     = document.getElementById('snippetsPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
  if (!isVisible) renderSnippets();
}

function renderSnippets(filter = '') {
  const lang     = tabs.find(t => t.id === activeTabId)?.language || 'javascript';
  const list     = SNIPPETS[lang] || [];
  const filtered = filter ? list.filter(s => s.name.toLowerCase().includes(filter.toLowerCase())) : list;
  const el       = document.getElementById('snippetsList');

  if (!filtered.length) {
    el.innerHTML = '<div style="color:#45475a;font-size:13px;text-align:center;margin-top:30px">No snippets found</div>';
    return;
  }

  el.innerHTML = filtered.map((s, i) => `
    <div style="background:#1e1e2e;border:0.5px solid #313244;border-radius:8px;padding:10px;margin-bottom:6px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span style="font-size:13px;font-weight:500;color:#cdd6f4">${s.name}</span>
        <button onclick="insertSnippet(${i})" style="background:#a6e3a1;color:#1e1e2e;border:none;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer">Insert</button>
      </div>
      <div style="font-family:monospace;font-size:11px;color:#6c7086;white-space:pre;overflow:hidden;max-height:50px">${s.code.slice(0,100)}</div>
    </div>
  `).join('');
}

function insertSnippet(index) {
  const lang    = tabs.find(t => t.id === activeTabId)?.language || 'javascript';
  const snippet = (SNIPPETS[lang] || [])[index];
  if (!snippet || !window.editor) return;
  const pos = window.editor.getPosition();
  window.editor.executeEdits('', [{
    range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
    text:  snippet.code,
  }]);
  window.editor.focus();
  toggleSnippets();
  showToast('✅ Snippet inserted!');
}

function filterSnippets(value) {
  renderSnippets(value);
}

// ── AI Assistant ──
function toggleAI() {
  const panel     = document.getElementById('aiPanel');
  const isVisible = panel.style.display === 'flex';
  panel.style.display = isVisible ? 'none' : 'flex';
}

async function askAI(action) {
  const result = document.getElementById('aiResult');
  const lang   = tabs.find(t => t.id === activeTabId)?.language || 'javascript';

  const selection    = window.editor.getSelection();
  const selectedText = window.editor.getModel().getValueInRange(selection);
  const code         = selectedText && selectedText.trim() !== ''
    ? selectedText
    : window.editor.getValue();

  if (!code || code.trim() === '') {
    result.innerHTML = '<div style="color:#f38ba8">❌ Please write some code first!</div>';
    return;
  }

  result.innerHTML = '<div style="color:#f9e2af">⏳ AI is thinking... Please wait...</div>';

  try {
    const res  = await fetch(`${BACKEND_URL}/ai`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ code, action, language: lang }),
    });
    const data = await res.json();
    if (data.success) {
      result.textContent = data.result;
    } else {
      result.innerHTML = `<div style="color:#f38ba8">❌ Error: ${data.error}</div>`;
    }
  } catch (err) {
    result.innerHTML = '<div style="color:#f38ba8">❌ Cannot connect to server!</div>';
  }
}

// ── Word Count ──
function updateWordCount() {
  if (!window.editor) return;
  const text  = window.editor.getValue();
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  const chars = text.length;
  const w = document.getElementById('st-words');
  const c = document.getElementById('st-chars');
  if (w) w.textContent = words + ' words';
  if (c) c.textContent = chars + ' chars';
}

// ── Keyboard shortcuts ──
document.addEventListener('keydown', e => {
  if (e.key === 'F11') { e.preventDefault(); toggleFullScreen(); }
  if (e.ctrlKey && e.key === '/') { e.preventDefault(); toggleShortcuts(); }
  if (e.ctrlKey && e.key === '=') { e.preventDefault(); increaseFontSize(); }
  if (e.ctrlKey && e.key === '-') { e.preventDefault(); decreaseFontSize(); }
});

// ── Resizer ──
const resizer    = document.getElementById('resizer');
const outputPane = document.getElementById('outputPane');
let   isResizing = false;

resizer.addEventListener('mousedown', () => {
  isResizing = true;
  document.body.style.cursor     = 'col-resize';
  document.body.style.userSelect = 'none';
});
document.addEventListener('mousemove', e => {
  if (!isResizing) return;
  const rect = document.querySelector('.workspace').getBoundingClientRect();
  const w    = rect.right - e.clientX;
  if (w > 200 && w < rect.width - 300) {
    outputPane.style.width = w + 'px';
    if (window.editor) window.editor.layout();
  }
});
document.addEventListener('mouseup', () => {
  isResizing = false;
  document.body.style.cursor = document.body.style.userSelect = '';
});