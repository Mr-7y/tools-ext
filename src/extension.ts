import * as vscode from 'vscode';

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
function parseToTimestamp(datetimeStr: string): number | null {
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
            return date2.getTime();
        }
        return null;
    }

    return date.getTime();
}

// 时间戳转本地可读时间（格式：YYYY-MM-DD HH:mm:ss）
function timestampToReadable(ts: number): string {
    const date = new Date(ts);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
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

        const ts = parseToTimestamp(text);
        if (ts === null) {
            vscode.window.showErrorMessage(`无法解析时间: "${text}"`);
            return;
        }
        const message = `时间戳（毫秒）: ${ts}`;
        const copyBtn = '复制';
        const choice = await vscode.window.showInformationMessage(message, copyBtn);

        if (choice === copyBtn) {
            await vscode.env.clipboard.writeText(ts.toString());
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
    context.subscriptions.push(toPhp, toDatetime, toTimestamp);
}

export function deactivate() { }