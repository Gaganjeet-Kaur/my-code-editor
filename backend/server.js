const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
let currentProcess = null;
const fs = require('fs');
const path = require('path');
const os = require('os');
const dotenv = require('dotenv')
const app = express();
app.use(cors());
app.use(express.json());
dotenv.config();
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
// ── Helper: random temp file ──
function tempFile(ext) {
  return path.join(os.tmpdir(), `code_${Date.now()}.${ext}`);
}

// ── Helper: run a shell command ──
function runCommand(cmd, timeout = 10000) {
  return new Promise((resolve) => {
    currentProcess = exec(cmd, { timeout }, (err, stdout, stderr) => {
      currentProcess = null; // clear after done

      resolve({
        stdout: stdout || '',
        stderr: stderr || err?.message || '',
        success: !err,
      });
    });
  });
}

// ── Main run endpoint ──
app.post('/run', async (req, res) => {
  const { code, language, stdin = '' } = req.body;

  if (!code || !language) {
    return res.json({ success: false, error: 'Code or language missing' });
  }

  let result;

  try {
    if (language === 'python') {
      result = await runPython(code, stdin);
    } else if (language === 'cpp') {
      result = await runCpp(code, stdin);
    } else if (language === 'c') {
      result = await runC(code, stdin);
    } else if (language === 'java') {
      result = await runJava(code, stdin);
    } else {
      return res.json({ success: false, error: 'Language not supported' });
    }

    res.json({ ...result });

  } catch (err) {
    console.log("AI ERROR:", err); // 🔥 ADD THIS
    res.json({ success: false, error: err.message });
  }
});

// ── Python ──
async function runPython(code, stdin) {
  const file = tempFile('py');
  const stdinFile = tempFile('txt');
  fs.writeFileSync(file, code);
  fs.writeFileSync(stdinFile, stdin || '');

  const cmd = `python "${file}" < "${stdinFile}"`;
  const r = await runCommand(cmd);

  try { fs.unlinkSync(file); } catch (e) { }
  try { fs.unlinkSync(stdinFile); } catch (e) { }

  return { success: r.success, output: r.stdout, error: r.stderr };
}

// ── C++ ──
async function runCpp(code, stdin) {
  const srcFile = tempFile('cpp');
  const outFile = srcFile.replace('.cpp', '.exe');
  fs.writeFileSync(srcFile, code);

  const compile = await runCommand(`g++ "${srcFile}" -o "${outFile}"`);
  try { fs.unlinkSync(srcFile); } catch (e) { }

  if (!compile.success) {
    return { success: false, output: '', error: compile.stderr };
  }

  const stdinFile = tempFile('txt');
  fs.writeFileSync(stdinFile, stdin || '');

  const cmd = `"${outFile}" < "${stdinFile}"`;
  const run = await runCommand(cmd);

  try { fs.unlinkSync(outFile); } catch (e) { }
  try { fs.unlinkSync(stdinFile); } catch (e) { }

  return { success: run.success, output: run.stdout, error: run.stderr };
}

// ── C ──
async function runC(code, stdin) {
  const srcFile = tempFile('c');
  const outFile = srcFile.replace('.c', '.exe');
  fs.writeFileSync(srcFile, code);

  const compile = await runCommand(`gcc "${srcFile}" -o "${outFile}"`);
  try { fs.unlinkSync(srcFile); } catch (e) { }

  if (!compile.success) {
    return { success: false, output: '', error: compile.stderr };
  }

  const stdinFile = tempFile('txt');
  fs.writeFileSync(stdinFile, stdin || '');

  const cmd = `"${outFile}" < "${stdinFile}"`;
  const run = await runCommand(cmd);

  try { fs.unlinkSync(outFile); } catch (e) { }
  try { fs.unlinkSync(stdinFile); } catch (e) { }

  return { success: run.success, output: run.stdout, error: run.stderr };
}

// ── Java ──
async function runJava(code, stdin) {
  const tmpDir = path.join(os.tmpdir(), `java_${Date.now()}`);
  const stdinFile = tempFile('txt');
  fs.mkdirSync(tmpDir);

  const srcFile = path.join(tmpDir, 'Main.java');
  fs.writeFileSync(srcFile, code);
  fs.writeFileSync(stdinFile, stdin || '');

  const compile = await runCommand(`javac "${srcFile}"`);
  if (!compile.success) {
    fs.rmSync(tmpDir, { recursive: true });
    try { fs.unlinkSync(stdinFile); } catch (e) { }
    return { success: false, output: '', error: compile.stderr };
  }

  const cmd = `java -cp "${tmpDir}" Main < "${stdinFile}"`;
  const run = await runCommand(cmd);

  fs.rmSync(tmpDir, { recursive: true });
  try { fs.unlinkSync(stdinFile); } catch (e) { }

  return { success: run.success, output: run.stdout, error: run.stderr };
}

// ── Local AI helper - generates responses without external API ──
function generateLocalResponse(code, action, language) {
  const lines = code.split('\n');
  const nonEmptyLines = lines.filter(l => l.trim());
  const codeLength = code.length;
  
  const responses = {
    explain: () => {
      return `## Code Explanation\n\nThis ${language} code contains ${nonEmptyLines.length} lines of logic.\n\nKey observations:\n1. The code starts with: "${lines[0]?.substring(0, 50)}..."\n2. It appears to be handling: ${codeLength} characters of logic\n3. Language detected: ${language}\n\nTo get detailed analysis, please configure a valid HuggingFace API token with Inference permissions.`;
    },
    fix: () => {
      return `## Potential Issues\n\nAnalyzing ${language} code (${nonEmptyLines.length} lines):\n\nCommon issues to check:\n1. Syntax errors\n2. Memory management\n3. Logic flow\n4. Edge cases\n\nFor detailed bug analysis, enable HuggingFace API access.`;
    },
    improve: () => {
      return `## Performance Improvements\n\nFor ${language} code (${codeLength} chars):\n\nGeneral optimization tips:\n1. Reduce nested loops\n2. Use efficient data structures\n3. Minimize memory allocations\n4. Consider algorithmic improvements\n\nFor AI-powered suggestions, configure HuggingFace token.`;
    },
    comment: () => {
      return `// ${language} Code Comments\n// Lines: ${nonEmptyLines.length}\n// \n// Step 1: Initial setup and variable declaration\n${lines.slice(0, 3).map(l => '// ' + (l.trim() ? l.trim().substring(0, 60) : '')).join('\n')}\n// ...\n// Step N: Final operations`;
    }
  };

  return responses[action]?.() || 'Unable to generate response';
}

// ── AI Assistant endpoint using OpenRouter ──
app.post('/ai', async (req, res) => {
  const { code, action, language } = req.body;

  if (!code || !action) {
    return res.json({ success: false, error: 'Code or action missing' });
  }

  console.log('=== AI REQUEST ===');
  console.log('Token present:', !!OPENROUTER_API_KEY);
  console.log('Action:', action);
  console.log('Language:', language);

  // If no API key, use local fallback
  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
    console.log('No valid OpenRouter API key, using local generator');
    const localResponse = generateLocalResponse(code, action, language);
    return res.json({ 
      success: true, 
      result: localResponse,
      source: 'local',
      note: 'API key not configured. Please set OPENROUTER_API_KEY in .env file.'
    });
  }

  // Try OpenRouter API
  try {
    const prompts = {
      explain: `Explain this ${language} code in simple English step by step:\n\n${code}`,
      fix: `Find and fix bugs in this ${language} code. Show fixed code and explain the issues:\n\n${code}`,
      improve: `Improve this ${language} code for better performance and readability:\n\n${code}`,
      comment: `Add helpful comments to this ${language} code:\n\n${code}`
    };

    console.log('Calling OpenRouter API...');
    
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5000',
        'X-Title': 'CodeEditor Pro'
      },
      body: JSON.stringify({
        model: 'openrouter/auto',
        messages: [
          {
            role: 'system',
            content: 'You are an expert code assistant. Provide concise, practical code analysis and improvements.'
          },
          {
            role: 'user',
            content: prompts[action]
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    console.log(`Response status: ${response.status}`);
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('API Error:', errorData);
      throw new Error(`API Error ${response.status}: ${errorData.substring(0, 200)}`);
    }

    const data = await response.json();
    console.log('✅ Success with OpenRouter API');
    
    const result = data.choices?.[0]?.message?.content;
    if (result) {
      return res.json({ success: true, result, source: 'openrouter' });
    } else {
      throw new Error('No content in API response');
    }

  } catch (err) {
    console.error('OpenRouter API error:', err.message);
    
    // Fallback to local response
    const localResponse = generateLocalResponse(code, action, language);
    res.json({ 
      success: true, 
      result: localResponse,
      source: 'local',
      error: `API Error (${err.message}). Showing local analysis instead.`
    });
  }
});

app.post('/stop', (req, res) => {
  if (currentProcess) {
    currentProcess.kill(); // 🔥 process kill
    currentProcess = null;
    return res.json({ success: true, message: "Stopped" });
  }

  res.json({ success: false, message: "No process running" });
});

// ── Diagnostic endpoint to test OpenRouter connectivity ──
app.get('/diagnostic', async (req, res) => {
  console.log('\n=== OPENROUTER API DIAGNOSTIC ===');
  
  const diagnostics = {
    apiKeyConfigured: !!OPENROUTER_API_KEY && OPENROUTER_API_KEY !== 'your_openrouter_api_key_here',
    apiKeyPrefix: OPENROUTER_API_KEY?.substring(0, 10) || 'NOT SET',
    timestamp: new Date().toISOString()
  };

  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
    diagnostics.status = 'NOT CONFIGURED';
    diagnostics.message = 'Please set OPENROUTER_API_KEY in .env file';
    diagnostics.instructions = 'Get a free API key at https://openrouter.ai/keys';
    return res.json(diagnostics);
  }

  try {
    console.log('Testing OpenRouter API connectivity...');
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      },
      timeout: 5000
    });

    const data = await response.json();
    diagnostics.status = response.ok ? 'CONNECTED' : 'ERROR';
    diagnostics.responseStatus = response.status;
    diagnostics.modelsAvailable = response.ok ? (Array.isArray(data.data) ? data.data.length : 'unknown') : 'N/A';
    
    if (!response.ok) {
      diagnostics.error = data.error?.message || 'API error';
    } else {
      diagnostics.message = 'Connected to OpenRouter successfully!';
    }
  } catch (err) {
    diagnostics.status = 'ERROR';
    diagnostics.error = err.message;
  }

  console.log('Diagnostic results:', diagnostics);
  res.json(diagnostics);
});

// ── Serve frontend ──
app.use(express.static(path.join(__dirname, '..')));

// ── Start server ──
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});