Author reviewed candidate content for a sequential build of 100 course challenges. All new content is bilingual, aligned with the existing course (IDs, cases, mechanics, learning outcome). For each of your 20 courses create ONE independent UTF-8 JSON file in curriculum/episodes/<id>.json using plain integer id without padding. Do not edit originals. No markup. No external dependency. The player displays one sentence at a time. Write natural language, engaging, compact, accurate and specific. Adult university students. No invented outside evidence. Fictional scenarios may add facts to an original case if they are self-contained. Use this shape:

{
"id":1,
"hook":["English short concrete title or question for this mission","中文标题"],
"scene":["Set up the problem and ask for a decision in ~25 words.","对应中文场景"],
"claim":["A tempting, concrete AI claim or recommendation to test.","中文"],
"cards":[
{"name":["Short noun label, up to 4 words","简短物件名"],"text":["One observed fact, calculation or inference students must classify, 5–20 words.","对应内容"],"valid":true,"why":["Specific reason why this is warranted, ~18 words.","对应反馈"]},
{...},{...}
],
"twist":["A changed constraint and a single test question for transfer.","中文变式问题"],
"options":[{"text":["Plausible action, under 15 words","中文"],"why":["What happens and why, ~18 words.","对应后果"]},{...},{...}],
"answer":1,
"next":["An open question about this case, prompted by a limitation or new test a learner could try next, not a quiz answer.","对应中文追问"],
"zh":{"seed":"Faithful Chinese rendering of native.seed. Retain all values, names, constraints, quotes and any English data strings needed for the task.","sessions":["4 compact faithful Chinese session task translations"],"prompts":["4 faithful Chinese translations of native.prompts, addressed to model"],"outcome":"Chinese version","artifact":"Chinese version","evidence":"Chinese version of native.evidence","rubric":["3 Chinese translations of criteria"],"cases":["ONLY pilots, translate three studio.more cases faithfully so all 4 lab sessions work in Chinese. Other courses use empty array."]}
}
Three cards. Learners sort into 'Verified / 有证据' (valid=true) or 'Unsupported / 证据不足' (valid=false) based only on visible information. Include both classes in every episode. Give the necessary facts in scene or observed cards, distinguish observed from inferred. Provide precise explanatory feedback. Three mutually exclusive options after the twist, one best answer. answer is zero-based index, vary positions. All pairs [en,zh]. All zh fields single-language. Use real reasoning rather than word hints, vary the problems. Preserve compatibility with original numerical examples, independent verification and AI-centered activity. All numbers must be correct. IMPORTANT: Deliver progressively in batches of 3–5 files so root can start staging. Validate against the schema. Use tools or temporary scripts under .local bearing your unique group name as needed. No deployment, no other edits, no subdelegation. Root runs full browser testing.
