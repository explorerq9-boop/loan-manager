// Generic UI pieces: icons, modals, toasts, confirm dialog, theme, navigation.

function icon(name, cls = '') {
    return `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

// ---------- Modals ----------

const modalStack = [];

function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal || modal.classList.contains('open')) return;
    if (id === 'sync-modal') initSyncModal();
    modal._returnFocus = document.activeElement;
    modal.classList.add('open');
    modalStack.push(modal);
    document.body.classList.add('modal-open');
    // Focus the first field (or the panel) so keyboard users land inside the dialog
    requestAnimationFrame(() => {
        const target = modal.querySelector('input:not([type=hidden]):not([type=radio]), select, textarea') ||
            modal.querySelector('.modal-actions .btn-primary') || modal.querySelector('.modal-panel');
        if (target && window.matchMedia('(pointer: fine)').matches) target.focus({ preventScroll: true });
    });
}

function closeModal(id) {
    const modal = typeof id === 'string' ? document.getElementById(id) : id;
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    const i = modalStack.indexOf(modal);
    if (i >= 0) modalStack.splice(i, 1);
    if (!modalStack.length) document.body.classList.remove('modal-open');
    if (modal._onClose) {
        const fn = modal._onClose;
        modal._onClose = null;
        fn();
    }
    if (modal._returnFocus && document.contains(modal._returnFocus)) modal._returnFocus.focus({ preventScroll: true });
}

function closeTopModal() {
    if (modalStack.length) closeModal(modalStack[modalStack.length - 1]);
}

function setupModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('mousedown', e => {
            if (e.target === modal) closeModal(modal);
        });
        modal.querySelectorAll('.close-modal').forEach(btn => btn.addEventListener('click', () => closeModal(modal)));
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modalStack.length) {
            e.preventDefault();
            closeTopModal();
        }
    });
}

// ---------- Toasts ----------

// toast('已保存') or toast('已删除', { actionText: '撤销', onAction: fn })
function toast(message, { type = 'info', actionText, onAction, duration } = {}) {
    const region = document.getElementById('toast-region');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    const iconName = type === 'error' ? 'triangle-exclamation' : type === 'success' ? 'circle-check' : 'circle-info';
    el.innerHTML = `${icon(iconName)}<span class="toast-text">${escapeHtml(message)}</span>`;
    if (actionText) {
        const btn = document.createElement('button');
        btn.className = 'toast-action';
        btn.textContent = actionText;
        btn.addEventListener('click', () => {
            onAction?.();
            dismiss();
        });
        el.appendChild(btn);
    }
    region.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));

    let timer = setTimeout(dismiss, duration ?? (actionText ? 6000 : 2800));
    function dismiss() {
        clearTimeout(timer);
        el.classList.remove('show');
        setTimeout(() => el.remove(), 250);
    }
    return dismiss;
}

// ---------- Confirm dialog ----------

function confirmDialog({ title, message = '', okText = '确定', cancelText = '取消', danger = false }) {
    return new Promise(resolve => {
        const modal = document.getElementById('confirm-modal');
        const ok = document.getElementById('confirm-ok');
        const cancel = document.getElementById('confirm-cancel');
        document.getElementById('confirm-title').textContent = title;
        const msg = document.getElementById('confirm-message');
        msg.textContent = message;
        msg.hidden = !message;
        ok.textContent = okText;
        cancel.textContent = cancelText;
        ok.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;

        let result = false;
        const onOk = () => { result = true; closeModal(modal); };
        const onCancel = () => closeModal(modal);
        ok.addEventListener('click', onOk, { once: true });
        cancel.addEventListener('click', onCancel, { once: true });
        modal._onClose = () => {
            ok.removeEventListener('click', onOk);
            cancel.removeEventListener('click', onCancel);
            resolve(result);
        };
        openModal('confirm-modal');
        requestAnimationFrame(() => ok.focus({ preventScroll: true }));
    });
}

// ---------- Theme ----------

const THEME_COLORS = { dark: '#0b0f19', light: '#f5f4f0', morandi: '#eceae4', elder: '#f4f6fb' };

function getTheme() {
    return localStorage.getItem('loanManager_theme') || 'dark';
}

function setTheme(theme) {
    if (!THEME_COLORS[theme]) theme = 'dark';
    if (theme === 'dark') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('loanManager_theme', theme);
    document.getElementById('theme-color-meta')?.setAttribute('content', THEME_COLORS[theme]);
    document.querySelectorAll('#theme-grid input').forEach(r => { r.checked = r.value === theme; });
    // The chart reads colours from CSS variables, so redraw it
    if (typeof renderChart === 'function' && cashflowChart && currentView === 'dashboard') renderChart();
}

// ---------- Navigation ----------

let currentView = 'dashboard';
const VIEW_RENDERERS = {};

function showView(name) {
    if (!document.getElementById(`view-${name}`)) return;
    currentView = name;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    document.querySelectorAll('[data-view]').forEach(b => {
        const active = b.dataset.view === name;
        b.classList.toggle('active', active);
        if (active) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
    });
    VIEW_RENDERERS[name]?.();
    document.querySelector('.main')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
}

function renderCurrentView() {
    VIEW_RENDERERS[currentView]?.();
}
