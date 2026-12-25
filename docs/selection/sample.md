# JobX 的岗位样本能为选课提供哪些依据

**优先让有客户实施经验的工程师和做过产品上线的产品经理各试一条路径。** 两类人都需要证明自己能验证 AI 输出。工程师要让同事复现故障，产品经理要说清什么结果会让团队暂停上线。两组课程可以共用一个客服案例，分别验收代码和决策。样本不足以支持按招聘链接占比分配 20 个试教名额。

本文依据 JobX 在 2026-12-25 02:09:55 UTC 保存的公开招聘快照。以下是历史链接计数。是否仍在招聘、实际招几人、求职者是否够资格和课程能否帮助求职，均需另行验证。

## 一、两类用户的作品如何分开验收

| 想转入的岗位 | 公开职责与选课依据 | 把课堂作业带到岗位上还差什么 |
|---|---|---|
| 客户交付工程师 | [OpenAI 企业应用 AI 工程师](https://openai.com/careers/applied-ai-engineer-enterprise-san-francisco/)要求动手实现、评测和复现故障。试教 EX071 练工具调用和人工确认。需要定位引用错误时补 EX073，需要应对数据断连时补 EX080。 | 另做可运行原型。让同伴重放一次超时和一次错误引用，检查停用生成后能否继续查找文档。课堂轨迹只能证明决策过程，生产集成和调试能力还需单独展示。 |
| AI 产品经理 | [Anthropic 销售智能体产品经理](https://job-boards.greenhouse.io/anthropic/jobs/5497327008)负责衡量效果和约定人工交接。[Scale AI 应用产品经理](https://job-boards.greenhouse.io/scaleai/jobs/4751108005)还需定义评测集与成功指标。试教 EX022 练用户访谈，EX081 练暂停条件，再用 EX004 比较分流规则。 | 另做一页试点意见。预先写好分组门槛，用同一组工单比较规则与模型，解释漏掉一次人工转交为什么足以改变上线决定。真实上线经验和取数能力另验。 |

这是对[课程作品](../courses-zh.md)与 [JobX 七天练习](https://jobx.us/projects)的教学建议。招聘原文支持工作任务，练习中的例数和评分门槛由项目设计。雇主未参与出题。试做可全部使用虚构材料。

## 二、两地合集的结论对雇主集中度敏感

按 JobX 的[技术交付](https://jobx.us/?collection=delivery)和[产品经理](https://jobx.us/?collection=product)合集原规则，在全样本中筛选地点含湾区或纽约且标题没有指定资历标记的记录。一个链接列出两地也只计一次。没有资历标记仍可能要求丰富经验。合集链接会更新，表格只复算快照。

| 合集 | 链接 | 公司 | 公司与完整标题组合 | 标题含 AI 词 | 每家公司至多计 3 条 | 各自删去最大两家公司 |
|---|---:|---:|---:|---:|---:|---:|
| delivery | 70 | 10 | 69 | 45 | 19 | 14 |
| product | 33 | 10 | 33 | 4 | 20 | 16 |

两种削弱大公司影响的算法都使排序翻转。技术交付的 70 条来自 Engineering 57 条、Business 12 条、Design 1 条。产品经理的 33 条来自 Product 31 条、Engineering 和 Business 各 1 条。只按单一类别找课会漏掉跨职能任务。

| 合集 | Python | Evaluation | AI agents | 有 AI agents 标签且标题未命中 AI 词 | 已达 6 个标签上限 |
|---|---:|---:|---:|---:|---:|
| delivery | 32 | 25 | 23 | 6 | 48 |
| product | 4 | 15 | 19 | 16 | 29 |

分母分别为 70 和 33 条链接。每个标签在每条链接中至多计一次，同一链接可命中多列。产品经理中有 16 条带智能体标签却没有命中标题词表。上文 Anthropic 的产品经理就使用 GTM Agents 这个称呼。查阅岗位职责有助于找回这类任务。JobX 的标签来自规则匹配，最多保留六个词条，原文可用范围随招聘板而异。标签不能证明必备技能，未命中也不能推断无需这项技能。

## 三、标题能看见哪些岗位

JobX 选择特定招聘板，并结合公司、标题、团队及部分正文筛选。快照链接按 URL 核过唯一性。公开招聘链接最多的三家公司合计 802 条，占 1,441 条的 55.7%。同一公司与完整标题合并后剩 1,265 组。保留了标题中的城市、标点和大小写，未把同名职位解释成同一招聘名额。

为检验只搜标题的风险，在原类别内另查独立英文词 AI、GenAI、artificial intelligence、ML、machine learning、LLM、large language model 和 agentic，忽略大小写，兼容部分连字符、空格和复数，排除紧接点号的域名后缀。品牌、agent、模型评测和 FDE 单独出现时不触发。每行命中率的分母是该行链接数。公司可跨类别，全样本公司数单独去重。

| 原类别 | 链接 | 公司 | 公司与完整标题组合 | 命中链接 | 命中率 | 命中公司 | 命中组合 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Engineering | 703 | 21 | 594 | 358 | 50.9% | 20 | 299 |
| Business | 158 | 18 | 143 | 54 | 34.2% | 10 | 52 |
| Product | 76 | 18 | 72 | 27 | 35.5% | 13 | 24 |
| Operations | 149 | 19 | 132 | 100 | 67.1% | 16 | 84 |
| Data | 42 | 11 | 40 | 7 | 16.7% | 5 | 7 |
| Design | 45 | 10 | 36 | 16 | 35.6% | 6 | 14 |
| Research | 238 | 19 | 219 | 66 | 27.7% | 12 | 61 |
| Marketing | 30 | 10 | 29 | 5 | 16.7% | 2 | 5 |
| 全样本 | 1441 | 24 | 1265 | 633 | 43.9% | 22 | 546 |

**633 是词表命中的链接数。** 它既会漏掉以任务或产品命名的职位，也会收进服务 AI 客户或其他专业领域的职位。例如 Design 命中的 16 条里，6 条标题含 chip 或 molecular，5 条含 product designer。推荐 EX023 这类交互纠错课时，应先核对是否需要设计用户操作与恢复流程。

## 四、八份七天练习各自能代表多大范围

从 JobX 每份挑战的来源标签取出职位短语，在同一类别的完整标题中按词边界连续匹配，忽略大小写，允许前后附加级别、团队或城市。八组都能找到对应公司及标题短语。下表统计全部匹配公司。它检验的是命名覆盖，相似称呼和相似任务可能漏计。最后一列是本行链接与上节词表的交集。

| 原类别 | 挑战来源中的职位短语 | 链接 | 公司 | 公司与完整标题组合 | 同时命中 AI 词 |
|---|---|---:|---:|---:|---:|
| Engineering | Forward Deployed Engineer | 71 | 9 | 63 | 20 |
| Business | Enterprise Solutions Engineer | 3 | 1 | 3 | 0 |
| Product | Product Manager, AI Applications | 2 | 2 | 2 | 2 |
| Operations | Data Quality & Operations Lead | 1 | 1 | 1 | 1 |
| Data | Data Scientist, Analytics Enablement | 1 | 1 | 1 | 0 |
| Design | Staff Product Designer, AI Automations and Events | 1 | 1 | 1 | 1 |
| Research | Research Engineer, Post-Training Model Evaluations | 1 | 1 | 1 | 0 |
| Marketing | Product Marketing Manager, Integrations and Partners | 1 | 1 | 1 | 0 |

五个职位短语各只找到一条链接。建议把这些练习作为具体作品示例，保留同一类别的其他方向。例如 [JobX 职业路径](https://jobx.us/paths)里的数据质量分析偏向标注一致性，适合 EX066。七天数据挑战偏向采纳率异常解释，适合 EX061、EX062。两种需求共用 Data 类别，选课依据不同。

## 复算

在本项目根目录运行 `node scripts/jobx-sample.mjs`。若 JobX 不在同级目录，追加受信任的 JobX 项目路径。需要支持原生 TypeScript 的 Node.js 22.23 或兼容版本。脚本读取 JobX 首发快照和同版 `src/challenges.ts`、`src/collections.ts`，重算并逐行核对本文四张统计表，不执行 SQL，不联网。常规课程构建无需 JobX。

快照是 JobX 的 `.local/seed.sql`，SHA-256 为 `38e27857d2d0f2c3c41239d89b3a6a599653c63dd6005601bd501634e6e7a2d4`。分类和技能的口径参照 JobX 的 `src/feeds.ts`，计算直接使用快照已有分类，避免后续规则改动重写历史。可对读 JobX 的 `docs/lab/01-audience.md` 和 `docs/lab/03-content.md`。本次未复制岗位库，未接触投递、用户资料或企业表单。
