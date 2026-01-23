import * as vscode from 'vscode';
import * as path from 'path';
import { readConfig, writeConfig, AppEntry } from './configManager';
import { launchApp } from './launcher';
// ========== JSON → PHP ==========
function jsonToPhpArray(obj: any, indentLevel: number = 0): string {
    const indent = '    '.repeat(indentLevel);
    const nextIndent = '    '.repeat(indentLevel + 1);

    if (obj === null) {
        return 'null';
    }
    if (typeof obj === 'boolean') {
        return obj ? 'true' : 'false';
    }
    if (typeof obj === 'number') {
        return String(obj);
    }
    if (typeof obj === 'string') {
        const escaped = obj.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return `'${escaped}'`;
    }
    if (Array.isArray(obj)) {
        if (obj.length === 0) {
            return '[]';
        }
        const items = obj.map(item => nextIndent + jsonToPhpArray(item, indentLevel + 1));
        return '[\n' + items.join(',\n') + ',\n' + indent + ']';
    }
    if (typeof obj === 'object') {
        const keys = Object.keys(obj);
        if (keys.length === 0) {
            return '[]';
        }
        const items = keys.map(key => {
            // ✅ 所有键都加单引号！
            const keyStr = `'${key.replace(/'/g, "\\'")}'`;
            const valueStr = jsonToPhpArray(obj[key], indentLevel + 1);
            return `${nextIndent}${keyStr} => ${valueStr}`;
        });
        return '[\n' + items.join(',\n') + ',\n' + indent + ']';
    }
    return 'null';
}

// 判断是否为有效的时间戳（支持秒和毫秒）
function isTimestamp(str: string): boolean {
    const num = Number(str.trim());
    if (isNaN(num)) {
        return false;
    }
    // 毫秒时间戳：13位（如 1735704000000）
    // 秒时间戳：10位（如 1735704000）
    const len = Math.floor(num).toString().length;
    if (len === 10 || len === 13) {
        const date = new Date(len === 10 ? num * 1000 : num);
        return !isNaN(date.getTime());
    }
    return false;
}

// 安全解析时间字符串（支持多种格式）
function parseToTimestamp(datetimeStr: string): { "ms": number; sec: number } | null {
    // 补全常见格式
    let fixedStr = datetimeStr.trim();

    // 如果只有日期，补上时间
    if (/^\d{4}-\d{2}-\d{2}$/.test(fixedStr)) {
        fixedStr += ' 00:00:00';
    }

    // 尝试解析
    const date = new Date(fixedStr);

    if (isNaN(date.getTime())) {
        // 尝试 ISO 格式（兼容 Safari）
        const iso = fixedStr.replace(' ', 'T');
        const date2 = new Date(iso);
        if (!isNaN(date2.getTime())) {
            return null;    
        }
        return null;
    }
    const ms = date.getTime();
    const sec = Math.floor(ms / 1000); // 秒级时间戳（如：1737648000）
    return { ms, sec };
}

// 时间戳转本地可读时间（格式：YYYY-MM-DD HH:mm:ss）
function timestampToReadable(ts: number): string {
    const date = new Date(ts);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
//一键启动程序
function openConfigPanel(context: vscode.ExtensionContext) {
    const panel = vscode.window.createWebviewPanel(
        'appManager',
        '程序管理',
        vscode.ViewColumn.One,
        {
            enableScripts: true,
            retainContextWhenHidden: true
        }
    );

    panel.webview.html = getWebviewContent(panel.webview,context);

    panel.webview.onDidReceiveMessage(message => {
        switch (message.type) {
            case 'load':
                panel.webview.postMessage({ type: 'config', data: readConfig() });
                break;
            case 'save':
                writeConfig(message.data);
                vscode.window.showInformationMessage('配置已保存');
                break;
        }
    });
}

function launchAllApps() {
    const apps = readConfig().filter(a => a.enabled);
    if (apps.length === 0) {
        vscode.window.showWarningMessage('没有启用的程序');
        return;
    }
    apps.forEach(app => launchApp(app));
    vscode.window.showInformationMessage(`已启动  $ {apps.length} 个程序`);
}

function getWebviewContent(webview: vscode.Webview, context: vscode.ExtensionContext) {
    const scriptPath = webview.asWebviewUri(vscode.Uri.file(
        path.join(context.extensionPath, 'media', 'app-manager.js')
    ));

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 20px; }
    .app-item { border: 1px solid #ddd; padding: 10px; margin: 10px 0; border-radius: 4px; }
    input, button { padding: 6px 10px; margin: 5px; }
    button { background: #007acc; color: white; border: none; border-radius: 4px; cursor: pointer; }
    button:hover { background: #005a9e; }
    button.delete { background: #d13438; }
  </style>
</head>
<body>
  <h2>一键启动程序管理</h2>
  <div id="appList"></div>
  <button onclick="addApp()">+ 添加程序</button>
  <button onclick="saveConfig()">保存配置</button>

  <script src=" $ {scriptPath}"></script>
</body>
</html>`;
}
// ========== 激活函数 ==========
export function activate(context: vscode.ExtensionContext) {
    // JSON → PHP
    const toPhp = vscode.commands.registerTextEditorCommand('tools.jsonToPhpArray', (editor, edit) => {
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
    });

    // 时间 → 时间戳
    const toTimestamp = vscode.commands.registerTextEditorCommand('tools.toTimestamp', async (editor) => {
        const selection = editor.selection;
        const text = editor.document.getText(selection).trim();

        if (!text) {
            vscode.window.showWarningMessage('请选择一个时间字符串');
            return;
        }
        const result = parseToTimestamp(text);
        if (result === null) {
            vscode.window.showErrorMessage(`无法解析时间: " ${text}"`);
            return;
        }
        // ✅ 正确获取毫秒和秒
        const { ms, sec } = result;
        // 现在可以分别使用
        const message = `时间戳:  ${ms}（毫秒）       ${sec}（秒）`;
        const copyMsBtn = '复制毫秒';
        const copySecBtn = '复制秒';

        const choice = await vscode.window.showInformationMessage(
            message,
            copyMsBtn,
            copySecBtn
        );
        if (choice === copyMsBtn) {
            await vscode.env.clipboard.writeText(ms.toString());
        } else if (choice === copySecBtn) {
            await vscode.env.clipboard.writeText(sec.toString());
        }
    });

    // 时间戳 → 时间
    const toDatetime = vscode.commands.registerTextEditorCommand('tools.toDatetime', async (editor) => {
        const selection = editor.selection;
        const text = editor.document.getText(selection).trim();
        if (!text) {
            vscode.window.showWarningMessage('请选择一个时间戳');
            return;
        }
        if (!isTimestamp(text)) {
            vscode.window.showErrorMessage(`不是有效的时间戳: "${text}"`);
            return;
        }
        const num = Number(text);
        const ts = text.length === 10 ? num * 1000 : num;
        const formatted = timestampToReadable(ts);

        const message = `转换结果: ${formatted}`;
        const copyBtn = '复制';
        const choice = await vscode.window.showInformationMessage(message, copyBtn);

        if (choice === copyBtn) {
            await vscode.env.clipboard.writeText(formatted);
        }
    });
    
    context.subscriptions.push(
        toPhp
        , toDatetime
        , toTimestamp
        , vscode.commands.registerCommand('tools.openConfig',openConfigPanel)
        ,vscode.commands.registerCommand('tools.launchAll', launchAllApps)
        );
}

export function deactivate() { }