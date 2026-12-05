/* TikTok sends you back here after you log in. Swaps the one-time code for a login, seals it, and hands it to the app. */
const T=require('./_tt');
const page=(title,body)=>'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><body style="font:16px -apple-system,system-ui,sans-serif;padding:24px;max-width:520px;margin:auto">'+body+'</body>';
module.exports=async(req,res)=>{const q=req.query||{};res.setHeader('Cache-Control','no-store');
 try{if(q.error){res.statusCode=400;res.setHeader('Content-Type','text/html');return res.end(page('Not connected','<h2>TikTok was not connected</h2><p>'+String(q.error_description||q.error).replace(/[<>&]/g,'')+'</p><p><a href="/">Back to TTSPal</a></p>'))}
  const st=T.cookie(req,'tt_state');if(!q.code||!q.state||!st||st!==q.state){res.statusCode=400;res.setHeader('Content-Type','text/html');return res.end(page('Try again','<h2>That login link expired</h2><p>Go back to TTSPal and tap Connect TikTok again.</p><p><a href="/">Back to TTSPal</a></p>'))}
  const s=await T.token({grant_type:'authorization_code',code:String(q.code),redirect_uri:T.redirectUri(req)});
  res.setHeader('Set-Cookie','tt_state=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
  res.statusCode=302;res.setHeader('Location','/?ttlink='+encodeURIComponent(T.seal(s)));return res.end()}
 catch(e){res.statusCode=e.code==='NOSETUP'?501:502;res.setHeader('Content-Type','text/html');res.end(page('Not connected','<h2>TikTok could not be connected</h2><p>'+String(e.message).replace(/[<>&]/g,'')+'</p><p><a href="/">Back to TTSPal</a></p>'))}};
