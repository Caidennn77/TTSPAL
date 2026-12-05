/* TTSPal TikTok helpers. Runs on Vercel, never in the browser, so the client secret stays private. */
const crypto=require('crypto');
const AUTH='https://www.tiktok.com/v2/auth/authorize/',API='https://open.tiktokapis.com/v2';
const SCOPES='user.info.basic,user.info.profile,user.info.stats,video.list';
function env(){const k=process.env.TIKTOK_CLIENT_KEY,s=process.env.TIKTOK_CLIENT_SECRET;if(!k||!s)throw Object.assign(new Error('TikTok is not set up on the server yet. Add TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Vercel, Settings, Environment Variables, then redeploy.'),{code:'NOSETUP'});return{k,s}}
function redirectUri(req){if(process.env.TIKTOK_REDIRECT_URI)return process.env.TIKTOK_REDIRECT_URI;const h=req.headers['x-forwarded-host']||req.headers.host;return 'https://'+h+'/api/tiktok-callback'}
const key=()=>crypto.createHash('sha256').update('ttspal-link:'+(process.env.TTSPAL_LINK_KEY||'')+':'+env().s).digest();
function seal(o){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv),b=Buffer.concat([c.update(JSON.stringify(o),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),b]).toString('base64url')}
function open(t){try{const r=Buffer.from(String(t||''),'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),r.subarray(0,12));d.setAuthTag(r.subarray(12,28));return JSON.parse(Buffer.concat([d.update(r.subarray(28)),d.final()]).toString('utf8'))}catch(_){return null}}
async function token(params){const {k,s}=env();const body=new URLSearchParams(Object.assign({client_key:k,client_secret:s},params));
 const r=await fetch(API+'/oauth/token/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Cache-Control':'no-cache'},body});const j=await r.json().catch(()=>({}));
 if(!r.ok||!j.access_token)throw Object.assign(new Error('TikTok refused the login: '+(j.error_description||j.error||('HTTP '+r.status))),{code:'TOKEN'});
 const now=Math.floor(Date.now()/1000);return{at:j.access_token,exp:now+(+j.expires_in||86400)-60,rt:j.refresh_token,rexp:now+(+j.refresh_expires_in||31536000)-60,oid:j.open_id,scope:j.scope||''}}
function send(res,code,o){res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(o))}
function cookie(req,n){const m=(req.headers.cookie||'').match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
module.exports={AUTH,API,SCOPES,env,redirectUri,seal,open,token,send,cookie};
