# VS Code 扩展开发完整指南

## 环境准备

## 安装 Yeoman 和 VS Code Extension Generator

```bash
npm install -g yo generator-code
```

## 创建你的第一个 VS Code 扩展

### 步骤 1：生成新的扩展项目

```bash
yo code
```

选择 "New Extension (TypeScript)" 选项，然后按照提示填写项目信息：

```
? What's your name? (your name)
? What's your email? (your email)
? What's your namespace (publisher name)? (your publisher name)
? What's the name of your extension? my-first-extension
? What's the name of your extension? My First Extension
? What's the description of your extension? My first VS Code extension
? Initialize a git repository? Yes
? Which package manager to use? npm
```

### 步骤 2：安装依赖

```bash
cd my-first-extension
npm install
```

### 步骤 3：打开项目

```bash
code .
```

## 项目结构详解

一个典型的 VS Code 扩展项目包含以下文件和目录：

```
my-first-extension/
├── src/
│   └── extension.ts           # 扩展的主要入口点
├── out/                       # TypeScript 编译后的 JavaScript 文件
├── package.json              # 扩展的元数据和配置
├── tsconfig.json             # TypeScript 编译配置
├── README.md                 # 扩展说明文档
├── CHANGELOG.md              # 更新日志
├── vsc-extension-quickstart.md # VS Code 扩展开发入门指南
├── .gitignore               # Git 忽略规则
└── node_modules/            # NPM 包依赖
```

### package.json 详解

这是扩展的核心配置文件，定义了扩展的元数据和功能：

```json
{
  "name": "my-first-extension",         // 扩展名
  "displayName": "My First Extension",  // 显示名称
  "description": "My first VS Code extension", // 描述
  "version": "0.0.1",                  // 版本号
  "engines": {
    "vscode": "^1.80.0"                // 最低 VS Code 版本要求
  },
  "categories": ["Other"],             // 分类
  "activationEvents": [                // 激活事件
    "onCommand:my-first-extension.helloWorld"
  ],
  "main": "./out/extension.js",        // 主入口文件
  "contributes": {                     // 扩展功能贡献
    "commands": [{
      "command": "my-first-extension.helloWorld",
      "title": "Hello World"
    }]
  },
  "scripts": {                         // npm 脚本
    "compile": "tsc -p ./",
    "watch": "tsc -watch -p ./"
  },
  "devDependencies": {                 // 开发依赖
    "@types/vscode": "^1.80.0",
    "typescript": "^5.0.0"
  }
}
```

### src/extension.ts 详解

这是扩展的主要逻辑文件，包含两个核心函数：

```typescript
import * as vscode from 'vscode';

// 当扩展被激活时调用
export function activate(context: vscode.ExtensionContext) {
  // 注册命令
  let disposable = vscode.commands.registerCommand('my-first-extension.helloWorld', () => {
    // 命令的具体实现
    vscode.window.showInformationMessage('Hello World from my-first-extension!');
  });

  // 添加到订阅列表，以便在扩展停用时清理资源
  context.subscriptions.push(disposable);
}

// 当扩展被停用时调用
export function deactivate() {}
```

## 开发你的扩展

### 编译扩展

```bash
npm run compile    # 编译一次
npm run watch     # 监听模式，自动编译
```

### 调试扩展

1. 在 VS Code 中打开扩展项目
2. 按 F5 或点击"运行和调试"面板中的"启动扩展"
3. VS Code 会启动一个扩展开发宿主窗口
4. 在这个窗口中测试你的扩展

### 扩展示例：JSON 转 PHP 数组

下面是一个更复杂的示例，展示了如何将选中的 JSON 文本转换为 PHP 数组（类似于你项目中的功能）：

```typescript
import * as vscode from 'vscode';

// 将 JSON 对象转换为 PHP 数组
function jsonToPhpArray(obj: any, indentLevel: number = 0): string {
    const indent = '    '.repeat(indentLevel);
    const nextIndent = '    '.repeat(indentLevel + 1);

    if (obj === null) return 'null';
    if (typeof obj === 'boolean') return obj ? 'true' : 'false';
    if (typeof obj === 'number') return String(obj);
    if (typeof obj === 'string') {
        const escaped = obj.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return `'${escaped}'`;
    }
    if (Array.isArray(obj)) {
        if (obj.length === 0) return '[]';
        const items = obj.map(item => nextIndent + jsonToPhpArray(item, indentLevel + 1));
        return '[\n' + items.join(',\n') + ',\n' + indent + ']';
    }
    if (typeof obj === 'object') {
        const keys = Object.keys(obj);
        if (keys.length === 0) return '[]';
        const items = keys.map(key => {
            const keyStr = `'${key.replace(/'/g, "\\'")}'`;
            const valueStr = jsonToPhpArray(obj[key], indentLevel + 1);
            return `${nextIndent}${keyStr} => ${valueStr}`;
        });
        return '[\n' + items.join(',\n') + ',\n' + indent + ']';
    }
    return 'null';
}

export function activate(context: vscode.ExtensionContext) {
    // 注册 JSON 转 PHP 命令
    const convertJsonToPhp = vscode.commands.registerTextEditorCommand(
        'my-first-extension.jsonToPhp', 
        (editor, edit) => {
            const selection = editor.selection;
            const text = editor.document.getText(selection);
        
            if (!text.trim()) {
                vscode.window.showWarningMessage('No JSON selected');
                return;
            }
        
            try {
                const parsed = JSON.parse(text);
                const phpArray = jsonToPhpArray(parsed) + ';';
                edit.replace(selection, phpArray);
                vscode.window.showInformationMessage('✅ JSON → PHP Array');
            } catch (e) {
                vscode.window.showErrorMessage('❌ Invalid JSON');
            }
        }
    );

    context.subscriptions.push(convertJsonToPhp);
}

export function deactivate() {}
```

同时，更新 [package.json](file:///d:/phpEnv/www/oracle.test/plug-in/json-to-php-array/package.json) 以添加新命令和上下文菜单项：

```json
{
  "contributes": {
    "commands": [
      {
        "command": "my-first-extension.helloWorld",
        "title": "Hello World"
      },
      {
        "command": "my-first-extension.jsonToPhp",
        "title": "Convert JSON to PHP Array"
      }
    ],
    "menus": {
      "editor/context": [
        {
          "command": "my-first-extension.jsonToPhp",
          "when": "editorHasSelection",
          "group": "navigation"
        }
      ]
    }
  }
}
```

## 打包和发布扩展

### 安装 vsce

```bash
npm install -g vsce
```

### 打包扩展

```bash
vsce package
```

这将生成一个 `.vsix` 文件，你可以将其安装到 VS Code 中。

### 发布到市场

1. 创建一个发布者账户：

```bash
vsce create-publisher <publisher-name>
```

2. 登录：

```bash
vsce login <publisher-name>
```

3. 发布：

```bash
vsce publish
```

## 重要配置说明

### tsconfig.json 配置

```json
{
  "compilerOptions": {
    "module": "commonjs",        // 模块系统
    "target": "ES2020",          // 目标 ECMAScript 版本
    "lib": ["ES2020"],          // 引入的库
    "outDir": "out",            // 输出目录
    "sourceMap": true,          // 生成源映射
    "strict": true,             // 严格模式
    "rootDir": "src",           // 源码根目录
    "esModuleInterop": true     // ES 模块互操作性
  },
  "include": ["src"]           // 包含的源码目录
}
```

### 常用 activationEvents

- `onCommand:command.name` - 当命令被调用时
- `onLanguage:languageId` - 当特定语言文件被打开时
- `onDebug` - 当调试会话开始时
- `workspaceContains:filename` - 当工作区包含特定文件时
- `*` - VS Code 启动时立即激活

## 调试技巧

1. 使用内置的调试控制台：

```typescript
console.log("Debug message");  // 输出到调试控制台
```

2. 使用断点调试：在代码行号左侧点击设置断点，然后按 F5 启动调试
3. 检查扩展主机日志：

   - 命令面板 (`Ctrl+Shift+P`) -> "Developer: Reload Window"
   - 查看 "Extension Host" 输出面板

## 测试扩展

VS Code 提供了强大的测试框架，可以在 `test/` 目录下创建测试：

```bash
npm install -g @vscode/test-electron
```

## 最佳实践

1. **保持轻量级**：只在必要时激活扩展
2. **性能优先**：避免阻塞 UI 线程
3. **错误处理**：优雅地处理异常情况
4. **国际化**：支持多语言
5. **文档完善**：提供清晰的使用说明

## 常见问题解决

1. **扩展无法加载**：检查 VS Code 版本是否满足最低要求
2. **命令不显示**：确认 activationEvents 配置正确
3. **权限问题**：确保在正确的目录中运行命令

通过以上步骤，你就可以成功创建、开发和发布自己的 VS Code 扩展了！
