// 程序启动器
import * as vscode from 'vscode';
import { exec } from 'child_process';
import { AppEntry } from './configManager';

export function launchApp(entry: AppEntry): void {
    let cmd = entry.command.trim();

    // 自动处理 URL
    if (cmd.startsWith('http://') || cmd.startsWith('https://')) {
        if (process.platform === 'win32') {
            cmd = `start "" " ${cmd}"`;
        } else if (process.platform === 'darwin') {
            cmd = `open " ${cmd}"`;
        } else {
            cmd = `xdg-open " ${cmd}"`;
        }
    }

    // 执行命令
    const child = exec(cmd, {
        cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd(),
        windowsHide: true
    });

    child.on('error', (err) => {
        vscode.window.showErrorMessage(`启动失败 [ ${entry.name}]:  ${err.message}`);
    });

    console.log(`Launched:  ${entry.name} ->  ${cmd}`);
}