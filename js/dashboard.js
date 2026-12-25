// Dashboard view: month stats, calendar, agenda, upcoming principal alert, cash-flow chart.

let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth();
let agendaFilter = 'all';
let cashflowChart = null;
let openDay = null; // day number shown in the day modal, for re-rendering after a toggle

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function changeMonth(delta) {
    const d = new Date(currentYear, currentMonth + delta, 1);
    currentYear = d.getFullYear();
    currentMonth = d.getMonth();
    renderDashboard();
}

function goToToday() {
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    renderDashboard();
}

function renderDashboard() {
    document.getElementById('current-month-display').textContent = `${currentYear}年${currentMonth + 1}月`;
    const now = new Date();
    document.getElementById('today-btn').hidden = now.getFullYear() === currentYear && now.getMonth() === currentMonth;

    const events = getEventsForMonth(currentYear, currentMonth);
    renderStats(events);
    renderPrincipalAlert();
    renderCalendar(events);
    renderAgenda(events);
    renderChart();
}

// ---------- Stats ----------

function renderStats(events) {
    const s = summarizeEvents(events);
    const count = type => events.filter(e => e.type === type).length;

    const flowMax = Math.max(s.income, s.loanDue + s.expense, 1);
    document.getElementById('flow-income').style.width = `${(s.income / flowMax) * 100}%`;
    document.getElementById('flow-loan').style.width = `${(s.loanDue / flowMax) * 100}%`;
    document.getElementById('flow-expense').style.width = `${(s.expense / flowMax) * 100}%`;

    document.getElementById('stat-income').innerHTML = moneyHtml(s.income);
    document.getElementById('stat-income-sub').textContent = `${count('income')} 笔收入`;

    document.getElementById('stat-loan').innerHTML = moneyHtml(s.loanDue);
    const pct = s.loanDue > 0 ? Math.min(100, (s.loanPaid / s.loanDue) * 100) : 0;
    document.getElementById('stat-loan-progress').style.width = `${pct}%`;
    document.getElementById('stat-loan-sub').innerHTML = s.loanDue > 0
        ? `<span class="${s.loanRemaining > 0 ? 'text-warning' : 'text-income'}">${s.loanRemaining > 0 ? `待还 ${escapeHtml(formatMoney(s.loanRemaining))}` : '已全部还清'}</span> · 已还 ${Math.round(pct)}%`
        : '本月没有还款';

    document.getElementById('stat-expense').innerHTML = moneyHtml(s.expense);
    document.getElementById('stat-expense-sub').textContent = `${count('expense')} 项日常支出`;

    const netEl = document.getElementById('stat-net');
    netEl.innerHTML = moneyHtml(s.net, { sign: true });
    netEl.classList.toggle('text-danger', s.net < 0);
    const status = document.getElementById('hero-status');
    status.textContent = s.net < 0 ? '入不敷出' : '有结余';
    status.className = `pill ${s.net < 0 ? 'pill-danger' : 'pill-success'}`;
    document.getElementById('stat-net-card').classList.toggle('is-negative', s.net < 0);
}

// ---------- Upcoming principal alert ----------

// Always shows something as long as a loan has a maturity date: past-due loans first,
// then principal due within 6 months, otherwise just the next loan to mature.
function renderPrincipalAlert() {
    const box = document.getElementById('principal-alert');
    const items = getUpcomingPrincipal(6);
    const { overdue, upcoming } = getMaturityOverview();
    const pastDue = overdue.filter(i => i.lumpSum > 0 && !i.isPaid);
    if (!items.length && !pastDue.length && !upcoming.length) {
        box.innerHTML = '';
        return;
    }

    const titles = [];
    if (pastDue.length) titles.push(`${pastDue.length} 笔贷款已过到期日还没结清，本金共 ${formatMoney(pastDue.reduce((sum, i) => sum + i.lumpSum, 0))}`);
    if (items.length) titles.push(`未来 6 个月有 ${items.length} 笔到期还本，共 ${formatMoney(items.reduce((sum, e) => sum + e.amount, 0))}`);
    if (!items.length && upcoming.length) {
        const next = upcoming.find(i => i.lumpSum > 0 && !i.isPaid) || upcoming[0];
        const amount = next.lumpSum > 0 ? `，需还本 ${formatMoney(next.lumpSum)}` : '';
        titles.push(`下一笔${next.lumpSum > 0 ? '到期还本' : '到期'}：${next.date.getFullYear()}年${next.date.getMonth() + 1}月${next.date.getDate()}日 ${next.loan.name}${amount}`);
    }

    const urgent = pastDue.length > 0 || (items.length > 0 && daysUntil(items[0].dateKey) <= 30);
    const tone = urgent ? 'alert-danger' : items.length ? 'alert-warning' : 'alert-info';
    box.innerHTML = `
        <div class="alert ${tone}">
            <div class="alert-icon">${icon(urgent ? 'triangle-exclamation' : 'hourglass-half')}</div>
            <div class="alert-body">
                ${titles.map(t => `<div class="alert-title">${escapeHtml(t)}</div>`).join('')}
                ${items.length ? `<ul class="alert-list">
                    ${items.map(e => {
                        const days = daysUntil(e.dateKey);
                        const [y, m, d] = e.dateKey.split('-');
                        return `<li><button class="link-btn" data-goto="${y}-${m}">${escapeHtml(e.name)}</button>
                            <span class="muted">${Number(m)}月${Number(d)}日</span>
                            <span class="pill ${days <= 30 ? 'pill-danger' : ''}">${days === 0 ? '今天' : `还有 ${days} 天`}</span>
                            <strong>${escapeHtml(formatMoney(e.amount))}</strong></li>`;
                    }).join('')}
                </ul>` : ''}
                <button class="link-btn alert-more" id="alert-maturity-link">查看全部贷款到期日</button>
            </div>
        </div>`;
    document.getElementById('alert-maturity-link').addEventListener('click', showMaturityOverview);
    box.querySelectorAll('[data-goto]').forEach(btn => btn.addEventListener('click', () => {
        const [y, m] = btn.dataset.goto.split('-').map(Number);
        currentYear = y;
        currentMonth = m - 1;
        renderDashboard();
    }));
}

// ---------- Calendar ----------

function renderCalendar(events) {
    const grid = document.getElementById('calendar-grid');
    const firstWeekday = new Date(currentYear, currentMonth, 1).getDay();
    const days = daysInMonth(currentYear, currentMonth);
    const prevDays = daysInMonth(currentYear, currentMonth - 1);
    const now = new Date();
    const isThisMonth = now.getFullYear() === currentYear && now.getMonth() === currentMonth;

    let html = '';
    for (let i = 0; i < firstWeekday; i++) {
        html += `<div class="cal-cell other" aria-hidden="true"><span class="cal-date">${prevDays - firstWeekday + i + 1}</span></div>`;
    }

    for (let day = 1; day <= days; day++) {
        const dayEvents = events.filter(e => e.day === day);
        const lines = [];
        const addLine = (type, list, sign) => {
            if (!list.length) return;
            const amount = list.reduce((s, e) => s + e.amount, 0);
            const done = list.every(e => e.isPaid);
            lines.push(`<span class="cal-line ${type}${done ? ' done' : ''}">${sign}${formatCompact(amount)}</span>`);
        };
        addLine('income', dayEvents.filter(e => e.type === 'income'), '+');
        addLine('principal', dayEvents.filter(e => e.type === 'principal'), '−');
        addLine('loan', dayEvents.filter(e => e.type === 'interest'), '−');
        addLine('expense', dayEvents.filter(e => e.type === 'expense'), '−');

        const classes = ['cal-cell'];
        if (isThisMonth && day === now.getDate()) classes.push('today');
        if (dayEvents.length) classes.push('has-events');
        if (dayEvents.some(e => e.type === 'principal')) classes.push('has-principal');
        const weekday = (firstWeekday + day - 1) % 7;
        if (weekday === 0 || weekday === 6) classes.push('weekend');

        const label = `${currentMonth + 1}月${day}日${dayEvents.length ? `，${dayEvents.length} 笔` : ''}`;
        html += dayEvents.length
            ? `<button class="${classes.join(' ')}" data-day="${day}" aria-label="${label}"><span class="cal-date">${day}</span><span class="cal-lines">${lines.join('')}</span></button>`
            : `<div class="${classes.join(' ')}"><span class="cal-date">${day}</span></div>`;
    }

    const total = firstWeekday + days;
    const trailing = (7 - (total % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
        html += `<div class="cal-cell other" aria-hidden="true"><span class="cal-date">${i}</span></div>`;
    }

    grid.innerHTML = html;
    grid.querySelectorAll('[data-day]').forEach(cell => {
        cell.addEventListener('click', () => openDayDetails(Number(cell.dataset.day)));
    });
}

// ---------- Agenda (list of this month's events) ----------

function agendaItemHtml(e) {
    const isLoan = isLoanEvent(e);
    const catBadge = isLoan
        ? `<span class="badge" style="--badge:${getCategoryColor(e.category)}">${escapeHtml(e.category)}</span>`
        : '';
    const sign = e.type === 'income' ? '+' : '−';
    const meta = [e.label, isLoan && e.bank && e.bank !== '未填写' ? e.bank : ''].filter(Boolean).map(escapeHtml).join(' · ');
    const avatarIcon = { income: 'arrow-trend-up', interest: 'building-columns', principal: 'triangle-exclamation', expense: 'receipt' }[e.type];
    const avatar = `<span class="avatar avatar-sm av-${e.type === 'interest' ? 'loan' : e.type}">${icon(avatarIcon)}</span>`;
    const toggle = isLoan
        ? `<button class="check-btn${e.isPaid ? ' checked' : ''}" data-toggle="${escapeHtml(e.id)}" aria-pressed="${e.isPaid}" aria-label="${e.isPaid ? '取消已还' : '标记为已还'}" title="${e.isPaid ? '已还，点击取消' : '标记为已还'}">${icon('check')}</button>`
        : `<span class="check-placeholder">${e.isPaid ? icon('check', 'muted') : ''}</span>`;
    return `
        <li class="agenda-item t-${e.type}${e.isPaid ? ' paid' : ''}" data-day="${e.day}">
            ${avatar}
            <div class="agenda-main">
                <div class="agenda-name">${catBadge}<span>${escapeHtml(e.name)}</span></div>
                <div class="agenda-meta">${meta}</div>
            </div>
            <div class="agenda-amount">${sign === '+' ? '+' : '−'}${moneyHtml(e.amount)}</div>
            ${toggle}
        </li>`;
}

function renderAgenda(events) {
    const list = document.getElementById('agenda-list');
    let shown = events;
    if (agendaFilter === 'loan') shown = events.filter(isLoanEvent);
    if (agendaFilter === 'pending') shown = events.filter(e => isLoanEvent(e) && !e.isPaid);

    if (!shown.length) {
        const msg = agendaFilter === 'pending' ? '本月还款都已完成 🎉' : '本月没有账单或收入';
        list.innerHTML = `<li class="empty">${msg}</li>`;
        return;
    }

    const now = new Date();
    const isThisMonth = now.getFullYear() === currentYear && now.getMonth() === currentMonth;
    let html = '';
    let lastDay = null;
    shown.forEach(e => {
        if (e.day !== lastDay) {
            lastDay = e.day;
            if (e.day === 0) {
                html += `<li class="agenda-day">日期待定</li>`;
            } else {
                const wd = WEEKDAYS[new Date(currentYear, currentMonth, e.day).getDay()];
                const isToday = isThisMonth && e.day === now.getDate();
                html += `<li class="agenda-day${isToday ? ' is-today' : ''}">${currentMonth + 1}月${e.day}日 <span>${wd}${isToday ? ' · 今天' : ''}</span></li>`;
            }
        }
        html += agendaItemHtml(e);
    });
    list.innerHTML = html;
}

function handleAgendaClick(e, listEl) {
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
        e.stopPropagation();
        togglePaid(toggle.dataset.toggle);
        return;
    }
    const item = e.target.closest('.agenda-item');
    if (item && listEl.id === 'agenda-list') openDayDetails(Number(item.dataset.day));
}

function togglePaid(eventId) {
    const dateKey = eventId.split('_').pop();
    const next = !isEventPaid(eventId, dateKey);
    setEventPaid(eventId, next);
    renderDashboard();
    if (openDay !== null && document.getElementById('day-modal').classList.contains('open')) {
        openDayDetails(openDay);
    }
    toast(next ? '已标记为已还' : '已取消已还标记', {
        type: next ? 'success' : 'info',
        actionText: '撤销',
        onAction: () => {
            setEventPaid(eventId, !next);
            renderDashboard();
            if (openDay !== null && document.getElementById('day-modal').classList.contains('open')) openDayDetails(openDay);
        }
    });
}

// ---------- Day details ----------

function openDayDetails(day) {
    openDay = day;
    const events = getEventsForMonth(currentYear, currentMonth).filter(e => e.day === day);
    const title = day === 0
        ? `${currentYear}年${currentMonth + 1}月 · 日期待定`
        : `${currentMonth + 1}月${day}日 ${WEEKDAYS[new Date(currentYear, currentMonth, day).getDay()]}`;
    document.getElementById('day-modal-title').textContent = title;

    const s = summarizeEvents(events);
    const out = s.loanDue + s.expense;
    document.getElementById('day-modal-summary').innerHTML = `
        ${s.income ? `<div><span>收入</span><strong class="text-income">+${escapeHtml(formatMoney(s.income))}</strong></div>` : ''}
        ${out ? `<div><span>流出</span><strong>−${escapeHtml(formatMoney(out))}</strong></div>` : ''}
        ${s.loanDue ? `<div><span>待还</span><strong class="${s.loanRemaining ? 'text-warning' : 'text-income'}">${escapeHtml(formatMoney(s.loanRemaining))}</strong></div>` : ''}`;

    const list = document.getElementById('day-modal-list');
    list.innerHTML = events.length ? events.map(agendaItemHtml).join('') : '<li class="empty">这一天没有记录</li>';
    openModal('day-modal');
}

// ---------- Chart ----------

function cssVar(name, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function renderChart() {
    const canvas = document.getElementById('cashflow-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    const data = getMonthlyForecast(currentYear, currentMonth, 12);
    const labels = data.map(d => (d.month === 0 || d === data[0]) ? `${d.year}年${d.month + 1}月` : `${d.month + 1}月`);

    const colors = {
        income: cssVar('--c-income', '#10b981'),
        loan: cssVar('--c-loan', '#f59e0b'),
        principal: cssVar('--c-principal', '#f43f5e'),
        expense: cssVar('--c-expense', '#8b5cf6'),
        net: cssVar('--c-net', '#3b82f6'),
        text: cssVar('--text-2', '#94a3b8'),
        textStrong: cssVar('--text-1', '#f8fafc'),
        grid: cssVar('--border', 'rgba(255,255,255,0.08)'),
        surface: cssVar('--surface-raised', '#1a2336')
    };
    const alpha = (hex, a) => {
        const m = hex.match(/^#([0-9a-f]{6})$/i);
        if (!m) return hex;
        const n = parseInt(m[1], 16);
        return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
    };

    const bar = (label, key, color, stack) => ({
        label, stack, order: 2,
        data: data.map(d => d[key]),
        backgroundColor: alpha(color, 0.75),
        hoverBackgroundColor: color,
        borderRadius: 3,
        maxBarThickness: 22
    });

    const config = {
        type: 'bar',
        data: {
            labels,
            datasets: [
                bar('收入', 'income', colors.income, 'in'),
                bar('利息/月供', 'interest', colors.loan, 'out'),
                bar('到期还本', 'principal', colors.principal, 'out'),
                bar('支出', 'expense', colors.expense, 'out'),
                {
                    label: '净结余', type: 'line', order: 1, stack: 'net',
                    data: data.map(d => d.net),
                    borderColor: colors.net, backgroundColor: colors.net,
                    pointBackgroundColor: colors.net, pointBorderColor: colors.surface, pointBorderWidth: 2,
                    pointRadius: 3.5, pointHoverRadius: 5, borderWidth: 2.5, tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 300 },
            interaction: { mode: 'index', intersect: false },
            onClick: (_, elements) => {
                if (!elements.length) return;
                const d = data[elements[0].index];
                currentYear = d.year;
                currentMonth = d.month;
                renderDashboard();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });
            },
            scales: {
                x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: colors.text, font: { size: 11 }, maxRotation: 0, autoSkipPadding: 8 } },
                y: {
                    stacked: true, grid: { color: colors.grid }, border: { display: false },
                    ticks: { color: colors.text, font: { size: 11 }, callback: v => (v < 0 ? '-' : '') + formatCompact(v) }
                }
            },
            plugins: {
                legend: { position: 'bottom', labels: { color: colors.textStrong, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10, boxHeight: 10, padding: 14, font: { size: 12 } } },
                tooltip: {
                    backgroundColor: colors.surface, titleColor: colors.textStrong, bodyColor: colors.text,
                    borderColor: colors.grid, borderWidth: 1, padding: 10, cornerRadius: 8, boxPadding: 4,
                    filter: item => item.parsed.y !== 0,
                    callbacks: {
                        title: items => {
                            const d = data[items[0].dataIndex];
                            return `${d.year}年${d.month + 1}月（点击查看）`;
                        },
                        label: ctx => ` ${ctx.dataset.label}：${formatMoney(ctx.parsed.y, { sign: ctx.dataset.type === 'line' })}`
                    }
                }
            }
        }
    };

    if (cashflowChart) cashflowChart.destroy();
    cashflowChart = new Chart(canvas, config);
}

function setupDashboard() {
    document.getElementById('prev-month').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => changeMonth(1));
    document.getElementById('today-btn').addEventListener('click', goToToday);

    document.getElementById('agenda-filter').addEventListener('click', e => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        agendaFilter = btn.dataset.filter;
        btn.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
        renderAgenda(getEventsForMonth(currentYear, currentMonth));
    });

    const agenda = document.getElementById('agenda-list');
    agenda.addEventListener('click', e => handleAgendaClick(e, agenda));
    const dayList = document.getElementById('day-modal-list');
    dayList.addEventListener('click', e => handleAgendaClick(e, dayList));

    // Swipe left/right on the calendar to change month
    const grid = document.getElementById('calendar-grid');
    let startX = null, startY = null;
    grid.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    grid.addEventListener('touchend', e => {
        if (startX === null) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) changeMonth(dx < 0 ? 1 : -1);
        startX = null;
    }, { passive: true });

    VIEW_RENDERERS.dashboard = renderDashboard;
}
