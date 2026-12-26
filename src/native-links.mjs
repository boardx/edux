export async function curriculumAssets(req,env) {
 const path=new URL(req.url).pathname
 const response=await env.ASSETS.fetch(req)
 if(req.method!=='GET'||!['/','/skills','/skills/'].includes(path)||response.status!==200||!response.headers.get('Content-Type')?.includes('text/html')) return response
 const home=path==='/'
 const html=home?'<a class="plan-shortcut" href="/native" data-zh="AI 原生课程体系 · 75 门 →">AI Native · 75 courses (中文) →</a>　':'<a class="action" href="/native">AI 原生课程体系 · 75 门 →</a>'
 const result=new HTMLRewriter().on(home?'.hero a[href="#planner"]':'header h1',{element(e){e.before(html,{html:true})}}).transform(response)
 result.headers.delete('etag')
 return result
}
