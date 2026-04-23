# ⚡ CodeEditor

A lightweight, browser-based code editor with real-time execution support for multiple programming languages. Built with the **Monaco Editor** (the engine powering VS Code) and a minimal Node.js backend for server-side code execution.

---

## ✨ Features

- 🖊️ **Monaco Editor** — Full-featured code editor with syntax highlighting, IntelliSense, bracket matching, and minimap
- 🎨 **Custom Catppuccin Theme** — A beautiful dark theme with a curated color palette
- 🗂️ **Multi-Tab Support** — Open and manage multiple files simultaneously, each with its own language
- 🌐 **7 Languages Supported** — JavaScript, HTML, CSS, C++, C, Java, Python
- ▶️ **Instant Code Execution**
  - JavaScript runs directly in the browser (no server needed)
  - HTML renders live in an embedded iframe
  - CSS previews in a sandboxed iframe with sample markup
  - C++, C, Java, and Python execute via a backend Node.js server
- ⌨️ **Keyboard Shortcuts** — `Ctrl+Enter` to run, `Ctrl+S` to download
- 📋 **Utility Actions** — Copy to clipboard, download file, clear editor/output
- 📥 **stdin Support** — Provide program input for backend-executed languages
- 📐 **Resizable Panes** — Drag the divider to resize the editor and output panels
- 📊 **Status Bar** — Live cursor position, line count, and active language display

---

## 📁 Project Structure

```
my-code-editor/
├── index.html              # Main HTML shell / UI layout
├── css/
│   ├── style.css           # Base / reset styles
│   ├── theme.css           # Color tokens, topbar, statusbar, buttons
│   └── layout.css          # Workspace, editor/output pane, resizer, tabs
├── js/
│   ├── editor.js           # Monaco editor initialization & custom theme
│   ├── tabs.js             # Tab management (add, switch, close, rename)
│   ├── runner.js           # Code execution logic (browser & backend)
│   └── ui.js               # UI utilities (copy, download, clear, resize, toast)
├── config/
│   └── languages.js        # Language metadata, file extensions, starter snippets
└── backend/
    ├── server.js           # Express server — compiles & runs C++/C/Java/Python
    ├── package.json        # Backend dependencies (express, cors)
    └── node_modules/       # Installed npm packages
```

---

## 🚀 Getting Started

### Prerequisites

| Tool | Purpose |
|------|---------|
| **Node.js** (v16+) | Running the backend server |
| **Python** | Executing Python code |
| **GCC / G++** | Executing C and C++ code |
| **JDK** | Executing Java code |
| A modern **web browser** | Running the frontend |

> JavaScript, HTML, and CSS execute entirely in the browser — no backend required for those languages.

---

### 1. Install backend dependencies

```bash
cd backend
npm install
```

### 2. Start the backend server

```bash
node server.js
```

The server will start at **http://localhost:3000**.

### 3. Open the editor

Open `index.html` directly in your browser, or serve it with any static file server:

```bash
# Using Python
python -m http.server 8080

# Using Node.js (npx)
npx serve .
```

Then navigate to `http://localhost:8080`.

---

## 🧩 How It Works

### Frontend

| File | Responsibility |
|------|---------------|
| `editor.js` | Bootstraps Monaco via CDN, applies the Catppuccin theme, registers keyboard shortcuts, and wires cursor/content change events to the status bar |
| `tabs.js` | Manages an in-memory array of tab objects. Each tab stores its `id`, `name`, `language`, and `content`. Switching tabs saves the current editor content back to the tab state |
| `runner.js` | Dispatches executions by language. JS runs via `new Function()` with a console intercept; HTML writes to an iframe; CSS renders in a sandboxed iframe; compiled languages POST to the backend |
| `ui.js` | Handles copy, download, clear operations, the toast notification system, and the drag-to-resize panel splitter |
| `config/languages.js` | Single source of truth for language IDs, file extensions, display names, backend language list, and starter code snippets |

### Backend (`backend/server.js`)

An **Express** server exposes a single endpoint:

```
POST /run
Body: { code: string, language: string, stdin?: string }
```

For each language, the server:
1. Writes the code to a temporary file in the OS temp directory
2. Compiles it (C, C++, Java) or invokes the interpreter (Python)
3. Pipes optional stdin to the process
4. Returns `{ success, output, error }` as JSON
5. Cleans up all temporary files

Execution has a **10-second timeout** to prevent long-running or infinite-loop programs from hanging the server.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + Enter` | Run current code |
| `Ctrl + S` | Download current file |

---

## 🔧 Configuration

All language-related settings live in `config/languages.js`:

- **`BACKEND_URL`** — Change this if your backend runs on a different host/port (default: `http://localhost:3000`)
- **`BACKEND_LANGS`** — List of languages that require the backend server
- **`STARTER_CODE`** — Default code snippets loaded when a new tab is created
- **`LANG_EXT`** — Maps language IDs to file extensions for download/tab naming

---

## 📦 Dependencies

### Frontend
| Dependency | Version | Source |
|-----------|---------|--------|
| Monaco Editor | 0.44.0 | CDN (jsDelivr) |

### Backend
| Package | Version | Purpose |
|---------|---------|---------|
| `express` | ^5.2.1 | HTTP server & routing |
| `cors` | ^2.8.6 | Cross-origin request handling |

---

## ⚠️ Notes & Limitations

- **Security**: The backend executes arbitrary user code using `child_process.exec`. This is intended for **local/personal use only**. Do **not** expose this server to the internet without proper sandboxing.
- **Windows**: Temporary executables for C/C++ are compiled as `.exe` files. The backend is compatible with both Windows and Unix-like systems.
- **Java**: The public class in your Java code **must** be named `Main`, as the server compiles to `Main.java`.
- **stdin**: stdin is passed via `echo "..."  | program`. Multi-line or complex stdin may need adjustments to the backend piping logic.
