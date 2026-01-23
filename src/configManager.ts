//配置管理
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export interface AppEntry {
    id: string;
    name: string;
    command: string;
    enabled: boolean;
}

const CONFIG_FILE = 'quick-app-launcher.json';

// 获取配置文件路径（放在项目根目录，若无则用全局存储）
export function getConfigFilePath(): string | null {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders && workspaceFolders.length > 0) {
        return path.join(workspaceFolders[0].uri.fsPath, CONFIG_FILE);
    }
    // 或使用全局存储
    const globalStorage = vscode.context.globalStorageUri?.fsPath;
    if (globalStorage) {
        return path.join(globalStorage, CONFIG_FILE);
    }
    return null;
}

export function readConfig(): AppEntry[] {
    const configPath = getConfigFilePath();
    if (!configPath || !fs.existsSync(configPath)) {
        return [];
    }
    try {
        const content = fs.readFileSync(configPath, 'utf8');
        return JSON.parse(content) || [];
    } catch (e) {
        console.error('Failed to read config', e);
        return [];
    }
}

export function writeConfig(entries: AppEntry[]): void {
    const configPath = getConfigFilePath();
    if (!configPath) {
        return;
    }
    // 确保目录存在
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(configPath, JSON.stringify(entries, null, 2), 'utf8');
}