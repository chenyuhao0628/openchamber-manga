"use strict";(()=>{var N="openchamber.sdk";var tt="data-oc-scrolling",Ut=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${tt}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${tt}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${tt}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${tt}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function Lt(e){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var Fn=`(${Lt.toString()})(document);`;var v=class extends Error{code;constructor(t,r){super(r),this.name="HostRequestError",this.code=t}},oe=(e,t=1024)=>{if(!e.trim()||e.length>t)throw new v("HOST_REJECTED",`Identity must contain 1 to ${t} characters.`)};var Jr=8e3,Yr=192e3,Qr=12e4;var Vn=e=>{let t=[],r=0,o=0;return{push:n=>{for(t.push(n),o+=n.length;o-r>e&&t.length>1;){let s=t.shift();o-=s?.length??0,r=0}},pull:n=>{let s=0;for(;s<n.length&&t.length>0;){let a=t[0],d=Math.min(n.length-s,a.length-r);n.set(a.subarray(r,r+d),s),s+=d,r+=d,r>=a.length&&(t.shift(),o-=a.length,r=0)}n.fill(0,s)},clear:()=>{t.length=0,r=0,o=0},get size(){return o-r}}},Zr=({isEnabled:e,envelope:t,nextId:r,send:o,postClose:n})=>{let s=null;return{open:async()=>{if(s)throw new v("HOST_REJECTED","The microphone is already open in this frame.");if(!e())throw new v("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let p=globalThis.AudioContext;if(!(p instanceof Function))throw new v("UNSUPPORTED","This frame has no Web Audio.");let g=new p;if(g.sampleRate<Jr||g.sampleRate>Yr)throw g.close().catch(()=>{}),new v("UNSUPPORTED",`Audio at ${g.sampleRate} Hz is not supported.`);let m=g.state==="suspended"?g.resume().catch(()=>{}):void 0,E=Vn(Math.round(g.sampleRate/4)),T=g.createScriptProcessor(1024,1,1);T.onaudioprocess=P=>E.pull(P.outputBuffer.getChannelData(0));let x=g.createMediaStreamDestination();T.connect(x);let U=new Set,A={queue:E,endedListeners:U,release:()=>{T.onaudioprocess=null,T.disconnect(),E.clear();for(let P of x.stream.getTracks())P.stop();g.close().catch(()=>{})}};s=A;try{let P=await o({...t,type:"microphone-open",id:r(),payload:{sampleRate:g.sampleRate}},Qr);if(!P||!("opened"in P)||P.opened!==!0)throw new v("HOST_REJECTED","Host did not open the microphone.");if(await m,s!==A)throw new v("DISCONNECTED","The microphone closed while it was opening.")}catch(P){throw s===A&&(s=null),A.release(),n(),P}return{stream:x.stream,close:()=>{s===A&&(s=null,A.release(),n())},onEnded:P=>(U.add(P),()=>{U.delete(P)})}},handleMessage:p=>{if(p.type==="microphone-audio"){s?.queue.push(p.payload.samples);return}let g=s;if(g){s=null,g.release();for(let m of g.endedListeners)try{m(p.payload.reason)}catch(E){console.error(E)}}},release:()=>{s&&(n(),s.release(),s=null)}}};var oo=/^[a-z][a-z0-9-]{0,39}$/;var eo=e=>Object(e)===e&&!Array.isArray(e),Gt=(e,t)=>Object.keys(e).every(r=>t.includes(r)),to=e=>String(e)===e&&e.length>=1&&e.length<=60,ro=e=>String(e)===e&&e.length>=1&&e.length<=80,no=e=>{if(!Array.isArray(e)||e.length>4)return!1;let t=new Set;for(let r of e){if(!eo(r)||!oo.test(r.id)||!to(r.label)||r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1||t.has(r.id))return!1;if(t.add(r.id),r.kind==="button"){if(!Gt(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!Gt(r,["kind","id","label","value","options","disabled"])||!ro(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let o=new Set;for(let n of r.options){if(!eo(n)||!Gt(n,["value","label"])||!ro(n.value)||!to(n.label)||o.has(n.value))return!1;o.add(n.value)}if(!o.has(r.value))return!1}return!0};var ts=1024*1024;var so=["{id}","{segment}","{segments+}"];var Ki=new Set(so);var io=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Yi=new Set(io);var Bt=e=>"bytes"in e?e.bytes.byteLength:e.content.length,ao=(e,t)=>{if(e.path!==t.path||e.readOnly!==t.readOnly)return!1;if(e.encoding==="text"||t.encoding==="text")return e.encoding==="text"&&t.encoding==="text"&&e.content===t.content;if(e.bytes.byteLength!==t.bytes.byteLength)return!1;for(let r=0;r<e.bytes.byteLength;r+=1)if(e.bytes[r]!==t.bytes[r])return!1;return!0};var lo=128,po=256,uo=864e5,co=(e,t)=>String(e)===e&&e.length>0&&e.length<=t,Ht=e=>e!=null&&Object(e)===e&&co(e.providerID,lo)&&co(e.modelID,po),os=e=>!!(e&&"model"in e&&(e.model===null||Ht(e.model))),ho=(e,t,r,o)=>({pickModel:async(n={})=>{if(!o())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let s=n.current;if(s!==void 0&&!Ht(s))return r("HOST_REJECTED","current needs a providerID and a modelID.");let a=await e({channel:N,v:1,type:"pick-model",id:t(),payload:s?{current:{providerID:s.providerID,modelID:s.modelID}}:{}},uo);return os(a)?a.model:r("HOST_REJECTED","Host did not return a model choice.")}});var Xt=120,$t=500,Ft=128,fo=e=>!!(e&&"delivered"in e&&(e.delivered===!0||e.delivered===!1&&"reason"in e&&e.reason==="extension-disabled")),go=(e,t,r,o)=>({notify:async n=>{if(!o())return r("UNSUPPORTED","This host does not support extension notifications.");let s=n.title.trim();if(!s||s.length>Xt)return r("HOST_REJECTED",`Notification title must contain 1 to ${Xt} characters.`);let a={title:s};if(n.body!==void 0){let i=n.body.trim();if(!i||i.length>$t)return r("HOST_REJECTED",`Notification body must contain 1 to ${$t} characters.`);a.body=i}if(n.tag!==void 0){let i=n.tag.trim();if(!i||i.length>Ft)return r("HOST_REJECTED",`Notification tag must contain 1 to ${Ft} characters.`);a.tag=i}n.showWhenFocused!==void 0&&(a.showWhenFocused=n.showWhenFocused);let d=await e({channel:N,v:1,type:"notify",id:t(),payload:a});return fo(d)?d:r("HOST_REJECTED","Host did not return a notification result.")}});var mo=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var ns=new Set(["prototype","constructor"]),rt=e=>e!=null&&Object(e)!==e&&String(e)===e,Vt=e=>e===!0||e===!1,ss=e=>rt(e)||Number.isFinite(e)||Vt(e);var Ne=e=>rt(e)&&mo.test(e)&&!ns.has(e);var Eo=e=>{if(e==null||Array.isArray(e)||Object(e)!==e)return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},De=e=>{if(!Eo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);return t.length>32||!t.every(([r,o])=>"value"in o&&Ne(r)&&ss(o.value))?!1:new TextEncoder().encode(JSON.stringify(e)).byteLength<=65536},Kt=e=>{if(!Eo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);for(let[r,o]of t){if(!("value"in o))return!1;if(r==="options"){if(o.value!==void 0&&!De(o.value))return!1}else if(r==="unset"){if(o.value!==void 0&&(!Array.isArray(o.value)||o.value.length>32||!o.value.every(n=>rt(n)&&Ne(n))))return!1}else if(r==="replace"){if(o.value!==void 0&&!Vt(o.value))return!1}else return!1}return!0},is=e=>Array.isArray(e)&&e.length<=32&&e.every(t=>rt(t)&&Ne(t)),ot=e=>!!(e&&"kind"in e&&e.kind==="opencode-plugin-options"&&De(e.options)&&is(e.secretsSet)&&(e.applied===void 0||Vt(e.applied)));var _o={channel:N,v:1},So=e=>e.applied===void 0?{options:e.options,secretsSet:e.secretsSet}:{options:e.options,secretsSet:e.secretsSet,applied:e.applied},as=e=>{if(Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},cs=e=>Object(e)!==e&&String(e)===e,To=({send:e,nextId:t,refuse:r,hostSupportsOptions:o,emit:n})=>{let s=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let i=await e({..._o,type:"opencode-plugin-options-get",id:t()});return ot(i)?So(i):r("HOST_REJECTED","Host did not return OpenCode plugin options.")},setOpenCodePluginOptions:async(i,p)=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!De(i))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let g={options:i};if(p!==void 0){if(p===null||Object(p)!==p||!as(p))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let E=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,T])=>T.enumerable);for(let[T,x]of E)if(!("value"in x)||T!=="unset"&&T!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");p.unset!==void 0&&(g.unset=p.unset),p.replace!==void 0&&(g.replace=p.replace)}if(!Kt(g))return r("HOST_REJECTED","Plugin options update is invalid.");let m=await e({..._o,type:"opencode-plugin-options-set",id:t(),payload:g});return ot(m)?So(m):r("HOST_REJECTED","Host did not return updated OpenCode plugin options.")},onOpenCodePluginOptions:i=>(s.add(i),a&&i(a),()=>{s.delete(i)})},push:({payload:i})=>{if(!De(i.options)||!Array.isArray(i.secretsSet)||!i.secretsSet.every(g=>cs(g)&&Ne(g)))return;let p=i.applied===void 0?{options:i.options,secretsSet:i.secretsSet}:{options:i.options,secretsSet:i.secretsSet,applied:i.applied};a=p,n(s,p)},dispose:()=>{s.clear(),a=null}}};var bo=(e,t)=>{let r=n=>{e.add(n);let s=t();return s&&n(s),()=>{e.delete(n)}};return{onReady:r,onLocale:n=>{let s=null;return r(a=>{a.locale!==s&&(s=a.locale,n(a.locale))})}}};var vo=/^[A-Za-z0-9_-]{1,80}$/;var xo=["left","right","top","bottom"];var yo=(e,t=0,r={remaining:16e3})=>{if(--r.remaining<0||t>=32)return!1;if(e===null)return!0;let o=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let n of o)if(!yo(n,t+1,r))return!1;return!0},Wt=e=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every(t=>/^(0|[1-9]\d*)$/.test(t)&&Number(t)<e.length)&&e.every(Wt);if(Object(e)===e){let t=Object.getPrototypeOf(e);return(t===null||t===Object.prototype)&&Object.values(e).every(Wt)}return String(e)===e||Number.isFinite(e)},zt=e=>{try{return String(e.id)!==e.id||!vo.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!xo.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!yo(e.data)||!Wt(e.data)?!1:JSON.stringify(e.data).length<=16e3}catch{return!1}};var Ao=/^[0-9a-f]{7,64}$/i,Oo=e=>Ao.test(e),jt=255,Ro=(e,t,r)=>({openSurface:(o,n)=>e({channel:N,v:1,type:"open-surface",id:t(),payload:n===void 0?{surfaceId:o}:{surfaceId:o,options:n}}),openCommit:o=>Oo(o)?e({channel:N,v:1,type:"open-commit",id:t(),payload:{sha:o}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:o})=>{let n=o.trim();return!n||n.length>jt?r(`Base must contain 1 to ${jt} characters.`):e({channel:N,v:1,type:"open-walkthrough",id:t(),payload:{base:n}})}});var ds=e=>e<=31||e>=127&&e<=159||e===1564||e===8206||e===8207||e>=8234&&e<=8238||e>=8294&&e<=8297,Co=e=>{if(e===void 0||String(e)!==e)return;let t="";for(let o=0;o<e.length;o+=1){let n=e.charCodeAt(o);t+=ds(n)?" ":e[o]}let r=t.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},ko=e=>{if(!e.dirty)return{dirty:!1};let t=Co(e.reason);return t?{dirty:!0,reason:t}:{dirty:!0}},Po=e=>{let t=null,r=null,o=n=>{!e.canPost()||!e.isSupported()||r&&r.dirty===n.dirty&&r.reason===n.reason||(r={dirty:n.dirty,reason:n.reason},e.post({...e.envelope,type:"page-dirty",payload:n}))};return{report:n=>{if(!e.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let s=ko(n);if(!e.hasReady()){t=s;return}o(s)},onReady:n=>{if(!n){t=null,r=null;return}if(t!==null){let s=t;t=null,o(s)}},dispose:()=>{t=null,r=null}}};var Jt=2e3;var wo=["file","directory","other","missing"],Yt=e=>!!(e&&"sessionId"in e),Qt=e=>!!(e&&"sent"in e&&!("sessionId"in e));var nt=500,st=32e3,Mo=16e3,Uo=128,Lo=200,it=2e3,No=16e3,Do=80,Go=200,Bo=16e3;var Ho=2e3;var Zt=2e4,at=1024,ct=2e6;var dt=64e3,lt=8e3,er=4e3;var tr=96e4,ls=60*6e4;var Xo=999,$o=1e4,ze=500,pt=1024,rr=512,ut=2048,je=32,or=12e4,Fo=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Vo=["stopped","starting","ready","failed"],ps=new Set(Fo),Ko=e=>ps.has(e),Wo=e=>e&&Ko(e)?e:"HOST_REJECTED",Ge=e=>e===void 0?!1:e===null||e===!0||e===!1||String(e)===e?!0:Number(e)===e?Number.isFinite(e):Array.isArray(e)?e.every(Ge):Object(e)===e?Object.values(e).every(Ge):!1,zo=e=>Ge(e)&&JSON.stringify(e).length<=Bo,Io=e=>e?.trim().slice(0,Go)??"",Ce=e=>{let t=e.id.trim().slice(0,Uo),r=e.title.trim().slice(0,Lo),o=e.url.trim().slice(0,it),n=e.text?.trim().slice(0,No),s=e.author?.trim().slice(0,Do),a=e.kind==="pull"?"pull":"issue",d={providerId:e.providerId.trim(),id:t,title:r||t,url:o,kind:a};if(n&&(d.text=n),s&&(d.author=s),a==="pull"){let i=Io(e.branches?.head),p=Io(e.branches?.base);i&&p&&(d.branches={head:i,base:p})}return zo(e.data)&&(d.data=e.data),d},nr=e=>{let t=Ce(e);return e.projectId&&(t.projectId=e.projectId),e.navigation&&(t.navigation=e.navigation),e.worktree&&(t.worktree=e.worktree),t},sr=e=>{let t={text:e.text.trim().slice(0,Mo)};return e.send&&(t.send=!0),t},ir=e=>e===null||!Number.isFinite(e)?null:Math.min(Xo,Math.max(0,Math.round(e))),ar=e=>Number.isFinite(e)?Math.min($o,Math.max(0,Math.ceil(e))):0;var Be=e=>e.length>0&&e.length<=at&&!e.includes("\0")&&!e.includes("\\");var qe=e=>!e.startsWith("/")||e.includes("\0")||e.includes("\\")||e.includes("://")||e.length>Ho?!1:!e.split("/").some(r=>r==="."||r===".."),us=new Set(Vo),cr=e=>!!(e&&"status"in e&&us.has(String(e.status))&&!("body"in e)),dr=e=>!!(e&&"content"in e&&String(e.content)===e.content),lr=e=>!!(e&&"written"in e&&e.written===!0),pr=e=>!!(e&&"entries"in e&&Array.isArray(e.entries)),hs=new Set(wo),ur=e=>!!(e&&"kind"in e&&"size"in e&&hs.has(String(e.kind))&&Number.isFinite(e.size)),hr=e=>!!(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),fs=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),gs=e=>Object(e)===e?e:null,qt=e=>String(e)===e&&e.length>0,ms=e=>{if(!qt(e.id))return null;if(e.ok===!0){let t={channel:N,v:1,type:"result",id:e.id,ok:!0};return Object(e.payload)===e.payload&&(t.payload=e.payload),t}return e.ok===!1&&qt(e.error)?{channel:N,v:1,type:"result",id:e.id,ok:!1,error:e.error,code:Wo(qt(e.code)?e.code:void 0)}:null},fr=e=>{let t=gs(e);return!t||t.channel!==N||t.v!==1?null:t.type==="result"?ms(t):!fs.has(String(t.type))||Object(t.payload)!==t.payload?null:t};var jo=(e,t,r,o)=>{let n={channel:N,v:1},s=d=>d!==void 0&&(!d.trim()||d.length>1024),a=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:d=>s(d.sessionId)?r("HOST_REJECTED","Identity must contain 1 to 1024 characters."):d.sessionId!==void 0&&!o()?a():e({...n,type:"session-link",id:t(),payload:{...Ce(d),sessionId:d.sessionId}}),sessionUnlink:({url:d,sessionId:i})=>{if(s(i))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!o())return a();let p=d.trim().slice(0,it);return p?e({...n,type:"session-unlink",id:t(),payload:{url:p,sessionId:i}}):r("BAD_PATH","A link URL is required.")}}};var gr=67108864,qo=3e5,ht=e=>!!(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),Jo=e=>!!(e&&"status"in e&&"bytes"in e&&Number.isInteger(e.status)&&e.bytes instanceof Uint8Array),Yo=(e,t,r,o,n)=>{async function s(a){if(!qe(a.path))return o();let d=a.responseType==="bytes",i=a.bytes!==void 0||d;if(i&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>gr)return r("FILE_TOO_LARGE",`Bytes are over ${gr}.`)}let p={channel:N,v:1,type:"service-request",id:t(),payload:a},g=await(i?e(p,qo):e(p));if(d){if(Jo(g))return g}else if(ht(g))return g;return r("HOST_REJECTED","Host service request result was empty.")}return s};var Qo=e=>{if(!e||Object(e)!==e)return!1;let t=e;if(t.kind==="image"){let r=String(t.mime),o=String(t.dataUrl),n=t.background===null?null:String(t.background);return r===t.mime&&r.length>0&&o===t.dataUrl&&o.startsWith("data:")&&(n===null||n===t.background)}if(t.kind==="symbol"){let r=String(t.symbol),o=t.color===null?null:String(t.color);return r===t.symbol&&r.length>0&&(o===null||o===t.color)}return!1};var Zo=(e,t,r,o)=>{let n={channel:N,v:1},s=async a=>{a.kind!=="projects"&&r(a.projectId);let d=await e({...n,type:"workspace-read",id:t(),payload:a});return!d||!("kind"in d)||!("state"in d)||d.kind!==a.kind?o("Host did not return workspace data."):d};return{listProjects:async()=>{let a=await s({kind:"projects"});return a.kind!=="projects"?o("Expected projects."):a},getProjectIcon:async a=>{r(a);let d=await e({...n,type:"project-icon",id:t(),payload:{projectId:a}});return Qo(d)?d:o("Host did not return a project icon.")},listWorktrees:async a=>{let d=await s({kind:"worktrees",projectId:a});return d.kind!=="worktrees"?o("Expected worktrees."):d},listSessions:async a=>{let d=await s({kind:"sessions",projectId:a});return d.kind!=="sessions"?o("Expected sessions."):d}}};var He={channel:N,v:1},mr=e=>Number.isSafeInteger(e)&&e>=0,en=e=>Array.isArray(e.plans)&&Array.isArray(e.todos)&&mr(e.plansTotal)&&mr(e.todosTotal)&&(e.complete===!0||e.complete===!1)&&["ready","loading","error"].includes(e.state),tn=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map;return{calls:{listKnowledge:async(d,i)=>{oe(d,1024);let{plansOffset:p,todosOffset:g}=i??{};if([p,g].some(E=>E!==void 0&&!mr(E)))throw new v("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let m=await e({...He,type:"knowledge-list",id:r(),payload:{projectId:d,plansOffset:p,todosOffset:g}});if(!m||!("kind"in m)||m.kind!=="knowledge"||m.projectId!==d||!en(m))throw new v("HOST_REJECTED","Host did not return project knowledge.");return m},onKnowledge:async(d,i)=>{oe(d,1024);let p=r(),g=()=>{!s.delete(p)||o()||t({...He,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:p}})};s.set(p,m=>{m?.kind==="knowledge"&&m.projectId===d&&en(m)&&i(m)});try{await e({...He,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:p,projectId:d}})}catch(m){throw g(),m}return g},readKnowledgePlan:async(d,i)=>{oe(d,1024),oe(i,1024);let p=await e({...He,type:"knowledge-read-plan",id:r(),payload:{projectId:d,planId:i}});if(!p||!("id"in p)||p.id!==i||!("title"in p)||String(p.title)!==p.title||!("body"in p)||String(p.body)!==p.body)throw new v("HOST_REJECTED","Host did not return a project plan.");return{id:p.id,title:p.title,body:p.body}},openKnowledgePlan:async(d,i)=>{oe(d,1024),oe(i,1024),await e({...He,type:"knowledge-open-plan",id:r(),payload:{projectId:d,planId:i}})}},push:({payload:d})=>{let i=s.get(d.subscriptionId);i&&n([i],d.snapshot)},dispose:()=>{for(let d of s.keys())t({...He,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:d}});s.clear()}}};var gt={channel:N,v:1},rn=(e,t)=>!!(e&&"kind"in e&&e.kind==="workflow-runs"&&e.sessionId===t&&Array.isArray(e.runs)&&Number.isSafeInteger(e.runsTotal)&&e.runsTotal>=0&&(e.complete===!0||e.complete===!1)&&["loading","ready","error","unavailable"].includes(e.state)),on=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map,a=i=>t({...gt,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:i}});return{calls:{listWorkflowRuns:async(i,p)=>{oe(i,1024);let{runsOffset:g}=p??{};if(g!==void 0&&(!Number.isSafeInteger(g)||g<0))throw new v("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let m=await e({...gt,type:"workflow-runs-list",id:r(),payload:{sessionId:i,runsOffset:g}});if(!rn(m,i))throw new v("HOST_REJECTED","Host did not return workflow runs for that session.");return m},onWorkflowRuns:async(i,p)=>{oe(i,1024);let g=r(),m=()=>{s.delete(g)&&!o()&&a(g)};s.set(g,{sessionId:i,listener:p});try{await e({...gt,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:g,sessionId:i}})}catch(E){throw m(),E}return m},openWorkflowRun:async(i,p)=>{oe(i,1024),oe(p,1024),await e({...gt,type:"workflow-run-open",id:r(),payload:{sessionId:i,runId:p}})}},push:({payload:i})=>{let p=s.get(i.subscriptionId);!p||!rn(i.snapshot,p.sessionId)||(i.terminal===!0&&s.delete(i.subscriptionId),n([p.listener],i.snapshot))},dispose:()=>{for(let i of s.keys())a(i);s.clear()}}};var nn=e=>{let t=tn(e),r=on(e);return{calls:{...t.calls,...r.calls},push:o=>{o.type==="knowledge"?t.push(o):r.push(o)},dispose:()=>{t.dispose(),r.dispose()}}};var Ts=e=>e==="any"||e==="me"||e==="created",bs=e=>e==="all"||e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",_r=(e,t,r)=>{let o=e.trim();if(!o||o.length>t)throw new v("HOST_REJECTED",`${r} must contain 1 to ${t} characters.`);return o},Er=(e,t,r)=>e===void 0?void 0:_r(e,t,r),vs=e=>{let t={},r=Er(e.query,rr,"Query");r!==void 0&&(t.query=r);let o=Er(e.cursor,ut,"Cursor");o!==void 0&&(t.cursor=o);let n=Er(e.state,je,"State filter");if(n!==void 0&&(t.state=n),e.people!==void 0){if(!Ts(e.people))throw new v("HOST_REJECTED",`Unknown people filter: ${String(e.people)}`);t.people=e.people}if(e.priority!==void 0){if(!bs(e.priority))throw new v("HOST_REJECTED",`Unknown priority filter: ${String(e.priority)}`);t.priority=e.priority}return e.containerId===null?t.containerId=null:e.containerId!==void 0&&(t.containerId=_r(e.containerId,pt,"Container id")),t},xs=e=>e==="triage"||e==="backlog"||e==="todo"||e==="in-progress"||e==="done"||e==="canceled",ys=e=>e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",As=e=>e==="project"||e==="board"||e==="sprint",fe=(e,t)=>String(e)===e&&e.length>=1&&e.length<=t,Je=(e,t)=>String(e)===e&&e.length<=t,xe=(e,t)=>e==null||Je(e,t),Os=e=>fe(e,2048)&&/^https?:\/\//i.test(e)&&URL.canParse(e),sn=e=>Object(e)===e&&!Array.isArray(e)&&xe(e.name,256)&&xe(e.avatarUrl,2048),Rs=e=>Object(e)===e&&!Array.isArray(e)&&(e.id===null||fe(e.id,1024))&&Je(e.name,256)&&(e.category===null||xs(e.category)),Cs=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.id,1024)&&fe(e.name,256)&&xe(e.color,32),ks=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.id,1024)&&fe(e.label,128)&&Je(e.value,1024),Ps=e=>Object(e)===e&&!Array.isArray(e)&&Number.isInteger(e.total)&&e.total>=0&&Number.isInteger(e.done)&&e.done>=0&&(e.more===!0||e.more===!1),Is=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.id,1024)&&xe(e.key,64)&&fe(e.name,256),ws=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.id,1024)&&xe(e.key,64)&&fe(e.name,256)&&(e.kind===void 0||As(e.kind))&&(e.parent===void 0||e.parent===null||Is(e.parent)),mt=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.provider,256)&&fe(e.id,1024)&&fe(e.identifier,128)&&Je(e.title,4096)&&Os(e.url)&&(e.state===null||Rs(e.state))&&(e.priority===void 0||e.priority===null||ys(e.priority))&&(e.labels===void 0||Array.isArray(e.labels)&&e.labels.length<=100&&e.labels.every(Cs))&&(e.fields===void 0||Array.isArray(e.fields)&&e.fields.length<=20&&e.fields.every(ks))&&(e.assignee===void 0||e.assignee===null||sn(e.assignee))&&(e.container===void 0||e.container===null||ws(e.container))&&(e.progress===void 0||e.progress===null||Ps(e.progress))&&xe(e.updatedAt,64)&&(e.parent===void 0||e.parent===null||mt(e.parent)),Ms=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.id,1024)&&Je(e.body,65536)&&xe(e.createdAt,64)&&(e.author===null||sn(e.author)),Us=e=>mt(e)&&xe(e.description,262144)&&(e.comments===void 0||Array.isArray(e.comments)&&e.comments.length<=100&&e.comments.every(Ms))&&(e.children===void 0||Array.isArray(e.children)&&e.children.length<=100&&e.children.every(mt))&&(e.childrenMore===void 0||e.childrenMore===!0||e.childrenMore===!1),Ls=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&Array.isArray(e.items)&&e.items.length<=100&&e.items.every(mt)&&xe(e.cursor,ut)&&(e.hasMore===!0||e.hasMore===!1),Ns=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&(e.item===null||Us(e.item)),Ds=e=>Object(e)===e&&!Array.isArray(e)&&fe(e.name,256)&&Array.isArray(e.stateFilters)&&e.stateFilters.length<=je&&e.stateFilters.every(t=>fe(t,je))&&(e.people===!0||e.people===!1)&&(e.priority===!0||e.priority===!1),an=(e,t)=>!e||!("op"in e)||!("result"in e)||t!==void 0&&e.op!==t?!1:e.op==="list"?Ls(e.result):e.op==="get"?Ns(e.result):e.op==="filters"?Ds(e.result):!1,Sr=({envelope:e,nextId:t,send:r})=>{let o=async n=>{let s=await r({...e,type:"tracker",id:t(),payload:n});if(!an(s,n.op))throw new v("HOST_REJECTED","Host did not return tracker data.");return s};return{list:async(n={})=>{let s=await o({op:"list",options:vs(n)});if(s.op!=="list")throw new v("HOST_REJECTED","Host did not return tracker items.");return s.result},get:async n=>{let s=await o({op:"get",id:_r(n,pt,"Item id")});if(s.op!=="get")throw new v("HOST_REJECTED","Host did not return the tracker item.");return s.result},filters:async()=>{let n=await o({op:"filters"});if(n.op!=="filters")throw new v("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var cn=e=>"key"in e&&"metaKey"in e&&"ctrlKey"in e,Gs=e=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s",dn=()=>Promise.reject(new v("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Et=()=>Promise.reject(new v("BAD_PATH",`File path must be 1 to ${at} characters without NUL or backslash.`)),_t=e=>{if(e!==void 0){if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new v("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0}},B=e=>(e.value+=1,`oc-${e.value}`),vr=(e={})=>{let t=e.target??("window"in globalThis?window:null);if(!t)throw new v("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=e.acceptSource??(c=>c===t.parent),o=e.requestTimeoutMs??Zt,n=e.trackerTimeoutMs??or,s=new Set,a=new Set,d=new Set,i=new Set,p=new Set,g=new Set,m=new Set,E=new Set,T=new Set,x=new Set,U=new Set,A=new Set,P=[],H=null,L=null,F=new Set,K=new Set,ae=null,Z=null,Y=!1,Q=new Map,ee=new Map,X=new Map,O=!1,b={value:0},R=null,ce=null,J=!1,h=!1,S=null,C=c=>c?{sessionId:c.id,phase:c.busy?"started":"completed"}:null,k=c=>{t.parent.postMessage(c,"*")},j=()=>{O||t.parent===t||A.size===0||R?.features?.lateGenerateResults!==!0||k({channel:N,v:1,type:"generate-late-listen"})},M=(c,u)=>{for(let I of c)try{I(u)}catch(w){console.error(w)}},he=c=>{if(!(c instanceof MessageEvent)||!r(c.source))return;let u=fr(c.data);if(!u)return;if(u.type==="workspace"){let w=ee.get(u.payload.subscriptionId);w&&M([w],u.payload.snapshot);return}if(u.type==="shells"){let w=X.get(u.payload.subscriptionId);w&&M([w],u.payload.snapshot);return}if(u.type==="knowledge"||u.type==="workflow-runs")return wt.push(u);if(u.type==="opencode-plugin-options")return Mt.push(u);if(u.type==="microphone-audio"||u.type==="microphone-ended"){Pt.handleMessage(u);return}if(u.type==="ready"){R=u.payload,ce=C(u.payload.session),be.onReady(u.payload.features?.pageDirtyGuard===!0),M(s,u.payload),M(a,u.payload.directory),M(d,u.payload.session),ce&&M(i,ce),M(p,u.payload.connection),M(g,u.payload.settings),M(m,u.payload.item),u.payload.block&&M(E,u.payload.block),j();return}if(u.type==="service-event"){M(T,u.payload);return}if(u.type==="generate-late"){A.size===0?P.push(u.payload):M(A,u.payload);return}if(u.type==="directory"){R&&(R={...R,directory:u.payload.directory}),M(a,u.payload.directory);return}if(u.type==="session"){R&&(R={...R,session:u.payload.session}),u.payload.session?ce?.sessionId!==u.payload.session.id&&(ce=C(u.payload.session)):ce=null,M(d,u.payload.session);return}if(u.type==="session-lifecycle"){ce=u.payload,M(i,u.payload);return}if(u.type==="connection"){R&&(R={...R,connection:u.payload.connection}),M(p,u.payload.connection);return}if(u.type==="settings"){R&&(R={...R,settings:u.payload.settings}),M(g,u.payload.settings);return}if(u.type==="item"){R&&(R={...R,item:u.payload.item}),M(m,u.payload.item);let w=c.ports[0];w?.postMessage(null),w?.close();return}if(u.type==="status-control-event"){M(x,u.payload);return}if(u.type==="popover-closed"){M(U,u.payload);return}if(u.type==="action"){let w=te=>{O||k({channel:N,v:1,type:"action-result",id:u.id,payload:te})},re=L;if(!re){w({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>re(u.payload)).then(()=>w({ok:!0}),te=>{let ue=(te instanceof Error?te.message:String(te)).trim();w({ok:!1,error:(ue||"Action failed.").slice(0,ze)})});return}if(u.type==="file-open"){let w=u.payload;if(Z&&ao(Z,w))return;Z=w,M(F,u.payload);return}if(u.type==="file-saved"){M(K,u.payload.version);return}if(u.type==="file-snapshot"){let w=ue=>{O||k({channel:N,v:1,type:"file-snapshot-result",id:u.id,payload:ue})},re=ue=>w({error:(ue.trim()||"Could not read the edited file.").slice(0,ze)}),te=ae;if(!te){re("This extension does not edit files.");return}Promise.resolve().then(()=>te(u.payload.purpose)).then(ue=>{if(Bt(ue)>2e7){re(`The file is over ${2e7} ${"bytes"in ue?"bytes":"characters"}.`);return}if(ue.version.length>256){re(`The snapshot version is over ${256} characters.`);return}w({snapshot:"bytes"in ue?{bytes:ue.bytes,version:ue.version}:{content:ue.content,version:ue.version}})},ue=>re(ue instanceof Error?ue.message:String(ue)));return}if(u.type==="resolve"){let w=te=>{k({channel:N,v:1,type:"resolve-result",id:u.id,payload:te})},re=H;if(!re){w({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>re(u.payload)).then(te=>w({item:te?Ce(te):null}),te=>{let ue=(te instanceof Error?te.message:String(te)).trim();w({error:(ue||"Command failed.").slice(0,ze)})});return}let I=Q.get(u.id);if(I){if(clearTimeout(I.timer),Q.delete(u.id),u.ok){I.resolve(u.payload);return}I.reject(new v(u.code,u.error))}},W=(c,u=o)=>O||t.parent===t?Promise.reject(new v("HOST_UNAVAILABLE","No host frame. This page is not in an iframe.")):new Promise((I,w)=>{let re=setTimeout(()=>{Q.delete(c.id),w(new v("HOST_TIMEOUT","Host did not answer in time."))},u);Q.set(c.id,{resolve:I,reject:w,timer:re}),k(c)}),z=c=>W(c).then(()=>{}),$={channel:N,v:1},ge=c=>{!O&&t.parent!==t&&k(c)},be=Po({envelope:$,canPost:()=>!O&&t.parent!==t,hasReady:()=>R!==null,isSupported:()=>R?.features?.pageDirtyGuard===!0,post:ge}),Le=()=>ge({...$,type:"file-save"}),Pt=Zr({isEnabled:()=>R?.features?.microphone===!0,envelope:$,nextId:()=>B(b),send:W,postClose:()=>{!O&&t.parent!==t&&k({...$,type:"microphone-close",id:B(b)})}}),Fr=c=>{!cn(c)||!Gs(c)||(c.preventDefault(),Le())},Vr=c=>{!cn(c)||c.key!=="Escape"||R?.surface!=="popover"||!R.popover||(c.preventDefault(),jr(R.popover.id,"escape").catch(()=>{}))},Qe=()=>{let c=R?.surface==="popover"?R.popover:void 0;if(!c)return;let u=J||h;S!==u&&(S=u,qr(c.id,u).catch(()=>{}))},Ze=()=>{R?.surface!=="popover"||J||(J=!0,Qe())},Kr=c=>{R?.surface!=="popover"||c.relatedTarget!==null||!J||(J=!1,Qe())},Wr=()=>{R?.surface!=="popover"||h||(h=!0,Qe())},zr=()=>{R?.surface!=="popover"||!h||(h=!1,Qe())},It=async(c,u)=>{c.kind!=="projects"&&oe(c.projectId);let I=B(b);ee.set(I,u);try{await z({...$,type:"workspace-subscribe",id:B(b),payload:{subscriptionId:I,query:c}})}catch(w){throw ee.delete(I),O||k({...$,type:"workspace-unsubscribe",id:B(b),payload:{subscriptionId:I}}),w}return()=>{!ee.delete(I)||O||k({...$,type:"workspace-unsubscribe",id:B(b),payload:{subscriptionId:I}})}},$n=async(c,u)=>{c.kind==="session"&&oe(c.sessionId),c.kind==="project"&&oe(c.projectId);let I=B(b);X.set(I,u);try{await z({...$,type:"shells-subscribe",id:B(b),payload:{subscriptionId:I,scope:c}})}catch(w){throw X.delete(I),O||k({...$,type:"shells-unsubscribe",id:B(b),payload:{subscriptionId:I}}),w}return()=>{!X.delete(I)||O||k({...$,type:"shells-unsubscribe",id:B(b),payload:{subscriptionId:I}})}},et=async c=>{if("key"in c&&(c.key.length===0||c.key.length>128))throw new v("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(c.op==="set"&&!Ge(c.value))throw new v("HOST_REJECTED","Storage values must be JSON.");if(c.op==="set"&&new TextEncoder().encode(JSON.stringify(c.value)).length>65536)throw new v("HOST_REJECTED","Storage value exceeds 64 KiB.");if(c.scope==="device"&&R?.features?.deviceStorage!==!0)throw new v("UNSUPPORTED","This host does not support device storage.");let u=await W({...$,type:"storage",id:B(b),payload:c});if(!u||!("storage"in u)||u.op!==c.op)throw new v("HOST_REJECTED","Host did not return storage data.");return u},jr=(c,u)=>R?.features?.popovers!==!0&&!(R?.surface==="popover"&&R.popover?.id===c)?Promise.reject(new v("UNSUPPORTED","This host does not support popovers.")):z({...$,type:"popover-close",id:B(b),payload:u?{id:c,reason:u}:{id:c}}),qr=(c,u)=>R?.features?.popovers!==!0&&!(R?.surface==="popover"&&R.popover?.id===c)?Promise.reject(new v("UNSUPPORTED","This host does not support popovers.")):z({...$,type:"popover-anchor",id:B(b),payload:{id:c,active:u}}),wt=nn({send:W,post:k,emit:M,nextId:()=>B(b),isDisposed:()=>O}),Mt=To({send:W,emit:M,nextId:()=>B(b),refuse:(c,u)=>Promise.reject(new v(c,u)),hostSupportsOptions:()=>R?.features?.opencodePluginOptions===!0});return t.addEventListener("message",he),k({...$,type:"hello"}),t.addEventListener("keydown",Vr,!0),t.addEventListener("pointerover",Ze),t.addEventListener("pointermove",Ze),t.addEventListener("pointerout",Kr),t.addEventListener("focus",Wr),t.addEventListener("blur",zr),{onAction:c=>(L=c,()=>{L===c&&(L=null)}),...Zo(W,()=>B(b),oe,c=>Promise.reject(new v("HOST_REJECTED",c))),onProjects:c=>It({kind:"projects"},u=>{u.kind==="projects"&&c(u)}),onWorktrees:(c,u)=>It({kind:"worktrees",projectId:c},I=>{I.kind==="worktrees"&&u(I)}),onSessions:(c,u)=>It({kind:"sessions",projectId:c},I=>{I.kind==="sessions"&&u(I)}),onRunningShells:(c,u)=>$n(c,u),...wt.calls,readShellOutput:async(c,u)=>{oe(c,128);let I=u?.cursor;if(I!==void 0&&(!Number.isInteger(I)||I<0))throw new v("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let w=u?.tailBytes;if(w!==void 0&&(!Number.isInteger(w)||w<1||w>65536))throw new v("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${65536}.`);let te=await W({...$,type:"shell-output",id:B(b),payload:{shellId:c,cursor:I,tailBytes:w}});if(!te||typeof te.output!="string"||!Number.isFinite(te.cursor))throw new v("HOST_REJECTED","Host did not return shell output.");return te},stopShell:async c=>{if(oe(c,128),(await W({...$,type:"shell-stop",id:B(b),payload:{shellId:c}}))?.stopped!==!0)throw new v("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(c,u)=>{oe(c),await z({...$,type:"open-session",id:B(b),payload:{sessionId:c,messageId:u?.messageId}})},storage:{get:async(c,u)=>{let I=_t(u),w={op:"get",key:c};I&&(w.scope=I);let re=await et(w);return re.op==="get"&&re.found?re.value:void 0},set:async(c,u,I)=>{let w=_t(I),re={op:"set",key:c,value:u};w&&(re.scope=w),await et(re)},delete:async(c,u)=>{let I=_t(u),w={op:"delete",key:c};I&&(w.scope=I),await et(w)},keys:async c=>{let u=_t(c),I={op:"keys"};u&&(I.scope=u);let w=await et(I);if(w.op!=="keys")throw new v("HOST_REJECTED","Expected storage keys.");return w.keys}},...bo(s,()=>R),onDirectory:c=>(a.add(c),R&&c(R.directory),()=>{a.delete(c)}),onSession:c=>(d.add(c),R&&c(R.session),()=>{d.delete(c)}),onSessionLifecycle:c=>(i.add(c),ce&&c(ce),()=>{i.delete(c)}),onConnection:c=>(p.add(c),R&&c(R.connection),()=>{p.delete(c)}),onSettings:c=>(g.add(c),R&&c(R.settings),()=>{g.delete(c)}),onItem:c=>(m.add(c),R&&c(R.item),()=>{m.delete(c)}),onBlock:c=>(E.add(c),R?.block&&c(R.block),()=>{E.delete(c)}),onServiceEvent:c=>(T.add(c),()=>{T.delete(c)}),onStatusControl:c=>(x.add(c),()=>{x.delete(c)}),onPopoverClosed:c=>(U.add(c),()=>{U.delete(c)}),setStatusControls:c=>R?.features?.statusControls!==!0?Promise.reject(new v("UNSUPPORTED","This host does not support status controls.")):no(c)?z({...$,type:"status-controls",id:B(b),payload:{controls:c}}):Promise.reject(new v("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options.")),openPopover:c=>R?.features?.popovers!==!0?Promise.reject(new v("UNSUPPORTED","This host does not support popovers.")):zt(c)?z({...$,type:"popover-open",id:B(b),payload:c}):Promise.reject(new v("HOST_REJECTED","Popover requests need bounded geometry and JSON data.")),closePopover:jr,setPopoverAnchorActive:qr,onResolve:c=>(H=c,()=>{H===c&&(H=null)}),toast:c=>{let u=c.message.trim();return!u||u.length>nt?Promise.reject(new v("HOST_REJECTED",`Toast message must contain 1 to ${nt} characters.`)):c.copy&&c.copy!==!0&&(!c.copy.text.length||c.copy.text.length>st)?Promise.reject(new v("HOST_REJECTED",`Toast copy text must contain 1 to ${st} characters.`)):z({channel:N,v:1,type:"toast",id:B(b),payload:{...c,message:u}})},openUrl:c=>z({channel:N,v:1,type:"open-url",id:B(b),payload:{url:c}}),...Ro(z,()=>B(b),c=>Promise.reject(new v("HOST_REJECTED",c))),answerBlock:c=>z({channel:N,v:1,type:"block-answer",id:B(b),payload:{text:c.trim().slice(0,Jt)}}),writeClipboard:c=>z({channel:N,v:1,type:"clipboard-write",id:B(b),payload:{text:c}}),compose:c=>z({channel:N,v:1,type:"compose",id:B(b),payload:c}),attach:c=>z({channel:N,v:1,type:"attach",id:B(b),payload:Ce(c)}),startSession:async c=>{c.projectId!==void 0&&oe(c.projectId);let u=c.worktree;u&&u!==!0&&(u.kind==="existing"?oe(u.directory):(u.name!==void 0&&oe(u.name,200),u.baseBranch!==void 0&&oe(u.baseBranch,200)));let I=await W({channel:N,v:1,type:"start-session",id:B(b),payload:nr(c)},e.requestTimeoutMs??18e4);if(!Yt(I))throw new v("HOST_REJECTED","Host did not return a session.");return I},prompt:c=>W({channel:N,v:1,type:"prompt",id:B(b),payload:sr(c)}).then(u=>{if(!Qt(u))throw new v("HOST_REJECTED","Host did not return a prompt result.");return u}),...jo(z,()=>B(b),(c,u)=>Promise.reject(new v(c,u)),()=>R?.features?.sessionLinks===!0),...ho(W,()=>B(b),(c,u)=>Promise.reject(new v(c,u)),()=>R?.features?.modelPicker===!0),...go(W,()=>B(b),(c,u)=>Promise.reject(new v(c,u)),()=>R?.features?.notify===!0),...Mt.calls,close:()=>z({channel:N,v:1,type:"close",id:B(b)}),oauthStart:()=>z({channel:N,v:1,type:"oauth-start",id:B(b)}),oauthDisconnect:()=>z({channel:N,v:1,type:"oauth-disconnect",id:B(b)}),request:c=>(qe(c.path)?W({channel:N,v:1,type:"request",id:B(b),payload:c}):dn()).then(u=>{if(!ht(u))throw new v("HOST_REJECTED","Host request result was empty.");return u}),serviceRequest:Yo(W,()=>B(b),(c,u)=>Promise.reject(new v(c,u)),dn,()=>R?.features?.serviceBytes===!0),serviceStatus:()=>W({channel:N,v:1,type:"service-status",id:B(b)}).then(c=>{if(!cr(c))throw new v("HOST_REJECTED","Host did not return service status.");return c}),tracker:Sr({envelope:$,nextId:()=>B(b),send:c=>W(c,n)}),readFile:c=>(Be(c)?W({channel:N,v:1,type:"file-read",id:B(b),payload:{path:c}}):Et()).then(u=>{if(!dr(u))throw new v("HOST_REJECTED","Host did not return file content.");return u}),writeFile:(c,u)=>Be(c)?u.length>ct?Promise.reject(new v("FILE_TOO_LARGE",`Content is over ${ct} characters.`)):W({channel:N,v:1,type:"file-write",id:B(b),payload:{path:c,content:u}}).then(I=>{if(!lr(I))throw new v("HOST_REJECTED","Host did not confirm the write.");return I}):Et(),listDir:c=>(Be(c)?W({channel:N,v:1,type:"file-list",id:B(b),payload:{path:c}}):Et()).then(u=>{if(!pr(u))throw new v("HOST_REJECTED","Host did not return directory entries.");return u}),stat:c=>(Be(c)?W({channel:N,v:1,type:"file-stat",id:B(b),payload:{path:c}}):Et()).then(u=>{if(!ur(u))throw new v("HOST_REJECTED","Host did not return file status.");return u}),generate:c=>{let u=c.prompt.trim(),I=c.system?.trim();if(u.length===0||u.length>dt)return Promise.reject(new v("HOST_REJECTED",`Prompt must be 1 to ${dt} characters.`));if(I!==void 0&&(I.length===0||I.length>lt))return Promise.reject(new v("HOST_REJECTED",`System prompt must be 1 to ${lt} characters.`));let w=c.maxOutputTokens===void 0?void 0:Math.min(er,Math.max(1,Math.floor(c.maxOutputTokens)));if(w!==void 0&&!Number.isFinite(w))return Promise.reject(new v("HOST_REJECTED","maxOutputTokens must be a number."));let re={prompt:u};return I!==void 0&&(re.system=I),w!==void 0&&(re.maxOutputTokens=w),W({channel:N,v:1,type:"generate",id:B(b),payload:re},e.requestTimeoutMs??tr).then(te=>{if(!hr(te))throw new v("HOST_REJECTED","Host did not return generated text.");return te})},onLateGenerateResult:c=>{A.add(c);for(let u of P.splice(0))M([c],u);return j(),()=>{A.delete(c)}},openMicrophone:Pt.open,setBadge:c=>z({channel:N,v:1,type:"badge",id:B(b),payload:{count:ir(c)}}),setHeight:c=>z({channel:N,v:1,type:"resize",id:B(b),payload:{height:ar(c)}}),onFileOpen:c=>(F.add(c),Y||(Y=!0,t.addEventListener("keydown",Fr,!0)),Z&&c(Z),()=>{F.delete(c)}),onFileSnapshot:c=>(ae=c,()=>{ae===c&&(ae=null)}),onFileSaved:c=>(K.add(c),()=>{K.delete(c)}),reportFileChange:c=>ge({...$,type:"file-change",payload:{dirty:c.dirty,edited:c.edited}}),requestFileSave:Le,reportFileUnsupported:()=>ge({...$,type:"file-unsupported"}),reportPageDirty:be.report,dispose:()=>{be.dispose();for(let c of ee.keys())k({...$,type:"workspace-unsubscribe",id:B(b),payload:{subscriptionId:c}});ee.clear();for(let c of X.keys())k({...$,type:"shells-unsubscribe",id:B(b),payload:{subscriptionId:c}});X.clear(),wt.dispose(),Mt.dispose(),Pt.release(),O=!0,H=null,L=null,ae=null,F.clear(),K.clear(),Y&&t.removeEventListener("keydown",Fr,!0),t.removeEventListener("message",he),t.removeEventListener("keydown",Vr,!0),t.removeEventListener("pointerover",Ze),t.removeEventListener("pointermove",Ze),t.removeEventListener("pointerout",Kr),t.removeEventListener("focus",Wr),t.removeEventListener("blur",zr);for(let c of Q.values())clearTimeout(c.timer),c.reject(new v("HOST_UNAVAILABLE","Host client was disposed."));Q.clear(),s.clear(),a.clear(),d.clear(),i.clear(),p.clear(),g.clear(),m.clear(),E.clear(),T.clear(),x.clear(),U.clear(),A.clear(),P.length=0}}};var un=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Bs=10*6e4,Ec=new Set(un);var Hs=10*6e4;var Xs=10*6e4;var $s=10*6e4;var Fs=10*6e4;var hn=["none","agent","user"];var bc=new Set(hn);var Vs=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ks=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],fn=(e,t)=>{t.style.colorScheme=e.mode;for(let[r,o]of Vs)t.style.setProperty(r,e.tokens[o]);for(let[r,o,n]of Ks){let s=e.tokens[n]??"";t.style.setProperty(r,s),t.style.setProperty(o,s)}t.style.setProperty("font-family",e.tokens.font),t.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),t.style.setProperty("line-height","1.45"),t.style.setProperty("color",e.tokens.foreground)},xr=(e,t)=>{fn(e.theme,t),t.dataset&&(t.dataset.ocSurface=e.surface,t.dataset.ocTheme=e.theme.mode)};var Ws={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},ne=(e,t)=>`var(--${e}, var(--oc-${Ws[e]}, ${t}))`,Ae=ne("surface-background","transparent"),Tt=ne("surface-elevated","transparent"),$e=ne("surface-elevated-foreground","inherit"),_e=ne("surface-foreground","inherit"),de=ne("surface-muted-foreground","gray"),zs=ne("surface-muted","transparent"),ke=ne("interactive-border","currentColor"),Ee=ne("interactive-hover","transparent"),Pe=ne("interactive-active","transparent"),yr=ne("interactive-selection","transparent"),Ar=ne("interactive-selection-foreground","inherit"),ye=ne("primary","currentColor"),Or=ne("primary-text","inherit"),Rr=ne("error-text","inherit"),js=ne("font-sans","inherit"),Cr=ne("font-mono","monospace"),_n=ne("radius","9px"),kr=`calc(${_n} - 2px)`,gn=`calc(${_n} - 4px)`,le=(e,t,r="transparent")=>`color-mix(in srgb, ${e} ${t}%, ${r})`,mn=`background-image: linear-gradient(${Ee}, ${Ee});`,Pr=(e,t="0.5px")=>`box-shadow: inset 0 0 0 ${t} ${e}, var(--oc-sdk-field-lift);`,Ir="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",En="box-shadow: var(--oc-sdk-lit);",wr=`inset 0 0.5px 0 0 ${le(_e,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,qs=`
:root {
  --oc-sdk-edge: ${le(_e,16)};
  --oc-sdk-field-bg: ${Tt};
  --oc-sdk-raised-bg: ${Ae};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${le(_e,14)};
  --oc-sdk-field-bg: ${le(Ae,50,Tt)};
  --oc-sdk-raised-bg: ${Tt};
  --oc-sdk-field-lift: ${wr};
  --oc-sdk-raised-lift: ${wr};
  --oc-sdk-lit: ${wr};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,St=e=>{let t=ne(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${t}; --oc-sdk-tone-text: ${ne(`${e}-text`,"inherit")}; }`},_=e=>`calc(${e}rem / 14)`,Js=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${_(8)}; height: ${_(32)}; padding: 0 ${_(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${_(6)}; height: ${_(28)}; padding: 0 ${_(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${_(4)}; height: ${_(24)}; padding: 0 ${_(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${_(14)}; height: ${_(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${_(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${_(32)}; padding: 0 ${_(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${_(8)} ${_(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${_(34)}; padding-right: ${_(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${_(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${_(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${_(24)}; height: ${_(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${_(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${_(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${_(28)}; padding: 0 ${_(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${_(2)}; min-width: ${_(160)}; max-width: calc(100vw - ${_(16)}); max-height: min(${_(320)}, calc(100vh - ${_(16)})); overflow: auto; padding: ${_(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${_(2)} ${_(2)} ${_(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${_(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${_(8)}; width: 100%; padding: ${_(6)} ${_(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${_(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${_(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${_(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${_(14)}; height: ${_(14)}; margin-top: ${_(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${_(36)}; height: ${_(20)}; --oc-sdk-thumb-travel: ${_(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${_(2)}; left: ${_(2)}; width: ${_(16)}; height: ${_(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${_(2)}; padding: ${_(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${_(6)}; height: ${_(28)}; padding: 0 ${_(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${_(1)} ${_(6)}; font-size: ${_(11)}; font-weight: 500; line-height: ${_(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${_(8)}; width: 100%; padding: ${_(6)} ${_(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${_(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${_(16)} ${_(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${_(4)}; padding: ${_(40)} ${_(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${_(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${_(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${_(16)}; height: ${_(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${_(12)}; height: ${_(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${_(12)}; padding: ${_(8)} ${_(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${_(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${_(8)}; width: 100%; margin: ${_(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${_(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${_(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${_(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${_(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${_(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${_(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${_(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${_(36)}; height: ${_(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${_(44)}; }
  .oc-sdk-check { min-height: ${_(36)}; padding: ${_(8)} 0; }
}
`,Sn=`${qs}
.oc-sdk { color: ${_e}; font-family: ${js}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${mn} }
.oc-sdk-mono { font-family: ${Cr}; }
.oc-sdk-muted { color: ${de}; }
${St("success")}${St("warning")}${St("error")}${St("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${ye}; --oc-sdk-tone-text: ${Or}; }

.oc-sdk-btn { border-radius: ${kr}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${gn}; }
.oc-sdk-btn[data-variant="default"] { color: ${Or}; background: ${le(ye,10,Ae)}; border-color: ${le(ye,12)}; ${En} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${le(ye,16,Ae)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${le(ye,22,Ae)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${zs}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${Ee}, ${Ee}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${Pe}, ${Pe}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${$e}; ${Ir} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${Ee}, ${Ee}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${Pe}, ${Pe}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${Ee}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${Pe}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${ne("status-error","red")}; color: ${Rr}; background: ${le("var(--oc-sdk-tone)",7,Ae)}; border-color: ${le("var(--oc-sdk-tone)",12)}; ${En} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${le("var(--oc-sdk-tone)",9,Ae)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${le("var(--oc-sdk-tone)",11,Ae)}; box-shadow: none; }

.oc-sdk-field-note { color: ${de}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Rr}; }
.oc-sdk-input { border-radius: ${kr}; background: var(--oc-sdk-field-bg); color: ${$e}; ${Pr("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${de}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${Ee}, ${Ee}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Pr(le(_e,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Pr(ne("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Cr}; }

.oc-sdk-search-icon { color: ${de}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${ye}; }
.oc-sdk-search-clear { border-radius: ${gn}; color: ${de}; }
.oc-sdk-search-clear:hover { background: ${Ee}; color: ${_e}; }

.oc-sdk-trigger { border-radius: ${kr}; background: var(--oc-sdk-raised-bg); color: ${$e}; ${Ir} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${Ee}, ${Ee}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${Pe}, ${Pe}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${de}; }
.oc-sdk-trigger-chevron { color: ${de}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${$e}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${Tt}; background-clip: padding-box; color: ${$e}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${Ee}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${yr}; color: ${Ar}; }
.oc-sdk-option-check { color: ${_e}; }
.oc-sdk-option[data-destructive="true"] { color: ${Rr}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${le(ne("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${de}; }
.oc-sdk-popup-empty { color: ${de}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${ke}; border-radius: 4px; color: ${_e}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${le(_e,60,ke)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${ke}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${Ae}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${ye}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${mn} }
.oc-sdk-check-desc { color: ${de}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${le(_e,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${de}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${_e}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Ar}; background: ${yr}; border-color: ${ke}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${$e}; background: var(--oc-sdk-raised-bg); ${Ir} }
.oc-sdk-tab-count { color: ${de}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${le(_e,6)}; color: ${de}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${le("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Ee}; }
.oc-sdk-row[aria-selected="true"] { background: ${yr}; color: ${Ar}; }
.oc-sdk-row-lead { font-family: ${Cr}; color: ${de}; }
.oc-sdk-row-sub { color: ${de}; }
.oc-sdk-row-meta { color: ${de}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${de}; }

.oc-sdk-empty-body { color: ${de}; }

.oc-sdk-spinner { color: ${de}; }
.oc-sdk-spinner-ring { border-color: ${ke}; border-top-color: ${ye}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${le("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${de}; }

.oc-sdk-separator { color: ${de}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${le(ke,40)}; }

.oc-sdk-progress-label { color: ${de}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${le(_e,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${ye}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${ne("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${ne("success-text","inherit")}; }

.oc-sdk-text a { color: ${Or}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${le(ke,60)}; }
`,se=`
${Ut}
${Js}
${Sn}`;var Tn="oc-sdk-ui-style",Fe=e=>{for(;e.firstChild;)e.removeChild(e.firstChild)},ie=e=>{let t=document.getElementById(Tn);if(t instanceof HTMLStyleElement){t.textContent!==e&&(t.textContent=e);return}Lt(document);let r=document.createElement("style");r.id=Tn,r.textContent=e,document.head.appendChild(r)},G=(e,t)=>{let r=document.createElement(e);return t&&(r.className=t),r},Se=e=>{let t=G("button",e);return t.type="button",t},pe=(e,t)=>{let r=t??"";e.textContent!==r&&(e.textContent=r)},Oe=(e,t,r)=>{r==null||r===""?e.removeAttribute(t):e.getAttribute(t)!==r&&e.setAttribute(t,r)},bn=(e,t)=>{let r=o=>{o.target instanceof Node&&e.contains(o.target)||t()};return document.addEventListener("pointerdown",r,!0),()=>{document.removeEventListener("pointerdown",r,!0)}};var Ys=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},V=(e,t)=>{ie(se);let r=t,o=Se("oc-sdk oc-sdk-btn"),n=Ys(),s=document.createElement("span");o.append(s),e.append(o);let a=()=>{o.dataset.variant=r.variant??"default",o.dataset.size=r.size??"default",o.disabled=!!r.disabled||!!r.loading,o.dataset.loading=r.loading?"true":"false",o.setAttribute("aria-busy",r.loading?"true":"false"),r.loading&&n.parentNode!==o?o.prepend(n):!r.loading&&n.parentNode===o&&n.remove(),pe(s,r.label)},d=()=>{r.disabled||r.loading||r.onClick()};return o.addEventListener("click",d),a(),{update:i=>{r={...r,...i},a()},dispose:()=>{o.removeEventListener("click",d),o.remove()}}};var bt=(e,t)=>{ie(se);let r=t,o=G("label","oc-sdk oc-sdk-field"),n=G("span","oc-sdk-field-label"),s=r.multiline?G("textarea","oc-sdk-input"):G("input","oc-sdk-input"),a=G("span","oc-sdk-field-note");o.append(n,s,a),e.append(o);let d=()=>{pe(n,r.label),n.hidden=!r.label,s instanceof HTMLInputElement?s.type=r.password?"password":"text":s.rows=r.rows??3,s.value!==r.value&&(s.value=r.value),s.disabled=!!r.disabled,Oe(s,"placeholder",r.placeholder),s.dataset.mono=r.mono?"true":"false";let p=!!r.error;o.dataset.invalid=p?"true":"false",s.setAttribute("aria-invalid",p?"true":"false");let g=r.error??r.helper??"";pe(a,g),a.hidden=g===""},i=()=>{r.onChange(s.value)};return s.addEventListener("input",i),d(),{update:p=>{r={...r,...p},d()},dispose:()=>{s.removeEventListener("input",i),o.remove()}}};var vn="http://www.w3.org/2000/svg",Qs={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},ve=(e,t,r)=>{let o=document.createElementNS(vn,"svg");o.setAttribute("viewBox","0 0 24 24"),o.setAttribute("width",String(t)),o.setAttribute("height",String(t)),o.style.width=_(t),o.style.height=_(t),o.setAttribute("aria-hidden","true"),o.setAttribute("fill","currentColor"),r&&o.setAttribute("class",r);let n=document.createElementNS(vn,"path");return n.setAttribute("d",Qs[e]),o.append(n),o};var Mr=(e,t)=>{ie(se);let r=t,o=G("div","oc-sdk oc-sdk-search"),n=G("input","oc-sdk-input");n.type="text",n.spellcheck=!1,n.autocomplete="off",n.setAttribute("role","searchbox");let s=Se("oc-sdk-search-clear");s.append(ve("close",14)),s.tabIndex=-1,o.append(ve("search",16,"oc-sdk-search-icon"),n,s),e.append(o);let a=()=>{let g=r.placeholder??"Search";Oe(n,"placeholder",g),n.setAttribute("aria-label",r.label??g),s.setAttribute("aria-label","Clear search"),n.value!==r.value&&(n.value=r.value),o.dataset.active=r.value.trim()===""?"false":"true"},d=()=>{r.value!==""&&r.onChange(""),n.focus()},i=()=>{r.onChange(n.value)},p=g=>{g.key==="Escape"&&n.value!==""&&(g.preventDefault(),d())};return n.addEventListener("input",i),n.addEventListener("keydown",p),s.addEventListener("click",d),a(),r.autofocus&&n.focus(),{update:g=>{r={...r,...g},a()},dispose:()=>{n.removeEventListener("input",i),n.removeEventListener("keydown",p),s.removeEventListener("click",d),o.remove()}}};var Ie=(e,t="vertical")=>{let[r,o]=t==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];return e.key===r||e.ctrlKey&&e.key.toLowerCase()==="n"?"next":e.key===o||e.ctrlKey&&e.key.toLowerCase()==="p"?"previous":e.key==="Home"?"first":e.key==="End"?"last":null},Ve=(e,t,r)=>{let o=e.filter(i=>!i.disabled);if(o.length===0)return null;let n=o[0],s=o[o.length-1];if(r==="first"||!n||!s)return n?.id??null;if(r==="last")return s.id;let a=o.findIndex(i=>i.id===t);return a===-1?r==="next"?n.id:s.id:o[Math.min(o.length-1,Math.max(0,a+(r==="next"?1:-1)))]?.id??null};var xn=(e,t)=>`${e}-${t??""}`,Ur=(e,t,r,o)=>{let n=Se("oc-sdk-option");n.id=xn(e,r.id),n.setAttribute("role",t),n.tabIndex=-1,n.disabled=!!r.disabled,t==="option"&&n.setAttribute("aria-selected",r.selected?"true":"false"),n.dataset.destructive=r.destructive?"true":"false";let s=G("span","oc-sdk-option-label");if(s.textContent=r.label,n.append(s),r.hint){let a=G("span","oc-sdk-option-hint");a.textContent=r.hint,n.append(a)}if(t==="option"){n.dataset.mark="check";let a=G("span","oc-sdk-option-check");a.append(ve("check",14)),n.append(a)}return n.addEventListener("pointerenter",o.hover),n.addEventListener("click",o.pick),n},Lr=(e,t,r,o)=>{let n=xn(r,o);for(let s of Array.from(e.children))s instanceof HTMLElement&&s.classList.contains("oc-sdk-option")&&(s.dataset.active=s.id===n?"true":"false");Oe(t,"aria-activedescendant",o?n:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var Zs=(e,t)=>{let r=t.getBoundingClientRect();e.style.minWidth=`${Math.round(r.width)}px`,e.style.left=`${Math.round(r.left)}px`,e.style.top=`${Math.round(r.bottom+4)}px`;let o=e.offsetHeight,n=window.innerHeight-r.bottom-8;o>n&&r.top-8>n&&(e.style.top=`${Math.max(8,Math.round(r.top-4-o))}px`);let s=r.left+e.offsetWidth-window.innerWidth+8;s>0&&(e.style.left=`${Math.max(8,Math.round(r.left-s))}px`)},Nr=(e,t,r,o)=>{e.append(r),Zs(r,t);let n=bn(e,o),s=()=>{o()},a=d=>{d.target instanceof Node&&r.contains(d.target)||o()};return window.addEventListener("resize",s),window.addEventListener("scroll",a,!0),()=>{n(),window.removeEventListener("resize",s),window.removeEventListener("scroll",a,!0),r.remove()}};var yn=(e,t)=>{let r=t.trim().toLowerCase();return r?e.filter(o=>o.label.toLowerCase().includes(r)||o.id.toLowerCase().includes(r)):[...e]},ei=0,Te=(e,t)=>{ie(se);let r=t,o=`oc-sdk-select-${ei+=1}`,n=G("div","oc-sdk oc-sdk-select"),s=G("span","oc-sdk-field-label");s.id=`${o}-label`;let a=Se("oc-sdk-trigger");a.setAttribute("aria-haspopup","listbox"),a.setAttribute("aria-labelledby",s.id);let d=G("span","oc-sdk-trigger-value");a.append(d,ve("chevron",14,"oc-sdk-trigger-chevron")),n.append(s,a),e.append(n);let i="",p=null,g=null,m=G("div","oc-sdk oc-sdk-popup"),E=G("div","oc-sdk-popup-search"),T=G("input","oc-sdk-input");T.type="text",T.autocomplete="off",E.append(T);let x=G("div");x.setAttribute("role","listbox"),x.tabIndex=-1,m.append(x);let U=()=>yn(r.options,r.searchable?i:""),A=()=>r.searchable?T:x,P=O=>{p=O,Lr(x,A(),o,O)},H=()=>{Fe(x);let O=U();if(O.length===0){let b=G("div","oc-sdk-popup-empty");b.textContent="No matches",x.append(b)}for(let b of O)x.append(Ur(o,"option",{...b,selected:b.id===r.value},{hover:()=>P(b.id),pick:()=>K(b.id)}));P(O.some(b=>b.id===p)?p:O[0]?.id??null)},L=()=>{let O=g;g=null,O?.(),i="",T.value="",a.setAttribute("aria-expanded","false")},F=()=>{g||r.disabled||(p=r.value,T.placeholder=r.searchPlaceholder??"Search",r.searchable?m.prepend(E):E.remove(),H(),g=Nr(n,a,m,L),a.setAttribute("aria-expanded","true"),A().focus())},K=O=>{L(),a.focus(),O!==r.value&&r.onChange(O)},ae=()=>{g?L():F()},Z=O=>{!g&&Ie(O)&&(O.preventDefault(),F())},Y=O=>{let b=Ie(O);b?(O.preventDefault(),P(Ve(U(),p,b))):O.key==="Enter"?(O.preventDefault(),p&&K(p)):O.key==="Escape"?(O.preventDefault(),L(),a.focus()):r.searchable&&O.target!==T&&O.key.length===1&&!O.ctrlKey&&!O.metaKey&&T.focus()},Q=()=>{i=T.value,H()},ee=O=>{g&&!(O.relatedTarget instanceof Node&&n.contains(O.relatedTarget))&&L()},X=()=>{pe(s,r.label),s.hidden=!r.label;let O=r.options.find(b=>b.id===r.value);pe(d,O?.label??r.placeholder??"Select"),d.dataset.empty=O?"false":"true",a.disabled=!!r.disabled,g&&H()};return a.addEventListener("click",ae),a.addEventListener("keydown",Z),m.addEventListener("keydown",Y),T.addEventListener("input",Q),n.addEventListener("focusout",ee),X(),{update:O=>{r={...r,...O},X()},dispose:()=>{L(),a.removeEventListener("click",ae),a.removeEventListener("keydown",Z),m.removeEventListener("keydown",Y),T.removeEventListener("input",Q),n.removeEventListener("focusout",ee),n.remove()}}};var ti=(e,t,r)=>{ie(se);let o=t,n=Se("oc-sdk oc-sdk-check");n.setAttribute("role",r);let s=G("span",r==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");r==="checkbox"&&s.append(ve("check",12));let a=G("span","oc-sdk-check-text"),d=G("span","oc-sdk-check-label"),i=G("span","oc-sdk-check-desc");a.append(d,i),n.append(s,a),e.append(n);let p=()=>{n.setAttribute("aria-checked",o.checked?"true":"false"),n.disabled=!!o.disabled,pe(d,o.label),pe(i,o.description),i.hidden=!o.description},g=()=>{o.disabled||o.onChange(!o.checked)};return n.addEventListener("click",g),p(),{update:m=>{o={...o,...m},p()},dispose:()=>{n.removeEventListener("click",g),n.remove()}}};var we=(e,t)=>ti(e,t,"switch");var Ke=(e,t)=>{ie(se);let r=t,o=G("div","oc-sdk oc-sdk-empty"),n=G("h2","oc-sdk-empty-title"),s=G("p","oc-sdk-empty-body"),a=G("div","oc-sdk-empty-action");o.append(n,s,a),e.append(o);let d=null,i=()=>{if(pe(n,r.title),pe(s,r.body),s.hidden=!r.body,a.hidden=!r.action,!r.action){d?.dispose(),d=null;return}let p={label:r.action.label,onClick:r.action.onClick};d?d.update(p):d=V(a,{...p,variant:"outline",size:"sm"})};return i(),{update:p=>{r={...r,...p},i()},dispose:()=>{d?.dispose(),d=null,o.remove()}}};var Dr=(e,t={})=>{ie(se);let r=t,o=G("span","oc-sdk oc-sdk-spinner");o.setAttribute("role","status");let n=G("span","oc-sdk-spinner-ring");n.setAttribute("aria-hidden","true");let s=G("span");o.append(n,s),e.append(o);let a=()=>{o.dataset.size=r.size??"default",pe(s,r.label),s.hidden=!r.label,o.setAttribute("aria-label",r.label??"Loading")};return a(),{update:d=>{r={...r,...d},a()},dispose:()=>{o.remove()}}};var We=(e,t)=>{ie(se);let r=t,o=G("div","oc-sdk oc-sdk-banner"),n=G("div","oc-sdk-banner-text"),s=G("div","oc-sdk-banner-title"),a=G("div","oc-sdk-banner-body"),d=G("div","oc-sdk-banner-action");n.append(s,a),o.append(n,d),e.append(o);let i=null,p=()=>{if(o.dataset.tone=r.tone,o.setAttribute("role",r.tone==="error"||r.tone==="warning"?"alert":"status"),pe(s,r.title),pe(a,r.body),a.hidden=!r.body,d.hidden=!r.action,!r.action){i?.dispose(),i=null;return}let g={label:r.action.label,onClick:r.action.onClick};i?i.update(g):i=V(d,{...g,variant:"outline",size:"xs"})};return p(),{update:g=>{r={...r,...g},p()},dispose:()=>{i?.dispose(),i=null,o.remove()}}};var An=`/* Shared foundation for OpenChamber extensions. Colors and fonts belong to the host. */
:root {
  scrollbar-gutter: stable;
  --ext-bg: var(--surface-background, var(--oc-bg, transparent));
  --ext-space-1: 4px;
  --ext-space-2: 8px;
  --ext-space-3: 12px;
  --ext-space-4: 16px;
  --ext-space-6: 24px;
  --ext-text-small: 11px;
  --ext-text-body: 13px;
  --ext-text-title: 14px;
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
}
* {
  box-sizing: border-box;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [data-oc-scrolling] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
@supports selector(::-webkit-scrollbar) {
  *, :hover, [data-oc-scrolling] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [data-oc-scrolling]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [data-oc-scrolling] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
html, body { margin: 0; height: 100%; background: var(--ext-bg); }
body { overflow: hidden; }
#root { height: 100%; }
[hidden] { display: none !important; }
button, input, textarea, select { font: inherit; }
.ext {
  color: var(--oc-fg);
  font-family: var(--oc-font);
  font-size: var(--ext-text-body);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.ext-container { container-type: inline-size; }
.ext :where(a, button, input, select, textarea, summary, [tabindex]):not([class*="oc-sdk-"]):focus-visible {
  outline: 2px solid var(--oc-focus, CanvasText);
  outline-offset: 2px;
}
.ext button:not(:disabled) {
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, opacity 140ms ease-out, scale 120ms ease-out;
}
.ext button:not(:disabled):active { scale: 0.985; }
.ext-actions { display: flex; align-items: center; flex-wrap: wrap; gap: var(--ext-space-2); }
.ext-muted { color: var(--oc-muted); font-size: var(--ext-text-small); }
.ext-notice {
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--oc-radius, 6px);
  border: 1px solid color-mix(in srgb, var(--oc-info) 20%, transparent);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  background: color-mix(in srgb, var(--oc-info) 7%, var(--ext-bg));
  color: var(--oc-info-text);
}
.ext-notice[data-tone="success"] {
  border-color: color-mix(in srgb, var(--oc-success) 22%, transparent);
  background: color-mix(in srgb, var(--oc-success) 7%, var(--ext-bg));
  color: var(--oc-success-text);
}
.ext-notice[data-tone="warning"] {
  border-color: color-mix(in srgb, var(--oc-warning) 24%, transparent);
  background: color-mix(in srgb, var(--oc-warning) 8%, var(--ext-bg));
  color: var(--oc-warning-text);
}
.ext-notice[data-tone="error"] {
  border-color: color-mix(in srgb, var(--oc-error) 22%, transparent);
  background: color-mix(in srgb, var(--oc-error) 7%, var(--ext-bg));
  color: var(--oc-error-text);
}
.ext .oc-sdk-btn[data-size="sm"], .ext .oc-sdk-tab { font-size: 12px; }
.ext .oc-sdk-field-note { font-size: var(--ext-text-small); }
@media (prefers-reduced-motion: reduce) {
  .ext *, .ext *::before, .ext *::after { animation: none !important; transition: none !important; }
  .ext button:not(:disabled):active { scale: none; }
}
`;function On(e=document){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var Ye={defaultMode:"strip",defaultDirection:"rtl",defaultFit:"width",stripMaxWidthPct:86,darkCanvas:!0,preloadCount:2,privacyMode:!1,privacyStyle:"mosaic",privacyMaskTitle:!1};var wE=new Intl.Collator(void 0,{numeric:!0,sensitivity:"base"});function Gr(e){if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return"image/jpeg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return"image/png";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return"image/webp";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return"image/gif";if(e.length>=2&&e[0]===66&&e[1]===77)return"image/bmp";if(e.length>=12&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112){let t=String.fromCharCode(e[8],e[9],e[10],e[11]);if(t==="avif"||t==="avis"||t==="mif1")return"image/avif"}return null}function Me(e){return!Number.isFinite(e)||e<0?"0 B":e<1024?`${Math.round(e)} B`:e<1024*1024?`${(e/1024).toFixed(e<10*1024?1:0)} KB`:e<1024*1024*1024?`${(e/(1024*1024)).toFixed(1)} MB`:`${(e/(1024*1024*1024)).toFixed(2)} GB`}var me=class extends Error{code;status;constructor(t,r,o){super(o),this.name="ClientApiError",this.code=t,this.status=r}};function ni(e){let t=atob(e),r=new ArrayBuffer(t.length),o=new Uint8Array(r);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o}function Rn(e,t){try{let r=JSON.parse(e);return new me(r.code||`HTTP_${t}`,t,r.error||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}catch{return new me(`HTTP_${t}`,t,e.slice(0,200)||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}}function Br(e){return e instanceof me?e:e instanceof v?new me(e.code,503,e.message):e instanceof Error?new me("CLIENT_ERROR",500,e.message):new me("CLIENT_ERROR",500,"\u672A\u77E5\u9519\u8BEF")}var vt=class{host;supportsBytes=!0;maxConcurrent=3;pageCacheCap=24;coverCacheCap=64;activeCount=0;pageGeneration=1;queue=[];queuedByKey=new Map;inFlightByKey=new Map;pageBytesCache=new Map;coverBytesCache=new Map;livePageUrls=new Map;liveCoverUrls=new Map;constructor(t){this.host=t}configure(t){this.supportsBytes=t.supportsBytes,this.maxConcurrent=t.isPhone?2:3,this.pageCacheCap=t.isPhone?12:24,this.trimLru(this.pageBytesCache,this.pageCacheCap)}async requestJson(t,r,o={}){try{let n=await this.host.serviceRequest({method:t,path:r,...o.query?{query:o.query}:{},...o.body!==void 0?{body:JSON.stringify(o.body)}:{}});if(n.status<200||n.status>=300)throw Rn(n.body,n.status);return JSON.parse(n.body)}catch(n){throw Br(n)}}bootstrap(){return this.requestJson("GET","/api/bootstrap")}browse(t){return this.requestJson("GET","/api/fs/browse",{query:t?{path:t}:void 0})}previewRoot(t,r){return this.requestJson("POST","/api/roots/preview",{body:{path:t,...r?{label:r}:{}}})}getRootBooks(t){return this.requestJson("GET","/api/roots/books",{query:{rootId:t}})}updateRootSelection(t,r){return this.requestJson("PUT","/api/roots/selection",{body:{rootId:t,excludedRelativePaths:r}})}excludeBook(t){return this.requestJson("POST","/api/books/exclude",{body:{bookId:t}})}addRoot(t,r,o){return this.requestJson("POST","/api/roots",{body:{path:t,...r?{label:r}:{},...o&&o.length>0?{excludedRelativePaths:o}:{}}})}removeRoot(t){return this.requestJson("DELETE","/api/roots",{query:{id:t}})}rescan(){return this.requestJson("POST","/api/library/rescan",{body:{}})}getBookDetail(t){return this.requestJson("GET","/api/books/detail",{query:{bookId:t}})}getChapterPages(t){return this.requestJson("GET","/api/chapters/pages",{query:{chapterId:t}})}saveProgress(t){return this.requestJson("PUT","/api/progress",{body:t})}updateBookMeta(t,r){return this.requestJson("PATCH","/api/books/meta",{body:{bookId:t,...r}})}updatePreferences(t){return this.requestJson("PATCH","/api/preferences",{body:t})}clearCache(t="all"){return this.clearMemoryCaches(),this.requestJson("POST","/api/cache/clear",{body:{scope:t}})}cancelPendingPages(){this.pageGeneration+=1;for(let t=this.queue.length-1;t>=0;t-=1){let r=this.queue[t];if(!r.isCover){this.queue.splice(t,1),this.queuedByKey.delete(r.key);let o=new me("CANCELLED",0,"Cancelled");for(let n of r.waiters)n.reject(o)}}}async fetchBinaryEndpoint(t,r,o){try{if(this.supportsBytes){let d=await this.host.serviceRequest({method:"GET",path:t,query:r,responseType:"bytes"});if(d.status<200||d.status>=300){let p=new TextDecoder().decode(d.bytes);throw Rn(p,d.status)}let i=Gr(d.bytes)??o;return{bytes:d.bytes,mime:i,byteLength:d.bytes.byteLength}}let n=await this.requestJson("GET",t,{query:{...r,encoding:"base64"}}),s=ni(n.base64),a=Gr(s)??n.mime??o;return{bytes:s,mime:a,byteLength:s.byteLength}}catch(n){throw Br(n)}}trimLru(t,r){for(;t.size>r;){let o=t.keys().next().value;if(o===void 0)break;t.delete(o)}}putCache(t,r,o){let n=t?this.coverBytesCache:this.pageBytesCache,s=t?this.coverCacheCap:this.pageCacheCap;n.has(r)&&n.delete(r),n.set(r,o),this.trimLru(n,s)}enqueue(t,r,o,n){let s=o?this.coverBytesCache:this.pageBytesCache,a=s.get(t);if(a)return s.delete(t),s.set(t,a),Promise.resolve(a);let d=this.inFlightByKey.get(t);if(d)return d;let i=this.queuedByKey.get(t);if(i)return r<i.priority&&(i.priority=r,this.sortQueue()),new Promise((g,m)=>{i.waiters.push({resolve:g,reject:m})});let p=this.pageGeneration;return new Promise((g,m)=>{let E={key:t,priority:r,generation:p,isCover:o,run:n,waiters:[{resolve:g,reject:m}]};this.queue.push(E),this.queuedByKey.set(t,E),this.sortQueue(),this.pump()})}sortQueue(){this.queue.sort((t,r)=>t.priority-r.priority)}pump(){for(;this.activeCount<this.maxConcurrent&&this.queue.length>0;){let t=this.queue.shift();if(this.queuedByKey.delete(t.key),!t.isCover&&t.generation!==this.pageGeneration){let o=new me("CANCELLED",0,"Cancelled");for(let n of t.waiters)n.reject(o);continue}this.activeCount+=1;let r=t.run().then(o=>(this.putCache(t.isCover,t.key,o),o)).finally(()=>{this.activeCount-=1,this.inFlightByKey.delete(t.key),this.pump()});this.inFlightByKey.set(t.key,r),r.then(o=>{for(let n of t.waiters)n.resolve(o)},o=>{let n=Br(o);for(let s of t.waiters)s.reject(n)})}}async loadPage(t,r,o,n,s=0){let a=`page:${t}:${r}:${o}`,d=await this.enqueue(a,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)),i=this.livePageUrls.get(a);return i||(i=URL.createObjectURL(new Blob([d.bytes],{type:d.mime})),this.livePageUrls.set(a,i)),{url:i,mime:d.mime,byteLength:d.byteLength,cacheKey:a}}preloadPage(t,r,o,n,s=1){let a=`page:${t}:${r}:${o}`;this.pageBytesCache.has(a)||this.enqueue(a,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)).catch(()=>{})}releasePageUrl(t){let r=this.livePageUrls.get(t);r&&(URL.revokeObjectURL(r),this.livePageUrls.delete(t))}revokeAllPageUrls(){for(let t of this.livePageUrls.values())URL.revokeObjectURL(t);this.livePageUrls.clear()}async loadCover(t,r,o=360){let n=`cover:${t}:${r}:${o}`,s=await this.enqueue(n,2,!0,()=>this.fetchBinaryEndpoint("/api/cover",{bookId:t,w:String(o)},"image/webp")),a=this.liveCoverUrls.get(n);return a||(a=URL.createObjectURL(new Blob([s.bytes],{type:s.mime})),this.liveCoverUrls.set(n,a)),{url:a,mime:s.mime,byteLength:s.byteLength,cacheKey:n}}clearMemoryCaches(){this.cancelPendingPages(),this.revokeAllPageUrls();for(let t of this.liveCoverUrls.values())URL.revokeObjectURL(t);this.liveCoverUrls.clear(),this.pageBytesCache.clear(),this.coverBytesCache.clear()}dispose(){this.clearMemoryCaches()}};function si(e){return typeof e=="string"&&e.trim().toLowerCase().startsWith("zh")?"zh-CN":"en"}function ii(e,t){return t?e.replace(/\{([a-zA-Z0-9_]+)\}/g,(r,o)=>{let n=t[o];return n===void 0?r:String(n)}):e}function Cn(e){let t="zh-CN";return{setLocale:s=>{let a=si(s);return a===t?!1:(t=a,!0)},getLocale:()=>t,t:(s,a)=>{let d=t==="en"?e[s]??s:s;return ii(d,a)}}}var ai={"\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026":"Connecting to OpenChamber\u2026","\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026":"Loading manga library\u2026",\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743:"Local service is not running or not approved","\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002":"Please enable and approve the local service in OpenChamber Settings \u2192 Extensions \u2192 Manga, then retry.",\u91CD\u8BD5\u8FDE\u63A5:"Retry",\u6F2B\u753B\u4E66\u67B6:"Manga Library","\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026":"Search title, chapter, PDF or subfolder\u2026",\u5168\u90E8:"All",\u5168\u90E8\u683C\u5F0F:"All Formats","\u4EC5\u770B PDF":"PDF",\u56FE\u7247\u76EE\u5F55:"Folder",\u5168\u90E8\u76EE\u5F55:"All Folders","\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026":"Filter subfolder\u2026",\u6839\u76EE\u5F55:"Root","\u5339\u914D\uFF1A{name}":"Matched: {name}","{count} \u4E2A PDF":"{count} PDF","{count} \u538B\u7F29\u5305":"{count} zip/rar","{count} \u5B50\u76EE\u5F55":"{count} dirs",\u6536\u85CF:"Favorites",\u6700\u8FD1\u9605\u8BFB:"Recent",\u540D\u79F0:"Title",\u6700\u8FD1\u66F4\u65B0:"Updated",\u5237\u65B0:"Refresh","\u5237\u65B0\u4E2D\u2026":"Refreshing\u2026",\u4E66\u5E93\u8BBE\u7F6E:"Library",\u9690\u79C1:"Privacy",\u9632\u7AA5\u4E2D:"Privacy On",\u9690\u79C1\u4E0E\u9632\u7AA5\u8BBE\u7F6E:"Privacy & Cover Masking","\u5F00\u542F\u5C01\u9762\u9A6C\u8D5B\u514B\uFF08\u9632\u7AA5\u6A21\u5F0F\uFF09":"Enable Cover Mosaic (Privacy Mode)",\u5C01\u9762\u906E\u7F69\u6837\u5F0F:"Cover Mask Style","\u771F\u50CF\u7D20\u9A6C\u8D5B\u514B\uFF08\u63A8\u8350\uFF09":"Pixel Mosaic (Recommended)",\u6BDB\u73BB\u7483\u6A21\u7CCA:"Frosted Blur","\u7EAF\u8272\u9690\u85CF\uFF08\u4E0D\u52A0\u8F7D\u5C01\u9762\uFF09":"Solid Hide (Skip Cover Load)","\u540C\u65F6\u8131\u654F\u4E66\u540D\uFF08\u4EC5\u4FDD\u7559\u9996\u5B57\uFF09":"Mask Book Titles (Keep First Char)","\u5F00\u542F\u540E\u4E66\u67B6\u3001\u7EE7\u7EED\u9605\u8BFB\u4E0E\u8BE6\u60C5\u5C01\u9762\u5747\u4F1A\u81EA\u52A8\u6253\u7801\uFF0C\u914D\u7F6E\u6301\u4E45\u4FDD\u5B58\u5728\u672C\u673A\u3002":"Masks covers across shelf, continue reading, and detail views. Saved persistently on host.",\u906E\u5C4F:"Hide",\u5DF2\u5F00\u542F\u4E34\u65F6\u906E\u5C4F:"Privacy Screen Active","\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB":"Tap anywhere or press H to resume",\u7EE7\u7EED\u9605\u8BFB:"Continue Reading",\u5168\u90E8\u6F2B\u753B:"All Comics",\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"No manga folders added yet","\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002":"Add local folders on your OpenChamber host (image folders, CBZ, CBR, PDF). Both desktop and phone can stream and read.",\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"Add Folder",\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B:"No matching comics",\u6E05\u9664\u7B5B\u9009:"Clear filters","{count} \u8BDD":"{count} ch","{count} \u9875":"{count}p","\u7B2C {page}/{total} \u9875":"P{page}/{total}",\u5DF2\u8BFB\u5B8C:"Finished",\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406:"Library & Cache",\u8FD4\u56DE:"Back",\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55:"Configured Library Roots","\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09":"Folder path (supports ~/)","\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga":"e.g. ~/Comics or /Volumes/Manga","\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09":"Display name (optional)",\u6D4F\u89C8\u76EE\u5F55:"Browse",\u6DFB\u52A0:"Add","\u6DFB\u52A0\u4E2D\u2026":"Adding\u2026",\u626B\u63CF\u5E76\u9009\u4E66:"Scan & Pick","\u626B\u63CF\u4E2D\u2026":"Scanning\u2026",\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0:"Add All Directly",\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66:"Scan & Pick Here",\u52FE\u9009\u4E66\u76EE:"Manage Books","\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})":"Save Selection ({selected}/{total})","\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})":"Add Selected ({selected}/{total})","\u4FDD\u5B58\u4E2D\u2026":"Saving\u2026","\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D":"Scan Result: Check Books to Include","\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D":"Manage Books: Check Books to Keep on Shelf",\u5168\u9009:"Select All","\u4EC5\u9009 PDF":"PDF Only","\u4EC5\u9009 PDF/\u538B\u7F29\u5305":"PDF & Archives",\u5168\u4E0D\u9009:"Clear All",\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6:"No readable comics found in this folder","\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09":"Updated selection: {books} books visible ({pdfs} PDF)","\u5DF2\u9690\u85CF {count} \u672C":"{count} hidden",\u79FB\u51FA\u4E66\u67B6:"Remove from Shelf","\u79FB\u51FA\u4E66\u67B6\uFF1F":"Remove from shelf?",\u786E\u8BA4\u79FB\u51FA:"Remove","\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D":'Removed "{title}" from shelf (files untouched; restore in Library Settings)',\u79FB\u9664:"Remove",\u786E\u8BA4\u79FB\u9664:"Confirm Remove",\u53D6\u6D88:"Cancel","\u4EC5\u4ECE\u4E66\u5E93\u5217\u8868\u79FB\u9664\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u4EFB\u4F55\u6F2B\u753B\u6587\u4EF6\u3002":"Only removes the folder from the library list. No files on disk are ever deleted.","\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002":"Saved in ~/.config/openchamber/manga/ so updates or reinstalls keep your folders and progress. Removing never deletes files on disk.",\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55:"Choose Library Folder",\u4E0A\u7EA7\u76EE\u5F55:"Parent",\u9009\u62E9\u5F53\u524D\u76EE\u5F55:"Select This Folder",\u9009\u5B9A\u5E76\u6DFB\u52A0:"Add This Folder",\u4EC5\u586B\u5165\u8DEF\u5F84:"Fill Path Only",\u524D\u5F80\u4E66\u67B6:"Open Shelf","\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09":'Added "{name}": found {books} comics ({pdfs} PDF)',"{books} \u672C \xB7 {pdfs} PDF":"{books} books \xB7 {pdfs} PDF","{books} \u672C":"{books} books",\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939:"No subfolders here",\u65E0\u8BFB\u53D6\u6743\u9650:"No read permission","\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B":"Format & Tailscale Capabilities",\u5C01\u9762\u7F13\u5B58:"Covers",\u9875\u9762\u7F13\u5B58:"Pages","CBR \u7F13\u5B58":"CBR Unpack",\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58:"Clear All Cache","\u6E05\u7406\u4E2D\u2026":"Clearing\u2026",\u7F13\u5B58\u5DF2\u6E05\u7406:"Cache cleared","\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09":"Detected {count} unsupported files (e.g. .cb7 / .epub)","\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB":"Poppler (pdfinfo/pdftoppm) not found on host; install poppler to read PDF comics","\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)":"Optimizer: cwebp (WebP)","\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)":"Optimizer: sips (JPEG)","\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09":"Optimizer: none (original passthrough)",\u5F00\u59CB\u9605\u8BFB:"Start Reading",\u5DF2\u6536\u85CF:"Favorited",\u7AE0\u8282\u76EE\u5F55:"Chapters",\u6B63\u5E8F:"Asc",\u5012\u5E8F:"Desc",\u4EC5\u770B\u672A\u8BFB:"Unread Only",\u6807\u4E3A\u5DF2\u8BFB:"Mark Read",\u6807\u4E3A\u672A\u8BFB:"Mark Unread",\u5DF2\u8BFB:"Read",\u5728\u8BFB:"Reading",\u672A\u8BFB:"Unread",\u76EE\u5F55:"Chapters",\u8BBE\u7F6E:"Settings",\u4E0A\u4E00\u8BDD:"Prev Ch",\u4E0B\u4E00\u8BDD:"Next Ch",\u4E0A\u4E00\u9875:"Prev",\u4E0B\u4E00\u9875:"Next","\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09":"Quality (This Device)","\u7701\u6D41 1080w":"Saver 1080w","\u5747\u8861 1600w":"Balanced 1600w",\u539F\u56FE:"Original","Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002":"Saver 1080w is recommended over Tailscale on phone. Stored per device.","\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09":"Reading Mode (Book)",\u6761\u6F2B\u7AD6\u6ED1:"Vertical Strip",\u9875\u6F2B\u7FFB\u9875:"Paged","\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09":"Page Direction","\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)":"Right to Left (Manga)",\u4ECE\u5DE6\u5230\u53F3:"Left to Right",\u753B\u9762\u9002\u5E94:"Fit Mode",\u9002\u5E94\u5BBD\u5EA6:"Fit Width",\u9002\u5E94\u9AD8\u5EA6:"Fit Height",\u5B8C\u6574\u663E\u793A:"Contain","\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09":"Double-Page Spread (Wide)",\u6761\u6F2B\u5BBD\u5EA6:"Strip Width",\u6697\u8272\u9605\u8BFB\u80CC\u666F:"Dark Reader Canvas",\u5C40\u90E8\u653E\u5927:"Zoom","\u8FD8\u539F 1\xD7":"Reset 1\xD7",\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E:"End of Chapter","\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}":"Next: {title}",\u5DF2\u662F\u6700\u540E\u4E00\u8BDD:"Last Chapter",\u8FD4\u56DE\u76EE\u5F55:"Back to Chapters",\u52A0\u8F7D\u5931\u8D25:"Failed to load",\u91CD\u8BD5:"Retry","\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875":"Synced from another device: {chapter} P{page}",\u8DF3\u8F6C:"Jump",\u5FFD\u7565:"Dismiss",\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247:"No readable images found in this chapter","\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875":"Tap left: Next \xB7 Center: HUD \xB7 Right: Prev","\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875":"Tap left: Prev \xB7 Center: HUD \xB7 Right: Next",\u5173\u95ED:"Close",\u672A\u77E5\u9519\u8BEF:"Unknown error"},xt=Cn(ai),l=xt.t;var kn=`/* openchamber-manga business layout and multi-device reader styles */

:root {
  --manga-inset-top: 0px;
  --manga-inset-right: 0px;
  --manga-inset-bottom: 0px;
  --manga-inset-left: 0px;
  --manga-surface-subtle: color-mix(in srgb, var(--oc-fg) 5%, var(--ext-bg));
  --manga-surface-hover: color-mix(in srgb, var(--oc-fg) 9%, var(--ext-bg));
  --manga-surface-elevated: color-mix(in srgb, var(--oc-bg) 94%, var(--oc-fg) 6%);
  --manga-hud-bg: color-mix(in srgb, var(--oc-bg) 90%, transparent);
  --manga-touch-min: 34px;
}

:root[data-manga-pointer="coarse"] {
  --manga-touch-min: 40px;
}

.manga-app {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  padding-top: var(--manga-inset-top);
  padding-right: var(--manga-inset-right);
  padding-bottom: var(--manga-inset-bottom);
  padding-left: var(--manga-inset-left);
}

.manga-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.manga-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  padding: 10px 12px;
  border-bottom: 1px solid var(--oc-border);
  flex-shrink: 0;
}

.manga-topbar-title {
  min-width: 0;
  flex: 1;
}

.manga-topbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.manga-h1 {
  margin: 0;
  font-size: var(--ext-text-title);
  font-weight: 600;
  line-height: 1.3;
  color: var(--oc-fg);
}

.manga-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-scroll-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.manga-center-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px 16px;
  text-align: center;
}

.manga-empty-wrap {
  padding: 16px 0;
}

.manga-notices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Shelf controls */
.manga-shelf-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-search-slot {
  width: 100%;
}

.manga-format-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.manga-fmt-chip {
  min-height: 28px;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--oc-border);
  background: var(--manga-surface-subtle);
  color: var(--oc-muted);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}

.manga-fmt-chip:hover {
  color: var(--oc-fg);
  border-color: color-mix(in srgb, var(--oc-primary) 50%, var(--oc-border));
}

.manga-fmt-chip.is-active {
  background: var(--oc-primary);
  border-color: transparent;
  color: var(--oc-primary-foreground, #fff);
}

.manga-subdir-slot {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
}

.manga-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.manga-filter-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  flex: 1 1 auto;
}

.manga-fav-filter-slot {
  flex: 0 0 auto;
}

.manga-sort-slot {
  flex: 0 0 auto;
  margin-left: auto;
}

.manga-filter-row .oc-sdk-btn[data-size="sm"],
.manga-filter-row .oc-sdk-trigger {
  height: 30px;
}

:root[data-manga-pointer="coarse"] .manga-filter-row .oc-sdk-btn[data-size="sm"],
:root[data-manga-pointer="coarse"] .manga-filter-row .oc-sdk-trigger {
  height: 36px;
}

@supports (container-type: inline-size) {
  @container (max-width: 340px) {
    .manga-subdir-slot {
      flex: 1 1 100%;
    }
    .manga-subdir-slot .oc-sdk-trigger {
      width: 100%;
      justify-content: space-between;
    }
  }
}

.manga-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-section-title {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--oc-muted);
  letter-spacing: 0.02em;
}

/* Continue reading strip */
.manga-recent-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.manga-recent-card {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 64px;
  padding: 8px;
  border: 1px solid var(--oc-border);
  border-radius: var(--oc-radius, 8px);
  background: var(--manga-surface-subtle);
  color: var(--oc-fg);
  text-align: left;
  cursor: pointer;
}

.manga-recent-card:hover {
  background: var(--manga-surface-hover);
}

.manga-recent-thumb {
  position: relative;
  width: 40px;
  height: 54px;
  border-radius: 4px;
  overflow: hidden;
  background: color-mix(in srgb, var(--oc-fg) 8%, transparent);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.manga-recent-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manga-progress-track {
  height: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--oc-fg) 12%, transparent);
  overflow: hidden;
}

.manga-progress-fill {
  height: 100%;
  background: var(--oc-primary);
}

/* Cover grid */
.manga-book-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@supports (container-type: inline-size) {
  @container (min-width: 440px) {
    .manga-book-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .manga-recent-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @container (min-width: 680px) {
    .manga-book-grid {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 14px;
    }
    .manga-recent-list {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .manga-scroll-body {
      padding: 16px;
    }
  }
}

@media (min-width: 720px) {
  .manga-book-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }
}

.manga-book-card {
  position: relative;
  border: 1px solid var(--oc-border);
  border-radius: var(--oc-radius, 8px);
  background: var(--manga-surface-subtle);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.manga-book-card:hover {
  border-color: color-mix(in srgb, var(--oc-primary) 50%, var(--oc-border));
}

.manga-book-open {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.manga-book-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4.2;
  background: color-mix(in srgb, var(--oc-fg) 7%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.manga-cover-fallback {
  font-size: 16px;
  font-weight: 600;
  color: var(--oc-muted);
  user-select: none;
}

.manga-cover-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 180ms ease-out;
}

.manga-cover-img.is-loaded {
  opacity: 1;
}

.manga-cover-img.is-mosaic-bitmap {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.is-privacy-blur .manga-cover-img,
.manga-cover-img.is-mosaic-fallback {
  filter: blur(18px);
  transform: scale(1.18);
}

.is-privacy-solid {
  background: color-mix(in srgb, var(--oc-fg) 10%, var(--ext-bg));
}

.is-privacy-solid .manga-cover-fallback {
  font-size: 20px;
  opacity: 0.72;
}

.manga-privacy-style-slot {
  max-width: 280px;
}

.manga-cover-badges {
  position: absolute;
  left: 6px;
  top: 6px;
  display: flex;
  gap: 4px;
  z-index: 2;
}

.manga-format-pill {
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  padding: 3px 5px;
  border-radius: 4px;
  background: rgba(15, 18, 24, 0.72);
  color: #f8fafc;
}

.manga-cover-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(0, 0, 0, 0.32);
  z-index: 2;
}

.manga-cover-progress-fill {
  height: 100%;
  background: var(--oc-primary);
}

.manga-card-corner-tools {
  position: absolute;
  right: 5px;
  top: 5px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 4px;
}

.manga-fav-btn,
.manga-remove-card-btn {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 0;
  background: rgba(15, 18, 24, 0.58);
  color: #e2e8f0;
  font-size: 14px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.manga-fav-btn.is-fav {
  color: #fbbf24;
  background: rgba(15, 18, 24, 0.78);
}

.manga-remove-card-btn:hover {
  background: rgba(220, 38, 38, 0.86);
  color: #fff;
}

.manga-card-confirm {
  padding: 6px 8px;
  border-top: 1px solid var(--oc-border);
  background: color-mix(in srgb, var(--oc-error) 8%, var(--ext-bg));
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.manga-card-confirm-label {
  font-size: 11px;
  color: var(--oc-error-text, var(--oc-fg));
  font-weight: 500;
}

.manga-card-confirm-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}

.manga-mini-btn {
  flex: 1;
  min-height: 26px;
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--oc-border);
  background: var(--ext-bg);
  color: var(--oc-fg);
  font-size: 11px;
  cursor: pointer;
}

.manga-mini-btn.is-danger {
  background: var(--oc-error, #dc2626);
  color: #fff;
  border-color: transparent;
}

.manga-book-meta {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.manga-card-title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--oc-fg);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.manga-card-sub {
  font-size: 11px;
  color: var(--oc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-card-folder {
  font-size: 10.5px;
  color: var(--oc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-card-match {
  font-size: 10.5px;
  color: var(--oc-primary-text, var(--oc-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Settings & folder browser */
.manga-settings-body {
  gap: 12px;
}

.manga-panel-card {
  border: 1px solid var(--oc-border);
  border-radius: var(--oc-radius, 8px);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--manga-surface-subtle);
}

.manga-root-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-root-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid var(--oc-border);
  background: var(--ext-bg);
}

.manga-root-info {
  min-width: 0;
  flex: 1;
}

.manga-root-label {
  font-weight: 600;
  font-size: 13px;
}

.manga-root-path {
  font-family: var(--oc-mono);
  font-size: 11px;
  color: var(--oc-muted);
  overflow-wrap: anywhere;
}

.manga-browser-box {
  border: 1px solid var(--oc-border);
  border-radius: 6px;
  padding: 10px;
  background: var(--ext-bg);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-browser-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.manga-inline-link {
  border: 0;
  background: transparent;
  color: var(--oc-primary-text, var(--oc-primary));
  cursor: pointer;
  padding: 4px 6px;
  font-size: 12px;
}

.manga-browser-path {
  font-family: var(--oc-mono);
  font-size: 11px;
  color: var(--oc-muted);
  overflow-wrap: anywhere;
}

.manga-browser-list {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manga-browser-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: var(--manga-touch-min);
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--oc-fg);
  text-align: left;
  cursor: pointer;
}

.manga-browser-item:hover:not(:disabled) {
  background: var(--manga-surface-hover);
}

.manga-browser-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.manga-browser-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-browser-hint {
  font-size: 11px;
  color: var(--oc-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

/* Scan-then-pick book checklist */
.manga-picker-box {
  border: 1px solid color-mix(in srgb, var(--oc-primary) 38%, var(--oc-border));
  border-radius: 8px;
  padding: 10px;
  background: var(--ext-bg);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-picker-quick {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.manga-picker-list {
  max-height: 280px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manga-picker-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid var(--oc-border);
  background: var(--manga-surface-subtle);
  cursor: pointer;
}

.manga-picker-row.is-checked {
  border-color: color-mix(in srgb, var(--oc-primary) 45%, var(--oc-border));
  background: color-mix(in srgb, var(--oc-primary) 7%, var(--ext-bg));
}

.manga-picker-checkbox {
  width: 16px;
  height: 16px;
  accent-color: var(--oc-primary);
  flex-shrink: 0;
  cursor: pointer;
}

.manga-picker-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.manga-picker-title {
  font-size: 12.5px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-picker-footer {
  padding-top: 4px;
  border-top: 1px solid var(--oc-border);
}

.manga-cap-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.manga-cap-pill {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--oc-border);
}

.manga-cap-pill.is-ok {
  color: var(--oc-success-text, var(--oc-fg));
  border-color: color-mix(in srgb, var(--oc-success) 32%, transparent);
  background: color-mix(in srgb, var(--oc-success) 9%, transparent);
}

.manga-cap-pill.is-warn {
  color: var(--oc-warning-text, var(--oc-fg));
  border-color: color-mix(in srgb, var(--oc-warning) 35%, transparent);
  background: color-mix(in srgb, var(--oc-warning) 10%, transparent);
}

.manga-cache-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.manga-cache-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid var(--oc-border);
  background: var(--ext-bg);
}

.manga-cache-value {
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
}

/* Book detail */
.manga-detail-hero {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.manga-detail-cover {
  position: relative;
  width: 92px;
  aspect-ratio: 3 / 4.2;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--oc-border);
  background: color-mix(in srgb, var(--oc-fg) 8%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.manga-detail-info {
  flex: 1;
  min-width: 170px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manga-detail-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.manga-detail-mode {
  max-width: 260px;
}

.manga-chapter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 4px;
  border-top: 1px solid var(--oc-border);
}

.manga-chapter-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.manga-chapter-row {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--oc-border);
  border-radius: 6px;
  background: var(--manga-surface-subtle);
  padding: 4px 8px 4px 4px;
}

.manga-chapter-row.is-current {
  border-color: var(--oc-primary);
  background: color-mix(in srgb, var(--oc-primary) 9%, var(--ext-bg));
}

.manga-chapter-row.is-read .manga-chapter-title {
  color: var(--oc-muted);
}

.manga-chapter-open {
  flex: 1;
  min-width: 0;
  min-height: var(--manga-touch-min);
  padding: 6px 8px;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.manga-chapter-title {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-chapter-mark {
  flex-shrink: 0;
  min-height: 30px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--oc-border);
  background: var(--ext-bg);
  color: var(--oc-muted);
  font-size: 11px;
  cursor: pointer;
}

.manga-chapter-mark:hover {
  color: var(--oc-fg);
  border-color: var(--oc-primary);
}

/* Reader */
.manga-reader-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  background: var(--ext-bg);
}

.manga-reader-shell.is-dark-canvas {
  background: #0d0f12;
  color: #f1f5f9;
}

.manga-reader-topbar,
.manga-reader-bottombar {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: var(--manga-hud-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-color: var(--oc-border);
  color: var(--oc-fg);
  transition: transform 180ms ease-out, opacity 180ms ease-out;
}

.manga-reader-topbar {
  top: 0;
  border-bottom: 1px solid var(--oc-border);
}

.manga-reader-bottombar {
  bottom: 0;
  border-top: 1px solid var(--oc-border);
}

.manga-reader-shell.hud-hidden .manga-reader-topbar {
  transform: translateY(-100%);
  opacity: 0;
  pointer-events: none;
}

.manga-reader-shell.hud-hidden .manga-reader-bottombar {
  transform: translateY(100%);
  opacity: 0;
  pointer-events: none;
}

.manga-reader-titles {
  flex: 1;
  min-width: 0;
}

.manga-reader-book {
  font-size: 12.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-reader-chapter {
  font-size: 11px;
  color: var(--oc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-hud-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.manga-hud-btn {
  min-height: var(--manga-touch-min);
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--oc-border);
  background: var(--manga-surface-elevated);
  color: var(--oc-fg);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}

.manga-hud-btn.is-primary {
  background: var(--oc-primary);
  color: var(--oc-primary-foreground, #fff);
  border-color: transparent;
}

.manga-hud-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.manga-slider-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manga-slider-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.manga-transfer-badge {
  color: var(--oc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manga-page-slider {
  width: 100%;
  accent-color: var(--oc-primary);
  cursor: pointer;
}

.manga-sync-banner-host {
  position: absolute;
  top: 56px;
  left: 10px;
  right: 10px;
  z-index: 25;
  pointer-events: none;
}

.manga-sync-banner {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--oc-primary);
  background: var(--oc-bg);
  color: var(--oc-fg);
  font-size: 12px;
}

.manga-reader-stage {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;
  display: flex;
}

.manga-reader-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--oc-muted);
  padding: 24px;
  text-align: center;
}

/* Strip mode */
.manga-strip-scroll {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
}

.manga-strip-column {
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 54px;
  padding-bottom: 84px;
}

.manga-strip-slot {
  position: relative;
  width: 100%;
  background: color-mix(in srgb, currentColor 6%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.manga-slot-num {
  font-size: 13px;
  color: var(--oc-muted);
  font-variant-numeric: tabular-nums;
}

.manga-strip-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}

.manga-chapter-end {
  width: 100%;
  padding: 28px 16px 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}

/* Paged mode */
.manga-paged-stage {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  touch-action: pan-y;
}

.manga-paged-stage.is-zoomed {
  align-items: flex-start;
  justify-content: flex-start;
  touch-action: pan-x pan-y;
}

.manga-paged-frame {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  max-width: 100%;
  max-height: 100%;
}

.manga-paged-stage.fit-width .manga-paged-frame {
  width: 100%;
  max-height: none;
  margin: auto 0;
}

.manga-paged-stage.fit-height .manga-paged-frame,
.manga-paged-stage.fit-contain .manga-paged-frame {
  height: 100%;
  width: 100%;
}

.manga-paged-stage.is-zoomed .manga-paged-frame {
  width: 175%;
  max-width: none;
  max-height: none;
  height: auto;
  margin: 0;
}

.manga-paged-item {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  flex: 1;
}

.manga-paged-img {
  display: block;
  user-select: none;
  -webkit-user-drag: none;
}

.manga-paged-stage.fit-width .manga-paged-img {
  width: 100%;
  height: auto;
}

.manga-paged-stage.fit-height .manga-paged-img {
  height: 100vh;
  max-height: 100%;
  width: auto;
  max-width: 100%;
  object-fit: contain;
}

.manga-paged-stage.fit-contain .manga-paged-img {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
}

.manga-paged-stage.is-zoomed .manga-paged-img {
  width: 100%;
  height: auto;
  max-width: none;
  max-height: none;
}

.manga-page-loading {
  font-size: 13px;
  color: var(--oc-muted);
  padding: 24px;
  font-variant-numeric: tabular-nums;
}

.manga-page-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  text-align: center;
  font-size: 12px;
  color: var(--oc-error-text, #f87171);
}

.manga-tap-hint {
  position: absolute;
  bottom: 72px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(15, 18, 24, 0.72);
  color: #e2e8f0;
  font-size: 11px;
  white-space: nowrap;
  pointer-events: none;
  max-width: 92%;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Reader slide-over drawer */
.manga-drawer-host {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 30;
}

.manga-drawer-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  pointer-events: auto;
}

.manga-drawer-sheet {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(320px, 88%);
  background: var(--oc-bg);
  color: var(--oc-fg);
  border-left: 1px solid var(--oc-border);
  display: flex;
  flex-direction: column;
  pointer-events: auto;
}

.manga-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--oc-border);
}

.manga-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.manga-drawer-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.manga-drawer-chapter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: var(--manga-touch-min);
  padding: 6px 10px;
  border: 1px solid var(--oc-border);
  border-radius: 6px;
  background: var(--manga-surface-subtle);
  color: var(--oc-fg);
  text-align: left;
  cursor: pointer;
}

.manga-drawer-chapter.is-current {
  border-color: var(--oc-primary);
  background: color-mix(in srgb, var(--oc-primary) 12%, var(--oc-bg));
  font-weight: 600;
}

.manga-setting-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.manga-setting-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--oc-fg);
}

/* Boss-key temporary privacy curtain inside reader */
.manga-privacy-curtain {
  position: absolute;
  inset: 0;
  z-index: 45;
  border: 0;
  margin: 0;
  padding: 24px;
  background: var(--ext-bg);
  color: var(--oc-fg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.manga-privacy-curtain-title {
  font-size: 15px;
  font-weight: 600;
}
`;function Ue(e,t){if(!t)return e;let r=[...e.trim()];return r.length===0?"***":r.length===1?"*":`${r[0]}***`}function di(e,t,r=12){let o=Math.max(6,Math.min(24,Math.round(r)));if(!e||!t||e<=0||t<=0)return{cols:o,rows:Math.round(o*1.4)};let n=t/e,s=Math.max(6,Math.min(36,Math.round(o*n)));return{cols:o,rows:s}}function yt(e){return e.privacyMode&&e.privacyStyle==="solid"}function At(e){return e.privacyMode?` is-privacy-${e.privacyStyle}`:""}function li(e,t=12){try{let{cols:r,rows:o}=di(e.naturalWidth,e.naturalHeight,t),n=document.createElement("canvas");n.width=r,n.height=o;let s=n.getContext("2d");if(!s)return null;s.imageSmoothingEnabled=!0,s.drawImage(e,0,0,r,o);let a=document.createElement("canvas"),d=16;a.width=r*d,a.height=o*d;let i=a.getContext("2d");return i?(i.imageSmoothingEnabled=!1,i.drawImage(n,0,0,r,o,0,0,a.width,a.height),a.toDataURL("image/png")):null}catch{return null}}function Ot(e,t,r,o,n){if(!r||o==="blur"){e.src=t,e.classList.add("is-loaded");return}if(o==="solid"){e.removeAttribute("src"),e.classList.remove("is-loaded");return}let s=new Image;s.decoding="async",s.onload=()=>{if(!n()||!e.isConnected)return;let a=li(s,12);a?(e.src=a,e.classList.add("is-loaded","is-mosaic-bitmap")):(e.src=t,e.classList.add("is-loaded","is-mosaic-fallback"))},s.onerror=()=>{},s.src=t}function q(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var Rt=class{root;client;callbacks;detail;globalPrefs;descending=!1;unreadOnly=!1;confirmingExclude=!1;disposables=[];disposed=!1;constructor(t,r,o,n,s){this.root=t,this.client=r,this.detail=o,this.globalPrefs=n,this.callbacks=s,this.render()}update(t,r){this.detail=t,this.globalPrefs=r,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}resolveResumeTarget(){let t=this.detail.chapters;if(t.length===0)return null;let r=this.detail.progress;if(r){let o=t.find(n=>n.id===r.chapterId);if(o){let n=r.position.kind==="pages"?r.position.pageIndex:0;return{chapter:o,pageIndex:n}}}return{chapter:t[0],pageIndex:0}}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let{book:t,chapters:r,progress:o,bookPrefs:n}=this.detail,s=this.globalPrefs.privacyMode&&this.globalPrefs.privacyMaskTitle,a=Ue(t.title,s),d=q("div","manga-view manga-detail");this.root.appendChild(d);let i=q("header","manga-topbar"),p=q("div"),g=V(p,{label:`\u2190 ${l("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>this.callbacks.onBack()});this.disposables.push(g),i.appendChild(p),i.appendChild(q("h1","manga-h1 manga-ellipsis",a)),d.appendChild(i);let m=q("div","manga-scroll-body");d.appendChild(m);let E=q("section","manga-detail-hero"),T=q("div",`manga-detail-cover${At(this.globalPrefs)}`);if(T.appendChild(q("span","manga-cover-fallback",this.globalPrefs.privacyMode&&this.globalPrefs.privacyStyle==="solid"?"\u{1F512}":a.slice(0,2))),t.hasCover&&!yt(this.globalPrefs)){let h=q("img","manga-cover-img");h.alt=a,T.appendChild(h),this.client.loadCover(t.id,t.coverSignature,360).then(S=>{this.disposed||!h.isConnected||Ot(h,S.url,this.globalPrefs.privacyMode,this.globalPrefs.privacyStyle,()=>!this.disposed)}).catch(()=>{})}E.appendChild(T);let x=q("div","manga-detail-info");x.appendChild(q("h2","manga-detail-title",a)),x.appendChild(q("div","ext-muted",`${l("{count} \u8BDD",{count:r.length})} \xB7 ${t.formats.map(h=>h.toUpperCase()).join(" / ")}`));let U=q("div","ext-actions manga-hero-actions"),A=this.resolveResumeTarget();if(A){let h=q("div"),S=V(h,{label:o?l("\u7EE7\u7EED\u9605\u8BFB"):l("\u5F00\u59CB\u9605\u8BFB"),size:"sm",onClick:()=>this.callbacks.onOpenChapter(A.chapter,A.pageIndex)});this.disposables.push(S),U.appendChild(h)}let P=q("div"),H=V(P,{label:t.favorite?`\u2605 ${l("\u5DF2\u6536\u85CF")}`:`\u2606 ${l("\u6536\u85CF")}`,size:"sm",variant:t.favorite?"secondary":"outline",onClick:()=>{this.callbacks.onUpdateBookPrefs({favorite:!t.favorite})}});if(this.disposables.push(H),U.appendChild(P),this.confirmingExclude){let h=q("div"),S=V(h,{label:l("\u786E\u8BA4\u79FB\u51FA"),size:"sm",variant:"destructive",onClick:()=>{this.confirmingExclude=!1,this.callbacks.onExcludeBook()}});this.disposables.push(S),U.appendChild(h);let C=q("div"),k=V(C,{label:l("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!1,this.render()}});this.disposables.push(k),U.appendChild(C)}else{let h=q("div"),S=V(h,{label:l("\u79FB\u51FA\u4E66\u67B6"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!0,this.render()}});this.disposables.push(S),U.appendChild(h)}x.appendChild(U);let L=q("div","manga-detail-mode"),F=n.readingMode??this.globalPrefs.defaultMode,K=n.readingDirection??this.globalPrefs.defaultDirection,ae=F==="strip"?"strip":K==="rtl"?"paged-rtl":"paged-ltr",Z=Te(L,{label:l("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:ae,options:[{id:"strip",label:l("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged-rtl",label:`${l("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${l("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")}`},{id:"paged-ltr",label:`${l("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${l("\u4ECE\u5DE6\u5230\u53F3")}`}],onChange:h=>{Z.update({value:h}),h==="strip"?this.callbacks.onUpdateBookPrefs({readingMode:"strip"}):h==="paged-rtl"?this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"rtl"}):this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"ltr"})}});this.disposables.push(Z),x.appendChild(L),E.appendChild(x),m.appendChild(E);let Y=q("div","manga-chapter-head");Y.appendChild(q("h2","manga-section-title",`${l("\u7AE0\u8282\u76EE\u5F55")} (${r.length})`));let Q=q("div","ext-actions"),ee=q("div"),X=V(ee,{label:this.descending?l("\u5012\u5E8F"):l("\u6B63\u5E8F"),size:"xs",variant:"outline",onClick:()=>{this.descending=!this.descending,this.render()}});this.disposables.push(X),Q.appendChild(ee);let O=q("div"),b=V(O,{label:l("\u4EC5\u770B\u672A\u8BFB"),size:"xs",variant:this.unreadOnly?"default":"outline",onClick:()=>{this.unreadOnly=!this.unreadOnly,this.render()}});this.disposables.push(b),Q.appendChild(O),Y.appendChild(Q),m.appendChild(Y);let R=r.filter(h=>!this.unreadOnly||!h.completed),ce=this.descending?[...R].reverse():R,J=q("div","manga-chapter-list");for(let h of ce){let S=o?.chapterId===h.id,C=q("div",`manga-chapter-row${S?" is-current":""}${h.completed?" is-read":""}`),k=q("button","manga-chapter-open");k.type="button",k.addEventListener("click",()=>{let W=S&&o?.position.kind==="pages"?o.position.pageIndex:h.lastPageIndex??0;this.callbacks.onOpenChapter(h,W)});let j=q("div","manga-chapter-info");j.appendChild(q("div","manga-chapter-title",h.title));let M=[h.format.toUpperCase()];h.pageCount!==null&&M.push(l("{count} \u9875",{count:h.pageCount})),h.completed?M.push(l("\u5DF2\u8BFB")):h.lastPageIndex!==null&&h.lastPageIndex>0?M.push(`P${h.lastPageIndex+1}`):S&&M.push(l("\u5728\u8BFB")),j.appendChild(q("div","ext-muted",M.join(" \xB7 "))),k.appendChild(j),C.appendChild(k);let he=q("button","manga-chapter-mark",h.completed?l("\u6807\u4E3A\u672A\u8BFB"):l("\u6807\u4E3A\u5DF2\u8BFB"));he.type="button",he.addEventListener("click",W=>{W.stopPropagation(),this.callbacks.onToggleChapterRead(h,!h.completed)}),C.appendChild(he),J.appendChild(C)}m.appendChild(J)}};function pi(e,t){if(!t)return!0;let r=t.indexOf(":");if(r<0)return!0;let o=t.slice(0,r),n=t.slice(r+1);return e.rootId!==o?!1:n?e.folderPath===n||e.folderPath.startsWith(`${n}/`):!0}function Pn(e,t){let r=t.query.trim().toLowerCase(),o=[];for(let n of e){if(t.favoritesOnly&&!n.favorite||t.format!=="all"&&!n.formats.includes(t.format)||!pi(n,t.subdirectoryKey))continue;if(!r){o.push({book:n,matchedChapterTitle:null});continue}let s=n.title.toLowerCase().includes(r),a=n.relativePath.toLowerCase().includes(r)||n.folderPath.toLowerCase().includes(r)||n.rootLabel.toLowerCase().includes(r),d=n.formats.some(p=>p.toLowerCase()===r),i=n.chapterTitles.find(p=>p.toLowerCase().includes(r))??null;(s||a||d||i!==null)&&o.push({book:n,matchedChapterTitle:i&&i.toLowerCase()!==n.title.toLowerCase()?i:null})}return o.sort((n,s)=>{if(t.sortBy==="recent"){let a=n.book.progress?.updatedAt??0,d=s.book.progress?.updatedAt??0;return a!==d?d-a:s.book.updatedAt-n.book.updatedAt}return t.sortBy==="updated"&&n.book.updatedAt!==s.book.updatedAt?s.book.updatedAt-n.book.updatedAt:n.book.title.localeCompare(s.book.title,void 0,{numeric:!0,sensitivity:"base"})}),o}function In(e){let t={all:e.length,pdf:0,cbz:0,cbr:0,folder:0};for(let r of e)for(let o of r.formats)t[o]+=1;return t}var Hr={folder:"DIR",cbz:"CBZ",cbr:"CBR",pdf:"PDF"};function f(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var Ct=class{root;client;callbacks;data;searchQuery="";favoritesOnly=!1;formatFilter="all";subdirectoryKey="";sortBy="recent";showSettings=!1;refreshing=!1;pathDraft="";labelDraft="";addingRoot=!1;previewLoading=!1;previewState=null;previewSelected=new Set;confirmingExcludeBookId=null;confirmingRemoveId=null;clearingCache=!1;browserState=null;browserLoading=!1;browserError=null;settingsError=null;settingsNotice=null;disposables=[];coverObserver=null;disposed=!1;constructor(t,r,o,n){this.root=t,this.client=r,this.data=o,this.callbacks=n,this.render()}updateData(t){this.data=t,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[],this.coverObserver&&(this.coverObserver.disconnect(),this.coverObserver=null)}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}filteredMatches(){return Pn(this.data.books,{query:this.searchQuery,favoritesOnly:this.favoritesOnly,format:this.formatFilter,subdirectoryKey:this.subdirectoryKey,sortBy:this.sortBy})}hasActiveFilters(){return!!(this.searchQuery.trim()||this.favoritesOnly||this.formatFilter!=="all"||this.subdirectoryKey)}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let t=f("div","manga-view manga-library");if(this.root.appendChild(t),this.showSettings){this.renderSettingsView(t);return}this.renderShelfView(t)}renderShelfView(t){let r=f("header","manga-topbar"),o=f("div","manga-topbar-title");o.appendChild(f("h1","manga-h1",l("\u6F2B\u753B\u4E66\u67B6"))),r.appendChild(o);let n=f("div","manga-topbar-actions"),s=f("div"),a=this.data.preferences.privacyMode,d=V(s,{label:a?`\u{1F512} ${l("\u9632\u7AA5\u4E2D")}`:l("\u9690\u79C1"),size:"sm",variant:a?"default":"ghost",onClick:()=>{this.callbacks.onUpdateGlobalPrefs({privacyMode:!a})}});this.disposables.push(d),n.appendChild(s);let i=f("div"),p=V(i,{label:this.refreshing?l("\u5237\u65B0\u4E2D\u2026"):l("\u5237\u65B0"),size:"sm",variant:"ghost",disabled:this.refreshing,onClick:()=>{this.refreshing||(this.refreshing=!0,this.render(),this.callbacks.onRefresh().finally(()=>{this.refreshing=!1,this.disposed||this.render()}))}});this.disposables.push(p),n.appendChild(i);let g=f("div"),m=V(g,{label:l("\u4E66\u5E93\u8BBE\u7F6E"),size:"sm",variant:"outline",onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}});this.disposables.push(m),n.appendChild(g),r.appendChild(n),t.appendChild(r);let E=f("div","manga-scroll-body");if(t.appendChild(E),this.renderNotices(E),this.data.roots.length===0){let X=f("div","manga-empty-wrap"),O=Ke(X,{title:l("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),body:l("\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002"),action:{label:l("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}}});this.disposables.push(O),E.appendChild(X);return}let T=f("div","manga-shelf-controls"),x=f("div","manga-search-slot"),U=Mr(x,{value:this.searchQuery,placeholder:l("\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026"),onChange:X=>{this.searchQuery=X,U.update({value:X}),this.renderShelfGridOnly(ee)}});this.disposables.push(U),T.appendChild(x);let A=In(this.data.books),P=f("div","manga-format-bar"),H=[{id:"all",label:l("\u5168\u90E8\u683C\u5F0F"),count:A.all},{id:"pdf",label:"PDF",count:A.pdf},{id:"cbz",label:"CBZ",count:A.cbz},{id:"cbr",label:"CBR",count:A.cbr},{id:"folder",label:l("\u56FE\u7247\u76EE\u5F55"),count:A.folder}];for(let X of H){if(X.id!=="all"&&X.id!=="pdf"&&X.count===0)continue;let O=f("button",`manga-fmt-chip${this.formatFilter===X.id?" is-active":""}`,`${X.label} (${X.count})`);O.type="button",O.addEventListener("click",()=>{this.formatFilter=X.id,this.render()}),P.appendChild(O)}T.appendChild(P);let L=f("div","manga-filter-row"),F=f("div","manga-filter-left");if(this.data.subdirectories&&this.data.subdirectories.length>0){let X=f("div","manga-subdir-slot"),O=this.data.roots.length>1,b=[{id:"",label:`${l("\u5168\u90E8\u76EE\u5F55")} (${this.data.books.length})`},...this.data.subdirectories.map(J=>{let h=J.path?O?`${J.rootLabel}/${J.path}`:J.path:O?`${J.rootLabel} (${l("\u6839\u76EE\u5F55")})`:l("\u6839\u76EE\u5F55"),S=J.pdfCount>0?`${J.bookCount} \xB7 ${J.pdfCount} PDF`:String(J.bookCount);return{id:J.key,label:`\u{1F4C1} ${h}`,hint:S}})],R=b.some(J=>J.id===this.subdirectoryKey)?this.subdirectoryKey:"";this.subdirectoryKey=R;let ce=Te(X,{value:this.subdirectoryKey,options:b,searchable:!0,searchPlaceholder:l("\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026"),onChange:J=>{this.subdirectoryKey=J,ce.update({value:J}),this.render()}});this.disposables.push(ce),F.appendChild(X)}let K=f("div","manga-fav-filter-slot"),ae=V(K,{label:this.favoritesOnly?`\u2605 ${l("\u6536\u85CF")}`:l("\u5168\u90E8"),size:"sm",variant:this.favoritesOnly?"default":"outline",onClick:()=>{this.favoritesOnly=!this.favoritesOnly,this.render()}});this.disposables.push(ae),F.appendChild(K),L.appendChild(F);let Z=f("div","manga-sort-slot"),Y=Te(Z,{value:this.sortBy,options:[{id:"recent",label:l("\u6700\u8FD1\u9605\u8BFB")},{id:"title",label:l("\u540D\u79F0")},{id:"updated",label:l("\u6700\u8FD1\u66F4\u65B0")}],onChange:X=>{this.sortBy=X,Y.update({value:X}),this.renderShelfGridOnly(ee)}});if(this.disposables.push(Y),L.appendChild(Z),T.appendChild(L),E.appendChild(T),this.data.recent.length>0&&!this.hasActiveFilters()){let X=f("section","manga-section");X.appendChild(f("h2","manga-section-title",l("\u7EE7\u7EED\u9605\u8BFB")));let O=f("div","manga-recent-list");for(let b of this.data.recent.slice(0,3))O.appendChild(this.createRecentCard(b));X.appendChild(O),E.appendChild(X)}let Q=f("section","manga-section");Q.appendChild(f("h2","manga-section-title",l("\u5168\u90E8\u6F2B\u753B")));let ee=f("div");Q.appendChild(ee),E.appendChild(Q),this.renderShelfGridOnly(ee)}renderNotices(t){let r=f("div","manga-notices"),o=!1;for(let n of this.data.warnings){o=!0;let s=f("div"),a=We(s,{tone:"warning",title:n.message});this.disposables.push(a),r.appendChild(s)}if(!this.data.capabilities.pdf&&this.data.books.some(n=>n.formats.includes("pdf"))){o=!0;let n=f("div"),s=We(n,{tone:"warning",title:l("\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB")});this.disposables.push(s),r.appendChild(n)}if(this.data.unsupportedCount>0){o=!0;let n=f("p","ext-notice",l("\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09",{count:this.data.unsupportedCount}));r.appendChild(n)}o&&t.appendChild(r)}ensureCoverObserver(){return this.coverObserver?this.coverObserver:(this.coverObserver=new IntersectionObserver(t=>{for(let r of t){if(!r.isIntersecting)continue;let o=r.target,n=o.dataset.bookId,s=o.dataset.coverSig;!n||!s||o.dataset.loaded==="1"||(o.dataset.loaded="1",this.coverObserver?.unobserve(o),this.client.loadCover(n,s,360).then(a=>{this.disposed||!o.isConnected||Ot(o,a.url,this.data.preferences.privacyMode,this.data.preferences.privacyStyle,()=>!this.disposed)}).catch(()=>{o.dataset.loaded="err"}))}},{rootMargin:"180px 0px"}),this.coverObserver)}displayBookTitle(t){let r=this.data.preferences;return Ue(t,r.privacyMode&&r.privacyMaskTitle)}attachLazyCover(t,r){let o=this.data.preferences,n=f("div",`${r}${At(o)}`),s=this.displayBookTitle(t.title),a=o.privacyMode&&o.privacyStyle==="solid"?"\u{1F512}":s.slice(0,2),d=f("span","manga-cover-fallback",a);if(n.appendChild(d),t.hasCover&&!yt(o)){let i=f("img","manga-cover-img");i.alt=s,i.decoding="async",i.dataset.bookId=t.id,i.dataset.coverSig=t.coverSignature,n.appendChild(i),this.ensureCoverObserver().observe(i)}return n}createRecentCard(t){let r=f("button","manga-recent-card");r.type="button",r.addEventListener("click",()=>this.callbacks.onContinueBook(t)),r.appendChild(this.attachLazyCover(t,"manga-recent-thumb"));let o=f("div","manga-recent-info");o.appendChild(f("div","manga-card-title",this.displayBookTitle(t.title)));let n=t.progress,s=[];if(n?.chapterTitle&&n.chapterTitle!==t.title&&s.push(this.displayBookTitle(n.chapterTitle)),n?.position.kind==="pages"&&n.position.totalPages>0&&s.push(l("\u7B2C {page}/{total} \u9875",{page:n.position.pageIndex+1,total:n.position.totalPages})),o.appendChild(f("div","manga-card-sub",s.join(" \xB7 ")||l("\u7EE7\u7EED\u9605\u8BFB"))),n?.position.kind==="pages"&&n.position.totalPages>0){let a=Math.min(100,Math.round((n.position.pageIndex+1)/n.position.totalPages*100)),d=f("div","manga-progress-track"),i=f("div","manga-progress-fill");i.style.width=`${a}%`,d.appendChild(i),o.appendChild(d)}return r.appendChild(o),r}renderShelfGridOnly(t){t.replaceChildren();let r=this.filteredMatches();if(r.length===0){let n=f("div","manga-empty-wrap"),s=Ke(n,{title:l("\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B"),action:this.hasActiveFilters()?{label:l("\u6E05\u9664\u7B5B\u9009"),onClick:()=>{this.searchQuery="",this.favoritesOnly=!1,this.formatFilter="all",this.subdirectoryKey="",this.render()}}:void 0});this.disposables.push(s),t.appendChild(n);return}let o=f("div","manga-book-grid");for(let n of r)o.appendChild(this.createBookCard(n.book,n.matchedChapterTitle));t.appendChild(o)}createBookCard(t,r){let o=f("div","manga-book-card"),n=f("button","manga-book-open");n.type="button",n.addEventListener("click",()=>this.callbacks.onOpenBook(t));let s=this.attachLazyCover(t,"manga-book-cover"),a=f("div","manga-cover-badges");for(let E of t.formats.slice(0,2))a.appendChild(f("span","manga-format-pill",Hr[E]));if(s.appendChild(a),t.progress?.position.kind==="pages"&&t.progress.position.totalPages>0){let E=Math.min(100,Math.round((t.progress.position.pageIndex+1)/t.progress.position.totalPages*100)),T=f("div","manga-cover-progress"),x=f("div","manga-cover-progress-fill");x.style.width=`${E}%`,T.appendChild(x),s.appendChild(T)}n.appendChild(s);let d=f("div","manga-book-meta");d.appendChild(f("div","manga-card-title",this.displayBookTitle(t.title)));let i=t.chapterCount>1?l("{count} \u8BDD",{count:t.chapterCount}):t.pageCount!==null?l("{count} \u9875",{count:t.pageCount}):Hr[t.formats[0]??"folder"];d.appendChild(f("div","manga-card-sub",i)),t.folderPath&&d.appendChild(f("div","manga-card-folder",`\u{1F4C1} ${t.folderPath}`)),r&&d.appendChild(f("div","manga-card-match",l("\u5339\u914D\uFF1A{name}",{name:r}))),n.appendChild(d),o.appendChild(n);let p=f("div","manga-card-corner-tools"),g=f("button",`manga-fav-btn${t.favorite?" is-fav":""}`,t.favorite?"\u2605":"\u2606");g.type="button",g.setAttribute("aria-label",l("\u6536\u85CF")),g.addEventListener("click",E=>{E.stopPropagation(),this.callbacks.onToggleFavorite(t)}),p.appendChild(g);let m=f("button","manga-remove-card-btn","\xD7");if(m.type="button",m.setAttribute("aria-label",l("\u79FB\u51FA\u4E66\u67B6")),m.title=l("\u79FB\u51FA\u4E66\u67B6"),m.addEventListener("click",E=>{E.stopPropagation(),this.confirmingExcludeBookId=this.confirmingExcludeBookId===t.id?null:t.id,this.render()}),p.appendChild(m),o.appendChild(p),this.confirmingExcludeBookId===t.id){let E=f("div","manga-card-confirm");E.appendChild(f("span","manga-card-confirm-label",l("\u79FB\u51FA\u4E66\u67B6\uFF1F")));let T=f("div","manga-card-confirm-btns"),x=f("button","manga-mini-btn is-danger",l("\u786E\u8BA4\u79FB\u51FA"));x.type="button",x.addEventListener("click",A=>{A.stopPropagation(),this.confirmingExcludeBookId=null,this.callbacks.onExcludeBook(t)});let U=f("button","manga-mini-btn",l("\u53D6\u6D88"));U.type="button",U.addEventListener("click",A=>{A.stopPropagation(),this.confirmingExcludeBookId=null,this.render()}),T.appendChild(x),T.appendChild(U),E.appendChild(T),o.appendChild(E)}return o}renderSettingsView(t){let r=f("header","manga-topbar"),o=f("div"),n=V(o,{label:`\u2190 ${l("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>{this.showSettings=!1,this.browserState=null,this.confirmingRemoveId=null,this.render()}});this.disposables.push(n),r.appendChild(o),r.appendChild(f("h1","manga-h1",l("\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406"))),t.appendChild(r);let s=f("div","manga-scroll-body manga-settings-body");if(t.appendChild(s),this.settingsError){let h=f("div"),S=We(h,{tone:"error",title:this.settingsError});this.disposables.push(S),s.appendChild(h)}if(this.settingsNotice){let h=f("div"),S=We(h,{tone:"success",title:this.settingsNotice,action:{label:l("\u524D\u5F80\u4E66\u67B6"),onClick:()=>{this.showSettings=!1,this.settingsNotice=null,this.browserState=null,this.render()}}});this.disposables.push(S),s.appendChild(h)}let a=f("section","manga-panel-card");a.appendChild(f("h2","manga-section-title",l("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));let d=f("div"),i=bt(d,{label:l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),placeholder:l("\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga"),value:this.pathDraft,mono:!0,onChange:h=>{this.pathDraft=h,i.update({value:h})}});d.addEventListener("keydown",h=>{h.key==="Enter"&&!h.isComposing&&h.keyCode!==229&&!this.addingRoot&&(h.preventDefault(),this.handleAddRoot())}),this.disposables.push(i),a.appendChild(d);let p=f("div"),g=bt(p,{label:l("\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09"),value:this.labelDraft,onChange:h=>{this.labelDraft=h,g.update({value:h})}});this.disposables.push(g),a.appendChild(p);let m=f("div","ext-actions"),E=f("div"),T=V(E,{label:this.previewLoading?l("\u626B\u63CF\u4E2D\u2026"):l("\u626B\u63CF\u5E76\u9009\u4E66"),size:"sm",disabled:this.previewLoading||this.addingRoot,onClick:()=>{this.handlePreviewRoot()}});this.disposables.push(T),m.appendChild(E);let x=f("div"),U=V(x,{label:this.addingRoot?l("\u6DFB\u52A0\u4E2D\u2026"):l("\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0"),size:"sm",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{this.handleAddRoot()}});this.disposables.push(U),m.appendChild(x);let A=f("div"),P=V(A,{label:l("\u6D4F\u89C8\u76EE\u5F55"),size:"sm",variant:"outline",disabled:this.browserLoading,onClick:()=>{this.openDirectoryBrowser(this.pathDraft.trim()||void 0)}});this.disposables.push(P),m.appendChild(A),a.appendChild(m),(this.browserState||this.browserLoading||this.browserError)&&a.appendChild(this.renderFolderBrowser()),this.previewState&&a.appendChild(this.renderBookPicker(this.previewState)),s.appendChild(a);let H=f("section","manga-panel-card");if(H.appendChild(f("h2","manga-section-title",l("\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55"))),H.appendChild(f("p","ext-muted",l("\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002"))),this.data.roots.length===0)H.appendChild(f("p","ext-muted",l("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));else{let h=f("div","manga-root-list");for(let S of this.data.roots){let C=this.data.books.filter($=>$.rootId===S.id),k=C.filter($=>$.formats.includes("pdf")).length,j=this.data.excludedCounts?.[S.id]??0,M=[k>0?l("{books} \u672C \xB7 {pdfs} PDF",{books:C.length,pdfs:k}):l("{books} \u672C",{books:C.length})];j>0&&M.push(l("\u5DF2\u9690\u85CF {count} \u672C",{count:j}));let he=f("div","manga-root-row"),W=f("div","manga-root-info");W.appendChild(f("div","manga-root-label",`${S.label} (${M.join(" \xB7 ")})`)),W.appendChild(f("div","manga-root-path",S.path)),he.appendChild(W);let z=f("div","ext-actions");if(this.confirmingRemoveId===S.id){let $=f("div"),ge=V($,{label:l("\u786E\u8BA4\u79FB\u9664"),size:"xs",variant:"destructive",onClick:()=>{this.handleRemoveRoot(S.id)}});this.disposables.push(ge),z.appendChild($);let be=f("div"),Le=V(be,{label:l("\u53D6\u6D88"),size:"xs",variant:"ghost",onClick:()=>{this.confirmingRemoveId=null,this.render()}});this.disposables.push(Le),z.appendChild(be)}else{let $=f("div"),ge=V($,{label:l("\u52FE\u9009\u4E66\u76EE"),size:"xs",variant:"outline",disabled:this.previewLoading,onClick:()=>{this.handleManageRootBooks(S.id)}});this.disposables.push(ge),z.appendChild($);let be=f("div"),Le=V(be,{label:l("\u79FB\u9664"),size:"xs",variant:"outline",onClick:()=>{this.confirmingRemoveId=S.id,this.render()}});this.disposables.push(Le),z.appendChild(be)}he.appendChild(z),h.appendChild(he)}H.appendChild(h)}s.appendChild(H);let L=f("section","manga-panel-card");L.appendChild(f("h2","manga-section-title",l("\u9690\u79C1\u4E0E\u9632\u7AA5\u8BBE\u7F6E"))),L.appendChild(f("p","ext-muted",l("\u5F00\u542F\u540E\u4E66\u67B6\u3001\u7EE7\u7EED\u9605\u8BFB\u4E0E\u8BE6\u60C5\u5C01\u9762\u5747\u4F1A\u81EA\u52A8\u6253\u7801\uFF0C\u914D\u7F6E\u6301\u4E45\u4FDD\u5B58\u5728\u672C\u673A\u3002")));let F=f("div"),K=we(F,{label:l("\u5F00\u542F\u5C01\u9762\u9A6C\u8D5B\u514B\uFF08\u9632\u7AA5\u6A21\u5F0F\uFF09"),checked:this.data.preferences.privacyMode,onChange:h=>{K.update({checked:h}),this.callbacks.onUpdateGlobalPrefs({privacyMode:h})}});this.disposables.push(K),L.appendChild(F);let ae=f("div","manga-privacy-style-slot"),Z=Te(ae,{label:l("\u5C01\u9762\u906E\u7F69\u6837\u5F0F"),value:this.data.preferences.privacyStyle,options:[{id:"mosaic",label:l("\u771F\u50CF\u7D20\u9A6C\u8D5B\u514B\uFF08\u63A8\u8350\uFF09")},{id:"blur",label:l("\u6BDB\u73BB\u7483\u6A21\u7CCA")},{id:"solid",label:l("\u7EAF\u8272\u9690\u85CF\uFF08\u4E0D\u52A0\u8F7D\u5C01\u9762\uFF09")}],onChange:h=>{let S=h;Z.update({value:S}),this.callbacks.onUpdateGlobalPrefs({privacyStyle:S})}});this.disposables.push(Z),L.appendChild(ae);let Y=f("div"),Q=we(Y,{label:l("\u540C\u65F6\u8131\u654F\u4E66\u540D\uFF08\u4EC5\u4FDD\u7559\u9996\u5B57\uFF09"),checked:this.data.preferences.privacyMaskTitle,onChange:h=>{Q.update({checked:h}),this.callbacks.onUpdateGlobalPrefs({privacyMaskTitle:h})}});this.disposables.push(Q),L.appendChild(Y),s.appendChild(L);let ee=f("section","manga-panel-card");ee.appendChild(f("h2","manga-section-title",`${l("\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B")} \xB7 v${this.data.version}`));let X=f("div","manga-cap-pills");X.appendChild(f("span","manga-cap-pill is-ok","CBZ / ZIP \u2713")),X.appendChild(f("span","manga-cap-pill is-ok","CBR (RAR4/5 WASM) \u2713")),X.appendChild(f("span",`manga-cap-pill ${this.data.capabilities.pdf?"is-ok":"is-warn"}`,this.data.capabilities.pdf?"PDF (Poppler) \u2713":"PDF (Poppler \u2717)"));let O=this.data.capabilities.imageOptimizer==="cwebp"?l("\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)"):this.data.capabilities.imageOptimizer==="sips"?l("\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)"):l("\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09");X.appendChild(f("span",`manga-cap-pill ${this.data.capabilities.imageOptimizer!=="none"?"is-ok":"is-warn"}`,O)),ee.appendChild(X);let b=this.data.cacheStats,R=f("div","manga-cache-grid");R.appendChild(this.createStatCell(l("\u5C01\u9762\u7F13\u5B58"),Me(b.thumbsBytes))),R.appendChild(this.createStatCell(l("\u9875\u9762\u7F13\u5B58"),Me(b.pagesBytes))),R.appendChild(this.createStatCell(l("CBR \u7F13\u5B58"),Me(b.cbrBytes))),ee.appendChild(R);let ce=f("div","ext-actions"),J=V(ce,{label:this.clearingCache?l("\u6E05\u7406\u4E2D\u2026"):l("\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58"),size:"sm",variant:"outline",disabled:this.clearingCache,onClick:()=>{this.handleClearCache()}});this.disposables.push(J),ee.appendChild(ce),s.appendChild(ee)}createStatCell(t,r){let o=f("div","manga-cache-cell");return o.appendChild(f("span","ext-muted",t)),o.appendChild(f("strong","manga-cache-value",r)),o}renderFolderBrowser(){let t=f("div","manga-browser-box"),r=f("div","manga-browser-head");r.appendChild(f("strong","",l("\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55")));let o=f("button","manga-inline-link",l("\u5173\u95ED"));if(o.type="button",o.addEventListener("click",()=>{this.browserState=null,this.browserError=null,this.render()}),r.appendChild(o),t.appendChild(r),this.browserError&&t.appendChild(f("p","ext-notice",this.browserError)),this.browserState){t.appendChild(f("div","manga-browser-path",this.browserState.currentPath));let n=f("div","ext-actions");if(this.browserState.parentPath){let m=f("div"),E=V(m,{label:`\u2191 ${l("\u4E0A\u7EA7\u76EE\u5F55")}`,size:"xs",variant:"outline",onClick:()=>{this.browserState?.parentPath&&this.openDirectoryBrowser(this.browserState.parentPath)}});this.disposables.push(E),n.appendChild(m)}let s=f("div"),a=V(s,{label:this.previewLoading?l("\u626B\u63CF\u4E2D\u2026"):l("\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66"),size:"xs",disabled:this.previewLoading||this.addingRoot,onClick:()=>{if(!this.browserState||this.previewLoading)return;let m=this.browserState.currentPath;this.pathDraft=m,this.browserState=null,this.handlePreviewRoot(m)}});this.disposables.push(a),n.appendChild(s);let d=f("div"),i=V(d,{label:this.addingRoot?l("\u6DFB\u52A0\u4E2D\u2026"):l("\u9009\u5B9A\u5E76\u6DFB\u52A0"),size:"xs",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{!this.browserState||this.addingRoot||this.handleAddRoot(this.browserState.currentPath)}});this.disposables.push(i),n.appendChild(d);let p=f("div"),g=V(p,{label:l("\u4EC5\u586B\u5165\u8DEF\u5F84"),size:"xs",variant:"ghost",onClick:()=>{this.browserState&&(this.pathDraft=this.browserState.currentPath,this.browserState=null,this.render())}});if(this.disposables.push(g),n.appendChild(p),t.appendChild(n),this.browserState.dirs.length===0)t.appendChild(f("p","ext-muted",l("\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939")));else{let m=f("div","manga-browser-list");for(let E of this.browserState.dirs){let T=f("button","manga-browser-item");if(T.type="button",T.disabled=!E.readable,T.appendChild(f("span","manga-browser-name",`\u{1F4C1} ${E.name}`)),!E.readable)T.appendChild(f("span","ext-muted",l("\u65E0\u8BFB\u53D6\u6743\u9650")));else{let x=[];E.pdfCount&&E.pdfCount>0&&x.push(l("{count} \u4E2A PDF",{count:E.pdfCount})),E.archiveCount&&E.archiveCount>0&&x.push(l("{count} \u538B\u7F29\u5305",{count:E.archiveCount})),E.subDirCount&&E.subDirCount>0&&x.push(l("{count} \u5B50\u76EE\u5F55",{count:E.subDirCount})),x.length>0&&T.appendChild(f("span","manga-browser-hint",x.join(" \xB7 ")))}T.addEventListener("click",()=>{this.openDirectoryBrowser(E.path)}),m.appendChild(T)}t.appendChild(m)}}return t}renderBookPicker(t){let r=f("div","manga-picker-box"),o=f("div","manga-browser-head");o.appendChild(f("strong","",t.rootId?l("\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D"):l("\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D")));let n=f("button","manga-inline-link",l("\u5173\u95ED"));if(n.type="button",n.addEventListener("click",()=>{this.previewState=null,this.previewSelected.clear(),this.render()}),o.appendChild(n),r.appendChild(o),r.appendChild(f("div","manga-browser-path",`${t.label} \xB7 ${t.path}`)),t.books.length===0)return r.appendChild(f("p","ext-muted",l("\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6"))),r;let s=f("div","manga-picker-quick"),a=(A,P)=>{let H=f("button","manga-fmt-chip",A);H.type="button",H.addEventListener("click",()=>{P(),this.render()}),s.appendChild(H)};a(l("\u5168\u9009"),()=>{this.previewSelected=new Set(t.books.map(A=>A.relativePath))}),a(l("\u4EC5\u9009 PDF"),()=>{this.previewSelected=new Set(t.books.filter(A=>A.formats.includes("pdf")).map(A=>A.relativePath))}),a(l("\u4EC5\u9009 PDF/\u538B\u7F29\u5305"),()=>{this.previewSelected=new Set(t.books.filter(A=>A.formats.some(P=>P==="pdf"||P==="cbz"||P==="cbr")).map(A=>A.relativePath))}),a(l("\u5168\u4E0D\u9009"),()=>{this.previewSelected.clear()}),r.appendChild(s);let d=f("div","manga-picker-list");for(let A of t.books){let P=this.previewSelected.has(A.relativePath),H=f("label",`manga-picker-row${P?" is-checked":""}`),L=document.createElement("input");L.type="checkbox",L.className="manga-picker-checkbox",L.checked=P,L.addEventListener("change",()=>{L.checked?this.previewSelected.add(A.relativePath):this.previewSelected.delete(A.relativePath),this.render()}),H.appendChild(L);let F=f("div","manga-picker-info");F.appendChild(f("div","manga-picker-title",A.title));let K=[A.formats.map(ae=>Hr[ae]).join("/"),l("{count} \u8BDD",{count:A.chapterCount})];A.folderPath&&K.push(`\u{1F4C1} ${A.folderPath}`),F.appendChild(f("div","ext-muted manga-ellipsis",K.join(" \xB7 "))),H.appendChild(F),d.appendChild(H)}r.appendChild(d);let i=f("div","ext-actions manga-picker-footer"),p=f("div"),g=this.previewSelected.size,m=t.books.length,E=this.addingRoot?l("\u4FDD\u5B58\u4E2D\u2026"):t.rootId?l("\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})",{selected:g,total:m}):l("\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})",{selected:g,total:m}),T=V(p,{label:E,size:"sm",disabled:this.addingRoot,onClick:()=>{this.handleCommitPreview()}});this.disposables.push(T),i.appendChild(p);let x=f("div"),U=V(x,{label:l("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.previewState=null,this.previewSelected.clear(),this.render()}});return this.disposables.push(U),i.appendChild(x),r.appendChild(i),r}async handlePreviewRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=this.data.roots.find(s=>s.path===r),n=o?await this.client.getRootBooks(o.id):await this.client.previewRoot(r,this.labelDraft.trim()||void 0);this.previewState=n,this.previewSelected=new Set(n.books.filter(s=>s.included).map(s=>s.relativePath))}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleManageRootBooks(t){this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let r=await this.client.getRootBooks(t);this.previewState=r,this.previewSelected=new Set(r.books.filter(o=>o.included).map(o=>o.relativePath))}catch(r){this.settingsError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleCommitPreview(){let t=this.previewState;if(!t)return;let r=t.books.filter(o=>!this.previewSelected.has(o.relativePath)).map(o=>o.relativePath);this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{if(t.rootId){let o=await this.client.updateRootSelection(t.rootId,r);this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===t.rootId),s=n.filter(d=>d.formats.includes("pdf")).length,a=l("\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09",{books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}else{let o=await this.client.addRoot(t.path,this.labelDraft.trim()||t.label,r);this.pathDraft="",this.labelDraft="",this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===o.root.id),s=n.filter(d=>d.formats.includes("pdf")).length,a=l("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}this.previewState=null,this.previewSelected.clear()}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async openDirectoryBrowser(t){this.browserLoading=!0,this.browserError=null,this.render();try{this.browserState=await this.client.browse(t)}catch(r){this.browserError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.browserLoading=!1,this.disposed||this.render()}}async handleAddRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=await this.client.addRoot(r,this.labelDraft.trim()||void 0);this.pathDraft="",this.labelDraft="",this.browserState=null,this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===o.root.id),s=n.filter(d=>d.formats.includes("pdf")).length,a=l("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async handleRemoveRoot(t){this.settingsError=null;try{let r=await this.client.removeRoot(t);this.confirmingRemoveId=null,this.data=r.bootstrap,this.callbacks.onBootstrapReplaced(r.bootstrap)}catch(r){this.settingsError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.disposed||this.render()}}async handleClearCache(){this.clearingCache=!0,this.render();try{let t=await this.client.clearCache("all");this.data={...this.data,cacheStats:t.cacheStats},this.callbacks.onBootstrapReplaced(this.data),this.callbacks.onToast("success",l("\u7F13\u5B58\u5DF2\u6E05\u7406"))}catch(t){this.settingsError=t instanceof Error?t.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.clearingCache=!1,this.disposed||this.render()}}};function Xr(e,t,r=4){if(t<=0)return{start:0,end:-1};let o=Math.max(0,Math.min(t-1,e)),n=Math.max(1,r);return{start:Math.max(0,o-n),end:Math.min(t-1,o+n)}}function wn(e){return!e.width||!e.height?!1:e.width>e.height*1.15}function Mn(e,t){if(e.length===0)return[];if(!t)return e.map((n,s)=>({groupIndex:s,pageIndices:[n.index]}));let r=[],o=0;for(e.length>1&&(r.push({groupIndex:r.length,pageIndices:[e[0].index]}),o=1);o<e.length;){let n=e[o],s=e[o+1];!s||wn(n)||wn(s)?(r.push({groupIndex:r.length,pageIndices:[n.index]}),o+=1):(r.push({groupIndex:r.length,pageIndices:[n.index,s.index]}),o+=2)}return r}function $r(e,t){if(e.length===0)return 0;for(let r=0;r<e.length;r+=1)if(e[r].pageIndices.includes(t))return r;return 0}function Un(e,t){return e<.3?t==="rtl"?"next":"prev":e>.7?t==="rtl"?"prev":"next":"toggle-ui"}function Ln(e,t,r=48){return Math.abs(e)<r?"none":e<0?t==="rtl"?"prev":"next":t==="rtl"?"next":"prev"}function Nn(e,t){switch(e){case"ArrowLeft":return t==="rtl"?"next":"prev";case"ArrowRight":return t==="rtl"?"prev":"next";case"PageDown":case" ":return"next";case"PageUp":return"prev";case"[":return"prev-chapter";case"]":return"next-chapter";case"Escape":return"toggle-ui";default:return"none"}}function Dn(e,t){return e.length<=1?[...e]:t==="rtl"?[...e].reverse():[...e]}function y(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}function Gn(e){return e==="image/webp"?"WebP":e==="image/jpeg"?"JPEG":e==="image/png"?"PNG":e==="image/gif"?"GIF":e==="image/avif"?"AVIF":"IMG"}var kt=class{root;client;opts;payload;chapters;bookPrefs;globalPrefs;devicePrefs;isPhone;isPageSurface;currentPage=0;currentScrollRatio=0;hudVisible=!0;activeDrawer="none";zoomed=!1;curtainActive=!1;curtainEl=null;lastTransferBadge="";remoteSyncNotice=null;disposables=[];stripSlots=new Map;stripScrollEl=null;pagedStageEl=null;hudRootEl=null;pageSliderEl=null;pageLabelEl=null;transferBadgeEl=null;syncBannerEl=null;drawerHostEl=null;saveTimer=null;scrollTrackRaf=0;lastTapTime=0;touchStartX=0;touchStartY=0;touchMoved=!1;disposed=!1;renderToken=0;onKeyDownBound;onResizeBound;constructor(t){this.opts=t,this.root=t.container,this.client=t.client,this.payload=t.payload,this.chapters=t.chapters,this.bookPrefs=t.bookPrefs,this.globalPrefs=t.globalPrefs,this.devicePrefs=t.devicePrefs,this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface;let r=Math.max(0,t.payload.pages.length-1);this.currentPage=Math.max(0,Math.min(r,t.initialPageIndex)),this.currentScrollRatio=t.initialScrollRatio??0,this.onKeyDownBound=o=>this.handleKeyDown(o),this.onResizeBound=()=>{this.effectiveMode()==="paged"&&this.renderPagedView()},window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("resize",this.onResizeBound),this.renderShell()}effectiveMode(){return this.bookPrefs.readingMode??this.globalPrefs.defaultMode}effectiveDirection(){return this.bookPrefs.readingDirection??this.globalPrefs.defaultDirection}effectiveFit(){return this.bookPrefs.fitMode??this.globalPrefs.defaultFit}effectiveSpread(){return this.isPhone||!this.isPageSurface||this.root.clientWidth<900?!1:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1}effectiveQuality(){return this.devicePrefs.quality}effectiveDarkCanvas(){return this.devicePrefs.darkCanvas??this.globalPrefs.darkCanvas}effectiveStripWidthPct(){return this.isPageSurface?this.devicePrefs.stripMaxWidthPct??this.globalPrefs.stripMaxWidthPct:100}updateContext(t){let r=this.isPhone!==t.isPhone||this.isPageSurface!==t.isPageSurface;this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface,r&&!this.disposed&&this.renderShell()}notifyRemoteProgress(t,r,o){let n=this.payload.progress?.updatedAt??0;if(o<=n||t===this.payload.chapter.id&&Math.abs(r-this.currentPage)<=1)return;let s=this.chapters.find(a=>a.id===t);this.remoteSyncNotice={chapterId:t,chapterTitle:s?.title??this.payload.chapter.title,pageIndex:r},this.renderSyncBanner()}rerender(){this.disposed||this.renderShell()}flushProgressNow(){this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),this.persistProgress()}dispose(){this.disposed=!0,this.flushProgressNow(),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("resize",this.onResizeBound),this.scrollTrackRaf&&cancelAnimationFrame(this.scrollTrackRaf),this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),this.root.replaceChildren()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}releaseAllStripUrls(){for(let t of this.stripSlots.values())t.cacheKey&&(this.client.releasePageUrl(t.cacheKey),t.cacheKey=null),t.img=null;this.stripSlots.clear()}renderShell(){this.renderToken+=1,this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.root.replaceChildren();let t=this.effectiveMode(),r=this.effectiveDarkCanvas(),o=y("div",`manga-reader-shell${r?" is-dark-canvas":""}${this.hudVisible?" hud-visible":" hud-hidden"}${this.zoomed?" is-zoomed":""}`);this.hudRootEl=o,this.root.appendChild(o);let n=y("header","manga-reader-topbar"),s=y("button","manga-hud-btn",`\u2190 ${l("\u8FD4\u56DE")}`);s.type="button",s.addEventListener("click",()=>{this.flushProgressNow(),this.opts.onBack()}),n.appendChild(s);let a=this.globalPrefs.privacyMode&&this.globalPrefs.privacyMaskTitle,d=y("div","manga-reader-titles");d.appendChild(y("div","manga-reader-book",Ue(this.payload.bookTitle,a))),this.payload.chapter.title!==this.payload.bookTitle&&d.appendChild(y("div","manga-reader-chapter",Ue(this.payload.chapter.title,a))),n.appendChild(d);let i=y("div","manga-hud-group"),p=y("button","manga-hud-btn",l("\u906E\u5C4F"));if(p.type="button",p.title=l("\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB"),p.addEventListener("click",()=>{this.setCurtainActive(!0)}),i.appendChild(p),t==="paged"){let Y=y("button","manga-hud-btn",this.zoomed?l("\u8FD8\u539F 1\xD7"):l("\u5C40\u90E8\u653E\u5927"));Y.type="button",Y.addEventListener("click",()=>{this.zoomed=!this.zoomed,this.renderShell()}),i.appendChild(Y)}let g=y("button","manga-hud-btn",l("\u76EE\u5F55"));g.type="button",g.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="chapters"?"none":"chapters",this.renderDrawer()}),i.appendChild(g);let m=y("button","manga-hud-btn",l("\u8BBE\u7F6E"));m.type="button",m.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="settings"?"none":"settings",this.renderDrawer()}),i.appendChild(m),n.appendChild(i),o.appendChild(n);let E=y("div","manga-sync-banner-host");this.syncBannerEl=E,o.appendChild(E),this.renderSyncBanner();let T=y("div","manga-reader-stage");if(o.appendChild(T),this.payload.pages.length===0){let Y=y("div","manga-reader-empty",l("\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247"));T.appendChild(Y)}else t==="strip"?this.mountStripMode(T):this.mountPagedMode(T);let x=y("footer","manga-reader-bottombar"),U=y("button","manga-hud-btn",l("\u4E0A\u4E00\u8BDD"));U.type="button",U.disabled=!this.payload.prevChapterId,U.addEventListener("click",()=>{this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0))}),x.appendChild(U);let A=y("div","manga-slider-wrap"),P=y("div","manga-slider-meta"),H=y("span","manga-page-counter",this.formatPageCounter());this.pageLabelEl=H,P.appendChild(H);let L=y("span","manga-transfer-badge",this.lastTransferBadge);this.transferBadgeEl=L,P.appendChild(L),A.appendChild(P);let F=document.createElement("input");F.type="range",F.className="manga-page-slider",F.min="0",F.max=String(Math.max(0,this.payload.pages.length-1)),F.value=String(this.currentPage),F.setAttribute("aria-label",l("\u7B2C {page}/{total} \u9875",{page:this.currentPage+1,total:this.payload.pages.length})),F.addEventListener("input",()=>{let Y=Number(F.value);Number.isInteger(Y)&&this.jumpToPage(Y,!1)}),F.addEventListener("change",()=>{this.scheduleProgressSave(!0)}),this.pageSliderEl=F,A.appendChild(F),x.appendChild(A);let K=y("button","manga-hud-btn",l("\u4E0B\u4E00\u8BDD"));K.type="button",K.disabled=!this.payload.nextChapterId,K.addEventListener("click",()=>{this.payload.nextChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0))}),x.appendChild(K),o.appendChild(x);let ae=y("div","manga-drawer-host");this.drawerHostEl=ae,o.appendChild(ae),this.renderDrawer();let Z=y("button","manga-privacy-curtain");Z.type="button",Z.hidden=!this.curtainActive,Z.appendChild(y("div","manga-privacy-curtain-title",`\u{1F512} ${l("\u5DF2\u5F00\u542F\u4E34\u65F6\u906E\u5C4F")}`)),Z.appendChild(y("div","ext-muted",l("\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB"))),Z.addEventListener("click",()=>{this.setCurtainActive(!1)}),this.curtainEl=Z,o.appendChild(Z)}setCurtainActive(t){this.curtainActive=t,this.curtainEl&&(this.curtainEl.hidden=!t)}formatPageCounter(){let t=this.payload.pages.length;return t===0?"0 / 0":`${this.currentPage+1} / ${t}`}updateHudMeta(){this.pageLabelEl&&(this.pageLabelEl.textContent=this.formatPageCounter()),this.pageSliderEl&&this.pageSliderEl.value!==String(this.currentPage)&&(this.pageSliderEl.value=String(this.currentPage)),this.transferBadgeEl&&(this.transferBadgeEl.textContent=this.lastTransferBadge)}setHudVisible(t){this.hudVisible=t,this.hudRootEl&&(this.hudRootEl.classList.toggle("hud-visible",t),this.hudRootEl.classList.toggle("hud-hidden",!t))}toggleHud(){if(this.activeDrawer!=="none"){this.activeDrawer="none",this.renderDrawer();return}this.setHudVisible(!this.hudVisible)}renderSyncBanner(){if(!this.syncBannerEl||(this.syncBannerEl.replaceChildren(),!this.remoteSyncNotice))return;let t=this.remoteSyncNotice,r=y("div","manga-sync-banner");r.appendChild(y("span","manga-sync-text",l("\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875",{chapter:t.chapterTitle,page:t.pageIndex+1})));let o=y("div","ext-actions"),n=y("button","manga-hud-btn is-primary",l("\u8DF3\u8F6C"));n.type="button",n.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner(),t.chapterId===this.payload.chapter.id?this.jumpToPage(t.pageIndex,!0):this.opts.onSelectChapter(t.chapterId,t.pageIndex)});let s=y("button","manga-hud-btn",l("\u5FFD\u7565"));s.type="button",s.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner()}),o.appendChild(n),o.appendChild(s),r.appendChild(o),this.syncBannerEl.appendChild(r)}mountStripMode(t){let r=y("div","manga-strip-scroll");this.stripScrollEl=r,t.appendChild(r);let o=y("div","manga-strip-column"),n=this.effectiveStripWidthPct();this.isPageSurface&&n<100&&(o.style.maxWidth=`${Math.round(n/100*1120)}px`),r.appendChild(o);for(let d of this.payload.pages){let i=y("div","manga-strip-slot");i.dataset.pageIndex=String(d.index);let p=d.width&&d.height&&d.width>0&&d.height>0?`${d.width} / ${d.height}`:"720 / 1024";i.style.aspectRatio=p,i.appendChild(y("span","manga-slot-num",`${d.index+1}`)),o.appendChild(i),this.stripSlots.set(d.index,{slot:i,img:null,cacheKey:null,loading:!1})}let s=y("div","manga-chapter-end");s.appendChild(y("div","ext-muted",l("\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E")));let a=this.payload.nextChapterId?this.chapters.find(d=>d.id===this.payload.nextChapterId):null;if(a){let d=y("div"),i=V(d,{label:l("\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}",{title:a.title}),size:"sm",onClick:()=>{this.flushProgressNow(),this.opts.onSelectChapter(a.id,0)}});this.disposables.push(i),s.appendChild(d)}else{s.appendChild(y("div","manga-card-title",l("\u5DF2\u662F\u6700\u540E\u4E00\u8BDD")));let d=y("div"),i=V(d,{label:l("\u8FD4\u56DE\u76EE\u5F55"),size:"sm",variant:"outline",onClick:()=>{this.flushProgressNow(),this.opts.onBack()}});this.disposables.push(i),s.appendChild(d)}o.appendChild(s),r.addEventListener("click",d=>{d.target?.closest("button, a, input, select")||this.toggleHud()}),r.addEventListener("scroll",()=>{this.scrollTrackRaf||(this.scrollTrackRaf=requestAnimationFrame(()=>{this.scrollTrackRaf=0,this.syncStripCurrentPageFromScroll()}))},{passive:!0}),requestAnimationFrame(()=>{this.disposed||(this.scrollStripToPage(this.currentPage,this.currentScrollRatio),this.updateStripVirtualWindow())})}scrollStripToPage(t,r=0){let o=this.stripScrollEl,n=this.stripSlots.get(t);if(!o||!n)return;let s=n.slot.offsetTop+Math.round(n.slot.offsetHeight*Math.max(0,Math.min(.95,r)));o.scrollTop=Math.max(0,s)}syncStripCurrentPageFromScroll(){let t=this.stripScrollEl;if(!t||this.payload.pages.length===0)return;let r=t.scrollTop+Math.min(180,t.clientHeight*.28),o=0,n=this.payload.pages.length-1,s=0;for(;o<=n;){let d=o+n>>1,i=this.stripSlots.get(d);if(!i)break;i.slot.offsetTop<=r?(s=d,o=d+1):n=d-1}let a=this.stripSlots.get(s)?.slot;if(a&&a.offsetHeight>0){let d=Math.max(0,t.scrollTop-a.offsetTop);this.currentScrollRatio=Math.max(0,Math.min(.99,d/a.offsetHeight))}s!==this.currentPage?(this.currentPage=s,this.updateHudMeta(),this.updateStripVirtualWindow(),this.scheduleProgressSave(!1)):this.scheduleProgressSave(!1)}updateStripVirtualWindow(){let t=this.payload.pages.length,r=this.isPhone?3:4,o=Xr(this.currentPage,t,r),n=this.effectiveQuality(),s=this.renderToken;for(let[i,p]of this.stripSlots.entries())(i<o.start||i>o.end)&&(p.img&&(p.img.remove(),p.img=null),p.cacheKey&&(this.client.releasePageUrl(p.cacheKey),p.cacheKey=null),p.loading=!1,p.slot.classList.remove("has-image","has-error"));let a=[];for(let i=o.start;i<=o.end;i+=1)a.push(i);a.sort((i,p)=>Math.abs(i-this.currentPage)-Math.abs(p-this.currentPage));for(let i of a){let p=this.stripSlots.get(i),g=this.payload.pages[i];if(!p||!g||p.img||p.loading)continue;p.loading=!0;let m=Math.abs(i-this.currentPage),E=m===0?0:m<=2?1:3;this.client.loadPage(this.payload.chapter.id,i,n,g.mime,E).then(T=>{if(this.disposed||s!==this.renderToken)return;p.loading=!1;let x=Xr(this.currentPage,t,r);if(i<x.start||i>x.end){this.client.releasePageUrl(T.cacheKey);return}this.mountStripImage(i,p,T),i===this.currentPage&&(this.lastTransferBadge=`${Gn(T.mime)} \xB7 ${Me(T.byteLength)}`,this.updateHudMeta())}).catch(T=>{p.loading=!1,!(this.disposed||s!==this.renderToken)&&(T instanceof me&&T.code==="CANCELLED"||this.mountStripError(i,p,T instanceof Error?T.message:l("\u52A0\u8F7D\u5931\u8D25")))})}let d=this.globalPrefs.preloadCount;for(let i=1;i<=d;i+=1){let p=o.end+i,g=this.payload.pages[p];g&&this.client.preloadPage(this.payload.chapter.id,p,n,g.mime,3)}}mountStripImage(t,r,o){let n=y("img","manga-strip-img");n.alt=`Page ${t+1}`,n.decoding="async",n.src=o.url,n.addEventListener("load",()=>{n.naturalWidth>0&&n.naturalHeight>0&&(r.slot.style.aspectRatio=`${n.naturalWidth} / ${n.naturalHeight}`)}),r.slot.replaceChildren(n),r.slot.classList.add("has-image"),r.slot.classList.remove("has-error"),r.img=n,r.cacheKey=o.cacheKey}mountStripError(t,r,o){r.slot.classList.add("has-error");let n=y("div","manga-page-error");n.appendChild(y("div","",`${l("\u52A0\u8F7D\u5931\u8D25")} (P${t+1}): ${o}`));let s=y("button","manga-hud-btn",l("\u91CD\u8BD5"));s.type="button",s.addEventListener("click",a=>{a.stopPropagation(),r.slot.replaceChildren(y("span","manga-slot-num",`${t+1}`)),r.slot.classList.remove("has-error"),this.updateStripVirtualWindow()}),n.appendChild(s),r.slot.replaceChildren(n)}currentSpreadGroups(){return Mn(this.payload.pages,this.effectiveSpread())}mountPagedMode(t){let r=y("div",`manga-paged-stage fit-${this.effectiveFit()}${this.zoomed?" is-zoomed":""}`);this.pagedStageEl=r,t.appendChild(r),r.addEventListener("touchstart",o=>{o.touches.length===1&&(this.touchStartX=o.touches[0].clientX,this.touchStartY=o.touches[0].clientY,this.touchMoved=!1)},{passive:!0}),r.addEventListener("touchmove",o=>{if(o.touches.length!==1)return;let n=Math.abs(o.touches[0].clientX-this.touchStartX),s=Math.abs(o.touches[0].clientY-this.touchStartY);(n>12||s>12)&&(this.touchMoved=!0)},{passive:!0}),r.addEventListener("touchend",o=>{if(this.zoomed||o.changedTouches.length!==1)return;let n=o.changedTouches[0].clientX-this.touchStartX,s=o.changedTouches[0].clientY-this.touchStartY;if(Math.abs(n)>Math.abs(s)*1.25){let a=Ln(n,this.effectiveDirection(),48);if(a==="next"){this.stepPaged(1);return}if(a==="prev"){this.stepPaged(-1);return}}}),r.addEventListener("click",o=>{if(o.target?.closest("button, a, input, select"))return;if(this.touchMoved){this.touchMoved=!1;return}let s=Date.now();if(s-this.lastTapTime<280){this.lastTapTime=0,this.zoomed=!this.zoomed,this.renderShell();return}if(this.lastTapTime=s,this.zoomed){this.toggleHud();return}let a=r.getBoundingClientRect(),d=a.width>0?(o.clientX-a.left)/a.width:.5,i=Un(d,this.effectiveDirection());i==="next"?this.stepPaged(1):i==="prev"?this.stepPaged(-1):this.toggleHud()}),this.renderPagedView()}renderPagedView(){let t=this.pagedStageEl;if(!t||this.disposed)return;let r=++this.renderToken;this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),t.replaceChildren();let o=this.currentSpreadGroups();if(o.length===0)return;let n=$r(o,this.currentPage),s=o[n],a=Dn(s.pageIndices,this.effectiveDirection()),d=this.effectiveQuality(),i=y("div",`manga-paged-frame${a.length>1?" is-spread":""}`);t.appendChild(i);let p=0,g="";for(let U of a){let A=this.payload.pages[U];if(!A)continue;let P=y("div","manga-paged-item");P.appendChild(y("div","manga-page-loading",`${U+1} / ${this.payload.pages.length}`)),i.appendChild(P),this.client.loadPage(this.payload.chapter.id,U,d,A.mime,0).then(H=>{if(this.disposed||r!==this.renderToken)return;let L=y("img","manga-paged-img");L.alt=`Page ${U+1}`,L.decoding="async",L.src=H.url,P.replaceChildren(L),p+=H.byteLength,g=H.mime,this.lastTransferBadge=`${Gn(g)} \xB7 ${Me(p)}`,this.updateHudMeta()}).catch(H=>{if(this.disposed||r!==this.renderToken||H instanceof me&&H.code==="CANCELLED")return;let L=y("div","manga-page-error");L.appendChild(y("div","",`${l("\u52A0\u8F7D\u5931\u8D25")}: ${H instanceof Error?H.message:l("\u672A\u77E5\u9519\u8BEF")}`));let F=y("button","manga-hud-btn",l("\u91CD\u8BD5"));F.type="button",F.addEventListener("click",K=>{K.stopPropagation(),this.renderPagedView()}),L.appendChild(F),P.replaceChildren(L)})}if(this.hudVisible&&!this.zoomed){let U=y("div","manga-tap-hint",this.effectiveDirection()==="rtl"?l("\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875"):l("\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875"));t.appendChild(U)}let m=Math.max(...s.pageIndices),E=Math.min(...s.pageIndices),T=Math.max(1,this.globalPrefs.preloadCount);for(let U=1;U<=T;U+=1){let A=this.payload.pages[m+U];A&&this.client.preloadPage(this.payload.chapter.id,A.index,d,A.mime,1)}let x=this.payload.pages[E-1];x&&this.client.preloadPage(this.payload.chapter.id,x.index,d,x.mime,3),this.updateHudMeta()}stepPaged(t){let r=this.currentSpreadGroups();if(r.length===0)return;let n=$r(r,this.currentPage)+t;if(n<0){this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0));return}if(n>=r.length){this.payload.nextChapterId?(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0)):this.setHudVisible(!0);return}this.currentPage=r[n].pageIndices[0],this.currentScrollRatio=0,this.renderPagedView(),this.scheduleProgressSave(!1)}jumpToPage(t,r){let o=Math.max(0,this.payload.pages.length-1),n=Math.max(0,Math.min(o,t));this.currentPage=n,this.currentScrollRatio=0,this.updateHudMeta(),this.effectiveMode()==="strip"?(this.scrollStripToPage(n,0),this.updateStripVirtualWindow()):this.renderPagedView(),this.scheduleProgressSave(r)}handleKeyDown(t){if(this.disposed||t.isComposing||t.keyCode===229)return;let r=t.target;if(r&&(r.tagName==="INPUT"||r.tagName==="TEXTAREA"||r.tagName==="SELECT"))return;if(t.key==="h"||t.key==="H"){t.preventDefault(),this.setCurtainActive(!this.curtainActive);return}if(this.curtainActive){t.key==="Escape"&&(t.preventDefault(),this.setCurtainActive(!1));return}let o=Nn(t.key,this.effectiveDirection());if(o!=="none"){if(o==="toggle-ui"){t.preventDefault(),this.toggleHud();return}if(o==="prev-chapter"&&this.payload.prevChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0);return}if(o==="next-chapter"&&this.payload.nextChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0);return}this.effectiveMode()==="paged"&&(o==="next"?(t.preventDefault(),this.stepPaged(1)):o==="prev"&&(t.preventDefault(),this.stepPaged(-1)))}}renderDrawer(){if(!this.drawerHostEl||(this.drawerHostEl.replaceChildren(),this.activeDrawer==="none"))return;let t=y("div","manga-drawer-backdrop");t.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),this.drawerHostEl.appendChild(t);let r=y("aside","manga-drawer-sheet"),o=y("div","manga-drawer-head");o.appendChild(y("strong","",this.activeDrawer==="chapters"?l("\u7AE0\u8282\u76EE\u5F55"):l("\u8BBE\u7F6E")));let n=y("button","manga-hud-btn",l("\u5173\u95ED"));n.type="button",n.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),o.appendChild(n),r.appendChild(o);let s=y("div","manga-drawer-body");this.activeDrawer==="chapters"?this.renderChaptersDrawer(s):this.renderSettingsDrawer(s),r.appendChild(s),this.drawerHostEl.appendChild(r)}renderChaptersDrawer(t){let r=y("div","manga-drawer-list");for(let o of this.chapters){let n=o.id===this.payload.chapter.id,s=y("button",`manga-drawer-chapter${n?" is-current":""}`);s.type="button",s.appendChild(y("span","manga-ellipsis",o.title)),s.appendChild(y("span","ext-muted",o.format.toUpperCase())),s.addEventListener("click",()=>{this.activeDrawer="none",n?this.renderDrawer():(this.flushProgressNow(),this.opts.onSelectChapter(o.id,o.lastPageIndex??0))}),r.appendChild(s)}t.appendChild(r)}renderSettingsDrawer(t){let r=y("div","manga-setting-group"),o=Te(r,{label:l("\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09"),value:this.effectiveQuality(),options:[{id:"saver",label:l("\u7701\u6D41 1080w")},{id:"balanced",label:l("\u5747\u8861 1600w")},{id:"original",label:l("\u539F\u56FE")}],onChange:i=>{let p=i;o.update({value:p}),this.devicePrefs={...this.devicePrefs,quality:p},this.opts.onUpdateDevicePrefs({quality:p}),this.renderShell()}});this.disposables.push(o),r.appendChild(y("p","ext-muted",l("Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002"))),t.appendChild(r);let n=y("div","manga-setting-group"),s=Te(n,{label:l("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:this.effectiveMode(),options:[{id:"strip",label:l("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged",label:l("\u9875\u6F2B\u7FFB\u9875")}],onChange:i=>{let p=i;s.update({value:p}),this.bookPrefs={...this.bookPrefs,readingMode:p},this.zoomed=!1,this.opts.onUpdateBookPrefs({readingMode:p}),this.renderShell()}});if(this.disposables.push(s),t.appendChild(n),this.effectiveMode()==="paged"){let i=y("div","manga-setting-group"),p=Te(i,{label:l("\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09"),value:this.effectiveDirection(),options:[{id:"rtl",label:l("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")},{id:"ltr",label:l("\u4ECE\u5DE6\u5230\u53F3")}],onChange:E=>{let T=E;p.update({value:T}),this.bookPrefs={...this.bookPrefs,readingDirection:T},this.opts.onUpdateBookPrefs({readingDirection:T}),this.renderPagedView()}});this.disposables.push(p),t.appendChild(i);let g=y("div","manga-setting-group"),m=Te(g,{label:l("\u753B\u9762\u9002\u5E94"),value:this.effectiveFit(),options:[{id:"width",label:l("\u9002\u5E94\u5BBD\u5EA6")},{id:"height",label:l("\u9002\u5E94\u9AD8\u5EA6")},{id:"contain",label:l("\u5B8C\u6574\u663E\u793A")}],onChange:E=>{let T=E;m.update({value:T}),this.bookPrefs={...this.bookPrefs,fitMode:T},this.opts.onUpdateBookPrefs({fitMode:T}),this.renderShell()}});if(this.disposables.push(m),t.appendChild(g),!this.isPhone&&this.isPageSurface){let E=y("div","manga-setting-group"),T=we(E,{label:l("\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09"),checked:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1,onChange:x=>{T.update({checked:x}),this.bookPrefs={...this.bookPrefs,spreadMode:x},this.opts.onUpdateBookPrefs({spreadMode:x}),this.renderPagedView()}});this.disposables.push(T),t.appendChild(E)}}else if(this.isPageSurface){let i=y("div","manga-setting-group"),p=this.effectiveStripWidthPct(),g=y("div","manga-setting-label",`${l("\u6761\u6F2B\u5BBD\u5EA6")} (${p}%)`);i.appendChild(g);let m=document.createElement("input");m.type="range",m.min="55",m.max="100",m.step="5",m.value=String(p),m.className="manga-page-slider",m.addEventListener("input",()=>{let E=Number(m.value);g.textContent=`${l("\u6761\u6F2B\u5BBD\u5EA6")} (${E}%)`,this.devicePrefs={...this.devicePrefs,stripMaxWidthPct:E};let T=this.root.querySelector(".manga-strip-column");T&&(T.style.maxWidth=E<100?`${Math.round(E/100*1120)}px`:"")}),m.addEventListener("change",()=>{this.opts.onUpdateDevicePrefs({stripMaxWidthPct:Number(m.value)})}),i.appendChild(m),t.appendChild(i)}let a=y("div","manga-setting-group"),d=we(a,{label:l("\u6697\u8272\u9605\u8BFB\u80CC\u666F"),checked:this.effectiveDarkCanvas(),onChange:i=>{d.update({checked:i}),this.devicePrefs={...this.devicePrefs,darkCanvas:i},this.opts.onUpdateDevicePrefs({darkCanvas:i}),this.opts.onUpdateGlobalPrefs({darkCanvas:i}),this.hudRootEl?.classList.toggle("is-dark-canvas",i)}});this.disposables.push(d),t.appendChild(a)}scheduleProgressSave(t){if(this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),t){this.persistProgress();return}this.saveTimer=setTimeout(()=>{this.saveTimer=null,this.persistProgress()},800)}async persistProgress(){if(this.payload.pages.length===0)return;let t=Date.now();try{let r=await this.client.saveProgress({bookId:this.payload.bookId,chapterId:this.payload.chapter.id,position:{kind:"pages",pageIndex:this.currentPage,totalPages:this.payload.pages.length,scrollRatio:this.effectiveMode()==="strip"?Math.round(this.currentScrollRatio*1e3)/1e3:0},updatedAt:t});this.payload.progress=r.progress,this.opts.onProgressSaved(r.progress),!r.accepted&&r.progress.position.kind==="pages"&&(this.remoteSyncNotice={chapterId:r.progress.chapterId,chapterTitle:r.progress.chapterTitle,pageIndex:r.progress.position.pageIndex},this.renderSyncBanner())}catch{}}};function Bn(e){return new kt(e)}var Hn="device_reader_prefs_v1";function ui(){if(document.getElementById("openchamber-manga-styles"))return;let e=document.createElement("style");e.id="openchamber-manga-styles",e.textContent=`${An}
${kn}`,document.head.appendChild(e)}function hi(e){let t=document.documentElement,r=e.device,o=r?.formFactor==="phone"||!r&&window.innerWidth<=430,n=r?.pointer??(o?"coarse":"fine"),s=e.surface==="page";t.dataset.mangaFormFactor=r?.formFactor??(o?"phone":"desktop"),t.dataset.mangaPointer=n,t.dataset.mangaSurface=e.surface;let a=r?.insets??{top:0,right:0,bottom:0,left:0};return t.style.setProperty("--manga-inset-top",`${Math.max(0,Math.round(a.top))}px`),t.style.setProperty("--manga-inset-right",`${Math.max(0,Math.round(a.right))}px`),t.style.setProperty("--manga-inset-bottom",`${Math.max(0,Math.round(a.bottom))}px`),t.style.setProperty("--manga-inset-left",`${Math.max(0,Math.round(a.left))}px`),{isPhone:o,isPageSurface:s}}function Xn(e){return{quality:e?"saver":"balanced"}}function fi(e,t){if(!e||typeof e!="object"||Array.isArray(e))return t;let r=e;return{quality:r.quality==="saver"||r.quality==="balanced"||r.quality==="original"?r.quality:t.quality,...r.readingMode==="strip"||r.readingMode==="paged"?{readingMode:r.readingMode}:{},...typeof r.darkCanvas=="boolean"?{darkCanvas:r.darkCanvas}:{},...typeof r.spreadMode=="boolean"?{spreadMode:r.spreadMode}:{},...typeof r.stripMaxWidthPct=="number"&&Number.isFinite(r.stripMaxWidthPct)?{stripMaxWidthPct:Math.max(55,Math.min(100,Math.round(r.stripMaxWidthPct)))}:{}}}function gi(){ui(),On(document),xt.setLocale(navigator.language);let e=document.getElementById("root");if(!e)return;e.className="ext ext-container manga-app";let t=vr(),r=new vt(t),o=!1,n=!1,s=!1,a=!1,d="loading",i=null,p=null,g=Xn(!1),m=null,E=null,T=null,x=null,U=null,A=null,P=0,H=()=>{E&&(E.dispose(),E=null),T&&(T.dispose(),T=null),x&&(x.dispose(),x=null,U=null),A&&(A.dispose(),A=null),e.replaceChildren()},L=h=>{H(),d="loading";let S=document.createElement("div");S.className="manga-center-state",A=Dr(S,{label:h}),e.appendChild(S)},F=(h,S)=>{H(),d="error",m={title:h,body:S};let C=document.createElement("div");C.className="manga-center-state",A=Ke(C,{title:h,body:S,action:{label:l("\u91CD\u8BD5\u8FDE\u63A5"),onClick:()=>{J()}}}),e.appendChild(C)},K=(h,S)=>{t.toast({kind:h,message:S}).catch(()=>{})},ae=async()=>{let h=Xn(s);if(!n){g=h;return}try{let S=await t.storage.get(Hn,{scope:"device"});g=fi(S,h)}catch{g=h}},Z=async h=>{if(g={...g,...h},!!n)try{await t.storage.set(Hn,{quality:g.quality,...g.readingMode?{readingMode:g.readingMode}:{},...g.darkCanvas!==void 0?{darkCanvas:g.darkCanvas}:{},...g.spreadMode!==void 0?{spreadMode:g.spreadMode}:{},...g.stripMaxWidthPct!==void 0?{stripMaxWidthPct:g.stripMaxWidthPct}:{}},{scope:"device"})}catch{}},Y=h=>{if(i){let S=i.books.map(k=>k.id===h.bookId?{...k,progress:h}:k),C=S.filter(k=>k.progress!==null).sort((k,j)=>(j.progress?.updatedAt??0)-(k.progress?.updatedAt??0)).slice(0,6);i={...i,books:S,recent:C}}if(p&&p.book.id===h.bookId){let S=new Set(h.completedChapterIds);p={...p,progress:h,book:{...p.book,progress:h},chapters:p.chapters.map(C=>({...C,completed:S.has(C.id),lastPageIndex:typeof h.chapterPages[C.id]=="number"?h.chapterPages[C.id]:C.lastPageIndex}))}}},Q=()=>{if(!i){J();return}H(),d="library",E=new Ct(e,r,i,{onOpenBook:h=>{b(h)},onContinueBook:h=>{R(h)},onToggleFavorite:h=>{X(h)},onExcludeBook:async h=>{await ee(h)},onUpdateGlobalPrefs:async h=>{try{let S=await r.updatePreferences(h);i&&(i={...i,preferences:S.preferences},E?.updateData(i))}catch(S){K("error",S instanceof Error?S.message:l("\u672A\u77E5\u9519\u8BEF"))}},onRefresh:async()=>{try{let h=await r.rescan();i=h,E?.updateData(h)}catch(h){K("error",h instanceof Error?h.message:l("\u672A\u77E5\u9519\u8BEF"))}},onBootstrapReplaced:h=>{i=h},onToast:K})},ee=async h=>{try{let S=await r.excludeBook(h.id);i=S.bootstrap,K("info",l("\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D",{title:S.excludedTitle})),d==="detail"?(p=null,Q()):E?.updateData(S.bootstrap)}catch(S){K("error",S instanceof Error?S.message:l("\u672A\u77E5\u9519\u8BEF"))}},X=async h=>{try{let S=await r.updateBookMeta(h.id,{favorite:!h.favorite});if(i){let C=i.books.map(k=>k.id===h.id?{...k,favorite:S.bookPrefs.favorite===!0,bookPrefs:S.bookPrefs}:k);i={...i,books:C},E?.updateData(i)}}catch(S){K("error",S instanceof Error?S.message:l("\u672A\u77E5\u9519\u8BEF"))}},O=h=>{p=h,H(),d="detail";let S=i?.preferences??Ye;T=new Rt(e,r,h,S,{onBack:()=>Q(),onOpenChapter:(C,k)=>{ce(h,C,k)},onUpdateBookPrefs:async C=>{try{let k=await r.updateBookMeta(h.book.id,C),j={...h,bookPrefs:k.bookPrefs,book:{...h.book,favorite:k.bookPrefs.favorite===!0,bookPrefs:k.bookPrefs}};p=j,i&&(i={...i,books:i.books.map(M=>M.id===h.book.id?j.book:M)}),T?.update(j,i?.preferences??Ye)}catch(k){K("error",k instanceof Error?k.message:l("\u672A\u77E5\u9519\u8BEF"))}},onToggleChapterRead:async(C,k)=>{try{let j=await r.saveProgress({bookId:h.book.id,chapterId:C.id,position:{kind:"pages",pageIndex:k?Math.max(0,(C.pageCount??1)-1):0,totalPages:C.pageCount??1},completed:k,updatedAt:Date.now(),force:!0});Y(j.progress),p&&T?.update(p,i?.preferences??Ye)}catch(j){K("error",j instanceof Error?j.message:l("\u672A\u77E5\u9519\u8BEF"))}},onExcludeBook:async()=>{await ee(h.book)}})},b=async h=>{let S=++P;L(h.title);try{let C=await r.getBookDetail(h.id);if(S!==P)return;if(C.chapters.length===1){let k=C.chapters[0],j=C.progress?.chapterId===k.id&&C.progress.position.kind==="pages"?C.progress.position.pageIndex:0,M=C.progress?.chapterId===k.id&&C.progress.position.kind==="pages"?C.progress.position.scrollRatio:0;await ce(C,k,j,M);return}O(C)}catch(C){if(S!==P)return;K("error",C instanceof Error?C.message:l("\u52A0\u8F7D\u5931\u8D25")),Q()}},R=async h=>{let S=++P;L(h.title);try{let C=await r.getBookDetail(h.id);if(S!==P)return;let k=C.progress,j=(k?C.chapters.find(W=>W.id===k.chapterId):null)??C.chapters[0];if(!j){O(C);return}let M=k?.chapterId===j.id&&k.position.kind==="pages"?k.position.pageIndex:0,he=k?.chapterId===j.id&&k.position.kind==="pages"?k.position.scrollRatio:0;await ce(C,j,M,he)}catch(C){if(S!==P)return;K("error",C instanceof Error?C.message:l("\u52A0\u8F7D\u5931\u8D25")),Q()}},ce=async(h,S,C,k=0)=>{let j=++P;p=h,L(S.title);try{let M=await r.getChapterPages(S.id);if(j!==P)return;let he=C,W=k;M.progress&&M.progress.chapterId===S.id&&M.progress.position.kind==="pages"&&C===0&&(he=M.progress.position.pageIndex,W=M.progress.position.scrollRatio??0),H(),d="reader",U=h.book.id,x=Bn({container:e,client:r,payload:M,chapters:h.chapters,initialPageIndex:he,initialScrollRatio:W,bookPrefs:h.bookPrefs,globalPrefs:i?.preferences??Ye,devicePrefs:g,isPhone:s,isPageSurface:a,onBack:()=>{h.chapters.length>1&&p?O(p):Q()},onSelectChapter:(z,$)=>{let ge=(p??h).chapters.find(be=>be.id===z);ge&&ce(p??h,ge,$,0)},onUpdateBookPrefs:async z=>{let $=await r.updateBookMeta(h.book.id,z);p&&p.book.id===h.book.id&&(p={...p,bookPrefs:$.bookPrefs,book:{...p.book,bookPrefs:$.bookPrefs}}),i&&(i={...i,books:i.books.map(ge=>ge.id===h.book.id?{...ge,bookPrefs:$.bookPrefs}:ge)})},onUpdateGlobalPrefs:async z=>{let $=await r.updatePreferences(z);i&&(i={...i,preferences:$.preferences})},onUpdateDevicePrefs:Z,onProgressSaved:z=>{Y(z)}})}catch(M){if(j!==P)return;K("error",M instanceof Error?M.message:l("\u52A0\u8F7D\u5931\u8D25")),h.chapters.length>1?O(h):Q()}},J=async()=>{L(l("\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026"));try{await ae(),i=await r.bootstrap(),Q()}catch(h){if(h instanceof me&&(h.code==="NO_SERVICE"||h.code==="DISABLED")){F(l("\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743"),l("\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002"));return}F(l("\u52A0\u8F7D\u5931\u8D25"),h instanceof Error?h.message:l("\u672A\u77E5\u9519\u8BEF"))}};L(l("\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026")),t.onReady(h=>{xr(h,document.documentElement);let S=xt.setLocale(h.locale),C=hi(h);if(s=C.isPhone,a=C.isPageSurface,n=h.features?.deviceStorage===!0,r.configure({supportsBytes:h.features?.serviceBytes===!0,isPhone:s}),!o){o=!0,J();return}x?.updateContext({isPhone:s,isPageSurface:a}),S&&(d==="library"?E?.rerender():d==="detail"?T?.rerender():d==="reader"?x?.rerender():d==="error"&&m&&F(m.title,m.body))}),t.onServiceEvent(h=>{if(h.topic!=="progress-updated"||!h.data||typeof h.data!="object"||Array.isArray(h.data))return;let S=h.data,C=typeof S.bookId=="string"?S.bookId:"",k=typeof S.chapterId=="string"?S.chapterId:"",j=typeof S.pageIndex=="number"?S.pageIndex:0,M=typeof S.updatedAt=="number"?S.updatedAt:0;!C||!k||(d==="reader"&&x&&U===C?x.notifyRemoteProgress(k,j,M):d==="library"&&o&&r.bootstrap().then(he=>{i=he,d==="library"&&E?.updateData(he)}).catch(()=>{}))}),document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){x?.flushProgressNow();return}if(o&&d==="reader"&&U&&x){let h=U;r.getBookDetail(h).then(S=>{S.progress&&S.progress.position.kind==="pages"&&x?.notifyRemoteProgress(S.progress.chapterId,S.progress.position.pageIndex,S.progress.updatedAt)}).catch(()=>{})}})}gi();})();
