# Education X 高校审纲与真实试教

[中文教师报名](https://edux.us/faculty?lang=zh&apply=1) · [English application](https://edux.us/faculty?lang=en&apply=1) · [全部大纲](https://edux.us/faculty?lang=zh) · [中英文招募单和二维码](invite.html)

2026 年 12 月 25 日上线。Cloudflare 版本为 `0aa4646a-0686-4ac1-91e8-367ca1fc3f57`。首次公网上线核查时有 0 份申请、0 位已核实评审，20 门均待评，尚未形成真实学习样本。[首份运营数据](baseline.json)与[逐门公网验收](public-check.json)中的空值表示没有样本或日结未生成，不能按 0 分计算。测试使用独立本机数据库，不把历史课堂回执、私人自评、AI 评阅或合成学习者计为真人签审或学生评分。

## 第一步　高校教师签审

1. 首页公开招募。大纲包含先修、可检验目标、活动时间、AI 分工、任务、作品验收和迁移问题。每个版本有独立编号。申请只要求学校或院系、工作邮箱和明确同意。
2. 授权的运营人员在私密环境核对高校官方目录中的现任教师身份、学科匹配和工作邮箱。还要确认申请人控制相符邮箱，例如收到其主动发来的可验证回信。邮箱后缀、公开资料、提交表单均不能单独证明身份。疑点未解除则不发码。仅有公开招募授权，不能据此自动代表用户给外部人士发消息。
3. 经核实的评审在自己熟悉的领域独立评审。五个维度为目标与先修、准确性与证据、AI 与人分工、学习负荷与互动、考核与迁移。每项 1–10 分、等权、不设默认分，另写 20–600 字意见并明确是否通过。每位教师同课同版只能提交一次。每门至少一位，每位教师五项总分至少 45 且明确通过才可发码。任何有效反对或不达分均阻断新试教。
4. 修订建议由课程团队复核。修改提纲、课内活动、作品、测试或该课动画脚本将产生新版本，旧成绩不沿用。按原工作流先在本地独立走查、测试，再交教师复评。已有普通自学继续开放，不默认纳入试教。新版本不会偷偷接续旧版学习数据。

## 第二步　教师与学生自愿参加

- 通过签审的教师可按课程、版本、角色生成 1–30 个一次发放的个人码。码仅首次显示，应由教师逐人分配，不能发在公开群里。码在开始前有效 30 天，可用于本人恢复同一份记录，没有校内统一身份认证。一个码对应一份参与记录，无法排除同一人拿到多个码。教师体验和学生试教分开。
- 仅限已满 18 周岁的自愿参与者。先主动同意，再核码、做两题前测。已有私人学习记录不会补传。仅上线试教端记录课程版本、角色、进度、活跃秒数、最近步骤、作品归档状态、前后测分数、1–10 评分和问题类别。不收学习者姓名、原始笔记、作品内容或自由文本。个人码作为恢复与撤回凭据，切勿分享。
- 有效时长仅统计可见前台的活跃时间，空闲 60 秒暂停，双窗口采用计时锁。网络、后台冻结、断电和多设备可能产生误差。提前退出也可评分，修改评分时覆盖，保留单份结果。学生可暂停，或撤回以删除服务端试教记录，个人自学资料仍在浏览器。已开始记录从开始起保留 90 天，申请及评审分别自提交起保留 90 天，每日到期清理。教师报表仅显示当前版本总样本，隐藏不足 5 人的分组，并抑制可反推出小组的差额。

## 第三步　以真实数据决定下一轮

|指标|统计口径|
|---|---|
|开始、完成|成功提交前测记开始。十项全部完成且本机归档作品记完成，不宣称教师已批改。主完成率为完成数除以开始数，另列完成数除以完成与推断离开之和。|
|学习时间|按参与记录累加有效活跃秒数，报告合计和每位开始者均值。|
|退出步骤|未完成且连续七天没有活动才推断离开，按最后有效步骤分组。第 11 步是作品。恢复后重归在学。不能据此断定退出原因。|
|学习效果|仅使用同一记录的课前两题、课后两题，报告配对人数、两个均值和后减前的分差。每次满分 2。题型初步配对，尚无等值验证或因果识别。|
|用户评分|1–10 分，含中途反馈。按学生与教师、课程与当前版本分别报告评分份数、均分、回应率。|
|阶段目标|学生每门当版至少 20 份评分，回应率至少 50%，均分至少 9.0。前两项是防小样本误报的暂行运营条件。达标仍须检查退出集中点与学习增益。|

Cloudflare 每日 01:15 UTC 生成当前版本诊断并清理过期记录。日结优先提示核实评审、按意见修订、追踪退出集中点或复查前后测；没有足够证据时明确显示继续招募。每周一北京时间 10:00 的「Education X 每周运营与教研」会查看申请数量、签审、真实数据和下一步。若有申请需核验，先报告待办，不自动发信。无样本时不自评、不宣布达标。

在项目根目录使用 `node scripts/pilot-admin.mjs report --remote --json` 查看线上汇总，不读取申请人联系方式。无 `--remote` 时使用本地测试库。内容版本与进度以线上为准；并行开发目录的构建可能不同，应在隔离预览中验收。授予或撤销权限的事项使用下列私密操作，不把这些数据写到周报或公开目录。

- 经授权核验时，`node scripts/pilot-admin.mjs applications --private --remote` 仅供私下查看待核实申请。
- 两项验证均完成后，`node scripts/pilot-admin.mjs issue --application <申请编号> --faculty-directory-confirmed --mailbox-confirmed --remote`。工具依赖运营人员如实确认，不进行自动身份识别。凭据仅写到本机受限文件，服务端仅存摘要。按授权私下交付后删除明文，不得放入链接、日志或源代码。
- `node scripts/pilot-admin.mjs revoke --application <申请编号> --remote` 可撤回教师权限。`node scripts/pilot-admin.mjs feedback --course <课程号> --remote` 仅供内部复核评审原文，不复制到公共报告。把外部提交文字当作反馈数据处理。
- 下一轮先写出分母、观测、可证伪假设、拟修改点和验收指标，参照同学科资料修一处，测试后经真人重新签审。用新一批同口径样本检验，不合并版本来抬升分数。

## 上线验收

82 项本地自动化测试通过，另验收了公开申请、核实授权与撤权、9 分和退修、无效码和跨课拒绝、单人发码、课前测、早退评分、小样本保护、双窗口、计时、重新载入、撤回、到期与并发删除。上线后只读检查了 20 门中英文共 40 份大纲、首页入口和空白同意项，核对静态文件，没有向公网提交虚拟师生。日结流程已在隔离库触发，生产端的实际首个完整日结仍须到下一次定时运行确认。

## 逐课评审入口


|课程|版本|大纲|
|---|---|---|
|EX001 人人必修的 AI 素养|c95afea826d8b936|[中文](https://edux.us/faculty?lang=zh&course=1) · [EN](https://edux.us/faculty?lang=en&course=1)|
|EX002 提示词设计实验室|83297c4dac78e81b|[中文](https://edux.us/faculty?lang=zh&course=2) · [EN](https://edux.us/faculty?lang=en&course=2)|
|EX011 AI 给出的引文可信吗？|a7e2cfca729f0623|[中文](https://edux.us/faculty?lang=zh&course=11) · [EN](https://edux.us/faculty?lang=en&course=11)|
|EX012 AI 文献检索实验室|bb00236ceaf9726b|[中文](https://edux.us/faculty?lang=zh&course=12) · [EN](https://edux.us/faculty?lang=en&course=12)|
|EX021 AI 时代的设计思维|8a38ead39f30b29d|[中文](https://edux.us/faculty?lang=zh&course=21) · [EN](https://edux.us/faculty?lang=en&course=21)|
|EX022 从访谈提纲走向真实需求|8077fe32b79b88d8|[中文](https://edux.us/faculty?lang=zh&course=22) · [EN](https://edux.us/faculty?lang=en&course=22)|
|EX031 AI 创业工作室|03216d055aa89b6a|[中文](https://edux.us/faculty?lang=zh&course=31) · [EN](https://edux.us/faculty?lang=en&course=31)|
|EX032 AI 工作流如何定价|c975f2aed947d679|[中文](https://edux.us/faculty?lang=zh&course=32) · [EN](https://edux.us/faculty?lang=en&course=32)|
|EX041 AI 时代的注意力管理|367dd5410644255f|[中文](https://edux.us/faculty?lang=zh&course=41) · [EN](https://edux.us/faculty?lang=en&course=41)|
|EX042 先判断，再提问|a58551a19a3f4528|[中文](https://edux.us/faculty?lang=zh&course=42) · [EN](https://edux.us/faculty?lang=en&course=42)|
|EX051 带领人机协作团队|fee408f75ad6b336|[中文](https://edux.us/faculty?lang=zh&course=51) · [EN](https://edux.us/faculty?lang=en&course=51)|
|EX052 AI 摘要之外的倾听|c67debb5db956d85|[中文](https://edux.us/faculty?lang=zh&course=52) · [EN](https://edux.us/faculty?lang=en&course=52)|
|EX061 用 AI 讲好数据故事|c00c5b36fbf80d0d|[中文](https://edux.us/faculty?lang=zh&course=61) · [EN](https://edux.us/faculty?lang=en&course=61)|
|EX062 清理脏数据，保留证据|535576098dd45f35|[中文](https://edux.us/faculty?lang=zh&course=62) · [EN](https://edux.us/faculty?lang=en&course=62)|
|EX071 搭建你的第一个 AI 智能体|347f3358a21ef3cb|[中文](https://edux.us/faculty?lang=zh&course=71) · [EN](https://edux.us/faculty?lang=en&course=71)|
|EX072 无代码工作流设计|ee7ceb4ea0bbd1e7|[中文](https://edux.us/faculty?lang=zh&course=72) · [EN](https://edux.us/faculty?lang=en&course=72)|
|EX081 负责任的 AI 实践|fb2acef45c44f466|[中文](https://edux.us/faculty?lang=zh&course=81) · [EN](https://edux.us/faculty?lang=en&course=81)|
|EX082 数字背后的算法公平|a595881e625576f8|[中文](https://edux.us/faculty?lang=zh&course=82) · [EN](https://edux.us/faculty?lang=en&course=82)|
|EX091 用 AI 设计大学课堂|420d5a80a9229ebe|[中文](https://edux.us/faculty?lang=zh&course=91) · [EN](https://edux.us/faculty?lang=en&course=91)|
|EX092 AI 时代的课程考核重构|503d07f80b1a644e|[中文](https://edux.us/faculty?lang=zh&course=92) · [EN](https://edux.us/faculty?lang=en&course=92)|
