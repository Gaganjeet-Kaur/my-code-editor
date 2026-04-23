require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs' } });

require(['vs/editor/editor.main'], function () {

  monaco.editor.defineTheme('catppuccin', {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'comment',  foreground: '6c7086', fontStyle: 'italic' },
      { token: 'keyword',  foreground: 'cba6f7', fontStyle: 'bold'   },
      { token: 'string',   foreground: 'a6e3a1' },
      { token: 'number',   foreground: 'fab387' },
      { token: 'type',     foreground: '89dceb' },
      { token: 'function', foreground: '89b4fa' },
      { token: 'variable', foreground: 'cdd6f4' },
      { token: 'operator', foreground: '89dceb' },
    ],
    colors: {
      'editor.background':                 '#1e1e2e',
      'editor.foreground':                 '#cdd6f4',
      'editorLineNumber.foreground':       '#45475a',
      'editorLineNumber.activeForeground': '#cba6f7',
      'editor.lineHighlightBackground':    '#24243e',
      'editorCursor.foreground':           '#f5c2e7',
      'editor.selectionBackground':        '#45475a88',
      'editorBracketMatch.background':     '#45475a66',
      'editorBracketMatch.border':         '#cba6f7',
      'editorError.foreground':            '#f38ba8',
      'editorWarning.foreground':          '#f9e2af',
      'editorSuggestWidget.background':    '#181825',
      'editorSuggestWidget.border':        '#313244',
      'editorSuggestWidget.selectedBackground': '#313244',
      'editorHoverWidget.background':      '#181825',
      'editorHoverWidget.border':          '#313244',
    }
  });

  // Load from autosave
  loadFromLocalStorage();

  const cur = tabs.find(t => t.id === activeTabId) || tabs[0];

  window.editor = monaco.editor.create(document.getElementById('monaco-container'), {
    value:            cur.content,
    language:         getMonacoLang(cur.language),
    theme:            'catppuccin',
    fontSize:         14,
    fontFamily:       "'Cascadia Code','Fira Code','Courier New',monospace",
    fontLigatures:    true,
    lineNumbers:      'on',
    minimap:          { enabled: true },
    wordWrap:         'on',
    automaticLayout:  true,
    tabSize:          2,
    scrollBeyondLastLine:       false,
    smoothScrolling:            true,
    cursorBlinking:             'smooth',
    cursorSmoothCaretAnimation: true,
    bracketPairColorization:    { enabled: true },
    suggest: {
      showKeywords:  true,
      showSnippets:  true,
      showFunctions: true,
      showVariables: true,
      showClasses:   true,
      showModules:   true,
      showProperties:true,
    },
    inlineSuggest:       { enabled: true, mode: 'subwordSmart' },
    quickSuggestions:    { other: true, comments: true, strings: true },
    quickSuggestionsDelay: 50,
    parameterHints:      { enabled: true, cycle: true },
    autoClosingBrackets: 'always',
    autoClosingQuotes:   'always',
    autoIndent:          'full',
    formatOnPaste:       true,
    formatOnType:        true,
    tabCompletion:       'on',
    wordBasedSuggestions:'allDocuments',
    hover:               { enabled: true, delay: 300, sticky: true },
    folding:             true,
    renderLineHighlight: 'all',
    matchBrackets:       'always',
    linkedEditing:       true,
    renderValidationDecorations: 'on',
  });

  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation:   false,
  });

  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target:               monaco.languages.typescript.ScriptTarget.Latest,
    allowNonTsExtensions: true,
    checkJs:              true,
    allowJs:              true,
  });

  window.editor.onDidChangeCursorPosition(e => {
    document.getElementById('st-pos').textContent =
      `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
  });

  window.editor.onDidChangeModelContent(() => {
    document.getElementById('st-lines').textContent =
      window.editor.getModel().getLineCount() + ' lines';
    updateWordCount();
  });

  window.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, runCode);
  window.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,  downloadCode);
  window.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF,
    () => window.editor.getAction('actions.find').run());
  window.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyH,
    () => window.editor.getAction('editor.action.startFindReplaceAction').run());
  window.editor.addCommand(
    monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
    () => window.editor.getAction('editor.action.formatDocument').run()
  );

  renderTabs();
  updateStatusLang(cur.language);
  updateWordCount();
});