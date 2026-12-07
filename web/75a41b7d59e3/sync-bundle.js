(function(){"use strict";const TOMB_KEEP_MS=90*24*3600*1000;function emptyDoc(){return{v:1,favorites:{},folders:{},playlists:{},settings:{}};}
const COLLECTIONS=['favorites','folders','playlists','settings'];function entriesOf(doc,name){const m=doc&&doc[name];return m&&typeof m==='object'&&!Array.isArray(m)?m:{};}
function toMs(x){const n=Number(x)||0;if(!n)return 0;return n>1e12?Math.floor(n/1000)*1000:Math.round(n)*1000;}
function docFromLists({favorites=[],folders=[],playlists=[],settings={}}){const out=emptyDoc();for(const it of favorites){if(!it||!it.id)continue;out.favorites[it.id]={t:toMs(it.updated_at||it.added_at||it.created_at),s:1,v:it};}
for(const it of folders){if(!it||!it.id)continue;out.folders[it.id]={t:toMs(it.updated_at||it.created_at),s:1,v:it};}
for(const it of playlists){if(!it||!it.id)continue;out.playlists[it.id]={t:toMs(it.updated_at||it.created_at),s:1,v:it};}
for(const k of Object.keys(settings)){const s=settings[k];out.settings[k]={t:toMs(s&&s.t),s:1,v:s&&typeof s==='object'&&'v'in s?s.v:s,};}
return out;}
function listsFromDoc(doc){const out={favorites:[],folders:[],playlists:[],settings:{}};const withTs=(e)=>{const v=e.v;if(!v||typeof v!=='object'||Array.isArray(v))return v;return{...v,updated_at:Math.round((e.t||0)/1000)};};for(const id of Object.keys(entriesOf(doc,'favorites'))){const e=doc.favorites[id];if(e&&e.s!==0&&e.v)out.favorites.push(withTs(e));}
for(const id of Object.keys(entriesOf(doc,'folders'))){const e=doc.folders[id];if(e&&e.s!==0&&e.v)out.folders.push(withTs(e));}
for(const id of Object.keys(entriesOf(doc,'playlists'))){const e=doc.playlists[id];if(e&&e.s!==0&&e.v)out.playlists.push(withTs(e));}
for(const k of Object.keys(entriesOf(doc,'settings'))){const e=doc.settings[k];if(e&&e.s!==0)out.settings[k]=e.v;}
return out;}
function stable(o){if(o===null||o===undefined)return'null';if(typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return'['+o.map(stable).join(',')+']';return'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+stable(o[k])).join(',')+'}';}
function sameJSON(a,b){if(a===b)return true;if(a===null||b===null)return a===b;if(typeof a!==typeof b)return false;if(typeof a!=='object')return a===b;return stable(a)===stable(b);}
function stripTs(v){if(!v||typeof v!=='object'||Array.isArray(v))return v;const out={};for(const k of Object.keys(v)){if(k==='updated_at')continue;const val=v[k];if(val===''||val===null||val===undefined||val===false)continue;out[k]=val;}
return out;}
function diffOps(baseDoc,curDoc,now){const ops=emptyDoc();const t=Math.floor((now||Date.now())/1000)*1000;for(const name of COLLECTIONS){const base=entriesOf(baseDoc,name);const cur=entriesOf(curDoc,name);const keys=new Set([...Object.keys(base),...Object.keys(cur)]);for(const k of keys){const b=base[k];const c=cur[k];const hasB=!!b&&b.s!==0;const hasC=!!c&&c.s!==0;if(hasC&&!hasB){ops[name][k]={t:c.t||t,s:1,v:c.v};}else if(!hasC&&hasB){if(name==='settings')continue;const own=(b&&b.t)||0;ops[name][k]={t:own+1000>t?own+1000:t,s:0,v:null};}else if(hasC&&hasB&&!sameJSON(stripTs(b.v),stripTs(c.v))){ops[name][k]={t,s:1,v:c.v};}}}
return ops;}
function applyOps(doc,ops){const out=cloneDoc(doc);for(const name of COLLECTIONS){const add=entriesOf(ops,name);for(const k of Object.keys(add)){const cur=out[name][k];const op=add[k];if(!cur||!(cur.t>op.t)){if(cur&&cur.t===op.t&&cur.s===0&&op.s!==0)continue;out[name][k]={t:op.t,s:op.s,v:op.v};}}}
return out;}
function cloneDoc(doc){return JSON.parse(JSON.stringify(doc&&doc.v===1?doc:emptyDoc()));}
function mergeDocs(remoteDoc,localDoc){const out=emptyDoc();const stats={localWins:0,remoteWins:0,same:0,};let changed=false;for(const name of COLLECTIONS){const r=entriesOf(remoteDoc,name);const l=entriesOf(localDoc,name);const keys=new Set([...Object.keys(r),...Object.keys(l)]);for(const k of keys){const re=r[k];const le=l[k];let pick;if(re&&!le){pick=re;stats.remoteWins++;changed=true;}
else if(le&&!re){pick=le;stats.localWins++;changed=true;}
else if(re&&le){const lt=le.t||0,rt=re.t||0;if(lt>rt){pick=le;stats.localWins++;changed=changed||!sameJSON(le,re);}
else if(rt>lt){pick=re;stats.remoteWins++;changed=changed||!sameJSON(le,re);}
else if(re.s===0&&le.s!==0){pick=re;stats.remoteWins++;changed=true;}else if(le.s===0&&re.s!==0){pick=le;stats.localWins++;changed=true;}else{pick=le;stats.same++;if(!sameJSON(le,re)){changed=true;}}}
if(!pick)continue;if(name==='settings'&&pick.s===0)continue;out[name][k]={t:pick.t||0,s:pick.s===0?0:1,v:pick.s===0?null:pick.v};}}
prune(out);return{doc:out,changed,stats};}
function prune(doc,now){const cut=(now||Date.now())-TOMB_KEEP_MS;for(const name of COLLECTIONS){const m=doc[name];for(const k of Object.keys(m)){const e=m[k];if(!e){delete m[k];continue;}
if(e.s===0&&(e.t||0)<cut)delete m[k];}}
return doc;}
function fingerprint(doc){return JSON.stringify(doc);}
function summarize(doc){let fav=0,pl=0,set=0;for(const k of Object.keys(entriesOf(doc,'favorites')))if(doc.favorites[k].s!==0)fav++;for(const k of Object.keys(entriesOf(doc,'playlists')))if(doc.playlists[k].s!==0)pl++;for(const k of Object.keys(entriesOf(doc,'settings')))if(doc.settings[k].s!==0)set++;return{favorites:fav,playlists:pl,settings:set};}
class SyncError extends Error{constructor(msg,code){super(msg);this.code=code||'error';}}
class ConflictError extends SyncError{constructor(doc,rev){super('远端已被其他设备更新','conflict');this.doc=doc;this.rev=rev;}}
const API='https://api.github.com';function utf8ToBase64(str){const bytes=new TextEncoder().encode(str);let bin='';const chunk=0x8000;for(let i=0;i<bytes.length;i+=chunk){bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+chunk));}
return btoa(bin);}
function base64ToUtf8(b64){const bin=atob(b64.replace(/\s/g,''));const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder().decode(bytes);}
function createGithubTransport({token,repo,path,branch}){const filePath=(path||'sync/main.json').replace(/^\/+/,'');const br=branch||'main';async function call(url,opts={}){const res=await fetch(url,{...opts,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'X-GitHub-Api-Version':'2022-11-28',...(opts.headers||{}),},});return res;}
async function read(){const url=`${API}/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(br)}&t=${Date.now()}`;const res=await call(url);if(res.status===404)return null;if(res.status===401)throw new SyncError('令牌无效或已过期','auth');if(res.status===403){const j=await res.json().catch(()=>({}));throw new SyncError(j.message||'没有权限（仓库是否私有、令牌是否授权该仓库）','forbidden');}
if(!res.ok)throw new SyncError(`读取失败 HTTP ${res.status}`,'http');const j=await res.json();if(!j.content)throw new SyncError('远端文件为空','empty');let doc;try{doc=JSON.parse(base64ToUtf8(j.content));}catch(e){throw new SyncError('远端文件已损坏，不是合法 JSON','corrupt');}
return{doc,rev:j.sha};}
async function write(doc,baseSha){const text=JSON.stringify(doc);const bytes=new TextEncoder().encode(text).length;if(bytes>900*1024){throw new SyncError(`数据 ${(bytes / 1024).toFixed(0)}KB 超出单次同步上限（900KB）`,'too_large');}
const body={message:`sync ${new Date().toISOString()}`,content:utf8ToBase64(text),branch:br,};if(baseSha)body.sha=baseSha;const res=await call(`${API}/repos/${repo}/contents/${filePath}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),});if(res.status===409||res.status===422){const fresh=await read().catch(()=>null);throw new ConflictError(fresh?fresh.doc:null,fresh?fresh.rev:null);}
if(res.status===401)throw new SyncError('令牌无效或已过期','auth');if(!res.ok){const j=await res.json().catch(()=>({}));throw new SyncError(j.message||`写入失败 HTTP ${res.status}`,'http');}
const j=await res.json();return{rev:j.content&&j.content.sha};}
return{read,write,kind:'github',describe:`${repo}/${filePath}`};}
function codePath(code){const c=String(code||'').trim();if(!/^[A-Za-z0-9_-]{4,64}$/.test(c))throw new SyncError('同步码只能是 4-64 位字母、数字、下划线或短横线','bad_code');return c;}
function canonical(v){if(Array.isArray(v))return'['+v.map(canonical).join(',')+']';if(v&&typeof v==='object'){const keys=Object.keys(v).sort();return'{'+keys.map((k)=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
return JSON.stringify(v===undefined?null:v);}
function normalize(doc){const d=JSON.parse(JSON.stringify(doc&&doc.v===1?doc:emptyDoc()));prune(d);return d;}
async function syncOnce({transport,pullLocal,pushLocal,state,now,retries=3}){const t=now||Date.now();const base=normalize(state&&state.doc?state.doc:emptyDoc());const cur=docFromLists((await pullLocal())||{});const localDoc=applyOps(base,diffOps(base,cur,t));let remote=await transport.read();let remoteDoc=normalize(remote?remote.doc:emptyDoc());let remoteRev=remote?remote.rev:null;let merged=null;let wroteRemote=false;let conflictRetries=0;for(let i=0;i<retries;i++){merged=normalize(mergeDocs(remoteDoc,localDoc).doc);if(canonical(merged)===canonical(remoteDoc))break;try{const r=await transport.write(merged,remoteRev);remoteRev=r.rev||remoteRev;remoteDoc=merged;wroteRemote=true;break;}catch(e){if(!(e instanceof ConflictError)||i===retries-1)throw e;conflictRetries++;const fresh=await transport.read();remoteDoc=normalize(fresh?fresh.doc:emptyDoc());remoteRev=fresh?fresh.rev:null;}}
const mergedLists=listsFromDoc(merged);const wroteLocal=canonical(docFromLists(mergedLists))!==canonical(cur);if(wroteLocal)await pushLocal(mergedLists);return{doc:merged,rev:remoteRev,wroteRemote,wroteLocal,conflictRetries,summary:{favorites:mergedLists.favorites.length,playlists:mergedLists.playlists.length,folders:mergedLists.folders.length,settings:Object.keys(mergedLists.settings).length,},};}
window.MIUI_SYNC={emptyDoc,docFromLists,listsFromDoc,diffOps,applyOps,mergeDocs,prune,summarize,canonical,syncOnce,createGithubTransport,codePath,SyncError,ConflictError,};})();