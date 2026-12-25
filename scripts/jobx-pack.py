"""Pack the validated JobX lesson set, omitting site internals and personal data."""
import json
import os
import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
docs = root / 'docs'
report = json.loads((docs / 'jobx100/journal.json').read_text())
target = docs / 'JobX-30x100.zip'
assert len(report['courses']) == 30 and len(report['journal']) == 3000
files = {}
def add(name, text):
    assert name not in files, name
    files[name] = text.encode('utf-8')

add('从这里开始.txt', """AI 原生时代的 30 项技能
先解压，在浏览器打开 docs/JobX-Top30.html。打开页面后可断网浏览，来源原文需联网。
从第一门设计思维开始，或按目标岗位筛选。自学时先做生活练习和岗位实战，再看十维评审与答案。
在“逐课 100 轮”里选定课号与轮次，可以下载任意版本的练习单或评审单。答辩内容只在页面中暂存，刷新前请导出。
学员练习单目录提供 30 份终版独立练习，docs/jobx100 目录中对应课号的文档提供教师参考、评分理由和变更记录。
docs/jobx-top30.md 是十分制总表，docs/jobx-research.md 说明选课理由和研究边界。
docs/JobX-选课指南.html 包含全部 100 门原课。课程设计分不等于学员成绩。
""")
for pattern in ['docs/JobX-*.html', 'docs/jobx-*.md', 'docs/courses-zh.md',
                'docs/jobx100/EX???.md', 'docs/jobx100/journal.json', 'docs/jobx100/sources.md',
                'docs/selection/*.md', 'curriculum/jobx100/???.txt', 'curriculum/jobx100/skills.psv',
                'curriculum/selection/faculty.json', 'curriculum/engineering.json',
                'curriculum/inner.json', 'curriculum/faculty.json',
                'curriculum/studios/engineering.json', 'curriculum/studios/faculty.json']:
    for file in sorted(root.glob(pattern)):
        add(file.relative_to(root).as_posix(), file.read_text())

for c in report['courses']:
    number = f"{c['num']:02}"
    code = f"EX{c['id']:03}"
    text = [f"# {number} · {c['skill']}",code+'　'+c['role'],c['value'],
            '## 生活练习', c['situation'], c['doIt'], '**先记录自己的判断**　', '我根据什么作决定？还有什么不确定？',
            '**尝试向 AI 提问**　'+c['prompt'], '我采纳、拒绝或修改了哪条建议？请附模型原答和判断依据。',
            '## 岗位作品 · '+c['titleZh'],c['profile'],c['work'],
            '只用虚构材料，保留人工判断、模型输入、原始回应和修订稿。先通读十步。以下补充练习中的变式分别处理。']
    for axis, step in zip(report['axes'],c['steps']):
        a = step['edits']
        text += ['### '+axis['label'],step['start'],f"**补充练习**　{a[0]}。{a[1]}。{a[2]}。",
                 '**挑战**　'+a[4]+'。怎样处理？如何独立复测？',
                 '**留存证据**　'+a[8]+'。','[原任务依据]('+step['original']['url']+') · [修订依据]('+step['source']['url']+')']
    text += ['## 独立答辩',c['exam'][0], '我的判断、依据与可能改变结论的条件',
             '## 七天后独立重做', c['later'],c['limit'],'[JobX 作品要求]('+c['project']+')']
    data = '\n\n'.join(text)+'\n'
    assert c['exam'][1] not in data
    assert c['exam'][2] not in data
    add('学员练习单/'+number+'-'+code+'.md',data)
# Check relative links as read after extraction, including nested source references.
for name, data in files.items():
    if name.endswith('.md'):
        for href in re.findall(r'\]\((?!https?://)([^)]+)\)',data.decode()):
            path = os.path.normpath(os.path.join(os.path.dirname(name),href.split('#')[0]))
            assert path in files or any(n.startswith(path+'/') for n in files), (name, path)
with zipfile.ZipFile(target.with_suffix('.zip.tmp'),'w') as z:
    for name,data in files.items():
        z.writestr(name,data,compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(target.with_suffix('.zip.tmp')) as z:
    assert z.testzip() is None
    assert len([x for x in z.namelist() if x.startswith('学员练习单/')])==30
    assert len([x for x in z.namelist() if x.startswith('docs/jobx100/EX')])==30
target.with_suffix('.zip.tmp').replace(target)
print('Archive verified', len(files), 'files,',target.stat().st_size,'bytes')
