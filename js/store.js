// Data layer: in-memory state, localStorage persistence, backup import/export.
//
// Storage keys are unchanged from earlier versions, so existing data, JSON
// backups and cloud sync archives keep working.

const STORAGE_KEYS = {
    loans: 'loanManager_loans',
    incomes: 'loanManager_incomes',
    expenses: 'loanManager_expenses',
    paidStatuses: 'loanManager_paidStatuses',
    localUpdated: 'loanManager_localUpdated'
};

// Repayments on or before this date count as paid unless the user marked them otherwise
const DEFAULT_PAID_CUTOFF = '2026-07-01';

let loans = [];
let incomes = [];
let expenses = [];
let paidStatuses = {};

function readJson(key, fallback) {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    try {
        return JSON.parse(raw) ?? fallback;
    } catch (err) {
        console.warn(`Could not parse ${key}, ignoring it`, err);
        return fallback;
    }
}

// Example data shown the very first time the app is opened
function defaultLoans() {
    return [
        { category: 'A', type: 'interest_only', name: '漓江银行', principal: 300000, rate: 5.6, interest: 1400, day: 21, maturity: '2026-08-18', bank: '未填写' },
        { category: 'A', type: 'interest_only', name: '信用社', principal: 420000, rate: 4.65, interest: 1667, day: 21, maturity: '2027-07-24', bank: '未填写' },
        { category: 'A', type: 'amortized', name: '建设银行（华天）', principal: 117000, rate: '', interest: 2090, day: 1, maturity: '2031-07-01', bank: '未填写' },
        { category: 'A', type: 'interest_only', name: '农行信用贷', principal: 200000, rate: '', interest: 560, day: 21, maturity: '2026-10-22', bank: '未填写' },
        { category: 'A', type: 'interest_only', name: '北部湾(房抵)', principal: 800000, rate: 4.5, interest: 3100, day: 10, maturity: '2027-08-30', bank: '未填写' },
        { category: 'A', type: 'interest_only', name: '北部湾(20万)', principal: 200000, rate: '', interest: 1000, day: 10, maturity: '2026-11-28', bank: '未填写' },
        { category: 'A', type: 'amortized', name: '桂林银行(房贷)', principal: 945606, rate: 3.2, interest: 8058.44, day: 20, maturity: '2038-03-07', bank: '尾号8869' },
        { category: 'A', type: 'interest_only', name: '桂林银行(信用贷)', principal: 200000, rate: '', interest: 1000, day: 20, maturity: '2028-11-11', bank: '未填写' },
        { category: 'D', type: 'interest_only', name: '李洛辰帮贷', principal: 230000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写' },
        { category: 'B', type: 'interest_only', name: '漓江银行(100万)', principal: 1000000, rate: '', interest: 3800, day: 15, maturity: '', bank: '未填写' },
        { category: 'B', type: 'interest_only', name: '信用社(115万)', principal: 1150000, rate: '', interest: 3100, day: 15, maturity: '', bank: '未填写' },
        { category: 'B', type: 'interest_only', name: '招商银行', principal: 128000, rate: '', interest: 300, day: 15, maturity: '', bank: '未填写' },
        { category: 'E', type: 'interest_only', name: '欠亲戚', principal: 150000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写' },
        { category: 'C', type: 'amortized', name: '华夏银行(房贷)', principal: 990393.75, rate: 3.2, interest: 4831.75, day: 20, maturity: '2051-04-02', bank: '尾号0665' }
    ].map(l => ({ id: generateId(), ...l }));
}

function defaultIncomes() {
    return [
        { name: '工资收入', amount: 15000, day: 15, category: '工资' },
        { name: '嘉和城181平租金', amount: 833.33, day: 1, category: '租金' },
        { name: '里建别墅320平二套租金', amount: 6416.67, day: 1, category: '租金' },
        { name: '里建华侨城商铺50平收租', amount: 4000, day: 1, category: '租金' },
        { name: '业务收入', amount: 8333.33, day: 25, category: '副业' }
    ].map(i => ({ id: generateId(), ...i }));
}

function defaultExpenses() {
    return [
        { name: '餐饮伙食', amount: 3500, day: 1, category: '餐饮' },
        { name: '日用购物', amount: 800, day: 1, category: '生活' },
        { name: '交通出行', amount: 1500, day: 1, category: '交通' },
        { name: '通讯网络', amount: 400, day: 1, category: '通讯' },
        { name: '水电气费', amount: 600, day: 1, category: '固定' },
        { name: '物业管理', amount: 300, day: 1, category: '固定' },
        { name: '人情往来', amount: 1000, day: 1, category: '社交' },
        { name: '娱乐休闲', amount: 500, day: 1, category: '娱乐' },
        { name: '医疗健康', amount: 300, day: 1, category: '医疗' },
        { name: '子女教育', amount: 2000, day: 1, category: '教育' }
    ].map(e => ({ id: generateId(), ...e }));
}

function normalizeLoan(l) {
    return {
        ...l,
        id: l.id || generateId(),
        type: l.type || 'interest_only',
        category: l.category || 'A'
    };
}

// Each list falls back to the example data only if it has never been saved,
// so deleting every item in a list sticks.
function loadData() {
    const isFirstRun = localStorage.getItem(STORAGE_KEYS.loans) === null;
    loans = readJson(STORAGE_KEYS.loans, null) || defaultLoans();
    incomes = readJson(STORAGE_KEYS.incomes, null) || defaultIncomes();
    expenses = readJson(STORAGE_KEYS.expenses, null) || defaultExpenses();
    paidStatuses = readJson(STORAGE_KEYS.paidStatuses, {});

    if (!Array.isArray(loans)) loans = [];
    if (!Array.isArray(incomes)) incomes = [];
    if (!Array.isArray(expenses)) expenses = [];
    loans = loans.map(normalizeLoan);

    if (isFirstRun) persist();
}

function persist() {
    localStorage.setItem(STORAGE_KEYS.loans, JSON.stringify(loans));
    localStorage.setItem(STORAGE_KEYS.incomes, JSON.stringify(incomes));
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
    localStorage.setItem(STORAGE_KEYS.paidStatuses, JSON.stringify(paidStatuses));
}

// Save after a user change; also records the time for the sync screen
function saveData() {
    persist();
    localStorage.setItem(STORAGE_KEYS.localUpdated, new Date().toLocaleString('zh-CN'));
}

function replaceAllData(data) {
    loans = (Array.isArray(data.loans) ? data.loans : []).map(normalizeLoan);
    incomes = Array.isArray(data.incomes) ? data.incomes : [];
    expenses = Array.isArray(data.expenses) ? data.expenses : [];
    paidStatuses = data.paidStatuses && typeof data.paidStatuses === 'object' ? data.paidStatuses : {};
}

function isEventPaid(eventId, dateKey) {
    return paidStatuses[eventId] !== undefined ? paidStatuses[eventId] : (dateKey <= DEFAULT_PAID_CUTOFF);
}

function setEventPaid(eventId, paid) {
    paidStatuses[eventId] = paid;
    saveData();
}

// ---------- Backup file ----------

function buildBackup() {
    return { loans, incomes, expenses, paidStatuses, exportDate: new Date().toISOString() };
}

function exportBackup() {
    const t = new Date();
    downloadFile(
        `LoanManager_Backup_${t.getFullYear()}${pad2(t.getMonth() + 1)}${pad2(t.getDate())}.json`,
        JSON.stringify(buildBackup(), null, 2),
        'application/json'
    );
}

// Resolves with true if the file was a valid backup and has been loaded
function importBackupFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            try {
                const data = JSON.parse(e.target.result);
                if (!data || !Array.isArray(data.loans)) return resolve(false);
                replaceAllData(data);
                saveData();
                resolve(true);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}
