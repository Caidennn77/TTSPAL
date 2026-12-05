/* /api/tiktok?a=login  -> sends you to TikTok to log in
   /api/tiktok?a=sync   -> POST {link}: returns your profile and recent videos with their numbers */
const T=require('./_tt');
const UF={'user.info.basic':['open_id','display_name','avatar_url'],'user.info.profile':['username','bio_description','profile_deep_link','is_verified'],'user.info.stats':['follower_count','following_count','likes_count','video_count']};
const VF='id,title,video_description,create_time,cover_image_url,share_url,duration,view_count,like_count,comment_count,share_count';
async function api(path,at,init){const r=await fetch(T.API+path,Object.assign({headers:{Authorization:'Bearer '+at,'Content-Type':'application/json'}},init||{}));const j=await r.json().catch(()=>({}));
 if(j.error&&j.error.code&&j.error.code!=='ok')throw Object.assign(new Error(j.error.message||j.error.code),{code:j.error.code});if(!r.ok)throw new Error('TikTok answered HTTP '+r.status);return j.data||{}}
module.exports=async(req,res)=>{const a=(req.query&&req.query.a)||'';
 try{
  if(a==='login'){const {k}=T.env(),st=require('crypto').randomBytes(16).toString('hex');
   res.setHeader('Set-Cookie','tt_state='+st+'; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax');
   const u=T.AUTH+'?'+new URLSearchParams({client_key:k,scope:T.SCOPES,response_type:'code',redirect_uri:T.redirectUri(req),state:st});
   res.statusCode=302;res.setHeader('Location',u);res.setHeader('Cache-Control','no-store');return res.end()}
  if(a==='sync'){if(req.method!=='POST')return T.send(res,405,{error:'Use POST'});
   let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch(_){b={}}}b=b||{};
   let s=T.open(b.link);if(!s)return T.send(res,401,{error:'This TikTok connection is not valid any more. Connect again.',code:'RELINK'});
   const now=Math.floor(Date.now()/1000);let fresh=false;
   if(s.exp<=now){if(!s.rt||s.rexp<=now)return T.send(res,401,{error:'Your TikTok login expired. Connect again.',code:'RELINK'});s=await T.token({grant_type:'refresh_token',refresh_token:s.rt});fresh=true}
   const sc=String(s.scope||'').split(',').map(x=>x.trim()),fields=[].concat(...Object.keys(UF).filter(k=>sc.includes(k)).map(k=>UF[k]));
   const user=fields.length?(await api('/user/info/?fields='+fields.join(','),s.at)).user||{}:{};
   const videos=[];let cursor=null,more=sc.includes('video.list'),pages=0,max=Math.min(10,Math.max(1,+(b.pages||5)));
   while(more&&pages<max){const d=await api('/video/list/?fields='+VF,s.at,{method:'POST',body:JSON.stringify(cursor?{max_count:20,cursor}:{max_count:20})});
    (d.videos||[]).forEach(v=>videos.push(v));more=!!d.has_more&&(d.videos||[]).length>0;cursor=d.cursor;pages++}
   return T.send(res,200,{user,videos,scope:sc,more,link:fresh?T.seal(s):undefined,at:Date.now()})}
  return T.send(res,400,{error:'Unknown action'})}
 catch(e){const code=e.code||'ERR';const relink=/access_token|scope_not_authorized|invalid/i.test(String(code));return T.send(res,code==='NOSETUP'?501:relink?401:502,{error:e.message,code:relink?'RELINK':code})}};
