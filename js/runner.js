let pendingInputResolve = null;
let isRunning = false;
let abortController = null;

async function runCode() {
  if (isRunning) return;

  isRunning = true;
  abortController = new AbortController();

  hideInputBox();

  const code      = window.editor ? window.editor.getValue() : '';
  const lang      = tabs.find(t => t.id === activeTabId)?.language || 'javascript';
  const output    = document.getElementById('output');
  const htmlFrame = document.getElementById('html-frame');

  if (code.trim() === '') {
    output.style.display = 'block';
    htmlFrame.style.display = 'none';
    output.innerHTML = '<span class="out-error">⚠ Please write some code first!</span>';
    setRunBtn(true);
    isRunning = false;
    return;
  }

  output.innerHTML = '';

  if (lang === 'javascript') {
    output.style.display = 'block';
    htmlFrame.style.display = 'none';
    runJavaScript(code, output);
    isRunning = false;
    return;

  } else if (lang === 'html') {
    output.style.display = 'none';
    htmlFrame.style.display = 'block';
    const doc = htmlFrame.contentDocument || htmlFrame.contentWindow.document;
    doc.open(); doc.write(code); doc.close();
    isRunning = false;
    return;

  } else if (lang === 'css') {
    output.style.display = 'block';
    htmlFrame.style.display = 'none';
    output.innerHTML = `<span style="color:#cba6f7">💡 CSS Preview:</span><br><br>
      <iframe srcdoc="<style>${code.replace(/`/g,"'")}</style>
        <div style='padding:20px;font-family:sans-serif'>
          <h2>Heading</h2><p>Paragraph text.</p>
          <button>Button</button> <a href='#'>Link</a>
        </div>"
        style="width:100%;height:220px;border:none;background:white;border-radius:6px">
      </iframe>`;
    isRunning = false;
    return;

  } else if (BACKEND_LANGS.includes(lang)) {
    output.style.display = 'block';
    htmlFrame.style.display = 'none';
    await runWithBackend(code, lang, output);
  }
}

// ── Input box ──
function showInputBox() {
  const box = document.getElementById('interactiveInput');
  if (box) {
    box.style.display = 'flex';
    document.getElementById('userInputField')?.focus();
  }
}

function hideInputBox() {
  const box = document.getElementById('interactiveInput');
  if (box) box.style.display = 'none';
  const f = document.getElementById('userInputField');
  if (f) f.value = '';
}

function submitInput() {
  if (pendingInputResolve) {
    const val = document.getElementById('userInputField').value;
    hideInputBox();
    pendingInputResolve(val);
    pendingInputResolve = null;
  }
}

function handleUserInput(e) {
  if (e.key === 'Enter' && e.ctrlKey && pendingInputResolve) {
    submitInput();
  }
}

function getUserInput() {
  return new Promise(resolve => {
    pendingInputResolve = resolve;
    showInputBox();
  });
}

// ── JavaScript runner ──
function runJavaScript(code, output) {
  const logs = [];
  const orig = { log: console.log, warn: console.warn, error: console.error, info: console.info };

  console.log   = (...a) => { logs.push({type:'log', msg:a.map(stringify).join(' ')}); orig.log(...a); };
  console.warn  = (...a) => { logs.push({type:'warn', msg:a.map(stringify).join(' ')}); orig.warn(...a); };
  console.error = (...a) => { logs.push({type:'error', msg:a.map(stringify).join(' ')}); orig.error(...a); };
  console.info  = (...a) => { logs.push({type:'info', msg:a.map(stringify).join(' ')}); orig.info(...a); };

  const t0 = performance.now();
  try {
    new Function(code)();
    const ms = (performance.now() - t0).toFixed(2);

    if (logs.length === 0) {
      addLine(output, 'out-log', '✅ Code ran successfully! (No output)');
    } else {
      logs.forEach(l => {
        const cls = {log:'out-log', warn:'out-warn', error:'out-error', info:'out-info'}[l.type];
        const prefix = {log:'→', warn:'⚠', error:'✖', info:'ℹ'}[l.type];
        addLine(output, cls, `${prefix} ${l.msg}`);
      });
    }

    addLine(output, 'out-time', `⏱ Execution time: ${ms}ms`);
    addToHistory('javascript', code, logs.map(l=>l.msg).join('\n'), '', ms+'ms');

  } catch(err) {
    addLine(output, 'out-error', `❌ ${err.name}: ${err.message}`);
  }

  Object.assign(console, orig);
}

// ── Backend runner ──
async function runWithBackend(code, lang, output) {
  setRunBtn(false);
  output.innerHTML = '';
  addLine(output, 'out-log', `▶ Compiling ${LANG_NAMES[lang]}...`);

  try {
    // Step 1: compile check
    const res1 = await fetch(`${BACKEND_URL}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: lang, stdin: '' }),
      signal: abortController.signal
    });

    const data1 = await res1.json();

    if (data1.error && data1.error.trim() && !data1.output?.trim()) {
      output.innerHTML = '';
      data1.error.split('\n').forEach(line => {
        if (line.trim()) addLine(output, 'out-error', '✖ ' + line);
      });
      setRunBtn(true);
      isRunning = false;
      return;
    }

    // Step 2: input
    let stdin = '';
    if (needsInput(code, lang)) {
      addLine(output, 'out-info', 'ℹ Enter input below:');
      stdin = await getUserInput();
    }

    // Step 3: run
    output.innerHTML = '';
    addLine(output, 'out-log', stdin ? '▶ Running with input...' : '▶ Running...');

    const res2 = await fetch(`${BACKEND_URL}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: lang, stdin }),
      signal: abortController.signal
    });

    const data2 = await res2.json();

    if (data2.output?.trim()) {
      data2.output.split('\n').forEach(line => {
        if (line.trim()) addLine(output, 'out-log', '→ ' + line);
      });
    }

    if (data2.error?.trim()) {
      data2.error.split('\n').forEach(line => {
        if (line.trim()) addLine(output, 'out-error', '✖ ' + line);
      });
    }

    if (!data2.output?.trim() && !data2.error?.trim()) {
      addLine(output, 'out-log', '✅ Code ran successfully!');
    }

  } catch (err) {
    output.innerHTML = '';
    addLine(output, 'out-error', '❌ Cannot connect to server!');
  } finally {
    setRunBtn(true);
    isRunning = false;
  }
}

// ── helpers ──
function stringify(v) {
  if (typeof v === 'object' && v !== null) {
    try { return JSON.stringify(v, null, 2); } catch { return String(v); }
  }
  return String(v);
}

function addLine(container, cls, text) {
  const d = document.createElement('div');
  d.className = cls;
  d.textContent = text;
  container.appendChild(d);
}

function needsInput(code, lang) {
  const patterns = {
    c: /(scanf|gets|fgets)/,
    cpp: /(cin|getline)/,
    python: /(input\()/,
    java: /(Scanner|nextInt|nextLine|BufferedReader)/,
    javascript: /(prompt\()/
  };
  return patterns[lang]?.test(code);
}

// ── Stop ──
async function stopCode() {
  if (!isRunning) return;

  if (abortController) abortController.abort();

  try {
    await fetch(`${BACKEND_URL}/stop`, { method: 'POST' });
  } catch {}

  isRunning = false;
  hideInputBox();

  const output = document.getElementById('output');
  addLine(output, 'out-error', '🛑 Execution stopped');

  setRunBtn(true);
}