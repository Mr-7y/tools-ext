let apps = [];

function render() {
    const list = document.getElementById('appList');
    list.innerHTML = apps.map((app, i) => `
    <div class="app-item">
      <input type="text" placeholder="程序名称" value=" $ {app.name || ''}"
             oninput="apps[ $ {i}].name = this.value">
      <br>
      <input type="text" placeholder="命令或URL (如: code . 或 https://google.com)"
             value=" $ {app.command || ''}"
             style="width: 80%;"
             oninput="apps[ $ {i}].command = this.value">
      <label>
        <input type="checkbox"  $ {app.enabled ? 'checked' : ''}
               onchange="apps[ $ {i}].enabled = this.checked"> 启用
      </label>
      <button class="delete" onclick="removeApp( $ {i})">删除</button>
    </div>
  `).join('');
}

function addApp() {
    apps.push({ id: Date.now().toString(), name: '', command: '', enabled: true });
    render();
}

function removeApp(index) {
    apps.splice(index, 1);
    render();
}

function saveConfig() {
    vscode.postMessage({ type: 'save', data: apps });
}

// 初始化
vscode.postMessage({ type: 'load' });

window.addEventListener('message', event => {
    const message = event.data;
    if (message.type === 'config') {
        apps = message.data || [];
        render();
    }
});