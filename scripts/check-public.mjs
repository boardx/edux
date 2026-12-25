import {readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {digest} from './episodes.mjs'

const log=JSON.parse(readFileSync('docs/iterations.json','utf8'))
assert.equal(log.length,100)
const todo=log.slice(),passed=[],failed=[]
async function getCourse(){
 while(todo.length){
  const {id,hash}=todo.shift()
  let reason
  for(let attempt=1;attempt<=3;attempt++){
   try{
    const res=await fetch('https://edux.us/materials/'+id+'.json',{signal:AbortSignal.timeout(17000)})
    assert.equal(res.status,200)
    const c=await res.json()
    assert.equal(c.id,id)
    assert.equal(digest(c),hash)
    passed.push(id)
    break
   }catch(e){
    reason=e.message
    if(attempt===3)failed.push({id,reason})
    else await wait(attempt*1500)
   }
  }
 }
}
await Promise.all(Array.from({length:4},getCourse))
console.log(passed.length,'public course files match the browser-accepted revisions.')
assert.deepEqual(failed,[])
