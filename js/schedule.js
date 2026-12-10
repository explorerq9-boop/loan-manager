// Turns loans / incomes / expenses into dated events for a given month,
// and summarises them. Pure functions over the state in store.js.
//
// Event ids (int_/prin_/inc_/exp_ + id + date) are kept identical to earlier
// versions because paid statuses are stored under them.

const EVENT_TYPES = {
    interest: { label: '还款', isLoan: true },
    principal: { label: '到期还本', isLoan: true },
    income: { label: '收入', isLoan: false },
    expense: { label: '支出', isLoan: false }
};

function isLoanEvent(e) {
    return e.type === 'interest' || e.type === 'principal';
}

// The last month a loan is active: settled date, else maturity, else open-ended
function loanEndDate(loan) {
    if (loan.isSettled && loan.settledDate) return parseLocalDate(loan.settledDate);
    if (loan.maturity) return parseLocalDate(loan.maturity);
    return null;
}

function compareMonth(y1, m1, y2, m2) {
    return y1 === y2 ? m1 - m2 : y1 - y2;
}

function getEventsForMonth(year, month) {
    const events = [];
    const monthDays = daysInMonth(year, month);
    const clampDay = d => Math.min(parseInt(d, 10), monthDays);
    const keyFor = day => `${year}-${pad2(month + 1)}-${day ? pad2(day) : '00'}`;

    loans.forEach(loan => {
        const start = parseLocalDate(loan.startDate);
        if (start && compareMonth(year, month, start.getFullYear(), start.getMonth()) < 0) return;

        const end = loanEndDate(loan);
        const isEndMonth = end && compareMonth(year, month, end.getFullYear(), end.getMonth()) === 0;
        if (end && compareMonth(year, month, end.getFullYear(), end.getMonth()) > 0) return;

        const base = {
            sourceId: loan.id,
            name: loan.name,
            category: loan.category || 'A',
            bank: loan.bank,
            loanType: loan.type
        };

        // Monthly interest / instalment (skipped if it would fall after the end date)
        const payDay = loan.day ? clampDay(loan.day) : 0;
        if (!(isEndMonth && payDay > end.getDate())) {
            const dateKey = keyFor(payDay);
            const id = `int_${loan.id}_${dateKey}`;
            events.push({
                ...base,
                id,
                type: 'interest',
                label: loan.type === 'amortized' ? '月供' : '利息',
                amount: Number(loan.interest) || 0,
                day: payDay,
                dateKey,
                isPaid: isEventPaid(id, dateKey)
            });
        }

        // Interest-only loans repay the principal in the maturity month (not when settled early)
        if (loan.type !== 'amortized' && loan.maturity && !loan.isSettled && isEndMonth) {
            const day = end.getDate();
            const dateKey = keyFor(day);
            const id = `prin_${loan.id}_${dateKey}`;
            events.push({
                ...base,
                id,
                type: 'principal',
                label: '还本',
                amount: Number(loan.principal) || 0,
                day,
                dateKey,
                isPaid: isEventPaid(id, dateKey)
            });
        }
    });

    const now = new Date();
    const cmpToday = compareMonth(year, month, now.getFullYear(), now.getMonth());

    incomes.forEach(inc => {
        const day = inc.day ? clampDay(inc.day) : 0;
        const dateKey = keyFor(day);
        events.push({
            id: `inc_${inc.id}_${dateKey}`,
            sourceId: inc.id,
            type: 'income',
            label: inc.category || '收入',
            name: inc.name,
            category: inc.category || '其他',
            amount: Number(inc.amount) || 0,
            day,
            dateKey,
            isPaid: cmpToday < 0 || (cmpToday === 0 && day > 0 && day <= now.getDate())
        });
    });

    // Living expenses count as spent once their day has passed
    expenses.forEach(exp => {
        const day = exp.day ? clampDay(exp.day) : 0;
        const dateKey = keyFor(day);
        events.push({
            id: `exp_${exp.id}_${dateKey}`,
            sourceId: exp.id,
            type: 'expense',
            label: exp.category || '支出',
            name: exp.name,
            category: exp.category || '其他',
            amount: Number(exp.amount) || 0,
            day,
            dateKey,
            isPaid: cmpToday < 0 || (cmpToday === 0 && day > 0 && day <= now.getDate())
        });
    });

    return events
        .filter(e => e.amount > 0)
        .sort((a, b) => (a.day || 99) - (b.day || 99) || typeOrder(a) - typeOrder(b));
}

function typeOrder(e) {
    return { principal: 0, interest: 1, expense: 2, income: 3 }[e.type] ?? 9;
}

function summarizeEvents(events) {
    const s = { income: 0, expense: 0, interest: 0, principal: 0, loanDue: 0, loanPaid: 0, net: 0 };
    events.forEach(e => {
        if (e.type === 'income') s.income += e.amount;
        else if (e.type === 'expense') s.expense += e.amount;
        else {
            s[e.type] += e.amount;
            s.loanDue += e.amount;
            if (e.isPaid) s.loanPaid += e.amount;
        }
    });
    s.loanRemaining = s.loanDue - s.loanPaid;
    s.net = s.income - s.loanDue - s.expense;
    return s;
}

// Monthly totals for the next `count` months starting at (year, month)
function getMonthlyForecast(year, month, count) {
    const result = [];
    for (let i = 0; i < count; i++) {
        const d = new Date(year, month + i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        result.push({ year: y, month: m, ...summarizeEvents(getEventsForMonth(y, m)) });
    }
    return result;
}

// Upcoming lump-sum principal repayments within the next `months` months, from today
function getUpcomingPrincipal(months) {
    const now = new Date();
    const today = todayKey();
    const items = [];
    for (let i = 0; i < months; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        getEventsForMonth(d.getFullYear(), d.getMonth())
            .filter(e => e.type === 'principal' && !e.isPaid && e.dateKey >= today)
            .forEach(e => items.push(e));
    }
    return items;
}

function daysUntil(dateKey) {
    const target = parseLocalDate(dateKey);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - start) / 86400000);
}
