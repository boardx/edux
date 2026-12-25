# v2 • ten iterations per course

Author one JSON file per ID including BOTH languages. No markup, no markdown, no code strings. Ten distinctly different research questions per course. Use actual internet research (web tool, check content on trustworthy pages and primary data, no invented sources), keep a working link and a specific attributable finding in every round. Aim 10 different URLs/course where possible. Include at least one DIRECTLY relevant online comparator per course (edX, MIT, Harvard, Coursera, YouTube official courses etc). Verify its advertised hours, workload or runtime; give exact published duration as text, do not guess. If no figures choose a different comparable course. Our duration is built bottom up from the actual work. Provide brief rationale related to comparator. Keep case data clearly distinct from source data. All facts sufficient for solving are on screen. Original tasks, no recopying course text. Course data in curriculum/<group>.json. Use JSON numbers throughout (0-based answer indices).
 
Shape for curriculum/missions/21.json
{
"id":21,
"comparator":{"name":"Course • school/provider","url":"https://...","duration":["3 weeks, 2–3 hours a week","3 周，每周 2–3 小时"],"scope":["What that course covers vs our approach. Explain time difference.","说明比较和本课时长差异"]},
"project":["Concrete original capstone / output after 10 steps","该课最终提交物"],
"projectMinutes":30,
"rounds":[
{
"title":["Short mission title","任务名"],
"minutes":5,
"goal":["Specific situation in 1–2 sentences. Include measured constraints and any numbers needed.","问题和数据"],
"task":["Unambiguous action. Must be solvable using only this and the visible goal, items and research.","明确可操作指令"],
"kind":"select",
"items":[["Brief tile","卡片"],["Another","卡片"],["Third","卡片"],["Fourth","卡片"]],
"answer":[0,2],
"hint":["Socratic hint after a miss, avoid revealing the answer.","第一次错后提示"],
"why":["Specific explanation with a check or calculation AND what a common wrong action would cause.","反馈"],
"transfer":["Small change or new question to try next, connected with the profession. Learner can record their own answer.","迁移追问"],
"source":{"name":"Source, provider or paper title (short)","url":"https://...","finding":["Paraphrase a concrete fact, result, design method or limitation from this source that motivates the mechanic. No generic slogans.","资料中与操作直接相关的具体发现"]}}
]}
Use all of these 5 interaction types in each course, each 1–3 times, different consecutive tasks. Prefer 4–5 tiles. Include one working quantitative problem per course. Animate in response to actual user state, not decoration.
- select: pick a proper nonempty subset of 4–6 tiles (not obvious keyword matching). answer sorted indices.
- order: arrange 4–6 shuffled steps into a logically unique sequence. answer sequence of all indices, cannot already be in order.
- pair: connect 3–5 left labels items to right labels 'targets' (extra array of pairs same length). answer[i] is index of target for item i, permutation, shuffle targets.
- tune: use slider on an actual variable to satisfy quantitative conditions. OMIT items, use "range":[minInt,maxInt,initialInt] and "unit":["minutes","分钟"] and "answer":[correctInteger]. Exactly one feasible/best value, initial must differ. Include enough info for computation and show correct formula in why.
- branch: choose an action from 3 plausible alternatives, answer array contains 1 correct index. EXTRA "effects":[[en,zh],[en,zh],[en,zh]] for each choice, explaining immediate consequences.
Include original colorful animated scene per course in public/scenes/s21.js (one per course, no dependencies). export function draw(ctx, model) { ... } Called each animation frame. Canvas supplied 640 x 320 virtual pixels, scaled automatically. Draw in this fixed coordinate box, full bleed, use light backgrounds, richly detailed objects or process illustration, coherent with classroom (blue #214ed4, gold #ffbe48, green #0b8d77, grapefruit #ff7454, ink #10244c). model = {round:1..10, time:elapsedSeconds, zh:boolean, kind:string, values:numericArray, count:number, complete:boolean, error:boolean, range:[min,max,initial] or null, items:arrayOfLocalizedStrings, focus:lastTouchedTileIndex or -1}. values is current selection, order, mapping (-1 for unpaired), tune [value] or branch [chosen]. React visually to interactions and changes. Tie artwork and animation to learning, e.g. move machines, plots, physical quantities. Differentiate 10 steps. Include custom change for tune rounds. No DOM, network, emoji or external libs. No async. No other edits. Test locally on your data, I will run browser tests. Write first course early and notify me once on disk. Do not delegate.
Time: estimate each interaction in minutes including actual linked evidence reading and transfer notes, don't inflate. projectMinutes is for the original distinct final project. Do not add length of comparator. Each course may differ. Use concise copy, accessible higher ed language, real stakes. No semicolons in prose. Temporary scripts only in .local/<unique-group>* if needed.
