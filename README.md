# Education X

[高校教师公开招募与签审](https://edux.us/faculty?lang=zh) · [试教流程、数据口径与验收](docs/faculty-pilot/README.md)

## 按 JobX 岗位选课

[可离线筛选的选课指南](docs/JobX-选课指南.html) · [生活和工作的 30 项技能 · 每课 100 轮](docs/JobX-Top30.html) · [研究与选课依据](docs/jobx-research.md) · [岗位样本复算](docs/selection/sample.md)

同一套 100 门课程按 8 类岗位标注。20 门岗位精选按作品要求选出，与原有 20 门教师试教包重合 10 门。Top 30 由 20 门精选和 10 门专项组成，每门搭配一门原课，增加生活练习与岗位变式。第一门是设计思维。每课独立 100 轮，共 3,000 轮，[分数和每轮变更](docs/jobx-top30.md)按十维复核。十分制评估任务设计，尚无学员或雇主实测。原岗位任务保留英文版，新增生活课与评审用中文。

运行 `npm run dev` 后，打开[30 项技能](http://127.0.0.1:24183/skills)、[岗位精选](http://127.0.0.1:24183/?lang=zh#jobx)、[实战 30 门](http://127.0.0.1:24183/?lang=zh#top30)或[客户交付路线](http://127.0.0.1:24183/?lang=zh#jobs-Engineering)。离线打开 `docs/JobX-Top30.html` 即可练习和导出答辩。站外项目和研究原文需要联网。

岗位、原任务与逐轮材料分别在 `public/job-paths.js`、`curriculum/selection/`、`curriculum/jobx100/`。构建会重写目录、两份 HTML 及 `docs/jobx100/`。验收使用 `npm test` 与本地预览下的 `node test/jobx.mjs`。通过后运行 `python3 scripts/jobx-pack.py` 生成完整离线包 `docs/JobX-30x100.zip`。

## 自主学习与课时

[我的学习](https://edux.us/?lang=zh#study) · [AI 时代的注意力管理](https://edux.us/?lang=zh#learn-41) · [追问第一个答案](https://edux.us/?lang=zh#learn-46) · [离线客户端说明](offline/README.md)

首批 20 门试教课和内在发展 10 门去重后有 28 门互动自学课。每门有十项双语互动、专属动画、研究线索、错题复习、AI 追问和一项独立作品。作品可保存在本机、导出或在学习中心迁移。多窗口会合并不同字段。同一笔记不支持并发协同编辑，应避免在不同标签中同时改同一段文字。

[100 门对照研究](docs/comparison-all.md)列出参考课和时长口径。[逐关设计](docs/workload-research.md)给出任务、线索和迁移问题。[验收记录](docs/mission-acceptance.md)区分功能测试与学生评价。互动课时长是按任务拆分的估计，教师研讨另计。其余 72 门提供课纲和案例，自学总时间待测。

更新课程后运行 `npm test`。本地预览运行时执行 `npm run iterate`、`npm run review`、`npm run verify` 和 `npm run verify:study`。课程和画布变更会重测对应课程，学生界面变更会重测全批。部署前用 `node scripts/mission-readiness.mjs` 核对最终文件与逐关验收记录。客户端用 `npm run offline:build` 生成，另行执行 `node offline/verify-package.mjs --live` 检查实际推理。


**第一件事是让教师带一节 10 分钟的课。** [创建课堂](https://edux.us/?lang=zh#teach-21) · [查看我的课堂](https://edux.us/?lang=zh#classes) · [增长假设和试教流程](docs/mvp-zh.md) · [品牌素材](docs/brand/)

教师可选任一案例，生成学生链接或投屏二维码。学生自愿提交初次通关时重试过的步骤。教师刷新后查看最需讲解的问题，并为下一班复用活动，或将单独的案例邀请发送给同事。同事新建独立课堂，原课堂报告只在创建时的浏览器开放七天。清除该浏览器数据将失去报告访问权。请勿在多人共用的账号下开课。

[主站](https://edux.us) · [20 门试教课](https://edux.us/#pilot) · [设计思维 AI 实验室](https://edux.us/#lab-21) · [备课助手](https://edux.us/#planner) · [院校合作](https://edux.us/#universities) · [离线教材](https://edux.us/Education-X.zip)

面向大学教师、教发中心和 AI 原生岗位学习者的首发试点。互动案例、课程、实验室、教师指南与学生练习单均含中英文版本。参考文献保留原题名。当前阶段可公开试用、收集试教意愿和申请。没有收费、证书或院校背书。教材需经教师评审和真实试教。

## 互动课堂

[中文图书馆挑战](https://edux.us/?lang=zh#play-21) · [English challenge](https://edux.us/?lang=en#play-21) · [100 轮验收记录](docs/iterations.md) · [双语试教记录表](docs/engagement-pilot.md)

[中文课堂截图](docs/preview/library-zh.png) · [手机端案例](docs/preview/garden-phone.png) · [变式反馈](docs/preview/library-result.png) · [中文 AI 实验室](docs/preview/library-lab.png)

100 门课对应 100 个独立的双语案例，按学科共享 10 个原创 Three.js 动画场景。学生选择场景内的线索，在画布上标注，拖放、点击或用键盘判断三条主张。随后根据改变的条件重新决策。首关案例中的 AI 说法是教学模拟。真实模型对话在后续四节实验室中进行。

每条查证得 10 XP，变式正确再得 20 XP。重复尝试能纠错，每门最高记 50 XP。积分与进度只在当前浏览器保存，画布笔迹离开课堂即清除。设备无法运行 WebGL 2 时可在平面插画上完成同一任务。学生可以暂停动画，系统偏好减少动态效果时默认暂停。

## 蝴蝶 X 与 AI 原生教学

[Education X 透明字标](docs/brand/education-x.png) 将 X 分成书页状的双翼。向上展开的橙色翼呼应主视觉的门，表达由新证据带来的观念转变。[矢量图形](public/mark.svg) 用于页眉、页脚、教师投屏和站点图标。[品牌规范图](docs/brand/identity.png) 收录主色与单色版。构建后运行 `node scripts/wordmark.mjs` 和 `node scripts/brand-kit.mjs` 可从实际站点重新导出品牌包。

100 门课程均有四次独立设计的 AI 任务。每轮先记录学生判断，再调用模型、核验证据、写明修订理由。试教课额外提供逐节材料、分时教学和示范解答。实验室可以导出学习记录，便于教师核实学生如何判断。保存到本机需要主动勾选，取消勾选即清除浏览器存储，未保存的内容会在刷新时丢失。

直接打开课程实验室可使用 `https://edux.us/#lab-21` 这样的链接，将末尾数字改为 1 至 100。内置模型不可用时可以复制本轮上下文，使用学校认可的模型并导入实际输出，也可导入教师事先保存的模型回答。回放仅考查验证和决策能力，学生独立操作模型的能力须另行实测。

## 课程与决策文档

- [设计思维四轮中文实测](docs/EX021-replay-zh.md) 收录课堂案例、原始响应和独立核验提示。
- [课程研究报告](docs/research-zh.md) 说明了工作任务、教学方法、国际样本、来源、局限、评价和试教设计。
- [100 门课程和首批 20 门索引](docs/courses-zh.md) 由构建脚本生成。首批每门四节，每节 90 分钟。20 门共 120 学时，其余 80 门为设计稿。
- [插画提示词及文件映射](docs/illustration-prompts.md) 对应 public/art。页面使用自托管 DM Sans 和 Instrument Serif，构建时复制字体许可。

## 运行

需要 Node.js 22.23 或兼容的较新版本、npm、zip 和 unzip 命令。浏览器测试使用本机 Chrome。全新环境依次执行以下命令。

~~~sh
npm ci
cp -n wrangler.dev.example.jsonc wrangler.dev.jsonc
npm run db:local
npm test
npm run dev
~~~

打开 [本地站点](http://127.0.0.1:24183)。另一个终端执行 `npm run verify`。本地配置不绑定远程 AI，自动采用匹配课纲。`curl http://127.0.0.1:24183/__scheduled` 在本地模拟每日任务。`npm run report -- --local` 读本地统计。

## 公开版本与部署

公开仓库在 `curriculum/faculty-demo/` 中提供 20 门课程的示例大纲，前后测题来自公开课堂练习，仅用于演示与开发测试。正式试教需自行准备独立题库，按示例格式将完整的 20 份文件放入 `curriculum/faculty/`。目录存在时构建只读取该目录。题目变更会改变试教版本号。

本地开发使用 `wrangler.dev.jsonc`。部署前从 `wrangler.example.jsonc` 复制出 `wrangler.jsonc`，按自己的 Cloudflare 账号填写 Worker 名称、D1 数据库绑定、限流命名空间和域名路由，并应用迁移。这两份本机配置与正式试教题库已列入 `.gitignore`。构建生成的 ZIP 文件可按各节说明在本机制作。

## 维护

1. 修改 curriculum 下的五组 JSON，扩展逐课材料时编辑 curriculum/studios 中的对应文件。每个 refs 都是同文件内从零起算的 sources 索引。入口为 scripts/load.mjs。
2. 在 curriculum/episodes 中维护双语互动案例和中文材料。试教课另有对应的 -kit.json。执行 `npm run build` 检查材料，生成静态页面、逐课数据及中英师生版共 400 个 Markdown 文件。dist/courses.json 仅供 Worker 打包。实验室只将本课的模型任务、虚构案例、学生笔记和上一轮回答发给模型。
3. 当前设计检查固定为 10 个方向各 2 门试教课。扩大范围前同步修改 scripts/load.mjs、站点首发筛选和数量、验收断言与版本文案。发布前加入独立学科评审、教学试讲、商业使用权检查和真实模型回放检查。
4. `npm test` 重新构建并运行检索、API、SQLite 和汇总测试。开发服务器运行时另开一个终端执行 `npm run iterate`。逐课编入并验收新的双语案例，检查浏览器操作记录，失败时停止。修复后再次运行可续测。修改播放器后会自动重新验收全部课程。执行 `npm run verify` 验证本地桌面及移动交互。预览图保存在被忽略的 .local 目录。
5. 在已授权的 Cloudflare 账号确认 routes 和 D1 绑定，再执行 `npm run deploy`。有新增迁移时在发布前检查并应用 D1 迁移。`npm run smoke` 核对主站与本地构建。`npm run report` 读取生产汇总。开发命令参见 package.json。

## Agent 如何工作

src/agent.mjs 通过中英文主题词、标题、问题、能力与作品的匹配和受众偏好选出候选课。教师锁定的课程优先。src/worker.mjs 按 1、4、8 或 12 次课固定编排，从原课表取学习任务，调用 Workers AI 改编首节练习。试教课同时向模型提供原始案例、学生任务和教师答案，教师可在页面核对。模型输出不控制课号、时长或数据库操作。超时、缺少绑定、模型输出不合格或达到配额时返回标明来源的原始计划。模型会犯错，实际采用由教师决定。

课程设计与教学包属于公开试教材料。教师答案可从公开页面下载，正式考核请改用未公开的数据。仅限使用虚构或获得授权的素材进行试教。
