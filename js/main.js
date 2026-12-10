// App start-up: load data, wire up the UI, show the first view.

function setupNavigation() {
    document.addEventListener('click', e => {
        const nav = e.target.closest('[data-view]');
        if (nav && !nav.closest('.view')) {
            e.preventDefault();
            showView(nav.dataset.view);
            return;
        }
        const opener = e.target.closest('[data-open]');
        if (opener) {
            e.preventDefault();
            openModal(opener.dataset.open);
        }
    });
}

function setupSettings() {
    document.getElementById('theme-grid').addEventListener('change', e => {
        if (e.target.name === 'theme') setTheme(e.target.value);
    });

    document.getElementById('export-btn').addEventListener('click', () => {
        exportBackup();
        toast('备份文件已下载', { type: 'success' });
    });

    const fileInput = document.getElementById('import-file');
    document.getElementById('import-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        const ok = await confirmDialog({
            title: '用备份文件替换当前数据？',
            message: `将读取「${file.name}」，当前设备上的数据会被替换。建议先下载一份当前数据的备份。`,
            okText: '替换',
            danger: true
        });
        if (!ok) return;
        try {
            const loaded = await importBackupFile(file);
            if (!loaded) return toast('这不是有效的备份文件', { type: 'error' });
            closeModal('settings-modal');
            renderCurrentView();
            toast('数据已恢复', { type: 'success' });
        } catch (err) {
            toast(`读取文件失败：${err.message}`, { type: 'error' });
        }
    });

    document.getElementById('report-btn').addEventListener('click', () => {
        exportMonthReport(currentYear, currentMonth);
    });
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Service worker registration failed:', err));
}

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupModals();
    setupNavigation();
    setupDashboard();
    setupRecords();
    setupSettings();
    setupSync();
    setTheme(getTheme());

    const initial = location.hash.slice(1);
    showView(VIEW_RENDERERS[initial] ? initial : 'dashboard');

    // Re-render when the app comes back after midnight or from another tab
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') renderCurrentView();
    });
    // Keep tabs in sync if the data changes in another tab
    window.addEventListener('storage', e => {
        if (e.key && e.key.startsWith('loanManager_') && e.key !== 'loanManager_theme') {
            loadData();
            renderCurrentView();
        }
    });

    registerServiceWorker();
});
