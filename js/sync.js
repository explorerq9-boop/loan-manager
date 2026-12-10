// Cloud sync through a private GitHub Gist.
//
// The archive format ({ version, lastSavedAt, deviceName, data: {...} } in
// loan-manager-sync.json) is unchanged, so existing cloud archives keep working.

const SYNC_FILE = 'loan-manager-sync.json';
const SYNC_KEYS = {
    pat: 'loanManager_githubPat',
    gistId: 'loanManager_syncGistId',
    deviceName: 'loanManager_syncDeviceName',
    backup: 'loanManager_syncBackup'
};

function syncHeaders(pat) {
    return {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${pat}`
    };
}

function buildSyncPayload(deviceName) {
    return {
        version: '1.0',
        lastSavedAt: new Date().toLocaleString('zh-CN'),
        deviceName,
        data: { loans, incomes, expenses, paidStatuses }
    };
}

async function githubFetch(url, pat, options = {}) {
    let res;
    try {
        res = await fetch(url, { ...options, headers: { ...syncHeaders(pat), ...(options.headers || {}) } });
    } catch (err) {
        throw new Error('网络连接失败，请检查网络后重试');
    }
    if (res.status === 401) throw new Error('Token 无效或已过期，请重新生成');
    if (res.status === 403) throw new Error('Token 没有 gist 权限，或请求太频繁');
    return res;
}

// Find this app's gist (searching all pages), or create it
async function findOrCreateGist(pat, deviceName) {
    for (let page = 1; page <= 10; page++) {
        const res = await githubFetch(`https://api.github.com/gists?per_page=100&page=${page}`, pat);
        if (!res.ok) throw new Error('读取 Gist 列表失败');
        const gists = await res.json();
        const found = gists.find(g => g.files && g.files[SYNC_FILE]);
        if (found) return found.id;
        if (gists.length < 100) break;
    }
    const res = await githubFetch('https://api.github.com/gists', pat, {
        method: 'POST',
        body: JSON.stringify({
            description: 'LoanManager Cloud Sync Data',
            public: false,
            files: { [SYNC_FILE]: { content: JSON.stringify(buildSyncPayload(deviceName), null, 2) } }
        })
    });
    if (!res.ok) throw new Error('创建云端存档失败，请检查 Token 权限');
    return (await res.json()).id;
}

async function getGistId(pat, deviceName) {
    let id = localStorage.getItem(SYNC_KEYS.gistId);
    if (!id) {
        id = await findOrCreateGist(pat, deviceName);
        localStorage.setItem(SYNC_KEYS.gistId, id);
    }
    return id;
}

async function readCloudArchive(pat, deviceName) {
    const id = await getGistId(pat, deviceName);
    const res = await githubFetch(`https://api.github.com/gists/${id}`, pat);
    if (res.status === 404) {
        localStorage.removeItem(SYNC_KEYS.gistId);
        throw new Error('找不到云端存档，请再试一次');
    }
    if (!res.ok) throw new Error('读取云端存档失败');
    const gist = await res.json();
    const file = gist.files[SYNC_FILE];
    if (!file) throw new Error('云端存档文件缺失');
    let content = file.content;
    if (file.truncated && file.raw_url) {
        content = await (await fetch(file.raw_url)).text();
    }
    return JSON.parse(content);
}

function readSyncForm() {
    const pat = document.getElementById('sync-token').value.trim();
    const deviceName = document.getElementById('sync-device-name').value.trim() || '我的设备';
    if (!pat) {
        toast('请先填写 GitHub Token', { type: 'error' });
        document.getElementById('sync-token').focus();
        return null;
    }
    localStorage.setItem(SYNC_KEYS.pat, pat);
    localStorage.setItem(SYNC_KEYS.deviceName, deviceName);
    return { pat, deviceName };
}

async function withBusy(btn, text, fn) {
    const html = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span>${text}`;
    try {
        await fn();
    } catch (err) {
        toast(err.message || String(err), { type: 'error', duration: 5000 });
    } finally {
        btn.disabled = false;
        btn.innerHTML = html;
    }
}

async function initSyncModal() {
    const pat = localStorage.getItem(SYNC_KEYS.pat) || '';
    const deviceName = localStorage.getItem(SYNC_KEYS.deviceName) || '';
    document.getElementById('sync-token').value = pat;
    document.getElementById('sync-device-name').value = deviceName;
    document.getElementById('sync-local-time').textContent = localStorage.getItem(STORAGE_KEYS.localUpdated) || '从未修改';
    document.getElementById('btn-sync-undo').hidden = !localStorage.getItem(SYNC_KEYS.backup);

    const cloudTime = document.getElementById('sync-cloud-time');
    const cloudDevice = document.getElementById('sync-cloud-device');
    cloudDevice.textContent = '';
    cloudTime.className = '';
    if (!pat) {
        cloudTime.textContent = '未配置 Token';
        return;
    }
    cloudTime.textContent = '检测中…';
    try {
        const archive = await readCloudArchive(pat, deviceName || '我的设备');
        cloudTime.textContent = archive.lastSavedAt || '未知时间';
        cloudTime.className = 'text-primary';
        cloudDevice.textContent = `来自：${archive.deviceName || '未知设备'}`;
    } catch (err) {
        cloudTime.textContent = err.message;
        cloudTime.className = 'text-danger';
    }
}

async function syncPush() {
    const form = readSyncForm();
    if (!form) return;
    await withBusy(document.getElementById('btn-sync-push'), '上传中…', async () => {
        const id = await getGistId(form.pat, form.deviceName);
        const res = await githubFetch(`https://api.github.com/gists/${id}`, form.pat, {
            method: 'PATCH',
            body: JSON.stringify({ files: { [SYNC_FILE]: { content: JSON.stringify(buildSyncPayload(form.deviceName), null, 2) } } })
        });
        if (res.status === 404) {
            localStorage.removeItem(SYNC_KEYS.gistId);
            throw new Error('找不到云端存档，请再试一次');
        }
        if (!res.ok) throw new Error('上传失败，请检查 Token');
        toast('本机数据已上传到云端', { type: 'success' });
        initSyncModal();
    });
}

async function syncPull() {
    const form = readSyncForm();
    if (!form) return;
    await withBusy(document.getElementById('btn-sync-pull'), '读取中…', async () => {
        const archive = await readCloudArchive(form.pat, form.deviceName);
        if (!archive || !archive.data || !Array.isArray(archive.data.loans)) throw new Error('云端存档格式不正确');

        const ok = await confirmDialog({
            title: '用云端存档覆盖本机数据？',
            message: `云端存档来自「${archive.deviceName || '未知设备'}」，保存于 ${archive.lastSavedAt || '未知时间'}。本机未上传的修改会被覆盖（之后可以撤销一次）。`,
            okText: '覆盖本机',
            danger: true
        });
        if (!ok) return;

        localStorage.setItem(SYNC_KEYS.backup, JSON.stringify({
            loans: localStorage.getItem(STORAGE_KEYS.loans),
            incomes: localStorage.getItem(STORAGE_KEYS.incomes),
            expenses: localStorage.getItem(STORAGE_KEYS.expenses),
            paidStatuses: localStorage.getItem(STORAGE_KEYS.paidStatuses),
            localUpdated: localStorage.getItem(STORAGE_KEYS.localUpdated)
        }));
        replaceAllData(archive.data);
        persist();
        localStorage.setItem(STORAGE_KEYS.localUpdated, archive.lastSavedAt || new Date().toLocaleString('zh-CN'));
        renderCurrentView();
        initSyncModal();
        toast('已读取云端数据', { type: 'success' });
    });
}

async function syncUndo() {
    const raw = localStorage.getItem(SYNC_KEYS.backup);
    if (!raw) return;
    const ok = await confirmDialog({ title: '恢复到读取云端之前的本机数据？', okText: '恢复' });
    if (!ok) return;
    const backup = JSON.parse(raw);
    ['loans', 'incomes', 'expenses', 'paidStatuses', 'localUpdated'].forEach(k => {
        if (backup[k] !== null && backup[k] !== undefined) localStorage.setItem(STORAGE_KEYS[k], backup[k]);
    });
    localStorage.removeItem(SYNC_KEYS.backup);
    loadData();
    renderCurrentView();
    initSyncModal();
    toast('已恢复', { type: 'success' });
}

function setupSync() {
    document.getElementById('btn-sync-push').addEventListener('click', syncPush);
    document.getElementById('btn-sync-pull').addEventListener('click', syncPull);
    document.getElementById('btn-sync-undo').addEventListener('click', syncUndo);
}
