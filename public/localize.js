// Use the same localized tasks in the classroom, the planner and the model request.
export function localize(c,lang){
 const z=c.zh
 if(lang!=='zh'||!z)return c
 const {seed,prompts,evidence,sessions,outcome,artifact,rubric,cases,teaching}=z
 const worksheet=teaching?.worksheet||sessions
 return {...c,sessions,outcome,artifact,rubric,cases,lab:c.native.briefZh,
  native:{...c.native,seed,prompts,evidence},
  opening:c.opening&&{scenario:seed,task:worksheet[0],key:teaching?.lessons[0].example??c.opening.key},
  studio:c.studio&&{...c.studio,guide:teaching?.guide||c.studio.guide,worksheet,more:c.studio.more.map((s,i)=>({...s,...teaching?.lessons[i+1],case:cases[i]}))},
  kit:typeof c.kit==='object'&&c.kit?{...c.kit,...teaching?.lessons[0],case:seed}:c.kit}
}
