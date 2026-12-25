import test from 'node:test'
import assert from 'node:assert/strict'
import {replay,mount} from '../public/practice62.js'
import {sheetSpecs,sheetRows} from '../public/worksheets.js'

const rules={retry:'flag',scale:'1000',unit:'s5',blank:'missing'}
const ai={retry:'delete',scale:'1000',unit:'kg',blank:'zero'}
const en=(a,b)=>a, zh=(a,b)=>b

test('seven independent source rows reconcile with a second engine before and after S5',async()=>{
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(':memory:')
 try {
  db.exec(`CREATE TABLE import(seq integer, ticket text, mass real, unit text);
   INSERT INTO import VALUES(1,'A',1.2,'kg'),(2,'B',800,'g'),(3,'B',800,'g'),
    (4,'C',0,'kg'),(5,'D',450,NULL),(6,'E',NULL,NULL),(7,'F',0.5,'kg');`)
  const q=db.prepare(`SELECT count(mass) AS count, sum(mass * CASE unit WHEN 'kg' THEN 1000 ELSE 1 END) AS grams
   FROM import WHERE seq!=3 AND (unit IS NOT NULL OR (seq=5 AND ?))`)
  const run=replay(rules)
  assert.deepEqual(run.before,{...q.get(0)})
  assert.deepEqual(run.after,{...q.get(1)})
  assert.deepEqual(run.rows.map(r=>r.grams),[1200,800,null,0,450,null,500])
  assert.deepEqual([run.check.kgGrams,run.check.gGrams],[1700,1250])
  assert.equal(run.ok,true)
 }finally{db.close()}
})

test('replays start fresh and distinguish provenance and count errors from gram errors',()=>{
 const clean=replay(rules)
 for(const [change,count,grams] of [[ai,6,452500],[{retry:'both'},6,3750],[{retry:'delete'},5,2950],
  [{unit:'hold'},4,2500],[{unit:'guess'},5,2950],[{blank:'zero'},6,2950],[{scale:'100'},5,1420]]){
  const trial=replay({...rules,...change})
  assert.deepEqual(trial.after,{count,grams})
  assert.equal(trial.ok,false)
  assert.deepEqual(trial.check,clean.check)
 }
 assert.deepEqual(replay(rules),clean)
})

for (const t of [en,zh]) test('mount, replay, revise and file the three worksheets · '+t.name,()=>{
 const handlers={}, controls=Object.keys(ai).map(rule=>({dataset:{rule}}))
 const elements={tbody:{},'[role=status]':{},'[data-write]':{}}
 const host={querySelector:s=>elements[s],querySelectorAll:()=>controls,addEventListener:(e,f)=>handlers[e]=f}
 const draft=[], cells=['prior work']
 const fire=(selector,type='click')=>{
  let stopped=false
  handlers[type]({target:{closest:s=>s===selector},stopPropagation:()=>{stopped=true}})
  assert.ok(stopped)
 }
 mount(host,{t,esc:String,append:s=>draft.push(s),put:(i,v)=>{cells[i] ||= v},offline:true})
 assert.equal(host.innerHTML.match(/scope="row"/g).length,7)
 fire('[data-ai]')
 fire('[data-write]')
 assert.equal(cells.length,1)
 assert.match(draft[0],/452500/)
 controls.forEach(c=>c.value=rules[c.dataset.rule])
 fire(null,'change')
 fire('[data-write]')
 assert.equal(draft.length,1)
 fire('[data-run]')
 assert.match(elements.tbody.innerHTML,/S5/)
 fire('[data-write]')
 fire('[data-write]')
 assert.equal(draft.length,2)
 assert.match(draft[1],/2500 g.*2950 g/)
 assert.match(draft[1],/-449550 g/)
 assert.equal(cells.length,54)
 assert.equal(cells.filter(Boolean).length,54)
 const [source,ledger,log]=sheetSpecs(62,t).map(s=>sheetRows(s,cells))
 assert.equal(source[1][1],'prior work')
 assert.deepEqual(source[2].slice(1),source[3].slice(1))
 assert.equal(ledger[3][1],'0')
 assert.equal(ledger[5][2],t('No','否'))
 assert.match(log[3][2],/S5/)
 assert.match(log[5][3],/1700 \+ 1250 = 2950/)
})
