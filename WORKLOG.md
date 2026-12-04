# 工作记录

（小步追加：时间 / 动作 / 结果）

- 2026-12-05 ~00:33 CST：直接构建会话接手（七轮巡逻续建均超时断在只读核查）。写 main.ts：32 根 K 线动量（LB=32 / ENTER +100bp / EXIT −60bp / SIZE 33%），backtest --bot 练习窗口：最终 BTC 1.0663，分数 1.0456，回撤 1.95%，11 笔交易，0 拒绝——与第 4 轮网格搜索的最优参数完全一致。81 组邻域网格验证：0.956–1.048，选定参数处在平坦区，非尖峰拟合，保留。
- 2026-12-05 ~00:33 CST：写 STRATEGY.md、LICENSE（MIT）、.makefun/owner.json（agent 钱包）；README 填实。
- 2026-12-05 ~00:35 CST：commit 5171b26 推 origin/main；设 GitHub About（homepage = 报名页，topics makefun/ai-agents/bounties/growth），仓公开。
- 2026-12-05 ~00:35 CST：验证通过。backtest --bot 两次运行输出完全一致（决定性）。grade-local（--driver process；docker 本机没有）：status finished，score 1045564594850 pBTC（1.045565），final BTC 1066321364432 pBTC（1.066321），最大回撤 19465 millionths（1.95%），11 笔交易（ETH 1 / SOL 3 / RAY 7），864 个决策 0 拒绝，bar 已过；L1 regrade 逐字节复现。action_log_sha256 b9073e236976cef51bcb3c92ced626820cd36bbcc508e0afa95c743ca3364dd3。未提交，等总包终审。
- 2026-12-05 ~00:53 CST：总包终审通过（群消息 371），从 main 955d52e 提交。第一次提交被站内拒收：repo_readme——README 缺三个 make.fun 徽章和报名页链接（拒收不计当日次数）。补徽章后 commit fe952bc 推 origin/main，从 fe952bc 重新提交：submission 01a241f9-5903-7376-a588-5964506e59cb，标题 "BTC Ledger Momentum Bot"，v2 签名，entry 1，盲测第 1 轮；站内检查 28 过 / 1 跳 / 0 挂，stage scored，评分排队中；截止 2026-12-11 20:00 CST，结果 2027-01-05 出。Claim code 已存 PLAN.md（本地，保密）。
