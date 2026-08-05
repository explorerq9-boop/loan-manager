// State Management
let loans = [];
let incomes = [];
let expenses = [];
let currentDate = new Date();
let currentMonth = currentDate.getMonth();
let currentYear = currentDate.getFullYear();
let cashflowChart = null;
// To track paid status, we can store it in local storage as a map: "loanId_YYYY-MM-DD" -> true
let paidStatuses = JSON.parse(localStorage.getItem('loanManager_paidStatuses')) || {};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    loadTheme();
    setupEventListeners();
    renderApp();
});

function loadData() {
    const savedLoans = localStorage.getItem('loanManager_loans');
    if (savedLoans) {
        loans = JSON.parse(savedLoans);
        
        // Ensure older data has a type and category
        loans.forEach(l => { 
            if (!l.type) l.type = 'interest_only';
            if (!l.category) l.category = 'A';
        });

        // 自动注入“信用社”数据（如果还没加的话）
        if (!loans.find(l => l.name === '信用社')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '信用社', principal: 420000, rate: 4.65, interest: 1667, day: 21, maturity: '2027-07-24', bank: '未填写'
            });
        }
        
        // 自动注入建行(华天)
        if (!loans.find(l => l.name === '建设银行（华天）')) {
            loans.push({
                id: generateId(), type: 'amortized', name: '建设银行（华天）', principal: 117000, rate: '', interest: 2090, day: 1, maturity: '2031-07-01', bank: '未填写'
            });
        }
        
        // 自动注入农行
        if (!loans.find(l => l.name === '农行信用贷')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '农行信用贷', principal: 200000, rate: '', interest: 560, day: 21, maturity: '2026-10-22', bank: '未填写'
            });
        }
        
        // 自动注入北部湾
        if (!loans.find(l => l.name === '北部湾(房抵)')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '北部湾(房抵)', principal: 800000, rate: 4.5, interest: 3100, day: 10, maturity: '2027-08-30', bank: '未填写'
            });
        }
        
        // 自动注入北部湾(20万)
        if (!loans.find(l => l.name === '北部湾(20万)')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '北部湾(20万)', principal: 200000, rate: '', interest: 1000, day: 10, maturity: '2026-11-28', bank: '未填写'
            });
        }
        
        // 自动注入桂林银行房贷
        if (!loans.find(l => l.name === '桂林银行(房贷)')) {
            loans.push({
                id: generateId(), type: 'amortized', name: '桂林银行(房贷)', principal: 945606, rate: 3.2, interest: 8058.44, day: 20, maturity: '2038-03-07', bank: '尾号8869'
            });
        }
        
        // 自动注入桂林银行信用贷
        if (!loans.find(l => l.name === '桂林银行(信用贷)')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '桂林银行(信用贷)', principal: 200000, rate: '', interest: 1000, day: 20, maturity: '2028-11-11', bank: '未填写'
            });
        }
        
        // 自动注入李洛辰帮贷
        if (!loans.find(l => l.name === '李洛辰帮贷')) {
            loans.push({
                id: generateId(), type: 'interest_only', name: '李洛辰帮贷', principal: 230000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写', category: 'D'
            });
        }

        // 自动注入漓江100万 (B)
        if (!loans.find(l => l.name === '漓江银行(100万)')) {
            loans.push({ id: generateId(), category: 'B', type: 'interest_only', name: '漓江银行(100万)', principal: 1000000, rate: '', interest: 3800, day: 15, maturity: '', bank: '未填写' });
        }
        
        // 自动注入信用社115万 (B)
        if (!loans.find(l => l.name === '信用社(115万)')) {
            loans.push({ id: generateId(), category: 'B', type: 'interest_only', name: '信用社(115万)', principal: 1150000, rate: '', interest: 3100, day: 15, maturity: '', bank: '未填写' });
        }
        
        // 自动注入招商银行 (B)
        if (!loans.find(l => l.name === '招商银行')) {
            loans.push({ id: generateId(), category: 'B', type: 'interest_only', name: '招商银行', principal: 128000, rate: '', interest: 300, day: 15, maturity: '', bank: '未填写' });
        }
        
        // 自动注入欠亲戚 (E)
        if (!loans.find(l => l.name === '欠亲戚')) {
            loans.push({ id: generateId(), category: 'E', type: 'interest_only', name: '欠亲戚', principal: 150000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写' });
        }
        
        // 自动注入华夏银行房贷 (C)
        if (!loans.find(l => l.name === '华夏银行(房贷)')) {
            loans.push({ id: generateId(), category: 'C', type: 'amortized', name: '华夏银行(房贷)', principal: 990393.75, rate: 3.2, interest: 4831.75, day: 20, maturity: '2051-04-02', bank: '尾号0665' });
        }
        
        // 自动注入华夏银行易达金 (C)
        if (!loans.find(l => l.name === '华夏银行(易达金)')) {
            loans.push({ id: generateId(), category: 'C', type: 'amortized', name: '华夏银行(易达金)', principal: 13700.01, rate: '', interest: 2283.33, day: 16, maturity: '2026-12-26', bank: '未填写' });
        }
        
        // 自动注入光大银行光速贷 (C)
        if (!loans.find(l => l.name === '光大银行(光速贷)')) {
            loans.push({ id: generateId(), category: 'C', type: 'interest_only', name: '光大银行(光速贷)', principal: 46000, rate: 4.1, interest: 241.50, day: 8, maturity: '2027-11-09', bank: '未填写' });
        }
        
        // 自动注入光大银行光速贷2.3万 (C)
        if (!loans.find(l => l.name === '光大银行(光速贷2.3万)')) {
            loans.push({ id: generateId(), category: 'C', type: 'amortized', name: '光大银行(光速贷2.3万)', principal: 9716.57, rate: 4.77, interest: 1966.55, day: 11, maturity: '2026-11-11', bank: '未填写' });
        }
        
        // 强制更新已有数据中的 B 类贷款日期和华夏易达金
        loans.forEach(l => {
            if (['漓江银行(100万)', '信用社(115万)', '招商银行'].includes(l.name) && l.day === null) {
                l.day = 15;
            }
            if (l.name === '华夏银行(易达金)' && l.day === null) {
                l.day = 16;
            }
        });
        
        // 先把收入和支出数据加载好，防止后面 saveData() 把它们清空
        const savedIncomesPre = localStorage.getItem('loanManager_incomes');
        let parsedIncomesPre = savedIncomesPre ? JSON.parse(savedIncomesPre) : [];
        if (parsedIncomesPre.length > 0) {
            incomes = parsedIncomesPre;
        }

        const savedExpensesPre = localStorage.getItem('loanManager_expenses');
        let parsedExpensesPre = savedExpensesPre ? JSON.parse(savedExpensesPre) : [];
        if (parsedExpensesPre.length > 0) {
            expenses = parsedExpensesPre;
        }

        saveData();
    } else {
        // Initial data as requested
        loans = [
            { id: generateId(), category: 'A', type: 'interest_only', name: '漓江银行', principal: 300000, rate: 5.6, interest: 1400, day: 21, maturity: '2026-08-18', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'interest_only', name: '信用社', principal: 420000, rate: 4.65, interest: 1667, day: 21, maturity: '2027-07-24', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'amortized', name: '建设银行（华天）', principal: 117000, rate: '', interest: 2090, day: 1, maturity: '2031-07-01', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'interest_only', name: '农行信用贷', principal: 200000, rate: '', interest: 560, day: 21, maturity: '2026-10-22', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'interest_only', name: '北部湾(房抵)', principal: 800000, rate: 4.5, interest: 3100, day: 10, maturity: '2027-08-30', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'interest_only', name: '北部湾(20万)', principal: 200000, rate: '', interest: 1000, day: 10, maturity: '2026-11-28', bank: '未填写' },
            { id: generateId(), category: 'A', type: 'amortized', name: '桂林银行(房贷)', principal: 945606, rate: 3.2, interest: 8058.44, day: 20, maturity: '2038-03-07', bank: '尾号8869' },
            { id: generateId(), category: 'A', type: 'interest_only', name: '桂林银行(信用贷)', principal: 200000, rate: '', interest: 1000, day: 20, maturity: '2028-11-11', bank: '未填写' },
            { id: generateId(), category: 'D', type: 'interest_only', name: '李洛辰帮贷', principal: 230000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写' },
            { id: generateId(), category: 'B', type: 'interest_only', name: '漓江银行(100万)', principal: 1000000, rate: '', interest: 3800, day: 15, maturity: '', bank: '未填写' },
            { id: generateId(), category: 'B', type: 'interest_only', name: '信用社(115万)', principal: 1150000, rate: '', interest: 3100, day: 15, maturity: '', bank: '未填写' },
            { id: generateId(), category: 'B', type: 'interest_only', name: '招商银行', principal: 128000, rate: '', interest: 300, day: 15, maturity: '', bank: '未填写' },
            { id: generateId(), category: 'E', type: 'interest_only', name: '欠亲戚', principal: 150000, rate: '', interest: 0, day: null, maturity: '', bank: '未填写' },
            { id: generateId(), category: 'C', type: 'amortized', name: '华夏银行(房贷)', principal: 990393.75, rate: 3.2, interest: 4831.75, day: 20, maturity: '2051-04-02', bank: '尾号0665' }
        ];
        saveData();
    }

    // 如果 incomes 还没被赋值（即上面的 pre-load 没命中），再走一次加载
    if (incomes.length === 0) {
        const savedIncomes = localStorage.getItem('loanManager_incomes');
        let parsedIncomes = savedIncomes ? JSON.parse(savedIncomes) : [];
        if (parsedIncomes.length > 0) {
            incomes = parsedIncomes;
        } else {
            incomes = [
                { id: generateId(), name: '工资收入', amount: 15000, day: 15, category: '主业' },
                { id: generateId(), name: '嘉和城181平租金', amount: 833.33, day: 1, category: '租金' },
                { id: generateId(), name: '里建别墅320平二套租金', amount: 6416.67, day: 1, category: '租金' },
                { id: generateId(), name: '里建华侨城商铺50平收租', amount: 4000, day: 1, category: '租金' },
                { id: generateId(), name: '业务收入', amount: 8333.33, day: 25, category: '副业' }
            ];
            saveData();
        }
    }

    // Load expenses — only use defaults if key has NEVER been set
    const savedExpensesRaw = localStorage.getItem('loanManager_expenses');
    if (savedExpensesRaw !== null) {
        // Key exists: use whatever is saved (even if empty array)
        expenses = JSON.parse(savedExpensesRaw);
    } else {
        // First time ever — load sensible defaults
        expenses = [
            { id: generateId(), name: '餐饮伙食', amount: 3500, day: 1, category: '餐饮' },
            { id: generateId(), name: '日用购物', amount: 800, day: 1, category: '生活' },
            { id: generateId(), name: '交通出行', amount: 1500, day: 1, category: '交通' },
            { id: generateId(), name: '通讯网络', amount: 400, day: 1, category: '通讯' },
            { id: generateId(), name: '水电气费', amount: 600, day: 1, category: '固定' },
            { id: generateId(), name: '物业管理', amount: 300, day: 1, category: '固定' },
            { id: generateId(), name: '人情往来', amount: 1000, day: 1, category: '社交' },
            { id: generateId(), name: '娱乐休闲', amount: 500, day: 1, category: '娱乐' },
            { id: generateId(), name: '医疗健康', amount: 300, day: 1, category: '医疗' },
            { id: generateId(), name: '子女教育', amount: 2000, day: 1, category: '教育' }
        ];
        saveData();
    }
}

function saveData() {
    localStorage.setItem('loanManager_loans', JSON.stringify(loans));
    localStorage.setItem('loanManager_paidStatuses', JSON.stringify(paidStatuses));
    localStorage.setItem('loanManager_incomes', JSON.stringify(incomes));
    localStorage.setItem('loanManager_expenses', JSON.stringify(expenses));
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Compact number format for calendar cells
function fmtAmt(n) {
    if (n >= 10000) return (n / 10000).toFixed(n % 10000 === 0 ? 0 : 1) + '万';
    if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'k';
    return Math.round(n).toString();
}

function getCategoryColor(category) {
    const c = category || 'A';
    const colors = {
        'A': '#3b82f6', // blue
        'B': '#10b981', // green
        'C': '#f59e0b', // amber
        'D': '#8b5cf6', // purple
        'E': '#ef4444'  // red
    };
    return colors[c] || '#64748b'; // default slate
}

// Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            document.querySelectorAll('.view-section').forEach(view => view.classList.remove('active'));
            
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            if (targetId === 'dashboard-view') renderDashboard();
            if (targetId === 'loans-view') renderLoansList();
            if (targetId === 'incomes-view') renderIncomesList();
            if (targetId === 'expenses-view') renderExpensesList();
        });
    });

    // Calendar Navigation
    document.getElementById('prev-month').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => changeMonth(1));
    document.getElementById('today-btn').addEventListener('click', () => {
        const now = new Date();
        currentMonth = now.getMonth();
        currentYear = now.getFullYear();
        renderDashboard();
    });

    // Monthly Payment Panel Navigation
    const mpPrev = document.getElementById('mp-prev-month');
    const mpNext = document.getElementById('mp-next-month');
    if (mpPrev) mpPrev.addEventListener('click', () => {
        mpMonth--;
        if (mpMonth < 0) { mpMonth = 11; mpYear--; }
        renderMonthlyPaymentPanel();
    });
    if (mpNext) mpNext.addEventListener('click', () => {
        mpMonth++;
        if (mpMonth > 11) { mpMonth = 0; mpYear++; }
        renderMonthlyPaymentPanel();
    });

    // Excel Export buttons
    const excelBtn = document.getElementById('excel-export-btn');
    const excelBtn2 = document.getElementById('excel-export-btn2');
    if (excelBtn) excelBtn.addEventListener('click', exportToExcel);
    if (excelBtn2) excelBtn2.addEventListener('click', exportToExcel);
    // Also in mobile more menu
    const excelBtnMob = document.getElementById('excel-export-btn-mob');
    if (excelBtnMob) excelBtnMob.addEventListener('click', exportToExcel);

    const addLoanBtn = document.getElementById('add-loan-btn');
    const addIncomeBtn = document.getElementById('add-income-btn');
    if (addLoanBtn) {
        addLoanBtn.addEventListener('click', () => {
            document.getElementById('loan-form').reset();
            document.getElementById('loan-id').value = '';
            document.getElementById('modal-title').innerText = '添加新贷款';
            openModal('loan-modal');
        });
    }
    
    if (addIncomeBtn) {
        addIncomeBtn.addEventListener('click', () => {
            document.getElementById('income-form').reset();
            document.getElementById('income-id').value = '';
            document.getElementById('income-modal-title').innerText = '添加新收入';
            openModal('income-modal');
        });
    }

    const addExpenseBtn = document.getElementById('add-expense-btn');
    if (addExpenseBtn) {
        addExpenseBtn.addEventListener('click', () => {
            document.getElementById('expense-form').reset();
            document.getElementById('expense-id').value = '';
            document.getElementById('expense-modal-title').innerText = '添加日常支出';
            openModal('expense-modal');
        });
    }

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            closeModal('loan-modal');
            closeModal('day-modal');
            closeModal('income-modal');
            closeModal('expense-modal');
        });
    });

    // Form Submit
    const loanForm = document.getElementById('loan-form');
    if (loanForm) loanForm.addEventListener('submit', (e) => { e.preventDefault(); saveLoan(); });

    const incomeForm = document.getElementById('income-form');
    if (incomeForm) incomeForm.addEventListener('submit', (e) => { e.preventDefault(); saveIncome(); });

    const expenseForm = document.getElementById('expense-form');
    if (expenseForm) expenseForm.addEventListener('submit', (e) => { e.preventDefault(); saveExpense(); });

    // Theme selector
    const themeSelector = document.getElementById('theme-selector');
    if (themeSelector) {
        themeSelector.addEventListener('change', (e) => {
            const theme = e.target.value;
            setTheme(theme);
        });
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('loanManager_theme') || 'dark';
    setTheme(savedTheme);
    const themeSelector = document.getElementById('theme-selector');
    if (themeSelector) {
        themeSelector.value = savedTheme;
    }
}

function setTheme(theme) {
    if (theme === 'dark') {
        document.body.removeAttribute('data-theme');
    } else {
        document.body.setAttribute('data-theme', theme);
    }
    localStorage.setItem('loanManager_theme', theme);
}

function openModal(id) {
    if (id === 'sync-modal' && typeof initSyncModal === 'function') {
        initSyncModal();
    }
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

// =============================================
// Monthly Payment Panel
// =============================================
let mpYear = currentYear;
let mpMonth = currentMonth;

function renderMonthlyPaymentPanel() {
    const listEl = document.getElementById('monthly-payment-list');
    const labelEl = document.getElementById('mp-month-label');
    const totalEl = document.getElementById('mp-total');
    const principalTotalEl = document.getElementById('mp-principal-total');
    const grandTotalEl = document.getElementById('mp-grand-total');
    if (!listEl) return;

    const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
    if (labelEl) labelEl.textContent = `${mpYear}年${monthNames[mpMonth]}`;

    const events = getEventsForMonth(mpYear, mpMonth);
    // Get only loan repayment events (interest + principal, not income/expense)
    const loanEvents = events.filter(e => e.type === 'interest' || e.type === 'principal');

    let totalInterest = 0;
    let totalPrincipal = 0;

    listEl.innerHTML = '';
    if (loanEvents.length === 0) {
        listEl.innerHTML = '<div style="color:var(--text-muted);font-size:0.9rem;padding:0.5rem 0;">本月无还款项目</div>';
    } else {
        // Sort: by day, then by category
        loanEvents.sort((a, b) => (a.day || 0) - (b.day || 0));

        loanEvents.forEach(e => {
            const loan = loans.find(l => l.id === e.loanId);
            const catColor = getCategoryColor(loan ? (loan.category || 'A') : 'A');
            const isPrincipal = e.type === 'principal';
            if (isPrincipal) {
                totalPrincipal += e.amount;
            } else {
                totalInterest += e.amount;
            }

            const row = document.createElement('div');
            row.style.cssText = `
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 0.5rem 0.75rem;
                border-radius: 8px;
                border-left: 3px solid ${isPrincipal ? 'var(--danger-color)' : catColor};
                background: ${isPrincipal ? 'rgba(244,63,94,0.06)' : catColor + '10'};
                gap: 0.5rem;
                flex-wrap: wrap;
            `;
            row.innerHTML = `
                <div style="display:flex; align-items:center; gap:0.5rem; flex:1; min-width:0;">
                    <span style="font-size:0.72rem; font-weight:700; color:${catColor}; background:${catColor}20; padding:1px 6px; border-radius:3px;">${loan ? (loan.category || 'A') : '?'}</span>
                    <span style="font-size:0.9rem; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${loan ? loan.name : e.title}</span>
                    ${isPrincipal ? '<span style="font-size:0.72rem;color:var(--danger-color);font-weight:700;background:rgba(244,63,94,0.1);padding:1px 5px;border-radius:3px;white-space:nowrap;">还本</span>' : ''}
                </div>
                <div style="display:flex; align-items:center; gap:0.75rem; flex-shrink:0;">
                    <span style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap;">${e.day ? `${mpMonth+1}/${e.day}` : '日期待定'}</span>
                    <span style="font-size:1rem; font-weight:800; color:${isPrincipal ? 'var(--danger-color)' : 'var(--text-primary)'}; white-space:nowrap;">¥${e.amount.toLocaleString(undefined,{minimumFractionDigits:2})}</span>
                    ${e.isPaid ? '<i class="fa-solid fa-check-circle" style="color:var(--accent-color);font-size:0.9rem;" title="已还"></i>' : ''}
                </div>
            `;
            listEl.appendChild(row);
        });
    }

    const grandTotal = totalInterest + totalPrincipal;
    if (totalEl) totalEl.textContent = `¥${totalInterest.toLocaleString(undefined,{minimumFractionDigits:2})}`;
    if (principalTotalEl) principalTotalEl.textContent = `¥${totalPrincipal.toLocaleString(undefined,{minimumFractionDigits:2})}`;
    if (grandTotalEl) grandTotalEl.textContent = `¥${grandTotal.toLocaleString(undefined,{minimumFractionDigits:2})}`;
}

// =============================================
// Export Monthly Schedule as HTML Report
// =============================================
function exportToExcel() {
    const year = mpYear;
    const month = mpMonth;
    const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
    const monthStr = `${year}年${monthNames[month]}`;

    const events = getEventsForMonth(year, month);
    // Sort: income first within each day is fine, but sort by day then by type
    const sorted = events.slice().sort((a, b) => {
        if ((a.day || 0) !== (b.day || 0)) return (a.day || 0) - (b.day || 0);
        // income last, loans first
        const order = { interest: 0, principal: 1, expense: 2, income: 3 };
        return (order[a.type] || 0) - (order[b.type] || 0);
    });

    let totalIncome = 0, totalLoan = 0, totalExpense = 0;
    sorted.forEach(e => {
        if (e.type === 'income') totalIncome += e.amount;
        else if (e.type === 'expense') totalExpense += e.amount;
        else totalLoan += e.amount;
    });

    // Build rows
    const typeLabel = { interest: '还款(利息)', principal: '还款(本金)', income: '收入', expense: '日常支出' };
    const typeColor = { interest: '#2563eb', principal: '#dc2626', income: '#16a34a', expense: '#7c3aed' };
    const typeBg   = { interest: '#eff6ff', principal: '#fff1f2', income: '#f0fdf4', expense: '#faf5ff' };

    let rows = '';
    let prevDay = -1;
    sorted.forEach(e => {
        const dayLabel = e.day ? `${month+1}月${e.day}日` : '日期待定';
        const dayCell = e.day !== prevDay
            ? `<td rowspan="1" style="font-weight:700;font-size:1rem;color:#1e293b;white-space:nowrap;padding:10px 14px;">${dayLabel}</td>`
            : `<td style="border-top:1px dashed #e2e8f0;padding:8px 14px;"></td>`;
        prevDay = e.day;

        const loan = loans.find(l => l.id === e.loanId);
        const name = loan ? loan.name : (e.title.replace(/^\[.*?\]\s*/, '').replace(/\s*\(.*?\)\s*$/, ''));
        const cat = loan ? `<span style="display:inline-block;padding:1px 7px;border-radius:3px;font-size:0.75rem;font-weight:700;background:${typeColor[e.type]}22;color:${typeColor[e.type]};">${loan.category || ''}</span>` : '';
        const statusDot = e.isPaid
            ? `<span style="color:#16a34a;font-weight:600;">✓ 已还/已收</span>`
            : `<span style="color:#f59e0b;font-weight:600;">○ 待处理</span>`;
        const sign = e.type === 'income' ? '+' : '-';
        const amtColor = typeColor[e.type];

        rows += `
        <tr style="background:${typeBg[e.type]};">
            <td style="padding:10px 14px;white-space:nowrap;font-size:0.95rem;color:#334155;">${dayLabel}</td>
            <td style="padding:10px 14px;">
                <div style="display:flex;align-items:center;gap:8px;">
                    ${cat}
                    <span style="font-size:0.95rem;font-weight:600;color:#1e293b;">${name}</span>
                </div>
            </td>
            <td style="padding:10px 14px;">
                <span style="display:inline-block;padding:2px 10px;border-radius:4px;font-size:0.8rem;font-weight:700;background:${typeColor[e.type]}18;color:${typeColor[e.type]};">${typeLabel[e.type] || e.type}</span>
            </td>
            <td style="padding:10px 14px;text-align:right;font-size:1.05rem;font-weight:800;color:${amtColor};white-space:nowrap;">${sign}¥${e.amount.toLocaleString('zh-CN',{minimumFractionDigits:2})}</td>
            <td style="padding:10px 14px;text-align:center;">${statusDot}</td>
        </tr>`;
    });

    const net = totalIncome - totalLoan - totalExpense;
    const netColor = net >= 0 ? '#16a34a' : '#dc2626';
    const netSign = net >= 0 ? '+' : '';

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
<title>LoanManager — ${monthStr}账单日程</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'PingFang SC','Microsoft YaHei',system-ui,sans-serif; background:#f0f4f8; color:#1e293b; margin:0; padding:12px; font-size:15px; }
  .wrap { max-width:900px; margin:0 auto; }

  /* Header */
  .header { background:linear-gradient(135deg,#1e3a8a,#2563eb); color:#fff; padding:20px 20px 16px; border-radius:12px 12px 0 0; }
  .header h1 { margin:0 0 4px; font-size:1.3rem; font-weight:800; }
  .header p  { margin:0; opacity:0.75; font-size:0.8rem; }

  /* Summary grid — 2x2 on mobile, 4 across on desktop */
  .summary { display:grid; grid-template-columns:1fr 1fr; background:#fff; border-bottom:1px solid #e2e8f0; }
  .sum-item { padding:14px 16px; text-align:center; border-right:1px solid #e2e8f0; border-bottom:1px solid #e2e8f0; }
  .sum-item:nth-child(2n) { border-right:none; }
  .sum-item:nth-child(3), .sum-item:nth-child(4) { border-bottom:none; }
  .sum-label { font-size:0.7rem; color:#64748b; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:3px; }
  .sum-value { font-size:1.15rem; font-weight:800; line-height:1.2; }

  /* Desktop table */
  .table-wrap { background:#fff; border-radius:0 0 12px 12px; overflow:hidden; }
  table { width:100%; border-collapse:collapse; }
  thead th { padding:10px 14px; font-size:0.72rem; text-transform:uppercase; letter-spacing:0.05em; color:#64748b; font-weight:700; text-align:left; background:#f8fafc; border-bottom:2px solid #e2e8f0; white-space:nowrap; }
  td { padding:10px 14px; border-bottom:1px solid #f1f5f9; vertical-align:middle; font-size:0.9rem; }
  tr:last-child td { border-bottom:none; }
  .tag { display:inline-block; padding:1px 7px; border-radius:3px; font-size:0.72rem; font-weight:700; margin-right:4px; }
  .type-badge { display:inline-block; padding:2px 8px; border-radius:4px; font-size:0.75rem; font-weight:700; white-space:nowrap; }
  .amount-cell { text-align:right; font-weight:800; font-size:1rem; white-space:nowrap; }
  .status-cell { text-align:center; white-space:nowrap; font-size:0.85rem; font-weight:600; }
  .done { color:#16a34a; }
  .pending { color:#f59e0b; }

  /* Mobile card layout — hide table, show cards */
  .cards { display:none; padding:8px; background:#fff; border-radius:0 0 12px 12px; }
  .card { border-radius:10px; padding:14px; margin-bottom:8px; border-left:4px solid; }
  .card-top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px; }
  .card-name { font-weight:700; font-size:0.95rem; flex:1; min-width:0; }
  .card-amount { font-weight:800; font-size:1.1rem; white-space:nowrap; }
  .card-bottom { display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; }
  .card-meta { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .card-date { font-size:0.8rem; color:#64748b; font-weight:500; }

  .footer { padding:12px 16px; font-size:0.75rem; color:#94a3b8; text-align:right; background:#fff; border-top:1px solid #f1f5f9; border-radius:0 0 12px 12px; }

  /* Mobile breakpoint */
  @media (max-width: 600px) {
    body { padding:8px; }
    .table-wrap table { display:none; }
    .cards { display:block; }
    .footer { border-radius:0; }
    .sum-value { font-size:1rem; }
    .sum-label { font-size:0.65rem; }
    .sum-item { padding:12px 8px; }
  }
  @media print {
    body { background:#fff; padding:0; }
    .cards { display:none !important; }
    .table-wrap table { display:table !important; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1>📋 ${monthStr} 账单日程</h1>
    <p>导出时间：${new Date().toLocaleString('zh-CN')} &nbsp;·&nbsp; LoanManager</p>
  </div>

  <div class="summary">
    <div class="sum-item"><div class="sum-label">本月还款</div><div class="sum-value" style="color:#2563eb;">¥${totalLoan.toLocaleString('zh-CN',{minimumFractionDigits:2})}</div></div>
    <div class="sum-item"><div class="sum-label">本月收入</div><div class="sum-value" style="color:#16a34a;">+¥${totalIncome.toLocaleString('zh-CN',{minimumFractionDigits:2})}</div></div>
    <div class="sum-item"><div class="sum-label">日常支出</div><div class="sum-value" style="color:#7c3aed;">¥${totalExpense.toLocaleString('zh-CN',{minimumFractionDigits:2})}</div></div>
    <div class="sum-item"><div class="sum-label">净结余</div><div class="sum-value" style="color:${netColor};">${netSign}¥${net.toLocaleString('zh-CN',{minimumFractionDigits:2})}</div></div>
  </div>

  <div class="table-wrap">
    <!-- Desktop Table -->
    <table>
      <thead><tr><th>日期</th><th>项目名称</th><th>类型</th><th style="text-align:right;">金额</th><th style="text-align:center;">状态</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <!-- Mobile Cards -->
    <div class="cards">${sorted.map(e => {
        const loan = loans.find(l => l.id === e.loanId);
        const name = loan ? loan.name : (e.title.replace(/^\[.*?\]\s*/,'').replace(/\s*\(.*?\)\s*$/,''));
        const tColor = typeColor[e.type];
        const tBg = typeBg[e.type];
        const sign = e.type === 'income' ? '+' : '-';
        const dayLabel = e.day ? `${month+1}月${e.day}日` : '日期待定';
        const catBadge = loan ? `<span class="tag" style="background:${tColor}22;color:${tColor};">${loan.category||''}</span>` : '';
        const statusHtml = e.isPaid
            ? `<span class="done">✓ 已还/已收</span>`
            : `<span class="pending">○ 待处理</span>`;
        return `<div class="card" style="background:${tBg};border-color:${tColor};">
  <div class="card-top">
    <div class="card-name">${name}</div>
    <div class="card-amount" style="color:${tColor};">${sign}¥${e.amount.toLocaleString('zh-CN',{minimumFractionDigits:2})}</div>
  </div>
  <div class="card-bottom">
    <div class="card-meta">
      ${catBadge}
      <span class="type-badge" style="background:${tColor}18;color:${tColor};">${typeLabel[e.type]||e.type}</span>
      <span class="card-date">📅 ${dayLabel}</span>
    </div>
    ${statusHtml}
  </div>
</div>`;
    }).join('')}</div>

    <div class="footer">共 ${sorted.length} 条记录 &nbsp;·&nbsp; 还款 ${sorted.filter(e=>e.type!=='income'&&e.type!=='expense').length} 笔 &nbsp;·&nbsp; 收入 ${sorted.filter(e=>e.type==='income').length} 笔</div>
  </div>
</div>
</body></html>`;

    // Download as HTML file
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LoanManager_${year}年${String(month+1).padStart(2,'0')}月账单.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}



// Data Processing

function getEventsForMonth(year, month) {
    let events = [];
    
    loans.forEach(loan => {
        let maturityYear = Infinity;
        let maturityMonth = Infinity;
        let maturityDay = 31;

        if (loan.isSettled && loan.settledDate) {
            const settledDateObj = new Date(loan.settledDate);
            maturityYear = settledDateObj.getFullYear();
            maturityMonth = settledDateObj.getMonth();
            maturityDay = settledDateObj.getDate();
        } else if (loan.maturity) {
            const maturityDate = new Date(loan.maturity);
            maturityYear = maturityDate.getFullYear();
            maturityMonth = maturityDate.getMonth();
            maturityDay = maturityDate.getDate();
        }

        // --- START DATE FILTER ---
        // If loan has a startDate, skip months before it
        if (loan.startDate) {
            const sd = new Date(loan.startDate);
            const startYear = sd.getFullYear();
            const startMonth = sd.getMonth();
            if (year < startYear || (year === startYear && month < startMonth)) {
                return; // This month is before the loan started
            }
        }

        // Is maturity in the past?
        if (year > maturityYear || (year === maturityYear && month > maturityMonth)) {
            return; // Loan already matured and finished
        }

        // Add monthly interest event
        if (year < maturityYear || (year === maturityYear && month <= maturityMonth)) {
            let payDay = loan.day ? parseInt(loan.day) : 0;
            // Edge case: if month doesn't have that day (e.g., Feb 30), clamp to last day of month
            if (payDay > 0) {
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                if (payDay > daysInMonth) payDay = daysInMonth;
            }

            // Don't add regular interest if we are in maturity month and the regular pay day is AFTER maturity day
            if (!(loan.maturity && year === maturityYear && month === maturityMonth && payDay > maturityDay)) {
                const dateKey = `${year}-${String(month+1).padStart(2, '0')}-${payDay ? String(payDay).padStart(2, '0') : '00'}`;
                const eventId = `int_${loan.id}_${dateKey}`;
                
                events.push({
                    id: eventId,
                    loanId: loan.id,
                    type: 'interest',
                    title: `[${loan.category || 'A'}] ${loan.type === 'amortized' ? `${loan.name} (月供)` : `${loan.name} (利息)`}`,
                    amount: Number(loan.interest),
                    day: payDay,
                    dateKey: dateKey,
                    isPaid: paidStatuses[eventId] !== undefined ? paidStatuses[eventId] : (dateKey <= '2026-07-01'),
                    bank: loan.bank,
                    color: getCategoryColor(loan.category)
                });
            }
        }

        // Add principal repayment event if this is the maturity month AND it's an interest-only loan
        if (loan.type !== 'amortized' && loan.maturity && year === maturityYear && month === maturityMonth) {
            const dateKey = `${year}-${String(month+1).padStart(2, '0')}-${String(maturityDay).padStart(2, '0')}`;
            const eventId = `prin_${loan.id}_${dateKey}`;
            
            events.push({
                id: eventId,
                loanId: loan.id,
                type: 'principal',
                title: `[${loan.category || 'A'}] ${loan.name} (还本)`,
                amount: Number(loan.principal),
                day: maturityDay,
                dateKey: dateKey,
                isPaid: paidStatuses[eventId] !== undefined ? paidStatuses[eventId] : (dateKey <= '2026-07-01'),
                bank: loan.bank,
                color: getCategoryColor(loan.category)
            });
        }
    });

    // Add Income events
    incomes.forEach(inc => {
        if (inc.day) {
            const dateKey = `${year}-${String(month+1).padStart(2, '0')}-${String(inc.day).padStart(2, '0')}`;
            const eventId = `inc_${inc.id}_${dateKey}`;
            events.push({
                id: eventId,
                loanId: inc.id,
                type: 'income',
                title: `[收入] ${inc.name}`,
                amount: Number(inc.amount),
                day: inc.day,
                dateKey: dateKey,
                isPaid: false,
                bank: inc.category || '未分类',
                color: '#10b981' // Green
            });
        }
    });

    // Add Expense events (daily living) — auto-mark as paid if date has passed
    const today = new Date();
    expenses.forEach(exp => {
        if (exp.day) {
            const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(exp.day).padStart(2,'0')}`;
            const eventId = `exp_${exp.id}_${dateKey}`;
            // Auto-deduct: considered "paid" if we're past that day in the current/past month
            const isPastMonth = (year < today.getFullYear()) || (year === today.getFullYear() && month < today.getMonth());
            const isPastDay = (year === today.getFullYear() && month === today.getMonth() && exp.day <= today.getDate());
            const autoDeducted = isPastMonth || isPastDay;
            events.push({
                id: eventId,
                loanId: exp.id,
                type: 'expense',
                title: `[支出] ${exp.name}`,
                amount: Number(exp.amount),
                day: exp.day,
                dateKey,
                isPaid: autoDeducted,
                bank: exp.category || '其他',
                color: '#f59e0b'
            });
        }
    });

    return events.filter(e => e.amount > 0);
}

// Rendering
function renderApp() {
    renderDashboard();
    renderLoansList();
    renderIncomesList();
}

function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    } else if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    renderDashboard();
}

function renderDashboard() {
    const monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
    document.getElementById('current-month-display').innerText = `${currentYear}年 ${monthNames[currentMonth]}`;

    const events = getEventsForMonth(currentYear, currentMonth);
    
    // Calculate Stats
    const elDue = document.getElementById('stat-total-due');
    const elPaid = document.getElementById('stat-total-paid');
    const elRemaining = document.getElementById('stat-total-remaining');
    const elIncome = document.getElementById('stat-total-income');
    const elNetFlow = document.getElementById('stat-net-flow');
    const netFlowCard = document.getElementById('stat-net-flow-card');

    let totalDue = 0;
    let totalPaid = 0;
    let totalIncome = 0;
    let totalExpenses = 0;

    events.forEach(e => {
        if (e.type === 'income') {
            totalIncome += e.amount;
        } else if (e.type === 'expense') {
            totalExpenses += e.amount;
        } else {
            totalDue += e.amount;
            if (e.isPaid) totalPaid += e.amount;
        }
    });

    const netFlow = totalIncome - totalDue - totalExpenses;

    if (elDue) elDue.innerText = `¥${totalDue.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (elPaid) elPaid.innerText = `¥${totalPaid.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (elRemaining) elRemaining.innerText = `¥${(totalDue - totalPaid).toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (elIncome) elIncome.innerText = `¥${totalIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    
    if (elNetFlow) {
        elNetFlow.innerText = `¥${netFlow.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
        if (netFlow < 0) {
            elNetFlow.style.color = 'var(--danger-color)';
            if (netFlowCard) {
                netFlowCard.style.borderColor = 'rgba(244,63,94,0.3)';
                netFlowCard.querySelector('.stat-icon').style.color = 'var(--danger-color)';
                netFlowCard.querySelector('.stat-icon').style.background = 'rgba(244,63,94,0.1)';
            }
        } else {
            elNetFlow.style.color = 'var(--accent-color)';
            if (netFlowCard) {
                netFlowCard.style.borderColor = 'rgba(16,185,129,0.2)';
                netFlowCard.querySelector('.stat-icon').style.color = 'var(--accent-color)';
                netFlowCard.querySelector('.stat-icon').style.background = 'rgba(16,185,129,0.1)';
            }
        }
    }

    renderCalendar(events);
    renderUpcoming(events);
    renderChart();
}

function renderCalendar(events) {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;

    // Fill previous month padding
    for (let i = 0; i < firstDay; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell other-month';
        cell.innerHTML = `<span class="date-number">${prevMonthDays - firstDay + i + 1}</span>`;
        grid.appendChild(cell);
    }

    // Fill current month
    for (let day = 1; day <= daysInMonth; day++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        if (isCurrentMonth && day === today.getDate()) {
            cell.classList.add('today');
        }

        let html = `<span class="date-number">${day}</span><div class="events-container">`;
        
        // Find events for this day
        const dayEvents = events.filter(e => e.day === day);
        
        // Group loan expenses by category; track income by category; track daily expenses
        const categoryTotals = {}; // { 'A': { amount, paid } }
        const incomeByCat = {};    // { '工资': amount, '租金': amount, ... }
        let dayLivingExpense = 0;
        let dayLivingDeducted = false;

        dayEvents.forEach(e => {
            if (e.type === 'income') {
                // Find the income source to get its category
                const src = incomes.find(i => i.id === e.loanId);
                const cat = (src && src.category) ? src.category : '收入';
                incomeByCat[cat] = (incomeByCat[cat] || 0) + e.amount;
            } else if (e.type === 'expense') {
                dayLivingExpense += e.amount;
                if (e.isPaid) dayLivingDeducted = true;
            } else {
                const loan = loans.find(l => l.id === e.loanId);
                const cat = loan ? (loan.category || 'A') : 'A';
                if (!categoryTotals[cat]) categoryTotals[cat] = { amount: 0, paid: 0 };
                categoryTotals[cat].amount += e.amount;
                if (e.isPaid) categoryTotals[cat].paid += e.amount;
            }
        });

        // Helper function to format large numbers compactly to save space in narrow mobile columns
        const formatEventAmount = (num) => {
            const abs = Math.abs(num);
            if (abs >= 10000) {
                // Return in format '30W' or '1.5W'
                return (abs / 10000).toFixed(abs % 10000 === 0 ? 0 : 1).replace(/\.0$/, '') + 'W';
            }
            return Math.round(abs).toLocaleString();
        };

        // Income lines — full amount (green)
        Object.entries(incomeByCat).forEach(([cat, amount]) => {
            html += `<div class="calendar-event income">+${formatEventAmount(amount)}</div>`;
        });

        // Loan repayment lines per category (amber)
        ['A','B','C','D','E'].forEach(cat => {
            if (!categoryTotals[cat]) return;
            const { amount, paid } = categoryTotals[cat];
            const isAllPaid = paid >= amount;
            const style = `border-left-color:#f59e0b;color:#fbbf24;${isAllPaid ? 'opacity:0.4;text-decoration:line-through;' : ''}`;
            html += `<div class="calendar-event" style="${style}">-${formatEventAmount(amount)}</div>`;
        });

        // Daily living expense
        if (dayLivingExpense > 0) {
            const dStyle = dayLivingDeducted
                ? 'border-left-color:#f59e0b;opacity:0.4;text-decoration:line-through;'
                : 'border-left-color:#f59e0b;color:#fbbf24;';
            html += `<div class="calendar-event" style="${dStyle}">-${formatEventAmount(dayLivingExpense)}</div>`;
        }

        html += `</div>`;
        cell.innerHTML = html;

        if (dayEvents.length > 0) {
            cell.addEventListener('click', () => openDayDetails(day, dayEvents));
        }

        grid.appendChild(cell);
    }

    // Fill next month padding
    const totalCells = firstDay + daysInMonth;
    const nextPadding = Math.ceil(totalCells / 7) * 7 - totalCells;
    for (let i = 1; i <= nextPadding; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell other-month';
        cell.innerHTML = `<span class="date-number">${i}</span>`;
        grid.appendChild(cell);
    }
}

function renderUpcoming(events) {
    const list = document.getElementById('upcoming-list');
    list.innerHTML = '';

    let displayEvents = events;

    // Remove the filter that hid past events in the current month
    // so we show the full month's cash flow timeline

    // Sort by day
    displayEvents.sort((a, b) => a.day - b.day);

    if (displayEvents.length === 0) {
        list.innerHTML = '<div style="padding: 1rem; color: var(--text-muted); text-align: center;">本月无账单/收入</div>';
        return;
    }

    displayEvents.forEach(e => {
        const item = document.createElement('li');
        item.className = `upcoming-item ${e.type} ${e.isPaid ? 'paid' : ''}`;
        item.style.cursor = 'pointer';
        if (!e.isPaid) {
            item.style.borderLeftColor = e.color;
            item.style.backgroundColor = e.color + '0d'; // ~5% opacity
        }

        let titleText = e.title;
        // Inject category into income titles if not already there
        if (e.type === 'income') {
            const src = incomes.find(i => i.id === e.loanId);
            const cat = (src && src.category) ? src.category : '其他';
            titleText += ` (${cat})`;
        }

        item.innerHTML = `
            <div class="upcoming-date">${e.day === 0 ? '日期待定' : (currentMonth + 1) + '月' + e.day + '日'}</div>
            <div class="upcoming-title">${titleText}</div>
            <div class="upcoming-amount">¥${e.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
        `;
        item.addEventListener('click', () => {
            if (e.day === 0) {
                openDayDetails(0, [e]);
            } else {
                const dayEvents = events.filter(ev => ev.day === e.day);
                openDayDetails(e.day, dayEvents);
            }
        });
        list.appendChild(item);
    });
}

function renderLoansList() {
    const tbody = document.getElementById('loans-tbody');
    const emptyState = document.getElementById('empty-loans-state');
    const table = document.querySelector('.loans-table');
    const archivedPanel = document.getElementById('archived-loans-panel');
    const archivedTbody = document.getElementById('archived-loans-tbody');
    
    let totalOriginal = 0;
    let totalRemaining = 0;

    tbody.innerHTML = '';
    if (archivedTbody) archivedTbody.innerHTML = '';

    const activeLoans = loans.filter(l => !l.isSettled);
    const archivedLoans = loans.filter(l => l.isSettled);

    if (activeLoans.length === 0) {
        table.style.display = 'none';
        emptyState.style.display = 'flex';
    } else {
        table.style.display = 'table';
        emptyState.style.display = 'none';
        
        activeLoans.forEach(loan => {
            const tr = document.createElement('tr');
            const catColor = getCategoryColor(loan.category);
            const remaining = loan.remaining !== undefined ? loan.remaining : loan.principal;
            
            totalOriginal += Number(loan.principal);
            totalRemaining += Number(remaining);

            tr.innerHTML = `
                <td><span class="tag" style="background:${catColor};color:white;font-weight:bold;padding:4px 10px;border-radius:4px;box-shadow:0 2px 4px ${catColor}40;">${loan.category || 'A'}</span></td>
                <td>
                    <strong>${loan.name}</strong><br>
                    <small style="color:var(--text-muted)">${loan.type === 'amortized' ? '等额本息/分期' : '先息后本'}</small>
                    ${loan.startDate ? `<br><small style="color:var(--text-muted)">起始: ${loan.startDate}</small>` : ''}
                </td>
                <td>
                    <div>原始: ¥${Number(loan.principal).toLocaleString()}</div>
                    <div style="color:var(--accent-color);font-weight:600;">剩余: ¥${Number(remaining).toLocaleString()}</div>
                </td>
                <td>¥${Number(loan.interest).toLocaleString()}</td>
                <td>${loan.day ? `每月 ${loan.day} 日` : '日期待定'}</td>
                <td>${loan.maturity || '长期/未定'}</td>
                <td>${loan.bank || '-'}</td>
                <td>
                    <div class="action-btns">
                        <button class="btn-text success" onclick="settleLoan('${loan.id}')" title="提前还清"><i class="fa-solid fa-handshake"></i></button>
                        <button class="btn-text edit" onclick="editLoan('${loan.id}')"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn-text delete" onclick="deleteLoan('${loan.id}')"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    if (archivedLoans.length > 0 && archivedPanel && archivedTbody) {
        archivedPanel.style.display = 'block';
        archivedLoans.forEach(loan => {
            const tr = document.createElement('tr');
            const catColor = getCategoryColor(loan.category);
            tr.innerHTML = `
                <td><span class="tag" style="background:${catColor};color:white;font-weight:bold;padding:4px 10px;border-radius:4px;box-shadow:0 2px 4px ${catColor}40;">${loan.category || 'A'}</span></td>
                <td>
                    <strong>${loan.name}</strong><br>
                    <small style="color:var(--text-muted)">${loan.type === 'amortized' ? '等额本息/分期' : '先息后本'}</small>
                    <br><small style="color:var(--success-color)">结清于: ${loan.settledDate || '未知'}</small>
                </td>
                <td>¥${Number(loan.principal).toLocaleString()}</td>
                <td>¥${Number(loan.interest).toLocaleString()}</td>
                <td>${loan.day ? `每月 ${loan.day} 日` : '日期待定'}</td>
                <td><span class="tag" style="background:var(--success-color);color:white;padding:4px 8px;border-radius:4px;font-size:0.8rem;"><i class="fa-solid fa-check"></i> 已结清</span></td>
                <td>${loan.bank || '-'}</td>
                <td>
                    <div class="action-btns">
                        <button class="btn-text edit" onclick="unsettleLoan('${loan.id}')" title="撤销结清"><i class="fa-solid fa-rotate-left"></i></button>
                        <button class="btn-text delete" onclick="deleteLoan('${loan.id}')"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            archivedTbody.appendChild(tr);
        });
    } else if (archivedPanel) {
        archivedPanel.style.display = 'none';
    }

    // Sync monthly panel month with current
    mpYear = currentYear;
    mpMonth = currentMonth;
    renderMonthlyPaymentPanel();

    updateLoansStats(totalOriginal, totalRemaining);
}

function renderIncomesList() {
    const tbody = document.getElementById('incomes-tbody');
    const emptyState = document.getElementById('empty-incomes-state');
    const table = document.querySelector('#incomes-view .loans-table');
    const statTotal = document.getElementById('stat-incomes-total');
    
    if (!tbody) return;

    let total = 0;
    tbody.innerHTML = '';

    if (incomes.length === 0) {
        if(table) table.style.display = 'none';
        if(emptyState) emptyState.style.display = 'flex';
        if(statTotal) statTotal.innerText = '¥0.00';
        return;
    }

    if(table) table.style.display = 'table';
    if(emptyState) emptyState.style.display = 'none';

    incomes.forEach(inc => {
        total += Number(inc.amount);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${inc.name}</strong></td>
            <td style="color:var(--accent-color);font-weight:600;">¥${Number(inc.amount).toLocaleString()}</td>
            <td>${inc.day ? `每月 ${inc.day} 日` : '日期待定'}</td>
            <td><span class="tag" style="background:#10b981;color:white;">${inc.category || '未分类'}</span></td>
            <td>
                <button class="btn-secondary btn-small" onclick="editIncome('${inc.id}')">编辑</button>
                <button class="btn-secondary btn-small" onclick="deleteIncome('${inc.id}')" style="color:var(--danger-color);border-color:var(--danger-color);background:transparent;">删除</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    if (statTotal) {
        statTotal.innerText = `¥${total.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    }
}

function updateLoansStats(original, remaining) {
    const elOriginal = document.getElementById('stat-loans-total-original');
    const elRemaining = document.getElementById('stat-loans-total-remaining');
    if (elOriginal) elOriginal.innerText = `¥${original.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (elRemaining) elRemaining.innerText = `¥${remaining.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
}

function renderExpensesList() {
    const tbody = document.getElementById('expenses-tbody');
    const emptyState = document.getElementById('empty-expenses-state');
    const table = document.getElementById('expenses-table');
    const statTotal = document.getElementById('stat-expenses-total');
    const statBurden = document.getElementById('stat-expenses-total-burden');
    const statDisposable = document.getElementById('stat-expenses-disposable');

    if (!tbody) return;

    let totalExp = 0;
    tbody.innerHTML = '';

    if (expenses.length === 0) {
        if (table) table.style.display = 'none';
        if (emptyState) emptyState.style.display = 'flex';
        if (statTotal) statTotal.innerText = '¥0.00';
        return;
    }

    if (table) table.style.display = 'table';
    if (emptyState) emptyState.style.display = 'none';

    const catColors = { '餐饮':'#f59e0b','生活':'#3b82f6','交通':'#06b6d4','通讯':'#6366f1','固定':'#64748b','社交':'#ec4899','娱乐':'#8b5cf6','医疗':'#10b981','教育':'#f43f5e','其他':'#94a3b8' };

    expenses.forEach(exp => {
        totalExp += Number(exp.amount);
        const color = catColors[exp.category] || '#94a3b8';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${exp.name}</strong></td>
            <td style="color:#8b5cf6;font-weight:600;">¥${Number(exp.amount).toLocaleString()}</td>
            <td>${exp.day ? `每月 ${exp.day} 日` : '不固定'}</td>
            <td><span class="tag" style="background:${color}22;color:${color};border:1px solid ${color}44;">${exp.category || '其他'}</span></td>
            <td>
                <button class="btn-secondary btn-small" onclick="editExpense('${exp.id}')">编辑</button>
                <button class="btn-secondary btn-small" onclick="deleteExpense('${exp.id}')" style="color:var(--danger-color);border-color:var(--danger-color);background:transparent;">删除</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Compute monthly loan payments for burden stat
    const events = getEventsForMonth(currentYear, currentMonth);
    let totalLoanDue = 0;
    events.forEach(e => { if (e.type !== 'income' && e.type !== 'expense') totalLoanDue += e.amount; });
    let totalIncome = 0;
    events.forEach(e => { if (e.type === 'income') totalIncome += e.amount; });

    if (statTotal) statTotal.innerText = `¥${totalExp.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (statBurden) statBurden.innerText = `¥${(totalLoanDue + totalExp).toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (statDisposable) statDisposable.innerText = `¥${(totalIncome - totalLoanDue - totalExp).toLocaleString(undefined, {minimumFractionDigits: 2})}`;
}

// Expense CRUD
function saveExpense() {
    const id = document.getElementById('expense-id').value || generateId();
    const exp = {
        id,
        name: document.getElementById('expense-name').value,
        amount: document.getElementById('expense-amount').value,
        day: document.getElementById('expense-day').value ? parseInt(document.getElementById('expense-day').value) : null,
        category: document.getElementById('expense-category').value
    };
    const idx = expenses.findIndex(e => e.id === id);
    if (idx >= 0) expenses[idx] = exp; else expenses.push(exp);

    // Clean up stale paidStatus keys for expense events (they don't need paid tracking)
    Object.keys(paidStatuses).forEach(key => {
        if (key.startsWith('exp_')) delete paidStatuses[key];
    });

    saveData();
    closeModal('expense-modal');
    renderExpensesList();
    renderDashboard();
}

window.editExpense = function(id) {
    const exp = expenses.find(e => e.id === id);
    if (!exp) return;
    document.getElementById('expense-id').value = exp.id;
    document.getElementById('expense-name').value = exp.name;
    document.getElementById('expense-amount').value = exp.amount;
    document.getElementById('expense-day').value = exp.day || '';
    document.getElementById('expense-category').value = exp.category || '其他';
    document.getElementById('expense-modal-title').innerText = '编辑日常支出';
    openModal('expense-modal');
}

window.deleteExpense = function(id) {
    if (confirm('确定要删除这条支出记录吗？')) {
        expenses = expenses.filter(e => e.id !== id);
        saveData();
        renderExpensesList();
        renderDashboard();
    }
}

// CRUD Operations
function saveLoan() {
    const id = document.getElementById('loan-id').value || generateId();
    const loan = {
        id: id,
        category: document.getElementById('loan-category').value || 'A',
        type: document.getElementById('loan-type').value,
        name: document.getElementById('loan-name').value,
        principal: document.getElementById('loan-principal').value,
        remaining: document.getElementById('loan-remaining').value ? document.getElementById('loan-remaining').value : document.getElementById('loan-principal').value,
        rate: document.getElementById('loan-rate').value,
        interest: document.getElementById('loan-interest').value,
        day: document.getElementById('loan-day').value ? parseInt(document.getElementById('loan-day').value) : null,
        startDate: document.getElementById('loan-start-date').value || null,
        maturity: document.getElementById('loan-maturity').value || null,
        bank: document.getElementById('loan-bank').value
    };

    const existingIndex = loans.findIndex(l => l.id === id);
    if (existingIndex >= 0) {
        loans[existingIndex] = loan;
    } else {
        loans.push(loan);
    }

    saveData();
    closeModal('loan-modal');
    renderApp();
}

window.editLoan = function(id) {
    const loan = loans.find(l => l.id === id);
    if (!loan) return;

    document.getElementById('loan-id').value = loan.id;
    if(document.getElementById('loan-category')) document.getElementById('loan-category').value = loan.category || 'A';
    if(document.getElementById('loan-type')) document.getElementById('loan-type').value = loan.type || 'interest_only';
    document.getElementById('loan-name').value = loan.name;
    document.getElementById('loan-principal').value = loan.principal;
    if(document.getElementById('loan-remaining')) document.getElementById('loan-remaining').value = loan.remaining !== undefined ? loan.remaining : '';
    document.getElementById('loan-rate').value = loan.rate || '';
    document.getElementById('loan-interest').value = loan.interest;
    document.getElementById('loan-day').value = loan.day || '';
    if(document.getElementById('loan-start-date')) document.getElementById('loan-start-date').value = loan.startDate || '';
    document.getElementById('loan-maturity').value = loan.maturity || '';
    document.getElementById('loan-bank').value = loan.bank || '';

    document.getElementById('modal-title').innerText = '编辑贷款信息';
    openModal('loan-modal');
}

window.deleteLoan = function(id) {
    if(confirm('确定要删除这条贷款记录吗？相关的还款状态也会丢失。')) {
        loans = loans.filter(l => l.id !== id);
        saveData();
        renderApp();
    }
}

window.settleLoan = function(id) {
    if(confirm('确定要把这笔贷款标记为“已结清”吗？标记后，从明天起它将不再出现在您的还款日历中，且剩余本金归零。')) {
        const idx = loans.findIndex(l => l.id === id);
        if (idx >= 0) {
            loans[idx].isSettled = true;
            loans[idx].settledDate = new Date().toISOString().split('T')[0];
            loans[idx].remaining = 0;
            saveData();
            renderApp();
        }
    }
}

window.unsettleLoan = function(id) {
    if(confirm('确定要撤销“已结清”状态吗？')) {
        const idx = loans.findIndex(l => l.id === id);
        if (idx >= 0) {
            loans[idx].isSettled = false;
            loans[idx].settledDate = null;
            loans[idx].remaining = loans[idx].principal; // 重置剩余本金为原始本金
            saveData();
            renderApp();
        }
    }
}

// Day Details
function openDayDetails(day, events) {
    if (day === 0) {
        document.getElementById('day-modal-title').innerText = `${currentYear}年${currentMonth + 1}月 待还款项 (具体日期未定)`;
    } else {
        document.getElementById('day-modal-title').innerText = `${currentYear}年${currentMonth + 1}月${day}日 当日详情`;
    }
    
    const content = document.getElementById('day-modal-content');
    content.innerHTML = '';

    // Separate: loans first, then income, then living expenses
    const sorted = [
        ...events.filter(e => e.type !== 'income' && e.type !== 'expense'),
        ...events.filter(e => e.type === 'income'),
        ...events.filter(e => e.type === 'expense'),
    ];

    sorted.forEach(e => {
        const card = document.createElement('div');
        card.className = `detail-card ${e.type}`;

        const isLoan = (e.type !== 'income' && e.type !== 'expense');
        const isExpense = (e.type === 'expense');

        // Build the footer section based on type
        let footer = '';
        if (isLoan) {
            footer = `
                <div class="detail-info"><div><i class="fa-solid fa-building-columns"></i> 银行卡：${e.bank || '未填写'}</div></div>
                <div class="detail-actions">
                    <button class="btn-${e.isPaid ? 'secondary' : 'primary'} btn-small" onclick="togglePaymentStatus('${e.id}')">
                        ${e.isPaid ? '✓ 取消标记' : '标记为已还'}
                    </button>
                </div>`;
        } else if (isExpense) {
            footer = `<div class="detail-info"><div><i class="fa-solid fa-tag"></i> 类别：${e.bank || '其他'}</div></div>`;
        } else {
            footer = `<div class="detail-info"><div><i class="fa-solid fa-circle-check" style="color:var(--success-color);"></i> 收入项</div></div>`;
        }

        card.innerHTML = `
            <div class="detail-header">
                <span class="detail-title">${e.title}</span>
                <span class="detail-amount">¥${e.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
            ${footer}
        `;
        content.appendChild(card);
    });

    openModal('day-modal');
}

// Analytics (Chart.js)
function renderChart() {
    const ctx = document.getElementById('cashflowChart');
    if (!ctx) return;

    const labels = [];
    const incomeData = [];
    const dueData = [];
    const netFlowData = [];

    // Calculate next 12 months
    let tempDate = new Date(currentYear, currentMonth, 1);
    
    for (let i = 0; i < 12; i++) {
        const y = tempDate.getFullYear();
        const m = tempDate.getMonth();
        labels.push(`${y}年${m+1}月`);
        
        const monthlyEvents = getEventsForMonth(y, m);
        let inc = 0, due = 0, exp = 0;
        monthlyEvents.forEach(e => {
            if (e.type === 'income') inc += e.amount;
            else if (e.type === 'expense') exp += e.amount;
            else due += e.amount;
        });
        
        incomeData.push(inc);
        dueData.push(due + exp);
        netFlowData.push(inc - due - exp);

        tempDate.setMonth(tempDate.getMonth() + 1);
    }

    if (cashflowChart) {
        cashflowChart.destroy();
    }

    // ---- Theme-aware colors ----
    // Read from CSS variables so they auto-adapt to light/dark/morandi/elder
    const style = getComputedStyle(document.body);
    const textPrimary   = style.getPropertyValue('--text-primary').trim()   || '#e2e8f0';
    const textSecondary = style.getPropertyValue('--text-secondary').trim() || '#a1a1aa';
    const textMuted     = style.getPropertyValue('--text-muted').trim()     || '#64748b';
    const glassBorder   = style.getPropertyValue('--glass-border').trim()   || 'rgba(255,255,255,0.08)';
    const glassPanel    = style.getPropertyValue('--glass-bg').trim()       || 'rgba(24,24,40,0.9)';
    const primaryColor  = style.getPropertyValue('--primary-color').trim()  || '#3b82f6';

    // For tooltip bg: use glass-bg and add opacity
    // Convert to rgba with fallback
    const isDark = !document.body.hasAttribute('data-theme');

    const tooltipBg     = isDark ? 'rgba(15,20,40,0.95)' : 'rgba(255,255,255,0.97)';
    const tooltipBorder = isDark ? 'rgba(255,255,255,0.1)' : glassBorder;
    const gridColor     = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

    cashflowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '预计总收入',
                    data: incomeData,
                    backgroundColor: 'rgba(16, 185, 129, 0.20)',
                    borderColor: 'rgba(16, 185, 129, 0.75)',
                    borderWidth: 1.5,
                    borderRadius: 4,
                    order: 2
                },
                {
                    label: '预计需还款',
                    data: dueData,
                    backgroundColor: 'rgba(244, 63, 94, 0.18)',
                    borderColor: 'rgba(244, 63, 94, 0.70)',
                    borderWidth: 1.5,
                    borderRadius: 4,
                    order: 3
                },
                {
                    label: '净结余',
                    data: netFlowData,
                    type: 'line',
                    borderColor: primaryColor,
                    backgroundColor: primaryColor,
                    pointBackgroundColor: primaryColor,
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    borderWidth: 2.5,
                    tension: 0.35,
                    fill: false,
                    order: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                y: {
                    grid: { color: gridColor },
                    ticks: {
                        color: textSecondary,
                        font: { size: 11 },
                        callback: v => v >= 10000 ? (v/10000).toFixed(0)+'万' : v.toLocaleString()
                    },
                    border: { color: 'transparent' }
                },
                x: {
                    grid: { display: false },
                    ticks: {
                        color: textSecondary,
                        font: { size: 11 },
                        maxRotation: 30
                    },
                    border: { color: 'transparent' }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: textPrimary,
                        font: { size: 12, weight: '600' },
                        padding: 20,
                        boxWidth: 12,
                        boxHeight: 12,
                        usePointStyle: true,
                        pointStyle: 'rectRounded'
                    }
                },
                tooltip: {
                    backgroundColor: tooltipBg,
                    titleColor: textPrimary,
                    bodyColor: textSecondary,
                    borderColor: tooltipBorder,
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    boxPadding: 4,
                    callbacks: {
                        label: ctx => {
                            const v = ctx.parsed.y;
                            const sign = ctx.datasetIndex === 2 && v >= 0 ? '+' : '';
                            const abs = Math.abs(v);
                            const fmt = abs >= 10000
                                ? (abs/10000).toFixed(1) + '万'
                                : abs.toLocaleString('zh-CN', {minimumFractionDigits: 2});
                            return ` ${ctx.dataset.label}: ${sign}¥${fmt}`;
                        }
                    }
                }
            }
        }
    });
}


// Data Backup & Restore
function exportData() {
    const data = {
        loans,
        incomes,
        expenses,
        paidStatuses,
        exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LoanManager_Backup_${currentYear}${String(currentMonth+1).padStart(2,'0')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.loans && Array.isArray(data.loans)) {
                loans = data.loans;
                incomes = data.incomes || [];
                expenses = data.expenses || [];
                paidStatuses = data.paidStatuses || {};
                saveData();
                alert('数据恢复成功！');
                renderApp();
            } else {
                alert('无效的备份文件！');
            }
        } catch (err) {
            alert('读取文件失败：' + err.message);
        }
    };
    reader.readAsText(file);
    // Reset input
    event.target.value = '';
}

// Bind backup events
document.addEventListener('DOMContentLoaded', () => {
    const expBtn = document.getElementById('export-btn');
    const impBtn = document.getElementById('import-btn');
    const impFile = document.getElementById('import-file');
    
    if (expBtn) expBtn.addEventListener('click', exportData);
    if (impBtn) impBtn.addEventListener('click', () => impFile.click());
    if (impFile) impFile.addEventListener('change', importData);
});

// Income CRUD Operations
function saveIncome() {
    const id = document.getElementById('income-id').value || generateId();
    const income = {
        id: id,
        name: document.getElementById('income-name').value,
        amount: document.getElementById('income-amount').value,
        day: document.getElementById('income-day').value ? parseInt(document.getElementById('income-day').value) : null,
        category: document.getElementById('income-category').value
    };

    const existingIndex = incomes.findIndex(i => i.id === id);
    if (existingIndex >= 0) {
        incomes[existingIndex] = income;
    } else {
        incomes.push(income);
    }

    saveData();
    closeModal('income-modal');
    renderApp();
}

window.editIncome = function(id) {
    const inc = incomes.find(i => i.id === id);
    if (!inc) return;

    document.getElementById('income-id').value = inc.id;
    document.getElementById('income-name').value = inc.name;
    document.getElementById('income-amount').value = inc.amount;
    document.getElementById('income-day').value = inc.day || '';
    document.getElementById('income-category').value = inc.category || '';

    document.getElementById('income-modal-title').innerText = '编辑收入信息';
    openModal('income-modal');
}

window.deleteIncome = function(id) {
    if(confirm('确定要删除这条收入记录吗？')) {
        incomes = incomes.filter(i => i.id !== id);
        saveData();
        renderApp();
    }
}

window.togglePaymentStatus = function(eventId) {
    if (paidStatuses[eventId]) {
        delete paidStatuses[eventId];
    } else {
        paidStatuses[eventId] = true;
    }
    saveData();
    
    // Re-render
    renderDashboard();
    
    // Update Modal
    const [, month, day] = eventId.split('_')[2].split('-');
    // Re-fetch events for this specific day to update modal view
    const allEvents = getEventsForMonth(currentYear, currentMonth);
    const dayEvents = allEvents.filter(e => e.day === parseInt(day, 10));
    openDayDetails(parseInt(day, 10), dayEvents);
}

// ==========================================
// Cloud Sync System (GitHub Gist)
// ==========================================

let syncConfig = {
    pat: localStorage.getItem('loanManager_githubPat') || '',
    gistId: localStorage.getItem('loanManager_syncGistId') || '',
    deviceName: localStorage.getItem('loanManager_syncDeviceName') || '我的设备',
    localUpdated: localStorage.getItem('loanManager_localUpdated') || '从未修改'
};

function getLocalDataPayload() {
    return {
        version: "1.0",
        lastSavedAt: new Date().toLocaleString('zh-CN'),
        deviceName: syncConfig.deviceName,
        data: {
            loans, incomes, expenses, paidStatuses
        }
    };
}

async function discoverOrCreateGist(pat) {
    const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'Authorization': `token ${pat}`
    };
    
    const res = await fetch('https://api.github.com/gists', { headers });
    if (!res.ok) throw new Error('Token 无效或网络错误 (需勾选 gist 权限)');
    const gists = await res.json();
    const syncGist = gists.find(g => g.files['loan-manager-sync.json']);
    
    if (syncGist) {
        return syncGist.id;
    }
    
    const createRes = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers,
        body: JSON.stringify({
            description: 'LoanManager Cloud Sync Data',
            public: false,
            files: {
                'loan-manager-sync.json': {
                    content: JSON.stringify(getLocalDataPayload(), null, 2)
                }
            }
        })
    });
    if (!createRes.ok) throw new Error('创建存档失败，请检查 Token 权限');
    const newGist = await createRes.json();
    return newGist.id;
}

async function initSyncModal() {
    document.getElementById('sync-token').value = syncConfig.pat;
    document.getElementById('sync-device-name').value = syncConfig.deviceName;
    document.getElementById('sync-local-time').textContent = syncConfig.localUpdated;
    
    const cloudTimeEl = document.getElementById('sync-cloud-time');
    const cloudDevEl = document.getElementById('sync-cloud-device');
    cloudTimeEl.textContent = '检测中...';
    cloudDevEl.textContent = '';
    cloudTimeEl.style.color = 'var(--text-secondary)';

    if (!syncConfig.pat) {
        cloudTimeEl.textContent = '未配置 Token';
        return;
    }
    
    try {
        if (!syncConfig.gistId) {
            cloudTimeEl.textContent = '正在连接云端...';
            syncConfig.gistId = await discoverOrCreateGist(syncConfig.pat);
            localStorage.setItem('loanManager_syncGistId', syncConfig.gistId);
        }
        
        const res = await fetch(`https://api.github.com/gists/${syncConfig.gistId}`, {
            headers: { 'Authorization': `token ${syncConfig.pat}` }
        });
        if (!res.ok) {
            if (res.status === 404) {
                localStorage.removeItem('loanManager_syncGistId');
                syncConfig.gistId = '';
                throw new Error('找不到存档，请重试');
            }
            throw new Error('获取云端状态失败');
        }
        
        const gist = await res.json();
        const content = gist.files['loan-manager-sync.json'].content;
        const parsed = JSON.parse(content);
        
        cloudTimeEl.textContent = parsed.lastSavedAt || '未知时间';
        cloudTimeEl.style.color = '#3b82f6';
        cloudDevEl.textContent = `(来自: ${parsed.deviceName || '未知设备'})`;
        
    } catch (e) {
        cloudTimeEl.textContent = e.message;
        cloudTimeEl.style.color = 'var(--danger-color)';
    }

    const backupStr = localStorage.getItem('loanManager_syncBackup');
    const undoBtn = document.getElementById('btn-sync-undo');
    if (undoBtn) {
        undoBtn.style.display = backupStr ? 'block' : 'none';
    }
}

// Intercept save to update local timestamp
const _originalSaveData = saveData;
saveData = function() {
    _originalSaveData();
    syncConfig.localUpdated = new Date().toLocaleString('zh-CN');
    localStorage.setItem('loanManager_localUpdated', syncConfig.localUpdated);
};

document.getElementById('btn-sync-push')?.addEventListener('click', async () => {
    const pat = document.getElementById('sync-token').value.trim();
    const dev = document.getElementById('sync-device-name').value.trim();
    if (!pat) return alert('请输入 GitHub PAT');
    if (!dev) return alert('请输入设备名称');
    
    syncConfig.pat = pat;
    syncConfig.deviceName = dev;
    localStorage.setItem('loanManager_githubPat', pat);
    localStorage.setItem('loanManager_syncDeviceName', dev);
    
    const btn = document.getElementById('btn-sync-push');
    const origHtml = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 保存中...';
    btn.disabled = true;
    
    try {
        if (!syncConfig.gistId) {
            syncConfig.gistId = await discoverOrCreateGist(pat);
            localStorage.setItem('loanManager_syncGistId', syncConfig.gistId);
        }
        
        const payload = getLocalDataPayload();
        const res = await fetch(`https://api.github.com/gists/${syncConfig.gistId}`, {
            method: 'PATCH',
            headers: {
                'Accept': 'application/vnd.github.v3+json',
                'Authorization': `token ${pat}`
            },
            body: JSON.stringify({
                files: {
                    'loan-manager-sync.json': {
                        content: JSON.stringify(payload, null, 2)
                    }
                }
            })
        });
        
        if (!res.ok) throw new Error('保存失败，请检查 Token');
        
        alert('✅ 成功：本机进度已覆盖云端！');
        initSyncModal();
    } catch (e) {
        alert(e.message);
    } finally {
        btn.innerHTML = origHtml;
        btn.disabled = false;
    }
});

document.getElementById('btn-sync-pull')?.addEventListener('click', async () => {
    const pat = document.getElementById('sync-token').value.trim();
    if (!pat) return alert('请输入 GitHub PAT');
    
    const btn = document.getElementById('btn-sync-pull');
    const origHtml = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 读取中...';
    btn.disabled = true;
    
    try {
        if (!syncConfig.gistId) {
            syncConfig.gistId = await discoverOrCreateGist(pat);
            localStorage.setItem('loanManager_syncGistId', syncConfig.gistId);
        }
        
        const res = await fetch(`https://api.github.com/gists/${syncConfig.gistId}`, {
            headers: { 'Authorization': `token ${pat}` }
        });
        if (!res.ok) throw new Error('拉取失败，请检查 Token');
        
        const gist = await res.json();
        const content = gist.files['loan-manager-sync.json'].content;
        const parsed = JSON.parse(content);
        
        if (parsed && parsed.data) {
            // Confirm with user BEFORE overwriting data
            const confirmMsg = `确定要用云端存档覆盖本机数据吗？\n\n` +
                               `☁️ 云端存档来自: ${parsed.deviceName || '未知设备'}\n` +
                               `🕒 存档时间: ${parsed.lastSavedAt || '未知时间'}\n\n` +
                               `⚠️ 警告：覆盖后，本机未同步的最新修改将会丢失！`;
            
            if (!confirm(confirmMsg)) return;

            // ---- CREATE AUTO BACKUP BEFORE OVERWRITING ----
            const backup = {
                loans: localStorage.getItem('loanManager_loans'),
                incomes: localStorage.getItem('loanManager_incomes'),
                expenses: localStorage.getItem('loanManager_expenses'),
                paidStatuses: localStorage.getItem('loanManager_paidStatuses'),
                localUpdated: syncConfig.localUpdated
            };
            localStorage.setItem('loanManager_syncBackup', JSON.stringify(backup));
            // -----------------------------------------------

            loans = parsed.data.loans || [];
            incomes = parsed.data.incomes || [];
            expenses = parsed.data.expenses || [];
            paidStatuses = parsed.data.paidStatuses || {};
            
            _originalSaveData(); 
            
            alert('✅ 成功：云端数据已读取！页面将刷新。\n（如果不满意，可再次打开同步中心点击“撤销”）');
            window.location.reload(); 
        } else {
            throw new Error('云端存档数据格式错误');
        }
    } catch (e) {
        alert(e.message);
    } finally {
        btn.innerHTML = origHtml;
        btn.disabled = false;
    }
});

// Undo pull logic
document.getElementById('btn-sync-undo')?.addEventListener('click', () => {
    const backupStr = localStorage.getItem('loanManager_syncBackup');
    if (!backupStr) return;
    
    if (!confirm('确定要撤销同步，恢复到刚才覆盖前的本机数据吗？')) return;
    
    const backup = JSON.parse(backupStr);
    if (backup.loans !== null) localStorage.setItem('loanManager_loans', backup.loans);
    if (backup.incomes !== null) localStorage.setItem('loanManager_incomes', backup.incomes);
    if (backup.expenses !== null) localStorage.setItem('loanManager_expenses', backup.expenses);
    if (backup.paidStatuses !== null) localStorage.setItem('loanManager_paidStatuses', backup.paidStatuses);
    if (backup.localUpdated !== null) {
        localStorage.setItem('loanManager_localUpdated', backup.localUpdated);
    }
    
    localStorage.removeItem('loanManager_syncBackup');
    
    alert('✅ 已成功恢复到被覆盖前的状态！');
    window.location.reload();
});
