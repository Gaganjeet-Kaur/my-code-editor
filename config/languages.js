const BACKEND_URL = 'http://localhost:5000';

const LANG_EXT = {
  javascript: 'js',
  html:       'html',
  css:        'css',
  cpp:        'cpp',
  c:          'c',
  java:       'java',
  python:     'py',
};

const LANG_NAMES = {
  javascript: 'JavaScript',
  html:       'HTML',
  css:        'CSS',
  cpp:        'C++',
  c:          'C',
  java:       'Java',
  python:     'Python',
};

const BACKEND_LANGS = ['cpp', 'c', 'java', 'python'];

const STARTER_CODE = {
  javascript: '// JavaScript\nconsole.log("Hello, World!");\nconsole.log("2 + 2 =", 2 + 2);\n',
  html:       '<!DOCTYPE html>\n<html>\n<head>\n  <title>My Page</title>\n</head>\n<body>\n  <h1>Hello, World!</h1>\n  <p>This is my page.</p>\n</body>\n</html>\n',
  css:        '/* CSS Preview */\nbody {\n  background: #f0f4ff;\n  font-family: sans-serif;\n}\nh1 {\n  color: #6c63ff;\n}\n',
  cpp:        '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    cout << "2 + 2 = " << 2 + 2 << endl;\n    return 0;\n}\n',
  c:          '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    printf("2 + 2 = %d\\n", 2 + 2);\n    return 0;\n}\n',
  java:       'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n        System.out.println("2 + 2 = " + (2 + 2));\n    }\n}\n',
  python:     '# Python\nprint("Hello, World!")\nprint("2 + 2 =", 2 + 2)\n',
};