// Loans, incomes and expenses: list views, forms and create/update/delete.

let mpYear = new Date().getFullYear();
let mpMonth = new Date().getMonth();
let loanCategoryFilter = 'all';

function rerenderAll() {
    renderCurrentView();
}

// Remove an item and offer an undo toast instead of a blocking confirm()
function removeWithUndo(list, id, label) {
    const arr = list();
    const index = arr.findIndex(x => x.id === id);
    if (index < 0) return;
    const [item] = arr.splice(index, 1);
    saveData();
    rerenderAll();
    toast(`已删除「${label(item)}」`, {
        actionText: '撤销',
        onAction: () => {
            list().splice(Math.min(index, list().length), 0, item);
            saveData();
            rerenderAll();
        }
    });
}

function showFormError(id, message) {
    const el = document.getElementById(id);
    el.textContent = message || '';
    el.hidden = !message;
}

function readNumber(id) {
    const raw = document.getElementById(id).value.trim();
    if (raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : NaN;
}

function readDay(id) {
    const n = readNumber(id);
    if (n === null) return { value: null };
    if (!Number.isInteger(n) || n < 1 || n > 31) return { error: '日期请填 1–31 之间的整数' };
    return { value: n };
}

function emptyState(iconName, text, addType) {
    return `<div class="empty-state">
        <div class="empty-icon">${icon(iconName)}</div>
        <p>${text}</p>
        ${addType ? `<button class="btn btn-primary btn-sm" data-add="${addType}">${icon('plus')}现在添加</button>` : ''}
    </div>`;
}

function monthsUntil(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return null;
    const now = new Date();
    return (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
}

function durationText(months) {
    if (months < 12) return `还有 ${months} 个月`;
    const y = Math.floor(months / 12), m = months % 12;
    return `还有 ${y} 年${m ? ` ${m} 个月` : ''}`;
}

// Countdown to a maturity date: exact days when close, months / years when far off
function maturityPill(dateStr) {
    const days = daysUntil(dateStr);
    const months = monthsUntil(dateStr);
    if (days < 0) return `<span class="pill pill-muted" title="已过到期日，如果已经还清，可以标记结清">已到期</span>`;
    const text = days === 0 ? '今天到期' : days <= 90 ? `还有 ${days} 天` : durationText(months);
    return `<span class="pill ${days <= 90 ? 'pill-danger' : months <= 12 ? 'pill-warning' : ''}">${text}</span>`;
}

// ================= Loans =================

function isLoanActiveNow(loan) {
    if (loan.isSettled) return false;
    const months = loan.maturity ? monthsUntil(loan.maturity) : null;
    return months === null || months >= 0;
}

function loanCardHtml(loan, archived = false) {
    const color = getCategoryColor(loan.category);
    const remaining = loanRemaining(loan);
    const principal = Number(loan.principal) || 0;
    const paidRatio = principal > 0 && !archived ? Math.max(0, Math.min(1, 1 - remaining / principal)) : 0;
    const typeText = loan.type === 'amortized' ? '等额 / 分期' : '先息后本';
    const monthlyLabel = loan.type === 'amortized' ? '月供' : '月息';
    const bank = loan.bank && loan.bank !== '未填写' ? loan.bank : '';

    const facts = [
        [monthlyLabel, `${formatMoney(loan.interest)}`],
        ['还款日', loan.day ? `每月 ${loan.day} 日` : '未设置'],
        ['到期', loan.maturity ? `${loan.maturity}` : '长期 / 未定'],
        loan.rate ? ['年化', `${loan.rate}%`] : null,
        bank ? ['银行卡', bank] : null,
        loan.startDate ? ['起始', loan.startDate] : null
    ].filter(Boolean);

    const actions = archived
        ? `<button class="icon-btn icon-btn-sm" data-action="unsettle" aria-label="撤销结清" title="撤销结清">${icon('rotate-left')}</button>
           <button class="icon-btn icon-btn-sm danger" data-action="delete" aria-label="删除" title="删除">${icon('trash')}</button>`
        : `<button class="icon-btn icon-btn-sm" data-action="settle" aria-label="标记为已结清" title="提前还清 / 结清">${icon('handshake')}</button>
           <button class="icon-btn icon-btn-sm" data-action="edit" aria-label="编辑" title="编辑">${icon('pen')}</button>
           <button class="icon-btn icon-btn-sm danger" data-action="delete" aria-label="删除" title="删除">${icon('trash')}</button>`;

    let status = '';
    if (archived) status = `<span class="pill pill-success">${icon('check')}结清于 ${escapeHtml(loan.settledDate || '未知')}</span>`;
    else if (loan.maturity) status = maturityPill(loan.maturity);

    return `
    <article class="record${archived ? ' archived' : ''}" data-id="${escapeHtml(loan.id)}" style="--accent:${color}">
        <header class="record-head">
            <span class="avatar avatar-letter" style="--av:${color}">${escapeHtml(loan.category || 'A')}</span>
            <div class="record-title">
                <h3>${escapeHtml(loan.name)}</h3>
                <span class="muted">${typeText}</span>
            </div>
            <div class="record-actions">${actions}</div>
        </header>
        <div class="record-amount">
            <div>
                <div class="record-amount-label">${archived ? '原始本金' : '剩余本金'}</div>
                <div class="record-amount-value">${moneyHtml(archived ? principal : remaining)}</div>
            </div>
            ${status}
        </div>
        ${!archived && paidRatio > 0 ? `<div class="progress progress-thin" title="已还 ${Math.round(paidRatio * 100)}%"><div class="progress-bar" style="width:${paidRatio * 100}%"></div></div>
            <div class="record-note muted">原始 ${escapeHtml(formatMoney(principal))} · 已还 ${Math.round(paidRatio * 100)}%</div>` : ''}
        <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>
    </article>`;
}

function renderLoanFilter(activeLoans) {
    const box = document.getElementById('loan-category-filter');
    const cats = [...new Set(activeLoans.map(l => l.category || 'A'))].sort();
    if (loanCategoryFilter !== 'all' && !cats.includes(loanCategoryFilter)) loanCategoryFilter = 'all';
    if (cats.length < 2) {
        box.innerHTML = '';
        return;
    }
    const chip = (value, label, count, sum, color) => `
        <button class="chip${loanCategoryFilter === value ? ' active' : ''}" data-cat="${escapeHtml(value)}" ${color ? `style="--chip:${color}"` : ''}>
            ${color ? '<span class="chip-dot"></span>' : ''}${escapeHtml(label)}<span class="chip-count">${count} 笔 · ${formatCompact(sum)}</span>
        </button>`;
    const sumOf = list => list.reduce((s, l) => s + loanRemaining(l), 0);
    box.innerHTML = chip('all', '全部', activeLoans.length, sumOf(activeLoans)) +
        cats.map(c => {
            const list = activeLoans.filter(l => (l.category || 'A') === c);
            return chip(c, `${c} 组`, list.length, sumOf(list), getCategoryColor(c));
        }).join('');
}

function renderLoans() {
    const active = loans.filter(l => !l.isSettled);
    const archived = loans.filter(l => l.isSettled);

    // Stats
    const totalRemaining = active.reduce((s, l) => s + loanRemaining(l), 0);
    const totalOriginal = active.reduce((s, l) => s + (Number(l.principal) || 0), 0);
    const monthly = active.filter(isLoanActiveNow).reduce((s, l) => s + (Number(l.interest) || 0), 0);
    const due12 = getUpcomingPrincipal(12);
    document.getElementById('stat-loans-remaining').innerHTML = moneyHtml(totalRemaining);
    document.getElementById('stat-loans-count').textContent = `${active.length} 笔在还${archived.length ? ` · ${archived.length} 笔已结清` : ''}`;
    document.getElementById('stat-loans-original').innerHTML = moneyHtml(totalOriginal);
    document.getElementById('stat-loans-monthly').innerHTML = moneyHtml(monthly);
    document.getElementById('stat-loans-due12').innerHTML = moneyHtml(due12.reduce((s, e) => s + e.amount, 0));
    document.getElementById('stat-loans-due12-sub').textContent = due12.length ? `${due12.length} 笔，最近 ${due12[0].dateKey}` : '暂无';

    renderMaturityOverview();
    renderMonthlyPaymentPanel();
    renderLoanFilter(active);

    // Active list, grouped order: category, then soonest maturity
    const list = document.getElementById('loans-list');
    const shown = active
        .filter(l => loanCategoryFilter === 'all' || (l.category || 'A') === loanCategoryFilter)
        .sort((a, b) => (a.category || 'A').localeCompare(b.category || 'A') ||
            (a.maturity || '9999').localeCompare(b.maturity || '9999'));
    list.innerHTML = shown.length
        ? shown.map(l => loanCardHtml(l)).join('')
        : emptyState('box-open', '还没有贷款记录', 'loan');

    const archiveBox = document.getElementById('archived-loans');
    archiveBox.hidden = archived.length === 0;
    document.getElementById('archived-count').textContent = archived.length;
    document.getElementById('archived-loans-list').innerHTML = archived.map(l => loanCardHtml(l, true)).join('');
}

// ---------- Maturity overview (which loan falls due on which date) ----------

function maturityRowHtml(item, isOverdue) {
    const { loan, date } = item;
    let amount, note, pill;
    if (item.isInstalment) {
        amount = '<span class="muted">无需还本</span>';
        note = `分期最后一期 · 月供 ${formatMoney(loan.interest)}`;
    } else {
        amount = moneyHtml(item.lumpSum);
        note = item.isPaid ? '先息后本 · 本金已还' : '先息后本 · 到期一次还本';
    }
    if (!isOverdue) pill = maturityPill(item.dateKey);
    else if (item.isInstalment || item.isPaid) pill = '<span class="pill pill-muted">已到期</span>';
    else pill = `<span class="pill pill-danger">已过期 ${-item.days} 天</span>`;

    return `
        <li class="due-row${item.isPaid ? ' paid' : ''}" data-id="${escapeHtml(loan.id)}">
            <div class="due-date"><strong>${date.getMonth() + 1}月${date.getDate()}日</strong><span>${isOverdue ? `${date.getFullYear()}年` : WEEKDAYS[date.getDay()]}</span></div>
            <div class="due-main">
                <div class="due-name"><span class="badge" style="--badge:${getCategoryColor(loan.category)}">${escapeHtml(loan.category || 'A')}</span><span>${escapeHtml(loan.name)}</span></div>
                <div class="due-note">${escapeHtml(note)}</div>
            </div>
            <div class="due-side">
                <div class="due-amount">${amount}</div>
                ${pill}
            </div>
            ${isOverdue ? '<button class="btn btn-ghost btn-sm due-action" data-action="settle">标记结清</button>' : ''}
        </li>`;
}

function renderMaturityOverview() {
    const { overdue, upcoming, years, undated } = getMaturityOverview();
    const card = document.getElementById('maturity-card');
    card.hidden = !overdue.length && !upcoming.length && !undated.length;

    const sum = items => items.reduce((s, i) => s + (i.isPaid ? 0 : i.lumpSum), 0);
    const next = upcoming[0];
    document.getElementById('maturity-summary').textContent = next
        ? `最近一笔：${next.date.getFullYear()}年${next.date.getMonth() + 1}月${next.date.getDate()}日 ${next.loan.name}`
        : '';

    const group = (title, items, isOverdue) => `
        <section class="due-group${isOverdue ? ' is-overdue' : ''}">
            <h3 class="due-head"><span>${title}</span><span class="due-total">${items.length} 笔${sum(items) > 0 ? ` · 需还本 ${escapeHtml(formatMoney(sum(items)))}` : ''}</span></h3>
            <ul class="due-list">${items.map(i => maturityRowHtml(i, isOverdue)).join('')}</ul>
        </section>`;

    let html = '';
    if (overdue.length) html += group('已过到期日，还没结清', overdue, true);
    html += years.map(y => group(`${y.year}年`, y.items, false)).join('');
    if (undated.length) html += `
        <section class="due-group">
            <h3 class="due-head"><span>没填到期日</span><span class="due-total">${undated.length} 笔 · 点名称补填</span></h3>
            <div class="due-undated">${undated.map(({ loan }) => `
                <span data-id="${escapeHtml(loan.id)}"><button class="chip" data-action="edit"><span class="badge" style="--badge:${getCategoryColor(loan.category)}">${escapeHtml(loan.category || 'A')}</span>${escapeHtml(loan.name)}<span class="chip-count">${formatCompact(loanRemaining(loan))}</span></button></span>`).join('')}
            </div>
        </section>`;
    document.getElementById('maturity-list').innerHTML = html;
}

function showMaturityOverview() {
    showView('loans');
    document.getElementById('maturity-card').scrollIntoView({ block: 'start' });
}

function renderMonthlyPaymentPanel() {
    document.getElementById('mp-month-label').textContent = `${mpYear}年${mpMonth + 1}月`;
    const events = getEventsForMonth(mpYear, mpMonth).filter(isLoanEvent);
    const s = summarizeEvents(events);
    const list = document.getElementById('monthly-payment-list');

    list.innerHTML = events.length ? events.map(e => `
        <div class="mp-row t-${e.type}${e.isPaid ? ' paid' : ''}" style="--accent:${e.type === 'principal' ? 'var(--c-principal)' : getCategoryColor(e.category)}">
            <span class="badge" style="--badge:${getCategoryColor(e.category)}">${escapeHtml(e.category)}</span>
            <span class="mp-name">${escapeHtml(e.name)}${e.type === 'principal' ? '<span class="pill pill-danger">还本</span>' : ''}</span>
            <span class="mp-date muted">${e.day ? `${mpMonth + 1}/${e.day}` : '日期待定'}</span>
            <span class="mp-amount">${escapeHtml(formatMoney(e.amount))}</span>
            <span class="mp-status">${e.isPaid ? icon('circle-check', 'text-income') : ''}</span>
        </div>`).join('') : '<div class="empty">本月没有还款</div>';

    document.getElementById('mp-interest-total').innerHTML = moneyHtml(s.interest);
    document.getElementById('mp-principal-total').innerHTML = moneyHtml(s.principal);
    document.getElementById('mp-grand-total').innerHTML = moneyHtml(s.loanDue);
}

function openLoanForm(loan) {
    const form = document.getElementById('loan-form');
    form.reset();
    showFormError('loan-form-error', '');
    document.getElementById('loan-category-options').innerHTML =
        [...new Set(['A', 'B', 'C', 'D', 'E', ...loans.map(l => l.category || 'A')])].map(c => `<option value="${escapeHtml(c)}">`).join('');

    document.getElementById('loan-modal-title').textContent = loan ? '编辑贷款' : '新增贷款';
    document.getElementById('loan-id').value = loan?.id || '';
    document.getElementById('loan-name').value = loan?.name || '';
    document.getElementById('loan-category').value = loan?.category || (loanCategoryFilter !== 'all' ? loanCategoryFilter : 'A');
    const type = loan?.type || 'interest_only';
    form.querySelectorAll('input[name="loan-type"]').forEach(r => { r.checked = r.value === type; });
    document.getElementById('loan-principal').value = loan?.principal ?? '';
    document.getElementById('loan-remaining').value = loan && loan.remaining !== undefined && loan.remaining !== null && String(loan.remaining) !== String(loan.principal) ? loan.remaining : '';
    document.getElementById('loan-interest').value = loan?.interest ?? '';
    document.getElementById('loan-rate').value = loan?.rate ?? '';
    document.getElementById('loan-day').value = loan?.day ?? '';
    document.getElementById('loan-start-date').value = loan?.startDate || '';
    document.getElementById('loan-maturity').value = loan?.maturity || '';
    document.getElementById('loan-bank').value = loan?.bank && loan.bank !== '未填写' ? loan.bank : '';
    updateLoanTypeLabels();
    openModal('loan-modal');
}

function updateLoanTypeLabels() {
    const type = document.querySelector('input[name="loan-type"]:checked')?.value;
    document.getElementById('loan-interest-label').textContent = type === 'amortized' ? '每月月供（元）' : '每月利息（元）';
}

function saveLoanFromForm() {
    const name = document.getElementById('loan-name').value.trim();
    const principal = readNumber('loan-principal');
    const remaining = readNumber('loan-remaining');
    const interest = readNumber('loan-interest');
    const rate = readNumber('loan-rate');
    const day = readDay('loan-day');
    const startDate = document.getElementById('loan-start-date').value || null;
    const maturity = document.getElementById('loan-maturity').value || null;

    let error = '';
    if (!name) error = '请填写贷款名称';
    else if (principal === null || Number.isNaN(principal) || principal < 0) error = '请填写正确的原始本金';
    else if ([remaining, interest, rate].some(v => Number.isNaN(v) || (v !== null && v < 0))) error = '金额和利率不能为负数';
    else if (day.error) error = `还款${day.error}`;
    else if (startDate && maturity && startDate > maturity) error = '起始日不能晚于到期日';
    if (error) return showFormError('loan-form-error', error);

    const id = document.getElementById('loan-id').value;
    const existing = loans.find(l => l.id === id);
    const loan = {
        ...(existing || {}),
        id: existing ? existing.id : generateId(),
        category: document.getElementById('loan-category').value.trim() || 'A',
        type: document.querySelector('input[name="loan-type"]:checked').value,
        name,
        principal,
        remaining: remaining ?? principal,
        rate: rate ?? '',
        interest: interest ?? 0,
        day: day.value,
        startDate,
        maturity,
        bank: document.getElementById('loan-bank').value.trim()
    };

    if (existing) loans[loans.indexOf(existing)] = loan;
    else loans.push(loan);
    saveData();
    closeModal('loan-modal');
    rerenderAll();
    toast(existing ? '已保存修改' : `已添加「${loan.name}」`, { type: 'success' });
}

async function settleLoan(id) {
    const loan = loans.find(l => l.id === id);
    if (!loan) return;
    const ok = await confirmDialog({
        title: `把「${loan.name}」标记为已结清？`,
        message: '结清后，从明天起它不再出现在还款日历中，剩余本金归零。之后可以在“已结清归档”里撤销。',
        okText: '标记结清'
    });
    if (!ok) return;
    loan.isSettled = true;
    loan.settledDate = todayKey();
    loan.remainingBeforeSettle = loan.remaining;
    loan.remaining = 0;
    saveData();
    rerenderAll();
    toast(`「${loan.name}」已结清`, { type: 'success' });
}

function unsettleLoan(id) {
    const loan = loans.find(l => l.id === id);
    if (!loan) return;
    loan.isSettled = false;
    loan.settledDate = null;
    loan.remaining = loan.remainingBeforeSettle ?? loan.principal;
    delete loan.remainingBeforeSettle;
    saveData();
    rerenderAll();
    toast(`已撤销「${loan.name}」的结清状态`);
}

// ================= Incomes =================

function simpleCardHtml(item, kind) {
    const isIncome = kind === 'income';
    const color = isIncome ? 'var(--c-income)' : getExpenseCategoryColor(item.category);
    return `
    <article class="record record-compact" data-id="${escapeHtml(item.id)}" style="--accent:${color}">
        <header class="record-head">
            <span class="avatar" style="--av:${color}">${icon(isIncome ? 'arrow-trend-up' : 'receipt')}</span>
            <div class="record-title">
                <h3>${escapeHtml(item.name)}</h3>
                <span class="muted">${escapeHtml(item.category || '其他')} · ${item.day ? `每月 ${item.day} 日` : (isIncome ? '日期待定' : '日期不固定')}</span>
            </div>
            <div class="record-actions">
                <button class="icon-btn icon-btn-sm" data-action="edit" aria-label="编辑" title="编辑">${icon('pen')}</button>
                <button class="icon-btn icon-btn-sm danger" data-action="delete" aria-label="删除" title="删除">${icon('trash')}</button>
            </div>
        </header>
        <div class="record-amount">
            <div class="record-amount-value ${isIncome ? 'text-income' : ''}">${moneyHtml(item.amount)}</div>
            <span class="muted">每月</span>
        </div>
    </article>`;
}

function thisMonthSummary() {
    const now = new Date();
    return summarizeEvents(getEventsForMonth(now.getFullYear(), now.getMonth()));
}

function renderIncomes() {
    const total = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const s = thisMonthSummary();
    document.getElementById('stat-incomes-total').innerHTML = moneyHtml(total);
    document.getElementById('stat-incomes-count').textContent = `${incomes.length} 项收入`;
    document.getElementById('stat-incomes-loan').innerHTML = moneyHtml(s.loanDue);
    document.getElementById('stat-incomes-coverage').textContent = s.loanDue > 0
        ? `占收入 ${total > 0 ? Math.round((s.loanDue / total) * 100) : '—'}%（本月）` : '本月';
    const after = total - s.loanDue;
    const afterEl = document.getElementById('stat-incomes-after-loan');
    afterEl.innerHTML = moneyHtml(after, { sign: true });
    afterEl.className = `stat-value ${after < 0 ? 'text-danger' : 'text-income'}`;

    const list = document.getElementById('incomes-list');
    const sorted = [...incomes].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    list.innerHTML = sorted.length ? sorted.map(i => simpleCardHtml(i, 'income')).join('') : emptyState('sack-dollar', '还没有收入记录', 'income');
}

function openIncomeForm(item) {
    document.getElementById('income-form').reset();
    showFormError('income-form-error', '');
    document.getElementById('income-modal-title').textContent = item ? '编辑收入' : '新增收入';
    document.getElementById('income-id').value = item?.id || '';
    document.getElementById('income-name').value = item?.name || '';
    document.getElementById('income-amount').value = item?.amount ?? '';
    document.getElementById('income-day').value = item?.day ?? '';
    setSelectValue('income-category', item?.category || '工资');
    openModal('income-modal');
}

// ================= Expenses =================

function renderExpenses() {
    const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const s = thisMonthSummary();
    document.getElementById('stat-expenses-total').innerHTML = moneyHtml(total);
    document.getElementById('stat-expenses-count').textContent = `${expenses.length} 项`;
    document.getElementById('stat-expenses-burden').innerHTML = moneyHtml(s.loanDue + total);
    const disposable = s.income - s.loanDue - total;
    const dispEl = document.getElementById('stat-expenses-disposable');
    dispEl.innerHTML = moneyHtml(disposable, { sign: true });
    dispEl.className = `stat-value ${disposable < 0 ? 'text-danger' : 'text-income'}`;

    // Category breakdown
    const byCat = {};
    expenses.forEach(e => { byCat[e.category || '其他'] = (byCat[e.category || '其他'] || 0) + (Number(e.amount) || 0); });
    const cats = Object.entries(byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    document.getElementById('expense-breakdown-card').hidden = cats.length === 0;
    document.getElementById('expense-breakdown-bar').innerHTML = cats.map(([c, v]) =>
        `<span style="flex:${v};background:${getExpenseCategoryColor(c)}" title="${escapeHtml(c)} ${formatMoney(v)}"></span>`).join('');
    document.getElementById('expense-breakdown-legend').innerHTML = cats.map(([c, v]) =>
        `<span><span class="dot" style="background:${getExpenseCategoryColor(c)}"></span>${escapeHtml(c)} <strong>${escapeHtml(formatMoney(v))}</strong> <span class="muted">${Math.round((v / total) * 100)}%</span></span>`).join('');

    const list = document.getElementById('expenses-list');
    const sorted = [...expenses].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    list.innerHTML = sorted.length ? sorted.map(e => simpleCardHtml(e, 'expense')).join('') : emptyState('receipt', '还没有支出记录', 'expense');
}

function openExpenseForm(item) {
    document.getElementById('expense-form').reset();
    showFormError('expense-form-error', '');
    document.getElementById('expense-modal-title').textContent = item ? '编辑支出' : '新增支出';
    document.getElementById('expense-id').value = item?.id || '';
    document.getElementById('expense-name').value = item?.name || '';
    document.getElementById('expense-amount').value = item?.amount ?? '';
    document.getElementById('expense-day').value = item?.day ?? '';
    setSelectValue('expense-category', item?.category || '餐饮');
    openModal('expense-modal');
}

// Shared save for incomes and expenses (same shape: name, amount, day, category)
function saveSimpleRecord(kind) {
    const arr = kind === 'income' ? incomes : expenses;
    const name = document.getElementById(`${kind}-name`).value.trim();
    const amount = readNumber(`${kind}-amount`);
    const day = readDay(`${kind}-day`);
    const errorId = `${kind}-form-error`;

    if (!name) return showFormError(errorId, '请填写名称');
    if (amount === null || Number.isNaN(amount) || amount < 0) return showFormError(errorId, '请填写正确的金额');
    if (day.error) return showFormError(errorId, day.error);

    const id = document.getElementById(`${kind}-id`).value;
    const existing = arr.find(x => x.id === id);
    const item = {
        ...(existing || {}),
        id: existing ? existing.id : generateId(),
        name,
        amount,
        day: day.value,
        category: document.getElementById(`${kind}-category`).value
    };
    if (existing) arr[arr.indexOf(existing)] = item;
    else arr.push(item);
    saveData();
    closeModal(`${kind}-modal`);
    rerenderAll();
    toast(existing ? '已保存修改' : `已添加「${item.name}」`, { type: 'success' });
}

// ================= Wiring =================

function openAddForm(type) {
    closeModal('add-modal');
    if (type === 'loan') openLoanForm(null);
    if (type === 'income') openIncomeForm(null);
    if (type === 'expense') openExpenseForm(null);
}

function setupRecords() {
    // Any [data-add] button anywhere opens the matching form
    document.addEventListener('click', e => {
        const btn = e.target.closest('[data-add]');
        if (btn) openAddForm(btn.dataset.add);
    });

    document.getElementById('loan-form').addEventListener('submit', e => { e.preventDefault(); saveLoanFromForm(); });
    document.getElementById('income-form').addEventListener('submit', e => { e.preventDefault(); saveSimpleRecord('income'); });
    document.getElementById('expense-form').addEventListener('submit', e => { e.preventDefault(); saveSimpleRecord('expense'); });
    document.getElementById('loan-type-group').addEventListener('change', updateLoanTypeLabels);

    const onCardAction = (containerId, handlers) => {
        document.getElementById(containerId).addEventListener('click', e => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const id = btn.closest('[data-id]').dataset.id;
            handlers[btn.dataset.action]?.(id);
        });
    };
    const loanHandlers = {
        edit: id => openLoanForm(loans.find(l => l.id === id)),
        delete: id => removeWithUndo(() => loans, id, l => l.name),
        settle: settleLoan,
        unsettle: unsettleLoan
    };
    onCardAction('loans-list', loanHandlers);
    onCardAction('archived-loans-list', loanHandlers);
    onCardAction('maturity-list', loanHandlers);
    onCardAction('incomes-list', {
        edit: id => openIncomeForm(incomes.find(i => i.id === id)),
        delete: id => removeWithUndo(() => incomes, id, i => i.name)
    });
    onCardAction('expenses-list', {
        edit: id => openExpenseForm(expenses.find(x => x.id === id)),
        delete: id => removeWithUndo(() => expenses, id, x => x.name)
    });

    document.getElementById('loan-category-filter').addEventListener('click', e => {
        const chip = e.target.closest('[data-cat]');
        if (!chip) return;
        loanCategoryFilter = chip.dataset.cat;
        renderLoans();
    });

    const shiftMp = delta => {
        const d = new Date(mpYear, mpMonth + delta, 1);
        mpYear = d.getFullYear();
        mpMonth = d.getMonth();
        renderMonthlyPaymentPanel();
    };
    document.getElementById('mp-prev-month').addEventListener('click', () => shiftMp(-1));
    document.getElementById('mp-next-month').addEventListener('click', () => shiftMp(1));
    document.getElementById('mp-export').addEventListener('click', () => exportMonthReport(mpYear, mpMonth));

    VIEW_RENDERERS.loans = renderLoans;
    VIEW_RENDERERS.incomes = renderIncomes;
    VIEW_RENDERERS.expenses = renderExpenses;
}
