// Shared helpers: formatting, escaping, ids, colours.

const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

// Escape text before putting it into innerHTML (names come from user input and imported files)
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
}

function generateId() {
    return Math.random().toString(36).slice(2, 11);
}

// ¥12,345.00
function formatMoney(n, { sign = false } = {}) {
    const v = Number(n) || 0;
    const prefix = v < 0 ? '-' : (sign && v > 0 ? '+' : '');
    return `${prefix}¥${Math.abs(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Short form for tight spaces: 1.2万 / 8,058
function formatCompact(n) {
    const abs = Math.abs(Number(n) || 0);
    if (abs >= 10000) return (abs / 10000).toFixed(abs % 10000 === 0 ? 0 : 1).replace(/\.0$/, '') + '万';
    return Math.round(abs).toLocaleString('zh-CN');
}

function pad2(n) {
    return String(n).padStart(2, '0');
}

function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

// Parse "YYYY-MM-DD" as a local date (new Date('YYYY-MM-DD') would be UTC midnight)
function parseLocalDate(str) {
    if (!str) return null;
    const [y, m, d] = String(str).split('-').map(Number);
    if (!y || !m) return null;
    return new Date(y, m - 1, d || 1);
}

function todayKey() {
    const t = new Date();
    return `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
}

const CATEGORY_COLORS = {
    A: '#3b82f6',
    B: '#10b981',
    C: '#f59e0b',
    D: '#8b5cf6',
    E: '#ef4444'
};

function getCategoryColor(category) {
    return CATEGORY_COLORS[category || 'A'] || '#64748b';
}

const EXPENSE_CATEGORY_COLORS = {
    '餐饮': '#f59e0b', '生活': '#3b82f6', '交通': '#06b6d4', '通讯': '#6366f1', '固定': '#64748b',
    '社交': '#ec4899', '娱乐': '#8b5cf6', '医疗': '#10b981', '教育': '#f43f5e', '其他': '#94a3b8'
};

function getExpenseCategoryColor(category) {
    return EXPENSE_CATEGORY_COLORS[category] || '#94a3b8';
}

// Set a <select> value, adding the option first if it isn't in the list (e.g. an old category)
function setSelectValue(id, value) {
    const sel = document.getElementById(id);
    if (!sel || !value) return;
    if (![...sel.options].some(o => o.value === value)) {
        sel.add(new Option(value, value));
    }
    sel.value = value;
}

function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Money as HTML with a smaller currency sign and decimals: ¥34,583.33
function moneyHtml(n, { sign = false } = {}) {
    const text = formatMoney(n, { sign });
    const m = text.match(/^([+-]?¥)([\d,]+)(\.\d+)?$/);
    if (!m) return escapeHtml(text);
    return `<span class="m-sym">${m[1].replace('-', '−')}</span>${m[2]}<span class="m-dec">${m[3] || ''}</span>`;
}
