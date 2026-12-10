# 账单日历 LoanManager

个人贷款还款日历与现金流管理工具。纯前端网页，不需要服务器，数据保存在浏览器本地，可以“添加到主屏幕”当作 App 使用，离线也能打开。

## 功能

- **日历与概览**：本月收入 / 还款 / 支出 / 净结余，月历上直接显示每天的进出账；本月日程里可以一键标记“已还”（带撤销）
- **到期提醒**：未来 6 个月内到期需要一次性还本的贷款，会在首页顶部提示
- **我的贷款**：按分组（A、B、C…）筛选，显示剩余本金、月供/月息、到期倒计时；可标记结清、归档
- **收入 / 日常支出**：每月固定收支，支出构成一目了然
- **未来 12 个月现金流图**：点击柱子跳到对应月份
- **数据**：JSON 备份与恢复、导出月度报表（网页文件，可打印）、通过 GitHub Gist 在多台设备间云端同步
- **4 套主题**：暗夜黑、护眼白、莫兰迪灰、大字清晰

## 使用

直接用浏览器打开 `index.html` 即可；部署到 GitHub Pages 等静态托管后，可在手机上“添加到主屏幕”。

本地预览（离线缓存需要通过 http 访问）：

```bash
python3 -m http.server 8000
```

然后打开 http://localhost:8000 。

## 目录结构

```
index.html          页面结构（含内联图标）
style.css           样式；四套主题只替换颜色变量
js/utils.js         格式化、转义等工具函数
js/store.js         数据读写（localStorage）、备份导入导出
js/schedule.js      把贷款/收入/支出换算成每月的账单事件
js/ui.js            弹窗、提示条、确认框、主题、页面切换
js/dashboard.js     日历与概览页
js/records.js       贷款 / 收入 / 支出页面与表单
js/report.js        月度报表导出
js/sync.js          GitHub Gist 云端同步
js/main.js          启动入口
sw.js               离线缓存（Service Worker）
vendor/             Chart.js 4.6.3（本地打包，不依赖 CDN）
```

## 数据兼容

localStorage 的键名、备份文件格式和云端存档格式都与旧版本相同，升级后原有数据、旧备份和云端存档都能直接使用。

图标来自 [Font Awesome Free](https://fontawesome.com)（CC BY 4.0）。
