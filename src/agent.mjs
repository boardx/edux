// Each topic bridges the language of a course request and the vocabulary of its syllabus.
// The first ID is the usual starting point, followed by related electives.
const topics = [
  ['ai literacy|ai basics|ai foundation|ai foundations|ai fluency|ai native|ai for beginners|artificial intelligence|generative ai|genai|ai素养|人工智能素养|ai基础|人工智能基础|ai入门|ai原生|生成式', 1, 2, 3, 81],
  ['prompt|prompting|提示词|提示工程|提示语', 2, 3, 42],
  ['language model|llm|transformer|大模型|语言模型', 3, 6, 10],
  ['machine learning|classification|机器学习|分类器', 4, 67, 5],
  ['hallucination|fact checking|事实核查|幻觉|查证', 11, 7, 88],
  ['citation|bibliography|primary source|参考文献|引用|引文', 11, 12, 18],
  ['literature|systematic review|literature search|搜索资料|查找资料|research paper|论文|文献|综述', 12, 19, 14, 11],
  ['research method|research methods|research and evidence|research evidence|研究与证据|学术研究|research design|research plan|研究方法|科研|研究设计|研究计划', 13, 12, 15, 18],
  ['causality|causal inference|因果', 15, 91],
  ['survey|questionnaire|问卷|调查偏差', 16, 17],
  ['design thinking|human centered|human centred|user centered|ux|设计思维|设计思考|以人为本|用户体验', 21, 22, 28, 27],
  ['user research|interview|用户研究|访谈', 22, 21, 52],
  ['service design|campus service|service blueprint|服务设计|校园服务|设计服务', 26, 21, 28, 80],
  ['creativity|brainstorm|ideation|创新思维|创意|创造力', 27, 21, 46],
  ['prototype|prototyping|原型', 28, 21, 34],
  ['innovation|entrepreneurship|business plan|商业计划|entrepreneur|startup|start up|venture|创业|创新', 31, 33, 21, 35],
  ['business model|social enterprise|商业模式|社会企业', 37, 31, 32],
  ['pricing|price|unit economics|定价|单位经济', 32, 39],
  ['market research|customer discovery|product market fit|市场调研|需求验证|验证需求', 33, 35, 22],
  ['inner development|inner growth|self awareness|reflection|personal growth|metacognition|内在|向内|心理成长|自我认知|自我成长|反思|元认知', 41, 42, 43, 50],
  ['mindfulness|attention|focus|正念|注意力|专注', 41, 43],
  ['critical thinking|judgment|judgement|independent thinking|价值判断|批判性|判断力|独立思考', 42, 48, 46, 11],
  ['career|employability|future of work|job readiness|职业|就业|未来工作|岗位', 47, 50, 51, 1],
  ['leadership|teamwork|collaboration|leading|领导力|团队|人机协作|协同', 51, 52, 55, 56],
  ['active listening|communication|倾听|沟通', 52, 54, 55],
  ['data literacy|data analysis|data analytics|analyze data|analyse data|data science|data visualization|data visualisation|chart|storytelling|数据分析|数据科学|数据素养|可视化|数据故事|图表', 61, 62, 63, 70],
  ['data cleaning|clean data|wrangling|data quality|数据清洗|清洗数据|脏数据|数据质量', 62, 63, 70],
  ['excel|spreadsheet|电子表格|公式', 63, 62],
  ['database|sql|数据库', 64, 70],
  ['python|coding|programming|编程|代码入门', 65, 64, 70],
  ['time series|forecast|时间序列|预测需求|需求预测', 68, 63],
  ['agent|agentic|chatbot|智能体|智能代理|聊天机器人', 71, 74, 73, 77],
  ['automation|workflow|no code|without coding|without programming|无需编程|不用编程|low code|自动化|工作流|无代码|低代码', 72, 71, 76],
  ['rag|retrieval augmented|document search|knowledge base|检索增强|知识库|文档问答', 73, 7, 6],
  ['function calling|tool use|tool calling|工具调用|调用工具', 74, 71],
  ['agent evaluation|agent testing|evaluate an ai agent|test an agent|智能体评测|评估智能体|评估ai智能体', 77, 80],
  ['multi agent|multiagent|多智能体', 78, 77],
  ['ethics|ethical|governance|responsible|responsibly|ai safety|伦理|治理|负责任|人工智能安全', 81, 82, 83, 84],
  ['bias|fairness|discrimination|偏见|偏差|公平|歧视', 82, 84, 5],
  ['privacy|data protection|隐私|数据保护', 83, 85],
  ['sustainability|climate|carbon|可持续发展|环境|碳排放', 87, 29],
  ['deepfake|misinformation|fake news|深度伪造|虚假信息', 88, 11],
  ['pedagogy|lesson plan|lesson design|faculty development|教师培训|大学课堂|instructional design|teaching with ai|备课|教学设计|教师发展|课堂设计|教案', 91, 92, 94],
  ['assessment|assessing|exam|assignment|grading|评估学习|评价|评量|考核|考评|作业|考试|评估学生', 92, 98, 94, 93],
  ['rubric|量规|评分标准|评分细则', 98, 92],
  ['academic integrity|plagiarism|cheating|ai policy|学术诚信|抄袭|作弊|使用规范', 93, 92, 11],
  ['feedback|formative|反馈|形成性', 94, 45, 98],
  ['accessibility|accessible|universal design|无障碍|包容性教学', 95, 25, 8],
  ['multilingual|translation|跨语言|多语言|多语种|翻译', 96, 9, 53],
  ['ai tutor|tutoring|智能导师|智能辅导|ai导师|ai助教', 97, 43, 57],
  ['teaching pilot|pilot evaluation|教学评估|评估ai试点|教学试点', 99, 60, 20],
  ['curriculum|degree program|课程体系|培养方案|专业建设', 100, 91, 99]
];

const defaults = {
  faculty: [91, 92, 93, 94, 1, 11, 21, 81],
  graduate: [12, 11, 13, 18, 19, 70, 42, 81],
  undergraduate: [1, 2, 11, 21, 41, 61, 71, 81],
  professional: [47, 51, 72, 31, 61, 71, 42, 81]
};

const omit = new Set(('a an and are as at be by can class course design do for from help how i in into is it learn learning me my of on or our student teach teaching the their this to use using want we what with would ai university college first year undergraduate graduate generated ' +
  '学生 大学 高校 课程 教授 学习 老师 教师 教学 设计 如何 使用 利用 帮助 希望 人工 工智 智能').split(' '));

function words(text) {
  return text.normalize('NFKC').toLowerCase().match(/[a-z0-9]+|\p{Script=Han}+/gu) || [];
}

function tokens(parts) {
  const result = new Set();
  for (const word of parts) {
    if (/^[a-z]/.test(word)) {
      const stem = word.length > 4 ? word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : word;
      if (stem.length > 1 && !omit.has(stem)) result.add(stem);
    } else if (!/^\d/.test(word)) {
      for (let i = 1; i < word.length; i++) {
        const pair = word.slice(i - 1, i + 1);
        if (!omit.has(pair)) result.add(pair);
      }
    }
  }
  return result;
}

// Course arrays are immutable during a Worker isolate's lifetime.
const indexes = new WeakMap();
function indexOf(courses) {
  if (indexes.has(courses)) return indexes.get(courses);
  const index = new Map();
  const titles = new Map();
  for (const course of courses) {
    for (const title of [course.title, course.titleZh]) {
      if (title) titles.set(words(title).join(''), course.id);
    }
    const groups = [
      [course.title, course.titleZh],
      [course.question, course.questionZh, course.outcome, course.artifact],
      [course.trackName, course.trackZh]
    ];
    const seen = new Set();
    groups.forEach((fields, group) => {
      for (const token of tokens(words(fields.join(' ')))) {
        if (seen.has(token)) continue;
        seen.add(token);
        if (!index.has(token)) index.set(token, []);
        index.get(token).push([course.id, [1.6, 0.65, 0.3][group]]);
      }
    });
  }
  const value = {index, titles};
  indexes.set(courses, value);
  return value;
}

export function shortlist(courses, {goal = '', audience, courseId, weeks = 4} = {}) {
  const parts = words(goal.slice(0, 300));
  const english = ' ' + parts.join(' ').replace(/\b(agents|prompts|startups|workflows|charts|assignments|rubrics|exams|citations|sources|services|llms|chatbots|databases|interviews|assessments)\b/g, word => word.slice(0, -1)) + ' ';
  const compact = parts.join('');
  const preferred = Object.hasOwn(defaults, audience) ? defaults[audience] : defaults.undergraduate;
  const fixed = courses.find(c => c.id === Number(courseId));
  const scores = new Map();
  const add = (id, score) => scores.set(id, (scores.get(id) || 0) + score);
  const {index, titles} = indexOf(courses);
  if (titles.has(compact)) add(titles.get(compact), 100);
  for (const token of tokens(parts)) {
    const hits = index.get(token);
    if (!hits) continue;
    const rarity = Math.log1p(courses.length / hits.length);
    for (const [id, weight] of hits) add(id, weight * rarity);
  }
  for (const [phrases, ...ids] of topics) {
    const matched = phrases.split('|').some(p => /[^a-z ]/.test(p) ? compact.includes(p) : english.includes(' ' + p + ' '));
    if (ids[0] === 65 && /without (coding|programming)|无需编程|不用编程/.test(english)) continue;
    if (matched) ids.forEach((id, i) => add(id, [12, 6, 4, 3][i]));
  }
  const base = new Map(preferred.map((id, i) => [id, (preferred.length - i) * 0.15]));
  const tracks = new Set();
  for (const c of courses) {
    if (c.track != null && (c === fixed || scores.get(c.id) >= 8)) tracks.add(c.track);
  }
  for (const c of courses) {
    const foundation = c.level === 'Foundation';
    const fit = audience === 'graduate' ? !foundation : audience === 'undergraduate' && foundation;
    add(c.id, (base.get(c.id) || 0) + (fit ? 0.12 : 0) + (tracks.has(c.track) ? 1.5 : 0));
    if (c.kit && weeks <= 4) add(c.id, 0.14);
  }
  if (fixed) scores.set(fixed.id, Infinity);
  return [...courses].sort((a, b) => scores.get(b.id) - scores.get(a.id) || a.id - b.id).slice(0, 8);
}
