// Monthly report: a standalone, printable HTML file of one month's schedule.

function exportMonthReport(year, month) {
    const events = getEventsForMonth(year, month);
    const s = summarizeEvents(events);
    const title = `${year}年${month + 1}月账单日程`;

    const TYPE = {
        interest: { label: '还款', color: '#2563eb', bg: '#eff6ff' },
        principal: { label: '到期还本', color: '#dc2626', bg: '#fff1f2' },
        income: { label: '收入', color: '#16a34a', bg: '#f0fdf4' },
        expense: { label: '日常支出', color: '#7c3aed', bg: '#faf5ff' }
    };
    const money = v => escapeHtml(formatMoney(v));
    const dayLabel = e => e.day ? `${month + 1}月${e.day}日` : '日期待定';
    const status = e => {
        if (e.type === 'income') return e.isPaid ? '<span class="done">✓ 已到账</span>' : '<span class="pending">○ 未到账</span>';
        if (e.type === 'expense') return e.isPaid ? '<span class="done">✓ 已支出</span>' : '<span class="pending">○ 未支出</span>';
        return e.isPaid ? '<span class="done">✓ 已还</span>' : '<span class="pending">○ 待还</span>';
    };
    const name = e => escapeHtml(e.name) + (isLoanEvent(e) ? ` <span class="cat" style="color:${TYPE[e.type].color};background:${TYPE[e.type].color}1a">${escapeHtml(e.category)}</span>` : '');
    const sign = e => e.type === 'income' ? '+' : '-';

    const rows = events.map(e => `
        <tr style="background:${TYPE[e.type].bg}">
            <td class="nowrap">${dayLabel(e)}</td>
            <td>${name(e)}</td>
            <td><span class="type" style="color:${TYPE[e.type].color};background:${TYPE[e.type].color}18">${TYPE[e.type].label}</span></td>
            <td class="amount" style="color:${TYPE[e.type].color}">${sign(e)}${money(e.amount)}</td>
            <td class="center">${status(e)}</td>
        </tr>`).join('');

    const cards = events.map(e => `
        <div class="card" style="background:${TYPE[e.type].bg};border-color:${TYPE[e.type].color}">
            <div class="card-top"><div class="card-name">${name(e)}</div><div class="card-amount" style="color:${TYPE[e.type].color}">${sign(e)}${money(e.amount)}</div></div>
            <div class="card-bottom"><span>${dayLabel(e)} · ${TYPE[e.type].label}</span>${status(e)}</div>
        </div>`).join('');

    const loanCount = events.filter(isLoanEvent).length;
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif; background: #f1f5f9; color: #1e293b; margin: 0; padding: 16px; font-size: 15px; font-variant-numeric: tabular-nums; }
  .wrap { max-width: 900px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .header { background: #1e3a8a; color: #fff; padding: 20px; }
  .header h1 { margin: 0 0 4px; font-size: 1.3rem; }
  .header p { margin: 0; opacity: .75; font-size: .8rem; }
  .summary { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid #e2e8f0; }
  .sum { padding: 14px 16px; border-right: 1px solid #e2e8f0; }
  .sum:last-child { border-right: none; }
  .sum-label { font-size: .75rem; color: #64748b; margin-bottom: 4px; }
  .sum-value { font-size: 1.15rem; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  th { padding: 10px 14px; font-size: .75rem; color: #64748b; text-align: left; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
  td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; font-size: .9rem; }
  .nowrap { white-space: nowrap; }
  .amount { text-align: right; font-weight: 700; white-space: nowrap; }
  .center { text-align: center; white-space: nowrap; }
  .type, .cat { display: inline-block; padding: 1px 8px; border-radius: 4px; font-size: .75rem; font-weight: 600; white-space: nowrap; }
  .done { color: #16a34a; font-weight: 600; } .pending { color: #d97706; font-weight: 600; }
  .cards { display: none; padding: 10px; }
  .card { border-left: 4px solid; border-radius: 8px; padding: 12px; margin-bottom: 8px; }
  .card-top, .card-bottom { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
  .card-top { margin-bottom: 6px; } .card-name { font-weight: 600; } .card-amount { font-weight: 700; white-space: nowrap; }
  .card-bottom { font-size: .8rem; color: #64748b; }
  .footer { padding: 12px 16px; font-size: .75rem; color: #94a3b8; text-align: right; border-top: 1px solid #f1f5f9; }
  @media (max-width: 600px) {
    body { padding: 8px; }
    .summary { grid-template-columns: 1fr 1fr; }
    .sum:nth-child(2) { border-right: none; }
    .sum:nth-child(-n+2) { border-bottom: 1px solid #e2e8f0; }
    table { display: none; } .cards { display: block; }
  }
  @media print { body { background: #fff; padding: 0; } .wrap { box-shadow: none; } .cards { display: none !important; } table { display: table !important; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="header"><h1>${escapeHtml(title)}</h1><p>导出时间：${escapeHtml(new Date().toLocaleString('zh-CN'))} · 账单日历 LoanManager</p></div>
  <div class="summary">
    <div class="sum"><div class="sum-label">本月还款</div><div class="sum-value" style="color:#2563eb">${money(s.loanDue)}</div></div>
    <div class="sum"><div class="sum-label">本月收入</div><div class="sum-value" style="color:#16a34a">+${money(s.income)}</div></div>
    <div class="sum"><div class="sum-label">日常支出</div><div class="sum-value" style="color:#7c3aed">${money(s.expense)}</div></div>
    <div class="sum"><div class="sum-label">净结余</div><div class="sum-value" style="color:${s.net >= 0 ? '#16a34a' : '#dc2626'}">${escapeHtml(formatMoney(s.net, { sign: true }))}</div></div>
  </div>
  <table>
    <thead><tr><th>日期</th><th>项目</th><th>类型</th><th style="text-align:right">金额</th><th style="text-align:center">状态</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="cards">${cards}</div>
  <div class="footer">共 ${events.length} 条 · 还款 ${loanCount} 笔 · 收入 ${events.filter(e => e.type === 'income').length} 笔 · 支出 ${events.filter(e => e.type === 'expense').length} 项</div>
</div>
</body>
</html>`;

    downloadFile(`账单日历_${year}年${pad2(month + 1)}月报表.html`, html, 'text/html;charset=utf-8');
    toast('报表已下载', { type: 'success' });
}
