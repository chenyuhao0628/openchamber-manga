"use strict";(()=>{var G="openchamber.sdk";var it="data-oc-scrolling",Bt=`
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
:hover, [${it}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${it}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${it}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${it}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function Ht(e){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var qn=`(${Ht.toString()})(document);`;var x=class extends Error{code;constructor(t,r){super(r),this.name="HostRequestError",this.code=t}},oe=(e,t=1024)=>{if(!e.trim()||e.length>t)throw new x("HOST_REJECTED",`Identity must contain 1 to ${t} characters.`)};var Zr=8e3,eo=192e3,to=12e4;var Jn=e=>{let t=[],r=0,o=0;return{push:n=>{for(t.push(n),o+=n.length;o-r>e&&t.length>1;){let s=t.shift();o-=s?.length??0,r=0}},pull:n=>{let s=0;for(;s<n.length&&t.length>0;){let a=t[0],l=Math.min(n.length-s,a.length-r);n.set(a.subarray(r,r+l),s),s+=l,r+=l,r>=a.length&&(t.shift(),o-=a.length,r=0)}n.fill(0,s)},clear:()=>{t.length=0,r=0,o=0},get size(){return o-r}}},ro=({isEnabled:e,envelope:t,nextId:r,send:o,postClose:n})=>{let s=null;return{open:async()=>{if(s)throw new x("HOST_REJECTED","The microphone is already open in this frame.");if(!e())throw new x("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let p=globalThis.AudioContext;if(!(p instanceof Function))throw new x("UNSUPPORTED","This frame has no Web Audio.");let f=new p;if(f.sampleRate<Zr||f.sampleRate>eo)throw f.close().catch(()=>{}),new x("UNSUPPORTED",`Audio at ${f.sampleRate} Hz is not supported.`);let m=f.state==="suspended"?f.resume().catch(()=>{}):void 0,_=Jn(Math.round(f.sampleRate/4)),b=f.createScriptProcessor(1024,1,1);b.onaudioprocess=w=>_.pull(w.outputBuffer.getChannelData(0));let y=f.createMediaStreamDestination();b.connect(y);let N=new Set,C={queue:_,endedListeners:N,release:()=>{b.onaudioprocess=null,b.disconnect(),_.clear();for(let w of y.stream.getTracks())w.stop();f.close().catch(()=>{})}};s=C;try{let w=await o({...t,type:"microphone-open",id:r(),payload:{sampleRate:f.sampleRate}},to);if(!w||!("opened"in w)||w.opened!==!0)throw new x("HOST_REJECTED","Host did not open the microphone.");if(await m,s!==C)throw new x("DISCONNECTED","The microphone closed while it was opening.")}catch(w){throw s===C&&(s=null),C.release(),n(),w}return{stream:y.stream,close:()=>{s===C&&(s=null,C.release(),n())},onEnded:w=>(N.add(w),()=>{N.delete(w)})}},handleMessage:p=>{if(p.type==="microphone-audio"){s?.queue.push(p.payload.samples);return}let f=s;if(f){s=null,f.release();for(let m of f.endedListeners)try{m(p.payload.reason)}catch(_){console.error(_)}}},release:()=>{s&&(n(),s.release(),s=null)}}};var io=/^[a-z][a-z0-9-]{0,39}$/;var oo=e=>Object(e)===e&&!Array.isArray(e),$t=(e,t)=>Object.keys(e).every(r=>t.includes(r)),no=e=>String(e)===e&&e.length>=1&&e.length<=60,so=e=>String(e)===e&&e.length>=1&&e.length<=80,ao=e=>{if(!Array.isArray(e)||e.length>4)return!1;let t=new Set;for(let r of e){if(!oo(r)||!io.test(r.id)||!no(r.label)||r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1||t.has(r.id))return!1;if(t.add(r.id),r.kind==="button"){if(!$t(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!$t(r,["kind","id","label","value","options","disabled"])||!so(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let o=new Set;for(let n of r.options){if(!oo(n)||!$t(n,["value","label"])||!so(n.value)||!no(n.label)||o.has(n.value))return!1;o.add(n.value)}if(!o.has(r.value))return!1}return!0};var as=1024*1024;var co=["{id}","{segment}","{segments+}"];var Yi=new Set(co);var lo=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var oa=new Set(lo);var Vt=e=>"bytes"in e?e.bytes.byteLength:e.content.length,po=(e,t)=>{if(e.path!==t.path||e.readOnly!==t.readOnly)return!1;if(e.encoding==="text"||t.encoding==="text")return e.encoding==="text"&&t.encoding==="text"&&e.content===t.content;if(e.bytes.byteLength!==t.bytes.byteLength)return!1;for(let r=0;r<e.bytes.byteLength;r+=1)if(e.bytes[r]!==t.bytes[r])return!1;return!0};var ho=128,fo=256,go=864e5,uo=(e,t)=>String(e)===e&&e.length>0&&e.length<=t,Wt=e=>e!=null&&Object(e)===e&&uo(e.providerID,ho)&&uo(e.modelID,fo),ls=e=>!!(e&&"model"in e&&(e.model===null||Wt(e.model))),mo=(e,t,r,o)=>({pickModel:async(n={})=>{if(!o())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let s=n.current;if(s!==void 0&&!Wt(s))return r("HOST_REJECTED","current needs a providerID and a modelID.");let a=await e({channel:G,v:1,type:"pick-model",id:t(),payload:s?{current:{providerID:s.providerID,modelID:s.modelID}}:{}},go);return ls(a)?a.model:r("HOST_REJECTED","Host did not return a model choice.")}});var Kt=120,zt=500,jt=128,Eo=e=>!!(e&&"delivered"in e&&(e.delivered===!0||e.delivered===!1&&"reason"in e&&e.reason==="extension-disabled")),_o=(e,t,r,o)=>({notify:async n=>{if(!o())return r("UNSUPPORTED","This host does not support extension notifications.");let s=n.title.trim();if(!s||s.length>Kt)return r("HOST_REJECTED",`Notification title must contain 1 to ${Kt} characters.`);let a={title:s};if(n.body!==void 0){let i=n.body.trim();if(!i||i.length>zt)return r("HOST_REJECTED",`Notification body must contain 1 to ${zt} characters.`);a.body=i}if(n.tag!==void 0){let i=n.tag.trim();if(!i||i.length>jt)return r("HOST_REJECTED",`Notification tag must contain 1 to ${jt} characters.`);a.tag=i}n.showWhenFocused!==void 0&&(a.showWhenFocused=n.showWhenFocused);let l=await e({channel:G,v:1,type:"notify",id:t(),payload:a});return Eo(l)?l:r("HOST_REJECTED","Host did not return a notification result.")}});var So=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var ds=new Set(["prototype","constructor"]),at=e=>e!=null&&Object(e)!==e&&String(e)===e,qt=e=>e===!0||e===!1,ps=e=>at(e)||Number.isFinite(e)||qt(e);var Ge=e=>at(e)&&So.test(e)&&!ds.has(e);var bo=e=>{if(e==null||Array.isArray(e)||Object(e)!==e)return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},Be=e=>{if(!bo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);return t.length>32||!t.every(([r,o])=>"value"in o&&Ge(r)&&ps(o.value))?!1:new TextEncoder().encode(JSON.stringify(e)).byteLength<=65536},Jt=e=>{if(!bo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);for(let[r,o]of t){if(!("value"in o))return!1;if(r==="options"){if(o.value!==void 0&&!Be(o.value))return!1}else if(r==="unset"){if(o.value!==void 0&&(!Array.isArray(o.value)||o.value.length>32||!o.value.every(n=>at(n)&&Ge(n))))return!1}else if(r==="replace"){if(o.value!==void 0&&!qt(o.value))return!1}else return!1}return!0},us=e=>Array.isArray(e)&&e.length<=32&&e.every(t=>at(t)&&Ge(t)),ct=e=>!!(e&&"kind"in e&&e.kind==="opencode-plugin-options"&&Be(e.options)&&us(e.secretsSet)&&(e.applied===void 0||qt(e.applied)));var To={channel:G,v:1},vo=e=>e.applied===void 0?{options:e.options,secretsSet:e.secretsSet}:{options:e.options,secretsSet:e.secretsSet,applied:e.applied},hs=e=>{if(Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},fs=e=>Object(e)!==e&&String(e)===e,xo=({send:e,nextId:t,refuse:r,hostSupportsOptions:o,emit:n})=>{let s=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let i=await e({...To,type:"opencode-plugin-options-get",id:t()});return ct(i)?vo(i):r("HOST_REJECTED","Host did not return OpenCode plugin options.")},setOpenCodePluginOptions:async(i,p)=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Be(i))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let f={options:i};if(p!==void 0){if(p===null||Object(p)!==p||!hs(p))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let _=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,b])=>b.enumerable);for(let[b,y]of _)if(!("value"in y)||b!=="unset"&&b!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");p.unset!==void 0&&(f.unset=p.unset),p.replace!==void 0&&(f.replace=p.replace)}if(!Jt(f))return r("HOST_REJECTED","Plugin options update is invalid.");let m=await e({...To,type:"opencode-plugin-options-set",id:t(),payload:f});return ct(m)?vo(m):r("HOST_REJECTED","Host did not return updated OpenCode plugin options.")},onOpenCodePluginOptions:i=>(s.add(i),a&&i(a),()=>{s.delete(i)})},push:({payload:i})=>{if(!Be(i.options)||!Array.isArray(i.secretsSet)||!i.secretsSet.every(f=>fs(f)&&Ge(f)))return;let p=i.applied===void 0?{options:i.options,secretsSet:i.secretsSet}:{options:i.options,secretsSet:i.secretsSet,applied:i.applied};a=p,n(s,p)},dispose:()=>{s.clear(),a=null}}};var yo=(e,t)=>{let r=n=>{e.add(n);let s=t();return s&&n(s),()=>{e.delete(n)}};return{onReady:r,onLocale:n=>{let s=null;return r(a=>{a.locale!==s&&(s=a.locale,n(a.locale))})}}};var Ao=/^[A-Za-z0-9_-]{1,80}$/;var Ro=["left","right","top","bottom"];var Oo=(e,t=0,r={remaining:16e3})=>{if(--r.remaining<0||t>=32)return!1;if(e===null)return!0;let o=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let n of o)if(!Oo(n,t+1,r))return!1;return!0},Yt=e=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every(t=>/^(0|[1-9]\d*)$/.test(t)&&Number(t)<e.length)&&e.every(Yt);if(Object(e)===e){let t=Object.getPrototypeOf(e);return(t===null||t===Object.prototype)&&Object.values(e).every(Yt)}return String(e)===e||Number.isFinite(e)},Qt=e=>{try{return String(e.id)!==e.id||!Ao.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!Ro.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!Oo(e.data)||!Yt(e.data)?!1:JSON.stringify(e.data).length<=16e3}catch{return!1}};var Co=/^[0-9a-f]{7,64}$/i,ko=e=>Co.test(e),Zt=255,Po=(e,t,r)=>({openSurface:(o,n)=>e({channel:G,v:1,type:"open-surface",id:t(),payload:n===void 0?{surfaceId:o}:{surfaceId:o,options:n}}),openCommit:o=>ko(o)?e({channel:G,v:1,type:"open-commit",id:t(),payload:{sha:o}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:o})=>{let n=o.trim();return!n||n.length>Zt?r(`Base must contain 1 to ${Zt} characters.`):e({channel:G,v:1,type:"open-walkthrough",id:t(),payload:{base:n}})}});var gs=e=>e<=31||e>=127&&e<=159||e===1564||e===8206||e===8207||e>=8234&&e<=8238||e>=8294&&e<=8297,Io=e=>{if(e===void 0||String(e)!==e)return;let t="";for(let o=0;o<e.length;o+=1){let n=e.charCodeAt(o);t+=gs(n)?" ":e[o]}let r=t.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},wo=e=>{if(!e.dirty)return{dirty:!1};let t=Io(e.reason);return t?{dirty:!0,reason:t}:{dirty:!0}},Mo=e=>{let t=null,r=null,o=n=>{!e.canPost()||!e.isSupported()||r&&r.dirty===n.dirty&&r.reason===n.reason||(r={dirty:n.dirty,reason:n.reason},e.post({...e.envelope,type:"page-dirty",payload:n}))};return{report:n=>{if(!e.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let s=wo(n);if(!e.hasReady()){t=s;return}o(s)},onReady:n=>{if(!n){t=null,r=null;return}if(t!==null){let s=t;t=null,o(s)}},dispose:()=>{t=null,r=null}}};var tr=2e3;var Lo=["file","directory","other","missing"],rr=e=>!!(e&&"sessionId"in e),or=e=>!!(e&&"sent"in e&&!("sessionId"in e));var lt=500,dt=32e3,No=16e3,Do=128,Go=200,pt=2e3,Bo=16e3,Ho=80,Fo=200,Xo=16e3;var $o=2e3;var nr=2e4,ut=1024,ht=2e6;var ft=64e3,gt=8e3,sr=4e3;var ir=96e4,ms=60*6e4;var Vo=999,Wo=1e4,qe=500,mt=1024,ar=512,Et=2048,Je=32,cr=12e4,Ko=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],zo=["stopped","starting","ready","failed"],Es=new Set(Ko),jo=e=>Es.has(e),qo=e=>e&&jo(e)?e:"HOST_REJECTED",He=e=>e===void 0?!1:e===null||e===!0||e===!1||String(e)===e?!0:Number(e)===e?Number.isFinite(e):Array.isArray(e)?e.every(He):Object(e)===e?Object.values(e).every(He):!1,Jo=e=>He(e)&&JSON.stringify(e).length<=Xo,Uo=e=>e?.trim().slice(0,Fo)??"",Ie=e=>{let t=e.id.trim().slice(0,Do),r=e.title.trim().slice(0,Go),o=e.url.trim().slice(0,pt),n=e.text?.trim().slice(0,Bo),s=e.author?.trim().slice(0,Ho),a=e.kind==="pull"?"pull":"issue",l={providerId:e.providerId.trim(),id:t,title:r||t,url:o,kind:a};if(n&&(l.text=n),s&&(l.author=s),a==="pull"){let i=Uo(e.branches?.head),p=Uo(e.branches?.base);i&&p&&(l.branches={head:i,base:p})}return Jo(e.data)&&(l.data=e.data),l},lr=e=>{let t=Ie(e);return e.projectId&&(t.projectId=e.projectId),e.navigation&&(t.navigation=e.navigation),e.worktree&&(t.worktree=e.worktree),t},dr=e=>{let t={text:e.text.trim().slice(0,No)};return e.send&&(t.send=!0),t},pr=e=>e===null||!Number.isFinite(e)?null:Math.min(Vo,Math.max(0,Math.round(e))),ur=e=>Number.isFinite(e)?Math.min(Wo,Math.max(0,Math.ceil(e))):0;var Fe=e=>e.length>0&&e.length<=ut&&!e.includes("\0")&&!e.includes("\\");var Ye=e=>!e.startsWith("/")||e.includes("\0")||e.includes("\\")||e.includes("://")||e.length>$o?!1:!e.split("/").some(r=>r==="."||r===".."),_s=new Set(zo),hr=e=>!!(e&&"status"in e&&_s.has(String(e.status))&&!("body"in e)),fr=e=>!!(e&&"content"in e&&String(e.content)===e.content),gr=e=>!!(e&&"written"in e&&e.written===!0),mr=e=>!!(e&&"entries"in e&&Array.isArray(e.entries)),Ss=new Set(Lo),Er=e=>!!(e&&"kind"in e&&"size"in e&&Ss.has(String(e.kind))&&Number.isFinite(e.size)),_r=e=>!!(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),bs=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Ts=e=>Object(e)===e?e:null,er=e=>String(e)===e&&e.length>0,vs=e=>{if(!er(e.id))return null;if(e.ok===!0){let t={channel:G,v:1,type:"result",id:e.id,ok:!0};return Object(e.payload)===e.payload&&(t.payload=e.payload),t}return e.ok===!1&&er(e.error)?{channel:G,v:1,type:"result",id:e.id,ok:!1,error:e.error,code:qo(er(e.code)?e.code:void 0)}:null},Sr=e=>{let t=Ts(e);return!t||t.channel!==G||t.v!==1?null:t.type==="result"?vs(t):!bs.has(String(t.type))||Object(t.payload)!==t.payload?null:t};var Yo=(e,t,r,o)=>{let n={channel:G,v:1},s=l=>l!==void 0&&(!l.trim()||l.length>1024),a=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:l=>s(l.sessionId)?r("HOST_REJECTED","Identity must contain 1 to 1024 characters."):l.sessionId!==void 0&&!o()?a():e({...n,type:"session-link",id:t(),payload:{...Ie(l),sessionId:l.sessionId}}),sessionUnlink:({url:l,sessionId:i})=>{if(s(i))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!o())return a();let p=l.trim().slice(0,pt);return p?e({...n,type:"session-unlink",id:t(),payload:{url:p,sessionId:i}}):r("BAD_PATH","A link URL is required.")}}};var br=67108864,Qo=3e5,_t=e=>!!(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),Zo=e=>!!(e&&"status"in e&&"bytes"in e&&Number.isInteger(e.status)&&e.bytes instanceof Uint8Array),en=(e,t,r,o,n)=>{async function s(a){if(!Ye(a.path))return o();let l=a.responseType==="bytes",i=a.bytes!==void 0||l;if(i&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>br)return r("FILE_TOO_LARGE",`Bytes are over ${br}.`)}let p={channel:G,v:1,type:"service-request",id:t(),payload:a},f=await(i?e(p,Qo):e(p));if(l){if(Zo(f))return f}else if(_t(f))return f;return r("HOST_REJECTED","Host service request result was empty.")}return s};var tn=e=>{if(!e||Object(e)!==e)return!1;let t=e;if(t.kind==="image"){let r=String(t.mime),o=String(t.dataUrl),n=t.background===null?null:String(t.background);return r===t.mime&&r.length>0&&o===t.dataUrl&&o.startsWith("data:")&&(n===null||n===t.background)}if(t.kind==="symbol"){let r=String(t.symbol),o=t.color===null?null:String(t.color);return r===t.symbol&&r.length>0&&(o===null||o===t.color)}return!1};var rn=(e,t,r,o)=>{let n={channel:G,v:1},s=async a=>{a.kind!=="projects"&&r(a.projectId);let l=await e({...n,type:"workspace-read",id:t(),payload:a});return!l||!("kind"in l)||!("state"in l)||l.kind!==a.kind?o("Host did not return workspace data."):l};return{listProjects:async()=>{let a=await s({kind:"projects"});return a.kind!=="projects"?o("Expected projects."):a},getProjectIcon:async a=>{r(a);let l=await e({...n,type:"project-icon",id:t(),payload:{projectId:a}});return tn(l)?l:o("Host did not return a project icon.")},listWorktrees:async a=>{let l=await s({kind:"worktrees",projectId:a});return l.kind!=="worktrees"?o("Expected worktrees."):l},listSessions:async a=>{let l=await s({kind:"sessions",projectId:a});return l.kind!=="sessions"?o("Expected sessions."):l}}};var Xe={channel:G,v:1},Tr=e=>Number.isSafeInteger(e)&&e>=0,on=e=>Array.isArray(e.plans)&&Array.isArray(e.todos)&&Tr(e.plansTotal)&&Tr(e.todosTotal)&&(e.complete===!0||e.complete===!1)&&["ready","loading","error"].includes(e.state),nn=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map;return{calls:{listKnowledge:async(l,i)=>{oe(l,1024);let{plansOffset:p,todosOffset:f}=i??{};if([p,f].some(_=>_!==void 0&&!Tr(_)))throw new x("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let m=await e({...Xe,type:"knowledge-list",id:r(),payload:{projectId:l,plansOffset:p,todosOffset:f}});if(!m||!("kind"in m)||m.kind!=="knowledge"||m.projectId!==l||!on(m))throw new x("HOST_REJECTED","Host did not return project knowledge.");return m},onKnowledge:async(l,i)=>{oe(l,1024);let p=r(),f=()=>{!s.delete(p)||o()||t({...Xe,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:p}})};s.set(p,m=>{m?.kind==="knowledge"&&m.projectId===l&&on(m)&&i(m)});try{await e({...Xe,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:p,projectId:l}})}catch(m){throw f(),m}return f},readKnowledgePlan:async(l,i)=>{oe(l,1024),oe(i,1024);let p=await e({...Xe,type:"knowledge-read-plan",id:r(),payload:{projectId:l,planId:i}});if(!p||!("id"in p)||p.id!==i||!("title"in p)||String(p.title)!==p.title||!("body"in p)||String(p.body)!==p.body)throw new x("HOST_REJECTED","Host did not return a project plan.");return{id:p.id,title:p.title,body:p.body}},openKnowledgePlan:async(l,i)=>{oe(l,1024),oe(i,1024),await e({...Xe,type:"knowledge-open-plan",id:r(),payload:{projectId:l,planId:i}})}},push:({payload:l})=>{let i=s.get(l.subscriptionId);i&&n([i],l.snapshot)},dispose:()=>{for(let l of s.keys())t({...Xe,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:l}});s.clear()}}};var bt={channel:G,v:1},sn=(e,t)=>!!(e&&"kind"in e&&e.kind==="workflow-runs"&&e.sessionId===t&&Array.isArray(e.runs)&&Number.isSafeInteger(e.runsTotal)&&e.runsTotal>=0&&(e.complete===!0||e.complete===!1)&&["loading","ready","error","unavailable"].includes(e.state)),an=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map,a=i=>t({...bt,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:i}});return{calls:{listWorkflowRuns:async(i,p)=>{oe(i,1024);let{runsOffset:f}=p??{};if(f!==void 0&&(!Number.isSafeInteger(f)||f<0))throw new x("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let m=await e({...bt,type:"workflow-runs-list",id:r(),payload:{sessionId:i,runsOffset:f}});if(!sn(m,i))throw new x("HOST_REJECTED","Host did not return workflow runs for that session.");return m},onWorkflowRuns:async(i,p)=>{oe(i,1024);let f=r(),m=()=>{s.delete(f)&&!o()&&a(f)};s.set(f,{sessionId:i,listener:p});try{await e({...bt,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:f,sessionId:i}})}catch(_){throw m(),_}return m},openWorkflowRun:async(i,p)=>{oe(i,1024),oe(p,1024),await e({...bt,type:"workflow-run-open",id:r(),payload:{sessionId:i,runId:p}})}},push:({payload:i})=>{let p=s.get(i.subscriptionId);!p||!sn(i.snapshot,p.sessionId)||(i.terminal===!0&&s.delete(i.subscriptionId),n([p.listener],i.snapshot))},dispose:()=>{for(let i of s.keys())a(i);s.clear()}}};var cn=e=>{let t=nn(e),r=an(e);return{calls:{...t.calls,...r.calls},push:o=>{o.type==="knowledge"?t.push(o):r.push(o)},dispose:()=>{t.dispose(),r.dispose()}}};var Rs=e=>e==="any"||e==="me"||e==="created",Os=e=>e==="all"||e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",xr=(e,t,r)=>{let o=e.trim();if(!o||o.length>t)throw new x("HOST_REJECTED",`${r} must contain 1 to ${t} characters.`);return o},vr=(e,t,r)=>e===void 0?void 0:xr(e,t,r),Cs=e=>{let t={},r=vr(e.query,ar,"Query");r!==void 0&&(t.query=r);let o=vr(e.cursor,Et,"Cursor");o!==void 0&&(t.cursor=o);let n=vr(e.state,Je,"State filter");if(n!==void 0&&(t.state=n),e.people!==void 0){if(!Rs(e.people))throw new x("HOST_REJECTED",`Unknown people filter: ${String(e.people)}`);t.people=e.people}if(e.priority!==void 0){if(!Os(e.priority))throw new x("HOST_REJECTED",`Unknown priority filter: ${String(e.priority)}`);t.priority=e.priority}return e.containerId===null?t.containerId=null:e.containerId!==void 0&&(t.containerId=xr(e.containerId,mt,"Container id")),t},ks=e=>e==="triage"||e==="backlog"||e==="todo"||e==="in-progress"||e==="done"||e==="canceled",Ps=e=>e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",Is=e=>e==="project"||e==="board"||e==="sprint",me=(e,t)=>String(e)===e&&e.length>=1&&e.length<=t,Qe=(e,t)=>String(e)===e&&e.length<=t,Re=(e,t)=>e==null||Qe(e,t),ws=e=>me(e,2048)&&/^https?:\/\//i.test(e)&&URL.canParse(e),ln=e=>Object(e)===e&&!Array.isArray(e)&&Re(e.name,256)&&Re(e.avatarUrl,2048),Ms=e=>Object(e)===e&&!Array.isArray(e)&&(e.id===null||me(e.id,1024))&&Qe(e.name,256)&&(e.category===null||ks(e.category)),Us=e=>Object(e)===e&&!Array.isArray(e)&&me(e.id,1024)&&me(e.name,256)&&Re(e.color,32),Ls=e=>Object(e)===e&&!Array.isArray(e)&&me(e.id,1024)&&me(e.label,128)&&Qe(e.value,1024),Ns=e=>Object(e)===e&&!Array.isArray(e)&&Number.isInteger(e.total)&&e.total>=0&&Number.isInteger(e.done)&&e.done>=0&&(e.more===!0||e.more===!1),Ds=e=>Object(e)===e&&!Array.isArray(e)&&me(e.id,1024)&&Re(e.key,64)&&me(e.name,256),Gs=e=>Object(e)===e&&!Array.isArray(e)&&me(e.id,1024)&&Re(e.key,64)&&me(e.name,256)&&(e.kind===void 0||Is(e.kind))&&(e.parent===void 0||e.parent===null||Ds(e.parent)),Tt=e=>Object(e)===e&&!Array.isArray(e)&&me(e.provider,256)&&me(e.id,1024)&&me(e.identifier,128)&&Qe(e.title,4096)&&ws(e.url)&&(e.state===null||Ms(e.state))&&(e.priority===void 0||e.priority===null||Ps(e.priority))&&(e.labels===void 0||Array.isArray(e.labels)&&e.labels.length<=100&&e.labels.every(Us))&&(e.fields===void 0||Array.isArray(e.fields)&&e.fields.length<=20&&e.fields.every(Ls))&&(e.assignee===void 0||e.assignee===null||ln(e.assignee))&&(e.container===void 0||e.container===null||Gs(e.container))&&(e.progress===void 0||e.progress===null||Ns(e.progress))&&Re(e.updatedAt,64)&&(e.parent===void 0||e.parent===null||Tt(e.parent)),Bs=e=>Object(e)===e&&!Array.isArray(e)&&me(e.id,1024)&&Qe(e.body,65536)&&Re(e.createdAt,64)&&(e.author===null||ln(e.author)),Hs=e=>Tt(e)&&Re(e.description,262144)&&(e.comments===void 0||Array.isArray(e.comments)&&e.comments.length<=100&&e.comments.every(Bs))&&(e.children===void 0||Array.isArray(e.children)&&e.children.length<=100&&e.children.every(Tt))&&(e.childrenMore===void 0||e.childrenMore===!0||e.childrenMore===!1),Fs=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&Array.isArray(e.items)&&e.items.length<=100&&e.items.every(Tt)&&Re(e.cursor,Et)&&(e.hasMore===!0||e.hasMore===!1),Xs=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&(e.item===null||Hs(e.item)),$s=e=>Object(e)===e&&!Array.isArray(e)&&me(e.name,256)&&Array.isArray(e.stateFilters)&&e.stateFilters.length<=Je&&e.stateFilters.every(t=>me(t,Je))&&(e.people===!0||e.people===!1)&&(e.priority===!0||e.priority===!1),dn=(e,t)=>!e||!("op"in e)||!("result"in e)||t!==void 0&&e.op!==t?!1:e.op==="list"?Fs(e.result):e.op==="get"?Xs(e.result):e.op==="filters"?$s(e.result):!1,yr=({envelope:e,nextId:t,send:r})=>{let o=async n=>{let s=await r({...e,type:"tracker",id:t(),payload:n});if(!dn(s,n.op))throw new x("HOST_REJECTED","Host did not return tracker data.");return s};return{list:async(n={})=>{let s=await o({op:"list",options:Cs(n)});if(s.op!=="list")throw new x("HOST_REJECTED","Host did not return tracker items.");return s.result},get:async n=>{let s=await o({op:"get",id:xr(n,mt,"Item id")});if(s.op!=="get")throw new x("HOST_REJECTED","Host did not return the tracker item.");return s.result},filters:async()=>{let n=await o({op:"filters"});if(n.op!=="filters")throw new x("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var pn=e=>"key"in e&&"metaKey"in e&&"ctrlKey"in e,Vs=e=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s",un=()=>Promise.reject(new x("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),vt=()=>Promise.reject(new x("BAD_PATH",`File path must be 1 to ${ut} characters without NUL or backslash.`)),xt=e=>{if(e!==void 0){if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new x("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0}},F=e=>(e.value+=1,`oc-${e.value}`),Or=(e={})=>{let t=e.target??("window"in globalThis?window:null);if(!t)throw new x("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=e.acceptSource??(c=>c===t.parent),o=e.requestTimeoutMs??nr,n=e.trackerTimeoutMs??cr,s=new Set,a=new Set,l=new Set,i=new Set,p=new Set,f=new Set,m=new Set,_=new Set,b=new Set,y=new Set,N=new Set,C=new Set,w=[],$=null,D=null,q=new Set,V=new Set,Q=null,se=null,Z=!1,z=new Map,ee=new Map,X=new Map,A=!1,T={value:0},P=null,le=null,Y=!1,v=!1,W=null,Ee=c=>c?{sessionId:c.id,phase:c.busy?"started":"completed"}:null,J=c=>{t.parent.postMessage(c,"*")},g=()=>{A||t.parent===t||C.size===0||P?.features?.lateGenerateResults!==!0||J({channel:G,v:1,type:"generate-late-listen"})},E=(c,u)=>{for(let U of c)try{U(u)}catch(L){console.error(L)}},k=c=>{if(!(c instanceof MessageEvent)||!r(c.source))return;let u=Sr(c.data);if(!u)return;if(u.type==="workspace"){let L=ee.get(u.payload.subscriptionId);L&&E([L],u.payload.snapshot);return}if(u.type==="shells"){let L=X.get(u.payload.subscriptionId);L&&E([L],u.payload.snapshot);return}if(u.type==="knowledge"||u.type==="workflow-runs")return Dt.push(u);if(u.type==="opencode-plugin-options")return Gt.push(u);if(u.type==="microphone-audio"||u.type==="microphone-ended"){be.handleMessage(u);return}if(u.type==="ready"){P=u.payload,le=Ee(u.payload.session),ge.onReady(u.payload.features?.pageDirtyGuard===!0),E(s,u.payload),E(a,u.payload.directory),E(l,u.payload.session),le&&E(i,le),E(p,u.payload.connection),E(f,u.payload.settings),E(m,u.payload.item),u.payload.block&&E(_,u.payload.block),g();return}if(u.type==="service-event"){E(b,u.payload);return}if(u.type==="generate-late"){C.size===0?w.push(u.payload):E(C,u.payload);return}if(u.type==="directory"){P&&(P={...P,directory:u.payload.directory}),E(a,u.payload.directory);return}if(u.type==="session"){P&&(P={...P,session:u.payload.session}),u.payload.session?le?.sessionId!==u.payload.session.id&&(le=Ee(u.payload.session)):le=null,E(l,u.payload.session);return}if(u.type==="session-lifecycle"){le=u.payload,E(i,u.payload);return}if(u.type==="connection"){P&&(P={...P,connection:u.payload.connection}),E(p,u.payload.connection);return}if(u.type==="settings"){P&&(P={...P,settings:u.payload.settings}),E(f,u.payload.settings);return}if(u.type==="item"){P&&(P={...P,item:u.payload.item}),E(m,u.payload.item);let L=c.ports[0];L?.postMessage(null),L?.close();return}if(u.type==="status-control-event"){E(y,u.payload);return}if(u.type==="popover-closed"){E(N,u.payload);return}if(u.type==="action"){let L=te=>{A||J({channel:G,v:1,type:"action-result",id:u.id,payload:te})},re=D;if(!re){L({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>re(u.payload)).then(()=>L({ok:!0}),te=>{let fe=(te instanceof Error?te.message:String(te)).trim();L({ok:!1,error:(fe||"Action failed.").slice(0,qe)})});return}if(u.type==="file-open"){let L=u.payload;if(se&&po(se,L))return;se=L,E(q,u.payload);return}if(u.type==="file-saved"){E(V,u.payload.version);return}if(u.type==="file-snapshot"){let L=fe=>{A||J({channel:G,v:1,type:"file-snapshot-result",id:u.id,payload:fe})},re=fe=>L({error:(fe.trim()||"Could not read the edited file.").slice(0,qe)}),te=Q;if(!te){re("This extension does not edit files.");return}Promise.resolve().then(()=>te(u.payload.purpose)).then(fe=>{if(Vt(fe)>2e7){re(`The file is over ${2e7} ${"bytes"in fe?"bytes":"characters"}.`);return}if(fe.version.length>256){re(`The snapshot version is over ${256} characters.`);return}L({snapshot:"bytes"in fe?{bytes:fe.bytes,version:fe.version}:{content:fe.content,version:fe.version}})},fe=>re(fe instanceof Error?fe.message:String(fe)));return}if(u.type==="resolve"){let L=te=>{J({channel:G,v:1,type:"resolve-result",id:u.id,payload:te})},re=$;if(!re){L({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>re(u.payload)).then(te=>L({item:te?Ie(te):null}),te=>{let fe=(te instanceof Error?te.message:String(te)).trim();L({error:(fe||"Command failed.").slice(0,qe)})});return}let U=z.get(u.id);if(U){if(clearTimeout(U.timer),z.delete(u.id),u.ok){U.resolve(u.payload);return}U.reject(new x(u.code,u.error))}},R=(c,u=o)=>A||t.parent===t?Promise.reject(new x("HOST_UNAVAILABLE","No host frame. This page is not in an iframe.")):new Promise((U,L)=>{let re=setTimeout(()=>{z.delete(c.id),L(new x("HOST_TIMEOUT","Host did not answer in time."))},u);z.set(c.id,{resolve:U,reject:L,timer:re}),J(c)}),I=c=>R(c).then(()=>{}),M={channel:G,v:1},he=c=>{!A&&t.parent!==t&&J(c)},ge=Mo({envelope:M,canPost:()=>!A&&t.parent!==t,hasReady:()=>P!==null,isSupported:()=>P?.features?.pageDirtyGuard===!0,post:he}),ie=()=>he({...M,type:"file-save"}),be=ro({isEnabled:()=>P?.features?.microphone===!0,envelope:M,nextId:()=>F(T),send:R,postClose:()=>{!A&&t.parent!==t&&J({...M,type:"microphone-close",id:F(T)})}}),Ae=c=>{!pn(c)||!Vs(c)||(c.preventDefault(),ie())},rt=c=>{!pn(c)||c.key!=="Escape"||P?.surface!=="popover"||!P.popover||(c.preventDefault(),Yr(P.popover.id,"escape").catch(()=>{}))},ot=()=>{let c=P?.surface==="popover"?P.popover:void 0;if(!c)return;let u=Y||v;W!==u&&(W=u,Qr(c.id,u).catch(()=>{}))},nt=()=>{P?.surface!=="popover"||Y||(Y=!0,ot())},jr=c=>{P?.surface!=="popover"||c.relatedTarget!==null||!Y||(Y=!1,ot())},qr=()=>{P?.surface!=="popover"||v||(v=!0,ot())},Jr=()=>{P?.surface!=="popover"||!v||(v=!1,ot())},Nt=async(c,u)=>{c.kind!=="projects"&&oe(c.projectId);let U=F(T);ee.set(U,u);try{await I({...M,type:"workspace-subscribe",id:F(T),payload:{subscriptionId:U,query:c}})}catch(L){throw ee.delete(U),A||J({...M,type:"workspace-unsubscribe",id:F(T),payload:{subscriptionId:U}}),L}return()=>{!ee.delete(U)||A||J({...M,type:"workspace-unsubscribe",id:F(T),payload:{subscriptionId:U}})}},jn=async(c,u)=>{c.kind==="session"&&oe(c.sessionId),c.kind==="project"&&oe(c.projectId);let U=F(T);X.set(U,u);try{await I({...M,type:"shells-subscribe",id:F(T),payload:{subscriptionId:U,scope:c}})}catch(L){throw X.delete(U),A||J({...M,type:"shells-unsubscribe",id:F(T),payload:{subscriptionId:U}}),L}return()=>{!X.delete(U)||A||J({...M,type:"shells-unsubscribe",id:F(T),payload:{subscriptionId:U}})}},st=async c=>{if("key"in c&&(c.key.length===0||c.key.length>128))throw new x("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(c.op==="set"&&!He(c.value))throw new x("HOST_REJECTED","Storage values must be JSON.");if(c.op==="set"&&new TextEncoder().encode(JSON.stringify(c.value)).length>65536)throw new x("HOST_REJECTED","Storage value exceeds 64 KiB.");if(c.scope==="device"&&P?.features?.deviceStorage!==!0)throw new x("UNSUPPORTED","This host does not support device storage.");let u=await R({...M,type:"storage",id:F(T),payload:c});if(!u||!("storage"in u)||u.op!==c.op)throw new x("HOST_REJECTED","Host did not return storage data.");return u},Yr=(c,u)=>P?.features?.popovers!==!0&&!(P?.surface==="popover"&&P.popover?.id===c)?Promise.reject(new x("UNSUPPORTED","This host does not support popovers.")):I({...M,type:"popover-close",id:F(T),payload:u?{id:c,reason:u}:{id:c}}),Qr=(c,u)=>P?.features?.popovers!==!0&&!(P?.surface==="popover"&&P.popover?.id===c)?Promise.reject(new x("UNSUPPORTED","This host does not support popovers.")):I({...M,type:"popover-anchor",id:F(T),payload:{id:c,active:u}}),Dt=cn({send:R,post:J,emit:E,nextId:()=>F(T),isDisposed:()=>A}),Gt=xo({send:R,emit:E,nextId:()=>F(T),refuse:(c,u)=>Promise.reject(new x(c,u)),hostSupportsOptions:()=>P?.features?.opencodePluginOptions===!0});return t.addEventListener("message",k),J({...M,type:"hello"}),t.addEventListener("keydown",rt,!0),t.addEventListener("pointerover",nt),t.addEventListener("pointermove",nt),t.addEventListener("pointerout",jr),t.addEventListener("focus",qr),t.addEventListener("blur",Jr),{onAction:c=>(D=c,()=>{D===c&&(D=null)}),...rn(R,()=>F(T),oe,c=>Promise.reject(new x("HOST_REJECTED",c))),onProjects:c=>Nt({kind:"projects"},u=>{u.kind==="projects"&&c(u)}),onWorktrees:(c,u)=>Nt({kind:"worktrees",projectId:c},U=>{U.kind==="worktrees"&&u(U)}),onSessions:(c,u)=>Nt({kind:"sessions",projectId:c},U=>{U.kind==="sessions"&&u(U)}),onRunningShells:(c,u)=>jn(c,u),...Dt.calls,readShellOutput:async(c,u)=>{oe(c,128);let U=u?.cursor;if(U!==void 0&&(!Number.isInteger(U)||U<0))throw new x("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let L=u?.tailBytes;if(L!==void 0&&(!Number.isInteger(L)||L<1||L>65536))throw new x("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${65536}.`);let te=await R({...M,type:"shell-output",id:F(T),payload:{shellId:c,cursor:U,tailBytes:L}});if(!te||typeof te.output!="string"||!Number.isFinite(te.cursor))throw new x("HOST_REJECTED","Host did not return shell output.");return te},stopShell:async c=>{if(oe(c,128),(await R({...M,type:"shell-stop",id:F(T),payload:{shellId:c}}))?.stopped!==!0)throw new x("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(c,u)=>{oe(c),await I({...M,type:"open-session",id:F(T),payload:{sessionId:c,messageId:u?.messageId}})},storage:{get:async(c,u)=>{let U=xt(u),L={op:"get",key:c};U&&(L.scope=U);let re=await st(L);return re.op==="get"&&re.found?re.value:void 0},set:async(c,u,U)=>{let L=xt(U),re={op:"set",key:c,value:u};L&&(re.scope=L),await st(re)},delete:async(c,u)=>{let U=xt(u),L={op:"delete",key:c};U&&(L.scope=U),await st(L)},keys:async c=>{let u=xt(c),U={op:"keys"};u&&(U.scope=u);let L=await st(U);if(L.op!=="keys")throw new x("HOST_REJECTED","Expected storage keys.");return L.keys}},...yo(s,()=>P),onDirectory:c=>(a.add(c),P&&c(P.directory),()=>{a.delete(c)}),onSession:c=>(l.add(c),P&&c(P.session),()=>{l.delete(c)}),onSessionLifecycle:c=>(i.add(c),le&&c(le),()=>{i.delete(c)}),onConnection:c=>(p.add(c),P&&c(P.connection),()=>{p.delete(c)}),onSettings:c=>(f.add(c),P&&c(P.settings),()=>{f.delete(c)}),onItem:c=>(m.add(c),P&&c(P.item),()=>{m.delete(c)}),onBlock:c=>(_.add(c),P?.block&&c(P.block),()=>{_.delete(c)}),onServiceEvent:c=>(b.add(c),()=>{b.delete(c)}),onStatusControl:c=>(y.add(c),()=>{y.delete(c)}),onPopoverClosed:c=>(N.add(c),()=>{N.delete(c)}),setStatusControls:c=>P?.features?.statusControls!==!0?Promise.reject(new x("UNSUPPORTED","This host does not support status controls.")):ao(c)?I({...M,type:"status-controls",id:F(T),payload:{controls:c}}):Promise.reject(new x("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options.")),openPopover:c=>P?.features?.popovers!==!0?Promise.reject(new x("UNSUPPORTED","This host does not support popovers.")):Qt(c)?I({...M,type:"popover-open",id:F(T),payload:c}):Promise.reject(new x("HOST_REJECTED","Popover requests need bounded geometry and JSON data.")),closePopover:Yr,setPopoverAnchorActive:Qr,onResolve:c=>($=c,()=>{$===c&&($=null)}),toast:c=>{let u=c.message.trim();return!u||u.length>lt?Promise.reject(new x("HOST_REJECTED",`Toast message must contain 1 to ${lt} characters.`)):c.copy&&c.copy!==!0&&(!c.copy.text.length||c.copy.text.length>dt)?Promise.reject(new x("HOST_REJECTED",`Toast copy text must contain 1 to ${dt} characters.`)):I({channel:G,v:1,type:"toast",id:F(T),payload:{...c,message:u}})},openUrl:c=>I({channel:G,v:1,type:"open-url",id:F(T),payload:{url:c}}),...Po(I,()=>F(T),c=>Promise.reject(new x("HOST_REJECTED",c))),answerBlock:c=>I({channel:G,v:1,type:"block-answer",id:F(T),payload:{text:c.trim().slice(0,tr)}}),writeClipboard:c=>I({channel:G,v:1,type:"clipboard-write",id:F(T),payload:{text:c}}),compose:c=>I({channel:G,v:1,type:"compose",id:F(T),payload:c}),attach:c=>I({channel:G,v:1,type:"attach",id:F(T),payload:Ie(c)}),startSession:async c=>{c.projectId!==void 0&&oe(c.projectId);let u=c.worktree;u&&u!==!0&&(u.kind==="existing"?oe(u.directory):(u.name!==void 0&&oe(u.name,200),u.baseBranch!==void 0&&oe(u.baseBranch,200)));let U=await R({channel:G,v:1,type:"start-session",id:F(T),payload:lr(c)},e.requestTimeoutMs??18e4);if(!rr(U))throw new x("HOST_REJECTED","Host did not return a session.");return U},prompt:c=>R({channel:G,v:1,type:"prompt",id:F(T),payload:dr(c)}).then(u=>{if(!or(u))throw new x("HOST_REJECTED","Host did not return a prompt result.");return u}),...Yo(I,()=>F(T),(c,u)=>Promise.reject(new x(c,u)),()=>P?.features?.sessionLinks===!0),...mo(R,()=>F(T),(c,u)=>Promise.reject(new x(c,u)),()=>P?.features?.modelPicker===!0),..._o(R,()=>F(T),(c,u)=>Promise.reject(new x(c,u)),()=>P?.features?.notify===!0),...Gt.calls,close:()=>I({channel:G,v:1,type:"close",id:F(T)}),oauthStart:()=>I({channel:G,v:1,type:"oauth-start",id:F(T)}),oauthDisconnect:()=>I({channel:G,v:1,type:"oauth-disconnect",id:F(T)}),request:c=>(Ye(c.path)?R({channel:G,v:1,type:"request",id:F(T),payload:c}):un()).then(u=>{if(!_t(u))throw new x("HOST_REJECTED","Host request result was empty.");return u}),serviceRequest:en(R,()=>F(T),(c,u)=>Promise.reject(new x(c,u)),un,()=>P?.features?.serviceBytes===!0),serviceStatus:()=>R({channel:G,v:1,type:"service-status",id:F(T)}).then(c=>{if(!hr(c))throw new x("HOST_REJECTED","Host did not return service status.");return c}),tracker:yr({envelope:M,nextId:()=>F(T),send:c=>R(c,n)}),readFile:c=>(Fe(c)?R({channel:G,v:1,type:"file-read",id:F(T),payload:{path:c}}):vt()).then(u=>{if(!fr(u))throw new x("HOST_REJECTED","Host did not return file content.");return u}),writeFile:(c,u)=>Fe(c)?u.length>ht?Promise.reject(new x("FILE_TOO_LARGE",`Content is over ${ht} characters.`)):R({channel:G,v:1,type:"file-write",id:F(T),payload:{path:c,content:u}}).then(U=>{if(!gr(U))throw new x("HOST_REJECTED","Host did not confirm the write.");return U}):vt(),listDir:c=>(Fe(c)?R({channel:G,v:1,type:"file-list",id:F(T),payload:{path:c}}):vt()).then(u=>{if(!mr(u))throw new x("HOST_REJECTED","Host did not return directory entries.");return u}),stat:c=>(Fe(c)?R({channel:G,v:1,type:"file-stat",id:F(T),payload:{path:c}}):vt()).then(u=>{if(!Er(u))throw new x("HOST_REJECTED","Host did not return file status.");return u}),generate:c=>{let u=c.prompt.trim(),U=c.system?.trim();if(u.length===0||u.length>ft)return Promise.reject(new x("HOST_REJECTED",`Prompt must be 1 to ${ft} characters.`));if(U!==void 0&&(U.length===0||U.length>gt))return Promise.reject(new x("HOST_REJECTED",`System prompt must be 1 to ${gt} characters.`));let L=c.maxOutputTokens===void 0?void 0:Math.min(sr,Math.max(1,Math.floor(c.maxOutputTokens)));if(L!==void 0&&!Number.isFinite(L))return Promise.reject(new x("HOST_REJECTED","maxOutputTokens must be a number."));let re={prompt:u};return U!==void 0&&(re.system=U),L!==void 0&&(re.maxOutputTokens=L),R({channel:G,v:1,type:"generate",id:F(T),payload:re},e.requestTimeoutMs??ir).then(te=>{if(!_r(te))throw new x("HOST_REJECTED","Host did not return generated text.");return te})},onLateGenerateResult:c=>{C.add(c);for(let u of w.splice(0))E([c],u);return g(),()=>{C.delete(c)}},openMicrophone:be.open,setBadge:c=>I({channel:G,v:1,type:"badge",id:F(T),payload:{count:pr(c)}}),setHeight:c=>I({channel:G,v:1,type:"resize",id:F(T),payload:{height:ur(c)}}),onFileOpen:c=>(q.add(c),Z||(Z=!0,t.addEventListener("keydown",Ae,!0)),se&&c(se),()=>{q.delete(c)}),onFileSnapshot:c=>(Q=c,()=>{Q===c&&(Q=null)}),onFileSaved:c=>(V.add(c),()=>{V.delete(c)}),reportFileChange:c=>he({...M,type:"file-change",payload:{dirty:c.dirty,edited:c.edited}}),requestFileSave:ie,reportFileUnsupported:()=>he({...M,type:"file-unsupported"}),reportPageDirty:ge.report,dispose:()=>{ge.dispose();for(let c of ee.keys())J({...M,type:"workspace-unsubscribe",id:F(T),payload:{subscriptionId:c}});ee.clear();for(let c of X.keys())J({...M,type:"shells-unsubscribe",id:F(T),payload:{subscriptionId:c}});X.clear(),Dt.dispose(),Gt.dispose(),be.release(),A=!0,$=null,D=null,Q=null,q.clear(),V.clear(),Z&&t.removeEventListener("keydown",Ae,!0),t.removeEventListener("message",k),t.removeEventListener("keydown",rt,!0),t.removeEventListener("pointerover",nt),t.removeEventListener("pointermove",nt),t.removeEventListener("pointerout",jr),t.removeEventListener("focus",qr),t.removeEventListener("blur",Jr);for(let c of z.values())clearTimeout(c.timer),c.reject(new x("HOST_UNAVAILABLE","Host client was disposed."));z.clear(),s.clear(),a.clear(),l.clear(),i.clear(),p.clear(),f.clear(),m.clear(),_.clear(),b.clear(),y.clear(),N.clear(),C.clear(),w.length=0}}};var gn=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Ws=10*6e4,xc=new Set(gn);var Ks=10*6e4;var zs=10*6e4;var js=10*6e4;var qs=10*6e4;var mn=["none","agent","user"];var Oc=new Set(mn);var Js=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ys=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],En=(e,t)=>{t.style.colorScheme=e.mode;for(let[r,o]of Js)t.style.setProperty(r,e.tokens[o]);for(let[r,o,n]of Ys){let s=e.tokens[n]??"";t.style.setProperty(r,s),t.style.setProperty(o,s)}t.style.setProperty("font-family",e.tokens.font),t.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),t.style.setProperty("line-height","1.45"),t.style.setProperty("color",e.tokens.foreground)},Cr=(e,t)=>{En(e.theme,t),t.dataset&&(t.dataset.ocSurface=e.surface,t.dataset.ocTheme=e.theme.mode)};var Qs={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},ne=(e,t)=>`var(--${e}, var(--oc-${Qs[e]}, ${t}))`,Ce=ne("surface-background","transparent"),At=ne("surface-elevated","transparent"),Ve=ne("surface-elevated-foreground","inherit"),Te=ne("surface-foreground","inherit"),de=ne("surface-muted-foreground","gray"),Zs=ne("surface-muted","transparent"),we=ne("interactive-border","currentColor"),Se=ne("interactive-hover","transparent"),Me=ne("interactive-active","transparent"),kr=ne("interactive-selection","transparent"),Pr=ne("interactive-selection-foreground","inherit"),Oe=ne("primary","currentColor"),Ir=ne("primary-text","inherit"),wr=ne("error-text","inherit"),ei=ne("font-sans","inherit"),Mr=ne("font-mono","monospace"),Tn=ne("radius","9px"),Ur=`calc(${Tn} - 2px)`,_n=`calc(${Tn} - 4px)`,pe=(e,t,r="transparent")=>`color-mix(in srgb, ${e} ${t}%, ${r})`,Sn=`background-image: linear-gradient(${Se}, ${Se});`,Lr=(e,t="0.5px")=>`box-shadow: inset 0 0 0 ${t} ${e}, var(--oc-sdk-field-lift);`,Nr="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",bn="box-shadow: var(--oc-sdk-lit);",Dr=`inset 0 0.5px 0 0 ${pe(Te,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,ti=`
:root {
  --oc-sdk-edge: ${pe(Te,16)};
  --oc-sdk-field-bg: ${At};
  --oc-sdk-raised-bg: ${Ce};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${pe(Te,14)};
  --oc-sdk-field-bg: ${pe(Ce,50,At)};
  --oc-sdk-raised-bg: ${At};
  --oc-sdk-field-lift: ${Dr};
  --oc-sdk-raised-lift: ${Dr};
  --oc-sdk-lit: ${Dr};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,yt=e=>{let t=ne(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${t}; --oc-sdk-tone-text: ${ne(`${e}-text`,"inherit")}; }`},S=e=>`calc(${e}rem / 14)`,ri=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${S(8)}; height: ${S(32)}; padding: 0 ${S(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${S(6)}; height: ${S(28)}; padding: 0 ${S(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${S(4)}; height: ${S(24)}; padding: 0 ${S(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${S(14)}; height: ${S(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${S(32)}; padding: 0 ${S(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${S(8)} ${S(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${S(34)}; padding-right: ${S(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${S(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${S(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${S(24)}; height: ${S(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${S(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${S(28)}; padding: 0 ${S(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${S(2)}; min-width: ${S(160)}; max-width: calc(100vw - ${S(16)}); max-height: min(${S(320)}, calc(100vh - ${S(16)})); overflow: auto; padding: ${S(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${S(2)} ${S(2)} ${S(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${S(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${S(8)}; width: 100%; padding: ${S(6)} ${S(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${S(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${S(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${S(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${S(14)}; height: ${S(14)}; margin-top: ${S(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${S(36)}; height: ${S(20)}; --oc-sdk-thumb-travel: ${S(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${S(2)}; left: ${S(2)}; width: ${S(16)}; height: ${S(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${S(2)}; padding: ${S(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${S(6)}; height: ${S(28)}; padding: 0 ${S(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${S(1)} ${S(6)}; font-size: ${S(11)}; font-weight: 500; line-height: ${S(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${S(8)}; width: 100%; padding: ${S(6)} ${S(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${S(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${S(16)} ${S(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${S(4)}; padding: ${S(40)} ${S(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${S(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${S(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${S(16)}; height: ${S(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${S(12)}; height: ${S(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${S(12)}; padding: ${S(8)} ${S(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${S(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${S(8)}; width: 100%; margin: ${S(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${S(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${S(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${S(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${S(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${S(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${S(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${S(36)}; height: ${S(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${S(44)}; }
  .oc-sdk-check { min-height: ${S(36)}; padding: ${S(8)} 0; }
}
`,vn=`${ti}
.oc-sdk { color: ${Te}; font-family: ${ei}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${Sn} }
.oc-sdk-mono { font-family: ${Mr}; }
.oc-sdk-muted { color: ${de}; }
${yt("success")}${yt("warning")}${yt("error")}${yt("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Oe}; --oc-sdk-tone-text: ${Ir}; }

.oc-sdk-btn { border-radius: ${Ur}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${_n}; }
.oc-sdk-btn[data-variant="default"] { color: ${Ir}; background: ${pe(Oe,10,Ce)}; border-color: ${pe(Oe,12)}; ${bn} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${pe(Oe,16,Ce)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${pe(Oe,22,Ce)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${Zs}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${Se}, ${Se}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${Me}, ${Me}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${Ve}; ${Nr} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${Se}, ${Se}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${Me}, ${Me}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${Se}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${Me}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${ne("status-error","red")}; color: ${wr}; background: ${pe("var(--oc-sdk-tone)",7,Ce)}; border-color: ${pe("var(--oc-sdk-tone)",12)}; ${bn} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${pe("var(--oc-sdk-tone)",9,Ce)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${pe("var(--oc-sdk-tone)",11,Ce)}; box-shadow: none; }

.oc-sdk-field-note { color: ${de}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${wr}; }
.oc-sdk-input { border-radius: ${Ur}; background: var(--oc-sdk-field-bg); color: ${Ve}; ${Lr("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${de}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${Se}, ${Se}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Lr(pe(Te,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Lr(ne("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Mr}; }

.oc-sdk-search-icon { color: ${de}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${Oe}; }
.oc-sdk-search-clear { border-radius: ${_n}; color: ${de}; }
.oc-sdk-search-clear:hover { background: ${Se}; color: ${Te}; }

.oc-sdk-trigger { border-radius: ${Ur}; background: var(--oc-sdk-raised-bg); color: ${Ve}; ${Nr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${Se}, ${Se}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${Me}, ${Me}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${de}; }
.oc-sdk-trigger-chevron { color: ${de}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${Ve}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${At}; background-clip: padding-box; color: ${Ve}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${Se}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${kr}; color: ${Pr}; }
.oc-sdk-option-check { color: ${Te}; }
.oc-sdk-option[data-destructive="true"] { color: ${wr}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${pe(ne("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${de}; }
.oc-sdk-popup-empty { color: ${de}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${we}; border-radius: 4px; color: ${Te}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${pe(Te,60,we)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${we}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${Ce}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${Oe}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${Sn} }
.oc-sdk-check-desc { color: ${de}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${pe(Te,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${de}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Te}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Pr}; background: ${kr}; border-color: ${we}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Ve}; background: var(--oc-sdk-raised-bg); ${Nr} }
.oc-sdk-tab-count { color: ${de}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${pe(Te,6)}; color: ${de}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${pe("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Se}; }
.oc-sdk-row[aria-selected="true"] { background: ${kr}; color: ${Pr}; }
.oc-sdk-row-lead { font-family: ${Mr}; color: ${de}; }
.oc-sdk-row-sub { color: ${de}; }
.oc-sdk-row-meta { color: ${de}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${de}; }

.oc-sdk-empty-body { color: ${de}; }

.oc-sdk-spinner { color: ${de}; }
.oc-sdk-spinner-ring { border-color: ${we}; border-top-color: ${Oe}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${pe("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${de}; }

.oc-sdk-separator { color: ${de}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${pe(we,40)}; }

.oc-sdk-progress-label { color: ${de}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${pe(Te,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Oe}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${ne("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${ne("success-text","inherit")}; }

.oc-sdk-text a { color: ${Ir}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${pe(we,60)}; }
`,ae=`
${Bt}
${ri}
${vn}`;var xn="oc-sdk-ui-style",We=e=>{for(;e.firstChild;)e.removeChild(e.firstChild)},ce=e=>{let t=document.getElementById(xn);if(t instanceof HTMLStyleElement){t.textContent!==e&&(t.textContent=e);return}Ht(document);let r=document.createElement("style");r.id=xn,r.textContent=e,document.head.appendChild(r)},H=(e,t)=>{let r=document.createElement(e);return t&&(r.className=t),r},ve=e=>{let t=H("button",e);return t.type="button",t},ue=(e,t)=>{let r=t??"";e.textContent!==r&&(e.textContent=r)},ke=(e,t,r)=>{r==null||r===""?e.removeAttribute(t):e.getAttribute(t)!==r&&e.setAttribute(t,r)},yn=(e,t)=>{let r=o=>{o.target instanceof Node&&e.contains(o.target)||t()};return document.addEventListener("pointerdown",r,!0),()=>{document.removeEventListener("pointerdown",r,!0)}};var oi=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},K=(e,t)=>{ce(ae);let r=t,o=ve("oc-sdk oc-sdk-btn"),n=oi(),s=document.createElement("span");o.append(s),e.append(o);let a=()=>{o.dataset.variant=r.variant??"default",o.dataset.size=r.size??"default",o.disabled=!!r.disabled||!!r.loading,o.dataset.loading=r.loading?"true":"false",o.setAttribute("aria-busy",r.loading?"true":"false"),r.loading&&n.parentNode!==o?o.prepend(n):!r.loading&&n.parentNode===o&&n.remove(),ue(s,r.label)},l=()=>{r.disabled||r.loading||r.onClick()};return o.addEventListener("click",l),a(),{update:i=>{r={...r,...i},a()},dispose:()=>{o.removeEventListener("click",l),o.remove()}}};var Rt=(e,t)=>{ce(ae);let r=t,o=H("label","oc-sdk oc-sdk-field"),n=H("span","oc-sdk-field-label"),s=r.multiline?H("textarea","oc-sdk-input"):H("input","oc-sdk-input"),a=H("span","oc-sdk-field-note");o.append(n,s,a),e.append(o);let l=()=>{ue(n,r.label),n.hidden=!r.label,s instanceof HTMLInputElement?s.type=r.password?"password":"text":s.rows=r.rows??3,s.value!==r.value&&(s.value=r.value),s.disabled=!!r.disabled,ke(s,"placeholder",r.placeholder),s.dataset.mono=r.mono?"true":"false";let p=!!r.error;o.dataset.invalid=p?"true":"false",s.setAttribute("aria-invalid",p?"true":"false");let f=r.error??r.helper??"";ue(a,f),a.hidden=f===""},i=()=>{r.onChange(s.value)};return s.addEventListener("input",i),l(),{update:p=>{r={...r,...p},l()},dispose:()=>{s.removeEventListener("input",i),o.remove()}}};var An="http://www.w3.org/2000/svg",ni={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},ye=(e,t,r)=>{let o=document.createElementNS(An,"svg");o.setAttribute("viewBox","0 0 24 24"),o.setAttribute("width",String(t)),o.setAttribute("height",String(t)),o.style.width=S(t),o.style.height=S(t),o.setAttribute("aria-hidden","true"),o.setAttribute("fill","currentColor"),r&&o.setAttribute("class",r);let n=document.createElementNS(An,"path");return n.setAttribute("d",ni[e]),o.append(n),o};var Gr=(e,t)=>{ce(ae);let r=t,o=H("div","oc-sdk oc-sdk-search"),n=H("input","oc-sdk-input");n.type="text",n.spellcheck=!1,n.autocomplete="off",n.setAttribute("role","searchbox");let s=ve("oc-sdk-search-clear");s.append(ye("close",14)),s.tabIndex=-1,o.append(ye("search",16,"oc-sdk-search-icon"),n,s),e.append(o);let a=()=>{let f=r.placeholder??"Search";ke(n,"placeholder",f),n.setAttribute("aria-label",r.label??f),s.setAttribute("aria-label","Clear search"),n.value!==r.value&&(n.value=r.value),o.dataset.active=r.value.trim()===""?"false":"true"},l=()=>{r.value!==""&&r.onChange(""),n.focus()},i=()=>{r.onChange(n.value)},p=f=>{f.key==="Escape"&&n.value!==""&&(f.preventDefault(),l())};return n.addEventListener("input",i),n.addEventListener("keydown",p),s.addEventListener("click",l),a(),r.autofocus&&n.focus(),{update:f=>{r={...r,...f},a()},dispose:()=>{n.removeEventListener("input",i),n.removeEventListener("keydown",p),s.removeEventListener("click",l),o.remove()}}};var Ue=(e,t="vertical")=>{let[r,o]=t==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];return e.key===r||e.ctrlKey&&e.key.toLowerCase()==="n"?"next":e.key===o||e.ctrlKey&&e.key.toLowerCase()==="p"?"previous":e.key==="Home"?"first":e.key==="End"?"last":null},Ke=(e,t,r)=>{let o=e.filter(i=>!i.disabled);if(o.length===0)return null;let n=o[0],s=o[o.length-1];if(r==="first"||!n||!s)return n?.id??null;if(r==="last")return s.id;let a=o.findIndex(i=>i.id===t);return a===-1?r==="next"?n.id:s.id:o[Math.min(o.length-1,Math.max(0,a+(r==="next"?1:-1)))]?.id??null};var Rn=(e,t)=>`${e}-${t??""}`,Br=(e,t,r,o)=>{let n=ve("oc-sdk-option");n.id=Rn(e,r.id),n.setAttribute("role",t),n.tabIndex=-1,n.disabled=!!r.disabled,t==="option"&&n.setAttribute("aria-selected",r.selected?"true":"false"),n.dataset.destructive=r.destructive?"true":"false";let s=H("span","oc-sdk-option-label");if(s.textContent=r.label,n.append(s),r.hint){let a=H("span","oc-sdk-option-hint");a.textContent=r.hint,n.append(a)}if(t==="option"){n.dataset.mark="check";let a=H("span","oc-sdk-option-check");a.append(ye("check",14)),n.append(a)}return n.addEventListener("pointerenter",o.hover),n.addEventListener("click",o.pick),n},Hr=(e,t,r,o)=>{let n=Rn(r,o);for(let s of Array.from(e.children))s instanceof HTMLElement&&s.classList.contains("oc-sdk-option")&&(s.dataset.active=s.id===n?"true":"false");ke(t,"aria-activedescendant",o?n:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var si=(e,t)=>{let r=t.getBoundingClientRect();e.style.minWidth=`${Math.round(r.width)}px`,e.style.left=`${Math.round(r.left)}px`,e.style.top=`${Math.round(r.bottom+4)}px`;let o=e.offsetHeight,n=window.innerHeight-r.bottom-8;o>n&&r.top-8>n&&(e.style.top=`${Math.max(8,Math.round(r.top-4-o))}px`);let s=r.left+e.offsetWidth-window.innerWidth+8;s>0&&(e.style.left=`${Math.max(8,Math.round(r.left-s))}px`)},Fr=(e,t,r,o)=>{e.append(r),si(r,t);let n=yn(e,o),s=()=>{o()},a=l=>{l.target instanceof Node&&r.contains(l.target)||o()};return window.addEventListener("resize",s),window.addEventListener("scroll",a,!0),()=>{n(),window.removeEventListener("resize",s),window.removeEventListener("scroll",a,!0),r.remove()}};var On=(e,t)=>{let r=t.trim().toLowerCase();return r?e.filter(o=>o.label.toLowerCase().includes(r)||o.id.toLowerCase().includes(r)):[...e]},ii=0,xe=(e,t)=>{ce(ae);let r=t,o=`oc-sdk-select-${ii+=1}`,n=H("div","oc-sdk oc-sdk-select"),s=H("span","oc-sdk-field-label");s.id=`${o}-label`;let a=ve("oc-sdk-trigger");a.setAttribute("aria-haspopup","listbox"),a.setAttribute("aria-labelledby",s.id);let l=H("span","oc-sdk-trigger-value");a.append(l,ye("chevron",14,"oc-sdk-trigger-chevron")),n.append(s,a),e.append(n);let i="",p=null,f=null,m=H("div","oc-sdk oc-sdk-popup"),_=H("div","oc-sdk-popup-search"),b=H("input","oc-sdk-input");b.type="text",b.autocomplete="off",_.append(b);let y=H("div");y.setAttribute("role","listbox"),y.tabIndex=-1,m.append(y);let N=()=>On(r.options,r.searchable?i:""),C=()=>r.searchable?b:y,w=A=>{p=A,Hr(y,C(),o,A)},$=()=>{We(y);let A=N();if(A.length===0){let T=H("div","oc-sdk-popup-empty");T.textContent="No matches",y.append(T)}for(let T of A)y.append(Br(o,"option",{...T,selected:T.id===r.value},{hover:()=>w(T.id),pick:()=>V(T.id)}));w(A.some(T=>T.id===p)?p:A[0]?.id??null)},D=()=>{let A=f;f=null,A?.(),i="",b.value="",a.setAttribute("aria-expanded","false")},q=()=>{f||r.disabled||(p=r.value,b.placeholder=r.searchPlaceholder??"Search",r.searchable?m.prepend(_):_.remove(),$(),f=Fr(n,a,m,D),a.setAttribute("aria-expanded","true"),C().focus())},V=A=>{D(),a.focus(),A!==r.value&&r.onChange(A)},Q=()=>{f?D():q()},se=A=>{!f&&Ue(A)&&(A.preventDefault(),q())},Z=A=>{let T=Ue(A);T?(A.preventDefault(),w(Ke(N(),p,T))):A.key==="Enter"?(A.preventDefault(),p&&V(p)):A.key==="Escape"?(A.preventDefault(),D(),a.focus()):r.searchable&&A.target!==b&&A.key.length===1&&!A.ctrlKey&&!A.metaKey&&b.focus()},z=()=>{i=b.value,$()},ee=A=>{f&&!(A.relatedTarget instanceof Node&&n.contains(A.relatedTarget))&&D()},X=()=>{ue(s,r.label),s.hidden=!r.label;let A=r.options.find(T=>T.id===r.value);ue(l,A?.label??r.placeholder??"Select"),l.dataset.empty=A?"false":"true",a.disabled=!!r.disabled,f&&$()};return a.addEventListener("click",Q),a.addEventListener("keydown",se),m.addEventListener("keydown",Z),b.addEventListener("input",z),n.addEventListener("focusout",ee),X(),{update:A=>{r={...r,...A},X()},dispose:()=>{D(),a.removeEventListener("click",Q),a.removeEventListener("keydown",se),m.removeEventListener("keydown",Z),b.removeEventListener("input",z),n.removeEventListener("focusout",ee),n.remove()}}};var ai=(e,t,r)=>{ce(ae);let o=t,n=ve("oc-sdk oc-sdk-check");n.setAttribute("role",r);let s=H("span",r==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");r==="checkbox"&&s.append(ye("check",12));let a=H("span","oc-sdk-check-text"),l=H("span","oc-sdk-check-label"),i=H("span","oc-sdk-check-desc");a.append(l,i),n.append(s,a),e.append(n);let p=()=>{n.setAttribute("aria-checked",o.checked?"true":"false"),n.disabled=!!o.disabled,ue(l,o.label),ue(i,o.description),i.hidden=!o.description},f=()=>{o.disabled||o.onChange(!o.checked)};return n.addEventListener("click",f),p(),{update:m=>{o={...o,...m},p()},dispose:()=>{n.removeEventListener("click",f),n.remove()}}};var Le=(e,t)=>ai(e,t,"switch");var ze=(e,t)=>{ce(ae);let r=t,o=H("div","oc-sdk oc-sdk-empty"),n=H("h2","oc-sdk-empty-title"),s=H("p","oc-sdk-empty-body"),a=H("div","oc-sdk-empty-action");o.append(n,s,a),e.append(o);let l=null,i=()=>{if(ue(n,r.title),ue(s,r.body),s.hidden=!r.body,a.hidden=!r.action,!r.action){l?.dispose(),l=null;return}let p={label:r.action.label,onClick:r.action.onClick};l?l.update(p):l=K(a,{...p,variant:"outline",size:"sm"})};return i(),{update:p=>{r={...r,...p},i()},dispose:()=>{l?.dispose(),l=null,o.remove()}}};var Xr=(e,t={})=>{ce(ae);let r=t,o=H("span","oc-sdk oc-sdk-spinner");o.setAttribute("role","status");let n=H("span","oc-sdk-spinner-ring");n.setAttribute("aria-hidden","true");let s=H("span");o.append(n,s),e.append(o);let a=()=>{o.dataset.size=r.size??"default",ue(s,r.label),s.hidden=!r.label,o.setAttribute("aria-label",r.label??"Loading")};return a(),{update:l=>{r={...r,...l},a()},dispose:()=>{o.remove()}}};var je=(e,t)=>{ce(ae);let r=t,o=H("div","oc-sdk oc-sdk-banner"),n=H("div","oc-sdk-banner-text"),s=H("div","oc-sdk-banner-title"),a=H("div","oc-sdk-banner-body"),l=H("div","oc-sdk-banner-action");n.append(s,a),o.append(n,l),e.append(o);let i=null,p=()=>{if(o.dataset.tone=r.tone,o.setAttribute("role",r.tone==="error"||r.tone==="warning"?"alert":"status"),ue(s,r.title),ue(a,r.body),a.hidden=!r.body,l.hidden=!r.action,!r.action){i?.dispose(),i=null;return}let f={label:r.action.label,onClick:r.action.onClick};i?i.update(f):i=K(l,{...f,variant:"outline",size:"xs"})};return p(),{update:f=>{r={...r,...f},p()},dispose:()=>{i?.dispose(),i=null,o.remove()}}};var Cn=`/* Shared foundation for OpenChamber extensions. Colors and fonts belong to the host. */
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
`;function kn(e=document){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var Ze={defaultMode:"strip",defaultDirection:"rtl",defaultFit:"width",stripMaxWidthPct:86,darkCanvas:!0,preloadCount:2,privacyMode:!1,privacyStyle:"mosaic",privacyMaskTitle:!1};var GE=new Intl.Collator(void 0,{numeric:!0,sensitivity:"base"});function $r(e){if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return"image/jpeg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return"image/png";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return"image/webp";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return"image/gif";if(e.length>=2&&e[0]===66&&e[1]===77)return"image/bmp";if(e.length>=12&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112){let t=String.fromCharCode(e[8],e[9],e[10],e[11]);if(t==="avif"||t==="avis"||t==="mif1")return"image/avif"}return null}function Ne(e){return!Number.isFinite(e)||e<0?"0 B":e<1024?`${Math.round(e)} B`:e<1024*1024?`${(e/1024).toFixed(e<10*1024?1:0)} KB`:e<1024*1024*1024?`${(e/(1024*1024)).toFixed(1)} MB`:`${(e/(1024*1024*1024)).toFixed(2)} GB`}var _e=class extends Error{code;status;constructor(t,r,o){super(o),this.name="ClientApiError",this.code=t,this.status=r}};function di(e){let t=atob(e),r=new ArrayBuffer(t.length),o=new Uint8Array(r);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o}function Pn(e,t){try{let r=JSON.parse(e);return new _e(r.code||`HTTP_${t}`,t,r.error||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}catch{return new _e(`HTTP_${t}`,t,e.slice(0,200)||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}}function Vr(e){return e instanceof _e?e:e instanceof x?new _e(e.code,503,e.message):e instanceof Error?new _e("CLIENT_ERROR",500,e.message):new _e("CLIENT_ERROR",500,"\u672A\u77E5\u9519\u8BEF")}var Ot=class{host;supportsBytes=!0;maxConcurrent=3;pageCacheCap=24;coverCacheCap=64;activeCount=0;pageGeneration=1;queue=[];queuedByKey=new Map;inFlightByKey=new Map;pageBytesCache=new Map;coverBytesCache=new Map;livePageUrls=new Map;liveCoverUrls=new Map;constructor(t){this.host=t}configure(t){this.supportsBytes=t.supportsBytes,this.maxConcurrent=t.isPhone?2:3,this.pageCacheCap=t.isPhone?12:24,this.trimLru(this.pageBytesCache,this.pageCacheCap)}async requestJson(t,r,o={}){try{let n=await this.host.serviceRequest({method:t,path:r,...o.query?{query:o.query}:{},...o.body!==void 0?{body:JSON.stringify(o.body)}:{}});if(n.status<200||n.status>=300)throw Pn(n.body,n.status);return JSON.parse(n.body)}catch(n){throw Vr(n)}}bootstrap(){return this.requestJson("GET","/api/bootstrap")}browse(t){return this.requestJson("GET","/api/fs/browse",{query:t?{path:t}:void 0})}previewRoot(t,r){return this.requestJson("POST","/api/roots/preview",{body:{path:t,...r?{label:r}:{}}})}getRootBooks(t){return this.requestJson("GET","/api/roots/books",{query:{rootId:t}})}updateRootSelection(t,r){return this.requestJson("PUT","/api/roots/selection",{body:{rootId:t,excludedRelativePaths:r}})}excludeBook(t){return this.requestJson("POST","/api/books/exclude",{body:{bookId:t}})}addRoot(t,r,o){return this.requestJson("POST","/api/roots",{body:{path:t,...r?{label:r}:{},...o&&o.length>0?{excludedRelativePaths:o}:{}}})}removeRoot(t){return this.requestJson("DELETE","/api/roots",{query:{id:t}})}rescan(){return this.requestJson("POST","/api/library/rescan",{body:{}})}getBookDetail(t){return this.requestJson("GET","/api/books/detail",{query:{bookId:t}})}getChapterPages(t){return this.requestJson("GET","/api/chapters/pages",{query:{chapterId:t}})}saveProgress(t){return this.requestJson("PUT","/api/progress",{body:t})}updateBookMeta(t,r){return this.requestJson("PATCH","/api/books/meta",{body:{bookId:t,...r}})}updatePreferences(t){return this.requestJson("PATCH","/api/preferences",{body:t})}clearCache(t="all"){return this.clearMemoryCaches(),this.requestJson("POST","/api/cache/clear",{body:{scope:t}})}cancelPendingPages(){this.pageGeneration+=1;for(let t=this.queue.length-1;t>=0;t-=1){let r=this.queue[t];if(!r.isCover){this.queue.splice(t,1),this.queuedByKey.delete(r.key);let o=new _e("CANCELLED",0,"Cancelled");for(let n of r.waiters)n.reject(o)}}}async fetchBinaryEndpoint(t,r,o){try{if(this.supportsBytes){let l=await this.host.serviceRequest({method:"GET",path:t,query:r,responseType:"bytes"});if(l.status<200||l.status>=300){let p=new TextDecoder().decode(l.bytes);throw Pn(p,l.status)}let i=$r(l.bytes)??o;return{bytes:l.bytes,mime:i,byteLength:l.bytes.byteLength}}let n=await this.requestJson("GET",t,{query:{...r,encoding:"base64"}}),s=di(n.base64),a=$r(s)??n.mime??o;return{bytes:s,mime:a,byteLength:s.byteLength}}catch(n){throw Vr(n)}}trimLru(t,r){for(;t.size>r;){let o=t.keys().next().value;if(o===void 0)break;t.delete(o)}}putCache(t,r,o){let n=t?this.coverBytesCache:this.pageBytesCache,s=t?this.coverCacheCap:this.pageCacheCap;n.has(r)&&n.delete(r),n.set(r,o),this.trimLru(n,s)}enqueue(t,r,o,n){let s=o?this.coverBytesCache:this.pageBytesCache,a=s.get(t);if(a)return s.delete(t),s.set(t,a),Promise.resolve(a);let l=this.inFlightByKey.get(t);if(l)return l;let i=this.queuedByKey.get(t);if(i)return r<i.priority&&(i.priority=r,this.sortQueue()),new Promise((f,m)=>{i.waiters.push({resolve:f,reject:m})});let p=this.pageGeneration;return new Promise((f,m)=>{let _={key:t,priority:r,generation:p,isCover:o,run:n,waiters:[{resolve:f,reject:m}]};this.queue.push(_),this.queuedByKey.set(t,_),this.sortQueue(),this.pump()})}sortQueue(){this.queue.sort((t,r)=>t.priority-r.priority)}pump(){for(;this.activeCount<this.maxConcurrent&&this.queue.length>0;){let t=this.queue.shift();if(this.queuedByKey.delete(t.key),!t.isCover&&t.generation!==this.pageGeneration){let o=new _e("CANCELLED",0,"Cancelled");for(let n of t.waiters)n.reject(o);continue}this.activeCount+=1;let r=t.run().then(o=>(this.putCache(t.isCover,t.key,o),o)).finally(()=>{this.activeCount-=1,this.inFlightByKey.delete(t.key),this.pump()});this.inFlightByKey.set(t.key,r),r.then(o=>{for(let n of t.waiters)n.resolve(o)},o=>{let n=Vr(o);for(let s of t.waiters)s.reject(n)})}}async loadPage(t,r,o,n,s=0){let a=`page:${t}:${r}:${o}`,l=await this.enqueue(a,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)),i=this.livePageUrls.get(a);return i||(i=URL.createObjectURL(new Blob([l.bytes],{type:l.mime})),this.livePageUrls.set(a,i)),{url:i,mime:l.mime,byteLength:l.byteLength,cacheKey:a}}preloadPage(t,r,o,n,s=1){let a=`page:${t}:${r}:${o}`;this.pageBytesCache.has(a)||this.enqueue(a,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)).catch(()=>{})}releasePageUrl(t){let r=this.livePageUrls.get(t);r&&(URL.revokeObjectURL(r),this.livePageUrls.delete(t))}revokeAllPageUrls(){for(let t of this.livePageUrls.values())URL.revokeObjectURL(t);this.livePageUrls.clear()}async loadCover(t,r,o=360){let n=`cover:${t}:${r}:${o}`,s=await this.enqueue(n,2,!0,()=>this.fetchBinaryEndpoint("/api/cover",{bookId:t,w:String(o)},"image/webp")),a=this.liveCoverUrls.get(n);return a||(a=URL.createObjectURL(new Blob([s.bytes],{type:s.mime})),this.liveCoverUrls.set(n,a)),{url:a,mime:s.mime,byteLength:s.byteLength,cacheKey:n}}clearMemoryCaches(){this.cancelPendingPages(),this.revokeAllPageUrls();for(let t of this.liveCoverUrls.values())URL.revokeObjectURL(t);this.liveCoverUrls.clear(),this.pageBytesCache.clear(),this.coverBytesCache.clear()}dispose(){this.clearMemoryCaches()}};var Ct="active_reading_v1";function In(e){if(!e||typeof e!="object"||Array.isArray(e))return null;let t=e;if(typeof t.bookId!="string"||!t.bookId||typeof t.chapterId!="string"||!t.chapterId||typeof t.pageIndex!="number"||!Number.isInteger(t.pageIndex)||t.pageIndex<0||typeof t.updatedAt!="number"||!Number.isFinite(t.updatedAt))return null;let r=typeof t.scrollRatio=="number"&&Number.isFinite(t.scrollRatio)?Math.max(0,Math.min(1,t.scrollRatio)):void 0;return{bookId:t.bookId,chapterId:t.chapterId,pageIndex:t.pageIndex,...r!==void 0?{scrollRatio:r}:{},updatedAt:t.updatedAt}}function wn(e,t,r=Date.now()){return!(!t||!e||r-e.updatedAt>216e5)}function et(){if(typeof document>"u")return!1;let e=document;return!!(e.fullscreenElement||e.webkitFullscreenElement)}async function Mn(e){if(typeof document>"u")return"immersive-fallback";if(et())return"native";let t=document,r=e,o=r.requestFullscreen??r.webkitRequestFullscreen;if(!(t.fullscreenEnabled??t.webkitFullscreenEnabled??!1)||typeof o!="function")return"immersive-fallback";try{return await o.call(e),et()?"native":"immersive-fallback"}catch{return"immersive-fallback"}}async function tt(){if(typeof document>"u"||!et())return;let e=document;try{typeof e.exitFullscreen=="function"?await e.exitFullscreen():typeof e.webkitExitFullscreen=="function"&&await e.webkitExitFullscreen()}catch{}}function pi(e){return typeof e=="string"&&e.trim().toLowerCase().startsWith("zh")?"zh-CN":"en"}function ui(e,t){return t?e.replace(/\{([a-zA-Z0-9_]+)\}/g,(r,o)=>{let n=t[o];return n===void 0?r:String(n)}):e}function Un(e){let t="zh-CN";return{setLocale:s=>{let a=pi(s);return a===t?!1:(t=a,!0)},getLocale:()=>t,t:(s,a)=>{let l=t==="en"?e[s]??s:s;return ui(l,a)}}}var hi={"\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026":"Connecting to OpenChamber\u2026","\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026":"Loading manga library\u2026",\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743:"Local service is not running or not approved","\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002":"Please enable and approve the local service in OpenChamber Settings \u2192 Extensions \u2192 Manga, then retry.",\u91CD\u8BD5\u8FDE\u63A5:"Retry",\u6F2B\u753B\u4E66\u67B6:"Manga Library","\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026":"Search title, chapter, PDF or subfolder\u2026",\u5168\u90E8:"All",\u5168\u90E8\u683C\u5F0F:"All Formats","\u4EC5\u770B PDF":"PDF",\u56FE\u7247\u76EE\u5F55:"Folder",\u5168\u90E8\u76EE\u5F55:"All Folders","\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026":"Filter subfolder\u2026",\u6839\u76EE\u5F55:"Root","\u5339\u914D\uFF1A{name}":"Matched: {name}","{count} \u4E2A PDF":"{count} PDF","{count} \u538B\u7F29\u5305":"{count} zip/rar","{count} \u5B50\u76EE\u5F55":"{count} dirs",\u6536\u85CF:"Favorites",\u6700\u8FD1\u9605\u8BFB:"Recent",\u540D\u79F0:"Title",\u6700\u8FD1\u66F4\u65B0:"Updated",\u5237\u65B0:"Refresh","\u5237\u65B0\u4E2D\u2026":"Refreshing\u2026",\u4E66\u5E93\u8BBE\u7F6E:"Library",\u9690\u79C1:"Privacy",\u9632\u7AA5\u4E2D:"Privacy On",\u9690\u79C1\u4E0E\u9632\u7AA5\u8BBE\u7F6E:"Privacy & Cover Masking","\u5F00\u542F\u5C01\u9762\u9A6C\u8D5B\u514B\uFF08\u9632\u7AA5\u6A21\u5F0F\uFF09":"Enable Cover Mosaic (Privacy Mode)",\u5C01\u9762\u906E\u7F69\u6837\u5F0F:"Cover Mask Style","\u771F\u50CF\u7D20\u9A6C\u8D5B\u514B\uFF08\u63A8\u8350\uFF09":"Pixel Mosaic (Recommended)",\u6BDB\u73BB\u7483\u6A21\u7CCA:"Frosted Blur","\u7EAF\u8272\u9690\u85CF\uFF08\u4E0D\u52A0\u8F7D\u5C01\u9762\uFF09":"Solid Hide (Skip Cover Load)","\u540C\u65F6\u8131\u654F\u4E66\u540D\uFF08\u4EC5\u4FDD\u7559\u9996\u5B57\uFF09":"Mask Book Titles (Keep First Char)","\u5F00\u542F\u540E\u4E66\u67B6\u3001\u7EE7\u7EED\u9605\u8BFB\u4E0E\u8BE6\u60C5\u5C01\u9762\u5747\u4F1A\u81EA\u52A8\u6253\u7801\uFF0C\u914D\u7F6E\u6301\u4E45\u4FDD\u5B58\u5728\u672C\u673A\u3002":"Masks covers across shelf, continue reading, and detail views. Saved persistently on host.",\u906E\u5C4F:"Hide",\u5168\u5C4F:"Fullscreen",\u9000\u51FA\u5168\u5C4F:"Exit Fullscreen",\u6C89\u6D78:"Immersive",\u9000\u51FA\u6C89\u6D78:"Exit Immersive","\u5DF2\u8FDB\u5165\u96F6\u7559\u767D\u6C89\u6D78\u6A21\u5F0F\uFF08\u6574\u7A97\u5168\u5C4F\u53EF\u7528\u53F3\u4E0A\u89D2\u5C55\u5F00\u56FE\u6807\u6216\u4FA7\u680F\u300C\u6269\u5C55\u9875\u9762 \u2192 \u6F2B\u753B\u300D\uFF09":"Edge-to-edge immersive mode active (use top-right expand or sidebar Extension Pages \u2192 Manga for full window)",\u5DF2\u5F00\u542F\u4E34\u65F6\u906E\u5C4F:"Privacy Screen Active","\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB":"Tap anywhere or press H to resume",\u7EE7\u7EED\u9605\u8BFB:"Continue Reading",\u5168\u90E8\u6F2B\u753B:"All Comics",\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"No manga folders added yet","\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002":"Add local folders on your OpenChamber host (image folders, CBZ, CBR, PDF). Both desktop and phone can stream and read.",\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"Add Folder",\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B:"No matching comics",\u6E05\u9664\u7B5B\u9009:"Clear filters","{count} \u8BDD":"{count} ch","{count} \u9875":"{count}p","\u7B2C {page}/{total} \u9875":"P{page}/{total}",\u5DF2\u8BFB\u5B8C:"Finished",\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406:"Library & Cache",\u8FD4\u56DE:"Back",\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55:"Configured Library Roots","\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09":"Folder path (supports ~/)","\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga":"e.g. ~/Comics or /Volumes/Manga","\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09":"Display name (optional)",\u6D4F\u89C8\u76EE\u5F55:"Browse",\u6DFB\u52A0:"Add","\u6DFB\u52A0\u4E2D\u2026":"Adding\u2026",\u626B\u63CF\u5E76\u9009\u4E66:"Scan & Pick","\u626B\u63CF\u4E2D\u2026":"Scanning\u2026",\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0:"Add All Directly",\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66:"Scan & Pick Here",\u52FE\u9009\u4E66\u76EE:"Manage Books","\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})":"Save Selection ({selected}/{total})","\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})":"Add Selected ({selected}/{total})","\u4FDD\u5B58\u4E2D\u2026":"Saving\u2026","\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D":"Scan Result: Check Books to Include","\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D":"Manage Books: Check Books to Keep on Shelf",\u5168\u9009:"Select All","\u4EC5\u9009 PDF":"PDF Only","\u4EC5\u9009 PDF/\u538B\u7F29\u5305":"PDF & Archives",\u5168\u4E0D\u9009:"Clear All",\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6:"No readable comics found in this folder","\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09":"Updated selection: {books} books visible ({pdfs} PDF)","\u5DF2\u9690\u85CF {count} \u672C":"{count} hidden",\u79FB\u51FA\u4E66\u67B6:"Remove from Shelf","\u79FB\u51FA\u4E66\u67B6\uFF1F":"Remove from shelf?",\u786E\u8BA4\u79FB\u51FA:"Remove","\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D":'Removed "{title}" from shelf (files untouched; restore in Library Settings)',\u79FB\u9664:"Remove",\u786E\u8BA4\u79FB\u9664:"Confirm Remove",\u53D6\u6D88:"Cancel","\u4EC5\u4ECE\u4E66\u5E93\u5217\u8868\u79FB\u9664\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u4EFB\u4F55\u6F2B\u753B\u6587\u4EF6\u3002":"Only removes the folder from the library list. No files on disk are ever deleted.","\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002":"Saved in ~/.config/openchamber/manga/ so updates or reinstalls keep your folders and progress. Removing never deletes files on disk.",\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55:"Choose Library Folder",\u4E0A\u7EA7\u76EE\u5F55:"Parent",\u9009\u62E9\u5F53\u524D\u76EE\u5F55:"Select This Folder",\u9009\u5B9A\u5E76\u6DFB\u52A0:"Add This Folder",\u4EC5\u586B\u5165\u8DEF\u5F84:"Fill Path Only",\u524D\u5F80\u4E66\u67B6:"Open Shelf","\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09":'Added "{name}": found {books} comics ({pdfs} PDF)',"{books} \u672C \xB7 {pdfs} PDF":"{books} books \xB7 {pdfs} PDF","{books} \u672C":"{books} books",\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939:"No subfolders here",\u65E0\u8BFB\u53D6\u6743\u9650:"No read permission","\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B":"Format & Tailscale Capabilities",\u5C01\u9762\u7F13\u5B58:"Covers",\u9875\u9762\u7F13\u5B58:"Pages","CBR \u7F13\u5B58":"CBR Unpack",\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58:"Clear All Cache","\u6E05\u7406\u4E2D\u2026":"Clearing\u2026",\u7F13\u5B58\u5DF2\u6E05\u7406:"Cache cleared","\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09":"Detected {count} unsupported files (e.g. .cb7 / .epub)","\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB":"Poppler (pdfinfo/pdftoppm) not found on host; install poppler to read PDF comics","\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)":"Optimizer: cwebp (WebP)","\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)":"Optimizer: sips (JPEG)","\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09":"Optimizer: none (original passthrough)",\u5F00\u59CB\u9605\u8BFB:"Start Reading",\u5DF2\u6536\u85CF:"Favorited",\u7AE0\u8282\u76EE\u5F55:"Chapters",\u6B63\u5E8F:"Asc",\u5012\u5E8F:"Desc",\u4EC5\u770B\u672A\u8BFB:"Unread Only",\u6807\u4E3A\u5DF2\u8BFB:"Mark Read",\u6807\u4E3A\u672A\u8BFB:"Mark Unread",\u5DF2\u8BFB:"Read",\u5728\u8BFB:"Reading",\u672A\u8BFB:"Unread",\u76EE\u5F55:"Chapters",\u8BBE\u7F6E:"Settings",\u4E0A\u4E00\u8BDD:"Prev Ch",\u4E0B\u4E00\u8BDD:"Next Ch",\u4E0A\u4E00\u9875:"Prev",\u4E0B\u4E00\u9875:"Next","\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09":"Quality (This Device)","\u7701\u6D41 1080w":"Saver 1080w","\u5747\u8861 1600w":"Balanced 1600w",\u539F\u56FE:"Original","Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002":"Saver 1080w is recommended over Tailscale on phone. Stored per device.","\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09":"Reading Mode (Book)",\u6761\u6F2B\u7AD6\u6ED1:"Vertical Strip",\u9875\u6F2B\u7FFB\u9875:"Paged","\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09":"Page Direction","\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)":"Right to Left (Manga)",\u4ECE\u5DE6\u5230\u53F3:"Left to Right",\u753B\u9762\u9002\u5E94:"Fit Mode",\u9002\u5E94\u5BBD\u5EA6:"Fit Width",\u9002\u5E94\u9AD8\u5EA6:"Fit Height",\u5B8C\u6574\u663E\u793A:"Contain","\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09":"Double-Page Spread (Wide)",\u6761\u6F2B\u5BBD\u5EA6:"Strip Width",\u6697\u8272\u9605\u8BFB\u80CC\u666F:"Dark Reader Canvas",\u5C40\u90E8\u653E\u5927:"Zoom","\u8FD8\u539F 1\xD7":"Reset 1\xD7",\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E:"End of Chapter","\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}":"Next: {title}",\u5DF2\u662F\u6700\u540E\u4E00\u8BDD:"Last Chapter",\u8FD4\u56DE\u76EE\u5F55:"Back to Chapters",\u52A0\u8F7D\u5931\u8D25:"Failed to load",\u91CD\u8BD5:"Retry","\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875":"Synced from another device: {chapter} P{page}",\u8DF3\u8F6C:"Jump",\u5FFD\u7565:"Dismiss",\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247:"No readable images found in this chapter","\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875":"Tap left: Next \xB7 Center: HUD \xB7 Right: Prev","\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875":"Tap left: Prev \xB7 Center: HUD \xB7 Right: Next",\u5173\u95ED:"Close",\u672A\u77E5\u9519\u8BEF:"Unknown error"},kt=Un(hi),d=kt.t;var Ln=`/* openchamber-manga business layout and multi-device reader styles */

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
  flex-wrap: wrap;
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
  flex-wrap: wrap;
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

.manga-reader-shell.is-immersive .manga-strip-column {
  padding-top: 0;
  padding-bottom: 24px;
}

.manga-reader-shell.is-immersive .manga-tap-hint {
  display: none;
}

:fullscreen .manga-app {
  padding: 0;
}

@supports (container-type: inline-size) {
  @container (max-width: 360px) {
    .manga-reader-topbar {
      gap: 4px;
      padding: 6px 6px;
    }
    .manga-hud-group {
      gap: 4px;
    }
    .manga-hud-btn {
      padding: 0 7px;
      font-size: 11.5px;
    }
  }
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
  flex-wrap: wrap;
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
  flex-wrap: wrap;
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
`;function De(e,t){if(!t)return e;let r=[...e.trim()];return r.length===0?"***":r.length===1?"*":`${r[0]}***`}function gi(e,t,r=12){let o=Math.max(6,Math.min(24,Math.round(r)));if(!e||!t||e<=0||t<=0)return{cols:o,rows:Math.round(o*1.4)};let n=t/e,s=Math.max(6,Math.min(36,Math.round(o*n)));return{cols:o,rows:s}}function Pt(e){return e.privacyMode&&e.privacyStyle==="solid"}function It(e){return e.privacyMode?` is-privacy-${e.privacyStyle}`:""}function mi(e,t=12){try{let{cols:r,rows:o}=gi(e.naturalWidth,e.naturalHeight,t),n=document.createElement("canvas");n.width=r,n.height=o;let s=n.getContext("2d");if(!s)return null;s.imageSmoothingEnabled=!0,s.drawImage(e,0,0,r,o);let a=document.createElement("canvas"),l=16;a.width=r*l,a.height=o*l;let i=a.getContext("2d");return i?(i.imageSmoothingEnabled=!1,i.drawImage(n,0,0,r,o,0,0,a.width,a.height),a.toDataURL("image/png")):null}catch{return null}}function wt(e,t,r,o,n){if(!r||o==="blur"){e.src=t,e.classList.add("is-loaded");return}if(o==="solid"){e.removeAttribute("src"),e.classList.remove("is-loaded");return}let s=new Image;s.decoding="async",s.onload=()=>{if(!n()||!e.isConnected)return;let a=mi(s,12);a?(e.src=a,e.classList.add("is-loaded","is-mosaic-bitmap")):(e.src=t,e.classList.add("is-loaded","is-mosaic-fallback"))},s.onerror=()=>{},s.src=t}function j(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var Mt=class{root;client;callbacks;detail;globalPrefs;isPageSurface;descending=!1;unreadOnly=!1;confirmingExclude=!1;disposables=[];disposed=!1;constructor(t,r,o,n,s){this.root=t,this.client=r,this.detail=o,this.globalPrefs=n,this.callbacks=s,this.isPageSurface=s.isPageSurface??!1,this.render()}setPageSurface(t){this.isPageSurface!==t&&(this.isPageSurface=t,this.render())}update(t,r){this.detail=t,this.globalPrefs=r,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}resolveResumeTarget(){let t=this.detail.chapters;if(t.length===0)return null;let r=this.detail.progress;if(r){let o=t.find(n=>n.id===r.chapterId);if(o){let n=r.position.kind==="pages"?r.position.pageIndex:0;return{chapter:o,pageIndex:n}}}return{chapter:t[0],pageIndex:0}}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let{book:t,chapters:r,progress:o,bookPrefs:n}=this.detail,s=this.globalPrefs.privacyMode&&this.globalPrefs.privacyMaskTitle,a=De(t.title,s),l=j("div","manga-view manga-detail");this.root.appendChild(l);let i=j("header","manga-topbar"),p=j("div"),f=K(p,{label:`\u2190 ${d("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>this.callbacks.onBack()});if(this.disposables.push(f),i.appendChild(p),i.appendChild(j("h1","manga-h1 manga-ellipsis",a)),this.isPageSurface&&this.callbacks.onExitPage){let v=j("div"),W=K(v,{label:d("\u9000\u51FA\u5168\u5C4F"),size:"sm",variant:"ghost",onClick:()=>this.callbacks.onExitPage?.()});this.disposables.push(W),i.appendChild(v)}l.appendChild(i);let m=j("div","manga-scroll-body");l.appendChild(m);let _=j("section","manga-detail-hero"),b=j("div",`manga-detail-cover${It(this.globalPrefs)}`);if(b.appendChild(j("span","manga-cover-fallback",this.globalPrefs.privacyMode&&this.globalPrefs.privacyStyle==="solid"?"\u{1F512}":a.slice(0,2))),t.hasCover&&!Pt(this.globalPrefs)){let v=j("img","manga-cover-img");v.alt=a,b.appendChild(v),this.client.loadCover(t.id,t.coverSignature,360).then(W=>{this.disposed||!v.isConnected||wt(v,W.url,this.globalPrefs.privacyMode,this.globalPrefs.privacyStyle,()=>!this.disposed)}).catch(()=>{})}_.appendChild(b);let y=j("div","manga-detail-info");y.appendChild(j("h2","manga-detail-title",a)),y.appendChild(j("div","ext-muted",`${d("{count} \u8BDD",{count:r.length})} \xB7 ${t.formats.map(v=>v.toUpperCase()).join(" / ")}`));let N=j("div","ext-actions manga-hero-actions"),C=this.resolveResumeTarget();if(C){let v=j("div"),W=K(v,{label:o?d("\u7EE7\u7EED\u9605\u8BFB"):d("\u5F00\u59CB\u9605\u8BFB"),size:"sm",onClick:()=>this.callbacks.onOpenChapter(C.chapter,C.pageIndex)});this.disposables.push(W),N.appendChild(v)}let w=j("div"),$=K(w,{label:t.favorite?`\u2605 ${d("\u5DF2\u6536\u85CF")}`:`\u2606 ${d("\u6536\u85CF")}`,size:"sm",variant:t.favorite?"secondary":"outline",onClick:()=>{this.callbacks.onUpdateBookPrefs({favorite:!t.favorite})}});if(this.disposables.push($),N.appendChild(w),this.confirmingExclude){let v=j("div"),W=K(v,{label:d("\u786E\u8BA4\u79FB\u51FA"),size:"sm",variant:"destructive",onClick:()=>{this.confirmingExclude=!1,this.callbacks.onExcludeBook()}});this.disposables.push(W),N.appendChild(v);let Ee=j("div"),J=K(Ee,{label:d("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!1,this.render()}});this.disposables.push(J),N.appendChild(Ee)}else{let v=j("div"),W=K(v,{label:d("\u79FB\u51FA\u4E66\u67B6"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!0,this.render()}});this.disposables.push(W),N.appendChild(v)}y.appendChild(N);let D=j("div","manga-detail-mode"),q=n.readingMode??this.globalPrefs.defaultMode,V=n.readingDirection??this.globalPrefs.defaultDirection,Q=q==="strip"?"strip":V==="rtl"?"paged-rtl":"paged-ltr",se=xe(D,{label:d("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:Q,options:[{id:"strip",label:d("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged-rtl",label:`${d("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${d("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")}`},{id:"paged-ltr",label:`${d("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${d("\u4ECE\u5DE6\u5230\u53F3")}`}],onChange:v=>{se.update({value:v}),v==="strip"?this.callbacks.onUpdateBookPrefs({readingMode:"strip"}):v==="paged-rtl"?this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"rtl"}):this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"ltr"})}});this.disposables.push(se),y.appendChild(D),_.appendChild(y),m.appendChild(_);let Z=j("div","manga-chapter-head");Z.appendChild(j("h2","manga-section-title",`${d("\u7AE0\u8282\u76EE\u5F55")} (${r.length})`));let z=j("div","ext-actions"),ee=j("div"),X=K(ee,{label:this.descending?d("\u5012\u5E8F"):d("\u6B63\u5E8F"),size:"xs",variant:"outline",onClick:()=>{this.descending=!this.descending,this.render()}});this.disposables.push(X),z.appendChild(ee);let A=j("div"),T=K(A,{label:d("\u4EC5\u770B\u672A\u8BFB"),size:"xs",variant:this.unreadOnly?"default":"outline",onClick:()=>{this.unreadOnly=!this.unreadOnly,this.render()}});this.disposables.push(T),z.appendChild(A),Z.appendChild(z),m.appendChild(Z);let P=r.filter(v=>!this.unreadOnly||!v.completed),le=this.descending?[...P].reverse():P,Y=j("div","manga-chapter-list");for(let v of le){let W=o?.chapterId===v.id,Ee=j("div",`manga-chapter-row${W?" is-current":""}${v.completed?" is-read":""}`),J=j("button","manga-chapter-open");J.type="button",J.addEventListener("click",()=>{let R=W&&o?.position.kind==="pages"?o.position.pageIndex:v.lastPageIndex??0;this.callbacks.onOpenChapter(v,R)});let g=j("div","manga-chapter-info");g.appendChild(j("div","manga-chapter-title",v.title));let E=[v.format.toUpperCase()];v.pageCount!==null&&E.push(d("{count} \u9875",{count:v.pageCount})),v.completed?E.push(d("\u5DF2\u8BFB")):v.lastPageIndex!==null&&v.lastPageIndex>0?E.push(`P${v.lastPageIndex+1}`):W&&E.push(d("\u5728\u8BFB")),g.appendChild(j("div","ext-muted",E.join(" \xB7 "))),J.appendChild(g),Ee.appendChild(J);let k=j("button","manga-chapter-mark",v.completed?d("\u6807\u4E3A\u672A\u8BFB"):d("\u6807\u4E3A\u5DF2\u8BFB"));k.type="button",k.addEventListener("click",R=>{R.stopPropagation(),this.callbacks.onToggleChapterRead(v,!v.completed)}),Ee.appendChild(k),Y.appendChild(Ee)}m.appendChild(Y)}};function Ei(e,t){if(!t)return!0;let r=t.indexOf(":");if(r<0)return!0;let o=t.slice(0,r),n=t.slice(r+1);return e.rootId!==o?!1:n?e.folderPath===n||e.folderPath.startsWith(`${n}/`):!0}function Nn(e,t){let r=t.query.trim().toLowerCase(),o=[];for(let n of e){if(t.favoritesOnly&&!n.favorite||t.format!=="all"&&!n.formats.includes(t.format)||!Ei(n,t.subdirectoryKey))continue;if(!r){o.push({book:n,matchedChapterTitle:null});continue}let s=n.title.toLowerCase().includes(r),a=n.relativePath.toLowerCase().includes(r)||n.folderPath.toLowerCase().includes(r)||n.rootLabel.toLowerCase().includes(r),l=n.formats.some(p=>p.toLowerCase()===r),i=n.chapterTitles.find(p=>p.toLowerCase().includes(r))??null;(s||a||l||i!==null)&&o.push({book:n,matchedChapterTitle:i&&i.toLowerCase()!==n.title.toLowerCase()?i:null})}return o.sort((n,s)=>{if(t.sortBy==="recent"){let a=n.book.progress?.updatedAt??0,l=s.book.progress?.updatedAt??0;return a!==l?l-a:s.book.updatedAt-n.book.updatedAt}return t.sortBy==="updated"&&n.book.updatedAt!==s.book.updatedAt?s.book.updatedAt-n.book.updatedAt:n.book.title.localeCompare(s.book.title,void 0,{numeric:!0,sensitivity:"base"})}),o}function Dn(e){let t={all:e.length,pdf:0,cbz:0,cbr:0,folder:0};for(let r of e)for(let o of r.formats)t[o]+=1;return t}var Wr={folder:"DIR",cbz:"CBZ",cbr:"CBR",pdf:"PDF"};function h(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var Ut=class{root;client;callbacks;data;isPageSurface;searchQuery="";favoritesOnly=!1;formatFilter="all";subdirectoryKey="";sortBy="recent";showSettings=!1;refreshing=!1;pathDraft="";labelDraft="";addingRoot=!1;previewLoading=!1;previewState=null;previewSelected=new Set;confirmingExcludeBookId=null;confirmingRemoveId=null;clearingCache=!1;browserState=null;browserLoading=!1;browserError=null;settingsError=null;settingsNotice=null;disposables=[];coverObserver=null;disposed=!1;constructor(t,r,o,n){this.root=t,this.client=r,this.data=o,this.callbacks=n,this.isPageSurface=n.isPageSurface??!1,this.render()}setPageSurface(t){this.isPageSurface!==t&&(this.isPageSurface=t,this.render())}updateData(t){this.data=t,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[],this.coverObserver&&(this.coverObserver.disconnect(),this.coverObserver=null)}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}filteredMatches(){return Nn(this.data.books,{query:this.searchQuery,favoritesOnly:this.favoritesOnly,format:this.formatFilter,subdirectoryKey:this.subdirectoryKey,sortBy:this.sortBy})}hasActiveFilters(){return!!(this.searchQuery.trim()||this.favoritesOnly||this.formatFilter!=="all"||this.subdirectoryKey)}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let t=h("div","manga-view manga-library");if(this.root.appendChild(t),this.showSettings){this.renderSettingsView(t);return}this.renderShelfView(t)}renderShelfView(t){let r=h("header","manga-topbar"),o=h("div","manga-topbar-title");o.appendChild(h("h1","manga-h1",d("\u6F2B\u753B\u4E66\u67B6"))),r.appendChild(o);let n=h("div","manga-topbar-actions"),s=h("div"),a=this.data.preferences.privacyMode,l=K(s,{label:a?`\u{1F512} ${d("\u9632\u7AA5\u4E2D")}`:d("\u9690\u79C1"),size:"sm",variant:a?"default":"ghost",onClick:()=>{this.callbacks.onUpdateGlobalPrefs({privacyMode:!a})}});this.disposables.push(l),n.appendChild(s);let i=h("div"),p=K(i,{label:this.refreshing?d("\u5237\u65B0\u4E2D\u2026"):d("\u5237\u65B0"),size:"sm",variant:"ghost",disabled:this.refreshing,onClick:()=>{this.refreshing||(this.refreshing=!0,this.render(),this.callbacks.onRefresh().finally(()=>{this.refreshing=!1,this.disposed||this.render()}))}});this.disposables.push(p),n.appendChild(i);let f=h("div"),m=K(f,{label:d("\u4E66\u5E93\u8BBE\u7F6E"),size:"sm",variant:"outline",onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}});if(this.disposables.push(m),n.appendChild(f),this.isPageSurface&&this.callbacks.onExitPage){let X=h("div"),A=K(X,{label:d("\u9000\u51FA\u5168\u5C4F"),size:"sm",variant:"ghost",onClick:()=>{this.callbacks.onExitPage?.()}});this.disposables.push(A),n.appendChild(X)}r.appendChild(n),t.appendChild(r);let _=h("div","manga-scroll-body");if(t.appendChild(_),this.renderNotices(_),this.data.roots.length===0){let X=h("div","manga-empty-wrap"),A=ze(X,{title:d("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),body:d("\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002"),action:{label:d("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}}});this.disposables.push(A),_.appendChild(X);return}let b=h("div","manga-shelf-controls"),y=h("div","manga-search-slot"),N=Gr(y,{value:this.searchQuery,placeholder:d("\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026"),onChange:X=>{this.searchQuery=X,N.update({value:X}),this.renderShelfGridOnly(ee)}});this.disposables.push(N),b.appendChild(y);let C=Dn(this.data.books),w=h("div","manga-format-bar"),$=[{id:"all",label:d("\u5168\u90E8\u683C\u5F0F"),count:C.all},{id:"pdf",label:"PDF",count:C.pdf},{id:"cbz",label:"CBZ",count:C.cbz},{id:"cbr",label:"CBR",count:C.cbr},{id:"folder",label:d("\u56FE\u7247\u76EE\u5F55"),count:C.folder}];for(let X of $){if(X.id!=="all"&&X.id!=="pdf"&&X.count===0)continue;let A=h("button",`manga-fmt-chip${this.formatFilter===X.id?" is-active":""}`,`${X.label} (${X.count})`);A.type="button",A.addEventListener("click",()=>{this.formatFilter=X.id,this.render()}),w.appendChild(A)}b.appendChild(w);let D=h("div","manga-filter-row"),q=h("div","manga-filter-left");if(this.data.subdirectories&&this.data.subdirectories.length>0){let X=h("div","manga-subdir-slot"),A=this.data.roots.length>1,T=[{id:"",label:`${d("\u5168\u90E8\u76EE\u5F55")} (${this.data.books.length})`},...this.data.subdirectories.map(Y=>{let v=Y.path?A?`${Y.rootLabel}/${Y.path}`:Y.path:A?`${Y.rootLabel} (${d("\u6839\u76EE\u5F55")})`:d("\u6839\u76EE\u5F55"),W=Y.pdfCount>0?`${Y.bookCount} \xB7 ${Y.pdfCount} PDF`:String(Y.bookCount);return{id:Y.key,label:`\u{1F4C1} ${v}`,hint:W}})],P=T.some(Y=>Y.id===this.subdirectoryKey)?this.subdirectoryKey:"";this.subdirectoryKey=P;let le=xe(X,{value:this.subdirectoryKey,options:T,searchable:!0,searchPlaceholder:d("\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026"),onChange:Y=>{this.subdirectoryKey=Y,le.update({value:Y}),this.render()}});this.disposables.push(le),q.appendChild(X)}let V=h("div","manga-fav-filter-slot"),Q=K(V,{label:this.favoritesOnly?`\u2605 ${d("\u6536\u85CF")}`:d("\u5168\u90E8"),size:"sm",variant:this.favoritesOnly?"default":"outline",onClick:()=>{this.favoritesOnly=!this.favoritesOnly,this.render()}});this.disposables.push(Q),q.appendChild(V),D.appendChild(q);let se=h("div","manga-sort-slot"),Z=xe(se,{value:this.sortBy,options:[{id:"recent",label:d("\u6700\u8FD1\u9605\u8BFB")},{id:"title",label:d("\u540D\u79F0")},{id:"updated",label:d("\u6700\u8FD1\u66F4\u65B0")}],onChange:X=>{this.sortBy=X,Z.update({value:X}),this.renderShelfGridOnly(ee)}});if(this.disposables.push(Z),D.appendChild(se),b.appendChild(D),_.appendChild(b),this.data.recent.length>0&&!this.hasActiveFilters()){let X=h("section","manga-section");X.appendChild(h("h2","manga-section-title",d("\u7EE7\u7EED\u9605\u8BFB")));let A=h("div","manga-recent-list");for(let T of this.data.recent.slice(0,3))A.appendChild(this.createRecentCard(T));X.appendChild(A),_.appendChild(X)}let z=h("section","manga-section");z.appendChild(h("h2","manga-section-title",d("\u5168\u90E8\u6F2B\u753B")));let ee=h("div");z.appendChild(ee),_.appendChild(z),this.renderShelfGridOnly(ee)}renderNotices(t){let r=h("div","manga-notices"),o=!1;for(let n of this.data.warnings){o=!0;let s=h("div"),a=je(s,{tone:"warning",title:n.message});this.disposables.push(a),r.appendChild(s)}if(!this.data.capabilities.pdf&&this.data.books.some(n=>n.formats.includes("pdf"))){o=!0;let n=h("div"),s=je(n,{tone:"warning",title:d("\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB")});this.disposables.push(s),r.appendChild(n)}if(this.data.unsupportedCount>0){o=!0;let n=h("p","ext-notice",d("\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09",{count:this.data.unsupportedCount}));r.appendChild(n)}o&&t.appendChild(r)}ensureCoverObserver(){return this.coverObserver?this.coverObserver:(this.coverObserver=new IntersectionObserver(t=>{for(let r of t){if(!r.isIntersecting)continue;let o=r.target,n=o.dataset.bookId,s=o.dataset.coverSig;!n||!s||o.dataset.loaded==="1"||(o.dataset.loaded="1",this.coverObserver?.unobserve(o),this.client.loadCover(n,s,360).then(a=>{this.disposed||!o.isConnected||wt(o,a.url,this.data.preferences.privacyMode,this.data.preferences.privacyStyle,()=>!this.disposed)}).catch(()=>{o.dataset.loaded="err"}))}},{rootMargin:"180px 0px"}),this.coverObserver)}displayBookTitle(t){let r=this.data.preferences;return De(t,r.privacyMode&&r.privacyMaskTitle)}attachLazyCover(t,r){let o=this.data.preferences,n=h("div",`${r}${It(o)}`),s=this.displayBookTitle(t.title),a=o.privacyMode&&o.privacyStyle==="solid"?"\u{1F512}":s.slice(0,2),l=h("span","manga-cover-fallback",a);if(n.appendChild(l),t.hasCover&&!Pt(o)){let i=h("img","manga-cover-img");i.alt=s,i.decoding="async",i.dataset.bookId=t.id,i.dataset.coverSig=t.coverSignature,n.appendChild(i),this.ensureCoverObserver().observe(i)}return n}createRecentCard(t){let r=h("button","manga-recent-card");r.type="button",r.addEventListener("click",()=>this.callbacks.onContinueBook(t)),r.appendChild(this.attachLazyCover(t,"manga-recent-thumb"));let o=h("div","manga-recent-info");o.appendChild(h("div","manga-card-title",this.displayBookTitle(t.title)));let n=t.progress,s=[];if(n?.chapterTitle&&n.chapterTitle!==t.title&&s.push(this.displayBookTitle(n.chapterTitle)),n?.position.kind==="pages"&&n.position.totalPages>0&&s.push(d("\u7B2C {page}/{total} \u9875",{page:n.position.pageIndex+1,total:n.position.totalPages})),o.appendChild(h("div","manga-card-sub",s.join(" \xB7 ")||d("\u7EE7\u7EED\u9605\u8BFB"))),n?.position.kind==="pages"&&n.position.totalPages>0){let a=Math.min(100,Math.round((n.position.pageIndex+1)/n.position.totalPages*100)),l=h("div","manga-progress-track"),i=h("div","manga-progress-fill");i.style.width=`${a}%`,l.appendChild(i),o.appendChild(l)}return r.appendChild(o),r}renderShelfGridOnly(t){t.replaceChildren();let r=this.filteredMatches();if(r.length===0){let n=h("div","manga-empty-wrap"),s=ze(n,{title:d("\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B"),action:this.hasActiveFilters()?{label:d("\u6E05\u9664\u7B5B\u9009"),onClick:()=>{this.searchQuery="",this.favoritesOnly=!1,this.formatFilter="all",this.subdirectoryKey="",this.render()}}:void 0});this.disposables.push(s),t.appendChild(n);return}let o=h("div","manga-book-grid");for(let n of r)o.appendChild(this.createBookCard(n.book,n.matchedChapterTitle));t.appendChild(o)}createBookCard(t,r){let o=h("div","manga-book-card"),n=h("button","manga-book-open");n.type="button",n.addEventListener("click",()=>this.callbacks.onOpenBook(t));let s=this.attachLazyCover(t,"manga-book-cover"),a=h("div","manga-cover-badges");for(let _ of t.formats.slice(0,2))a.appendChild(h("span","manga-format-pill",Wr[_]));if(s.appendChild(a),t.progress?.position.kind==="pages"&&t.progress.position.totalPages>0){let _=Math.min(100,Math.round((t.progress.position.pageIndex+1)/t.progress.position.totalPages*100)),b=h("div","manga-cover-progress"),y=h("div","manga-cover-progress-fill");y.style.width=`${_}%`,b.appendChild(y),s.appendChild(b)}n.appendChild(s);let l=h("div","manga-book-meta");l.appendChild(h("div","manga-card-title",this.displayBookTitle(t.title)));let i=t.chapterCount>1?d("{count} \u8BDD",{count:t.chapterCount}):t.pageCount!==null?d("{count} \u9875",{count:t.pageCount}):Wr[t.formats[0]??"folder"];l.appendChild(h("div","manga-card-sub",i)),t.folderPath&&l.appendChild(h("div","manga-card-folder",`\u{1F4C1} ${t.folderPath}`)),r&&l.appendChild(h("div","manga-card-match",d("\u5339\u914D\uFF1A{name}",{name:r}))),n.appendChild(l),o.appendChild(n);let p=h("div","manga-card-corner-tools"),f=h("button",`manga-fav-btn${t.favorite?" is-fav":""}`,t.favorite?"\u2605":"\u2606");f.type="button",f.setAttribute("aria-label",d("\u6536\u85CF")),f.addEventListener("click",_=>{_.stopPropagation(),this.callbacks.onToggleFavorite(t)}),p.appendChild(f);let m=h("button","manga-remove-card-btn","\xD7");if(m.type="button",m.setAttribute("aria-label",d("\u79FB\u51FA\u4E66\u67B6")),m.title=d("\u79FB\u51FA\u4E66\u67B6"),m.addEventListener("click",_=>{_.stopPropagation(),this.confirmingExcludeBookId=this.confirmingExcludeBookId===t.id?null:t.id,this.render()}),p.appendChild(m),o.appendChild(p),this.confirmingExcludeBookId===t.id){let _=h("div","manga-card-confirm");_.appendChild(h("span","manga-card-confirm-label",d("\u79FB\u51FA\u4E66\u67B6\uFF1F")));let b=h("div","manga-card-confirm-btns"),y=h("button","manga-mini-btn is-danger",d("\u786E\u8BA4\u79FB\u51FA"));y.type="button",y.addEventListener("click",C=>{C.stopPropagation(),this.confirmingExcludeBookId=null,this.callbacks.onExcludeBook(t)});let N=h("button","manga-mini-btn",d("\u53D6\u6D88"));N.type="button",N.addEventListener("click",C=>{C.stopPropagation(),this.confirmingExcludeBookId=null,this.render()}),b.appendChild(y),b.appendChild(N),_.appendChild(b),o.appendChild(_)}return o}renderSettingsView(t){let r=h("header","manga-topbar"),o=h("div"),n=K(o,{label:`\u2190 ${d("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>{this.showSettings=!1,this.browserState=null,this.confirmingRemoveId=null,this.render()}});this.disposables.push(n),r.appendChild(o),r.appendChild(h("h1","manga-h1",d("\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406"))),t.appendChild(r);let s=h("div","manga-scroll-body manga-settings-body");if(t.appendChild(s),this.settingsError){let v=h("div"),W=je(v,{tone:"error",title:this.settingsError});this.disposables.push(W),s.appendChild(v)}if(this.settingsNotice){let v=h("div"),W=je(v,{tone:"success",title:this.settingsNotice,action:{label:d("\u524D\u5F80\u4E66\u67B6"),onClick:()=>{this.showSettings=!1,this.settingsNotice=null,this.browserState=null,this.render()}}});this.disposables.push(W),s.appendChild(v)}let a=h("section","manga-panel-card");a.appendChild(h("h2","manga-section-title",d("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));let l=h("div"),i=Rt(l,{label:d("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),placeholder:d("\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga"),value:this.pathDraft,mono:!0,onChange:v=>{this.pathDraft=v,i.update({value:v})}});l.addEventListener("keydown",v=>{v.key==="Enter"&&!v.isComposing&&v.keyCode!==229&&!this.addingRoot&&(v.preventDefault(),this.handleAddRoot())}),this.disposables.push(i),a.appendChild(l);let p=h("div"),f=Rt(p,{label:d("\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09"),value:this.labelDraft,onChange:v=>{this.labelDraft=v,f.update({value:v})}});this.disposables.push(f),a.appendChild(p);let m=h("div","ext-actions"),_=h("div"),b=K(_,{label:this.previewLoading?d("\u626B\u63CF\u4E2D\u2026"):d("\u626B\u63CF\u5E76\u9009\u4E66"),size:"sm",disabled:this.previewLoading||this.addingRoot,onClick:()=>{this.handlePreviewRoot()}});this.disposables.push(b),m.appendChild(_);let y=h("div"),N=K(y,{label:this.addingRoot?d("\u6DFB\u52A0\u4E2D\u2026"):d("\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0"),size:"sm",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{this.handleAddRoot()}});this.disposables.push(N),m.appendChild(y);let C=h("div"),w=K(C,{label:d("\u6D4F\u89C8\u76EE\u5F55"),size:"sm",variant:"outline",disabled:this.browserLoading,onClick:()=>{this.openDirectoryBrowser(this.pathDraft.trim()||void 0)}});this.disposables.push(w),m.appendChild(C),a.appendChild(m),(this.browserState||this.browserLoading||this.browserError)&&a.appendChild(this.renderFolderBrowser()),this.previewState&&a.appendChild(this.renderBookPicker(this.previewState)),s.appendChild(a);let $=h("section","manga-panel-card");if($.appendChild(h("h2","manga-section-title",d("\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55"))),$.appendChild(h("p","ext-muted",d("\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002"))),this.data.roots.length===0)$.appendChild(h("p","ext-muted",d("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));else{let v=h("div","manga-root-list");for(let W of this.data.roots){let Ee=this.data.books.filter(M=>M.rootId===W.id),J=Ee.filter(M=>M.formats.includes("pdf")).length,g=this.data.excludedCounts?.[W.id]??0,E=[J>0?d("{books} \u672C \xB7 {pdfs} PDF",{books:Ee.length,pdfs:J}):d("{books} \u672C",{books:Ee.length})];g>0&&E.push(d("\u5DF2\u9690\u85CF {count} \u672C",{count:g}));let k=h("div","manga-root-row"),R=h("div","manga-root-info");R.appendChild(h("div","manga-root-label",`${W.label} (${E.join(" \xB7 ")})`)),R.appendChild(h("div","manga-root-path",W.path)),k.appendChild(R);let I=h("div","ext-actions");if(this.confirmingRemoveId===W.id){let M=h("div"),he=K(M,{label:d("\u786E\u8BA4\u79FB\u9664"),size:"xs",variant:"destructive",onClick:()=>{this.handleRemoveRoot(W.id)}});this.disposables.push(he),I.appendChild(M);let ge=h("div"),ie=K(ge,{label:d("\u53D6\u6D88"),size:"xs",variant:"ghost",onClick:()=>{this.confirmingRemoveId=null,this.render()}});this.disposables.push(ie),I.appendChild(ge)}else{let M=h("div"),he=K(M,{label:d("\u52FE\u9009\u4E66\u76EE"),size:"xs",variant:"outline",disabled:this.previewLoading,onClick:()=>{this.handleManageRootBooks(W.id)}});this.disposables.push(he),I.appendChild(M);let ge=h("div"),ie=K(ge,{label:d("\u79FB\u9664"),size:"xs",variant:"outline",onClick:()=>{this.confirmingRemoveId=W.id,this.render()}});this.disposables.push(ie),I.appendChild(ge)}k.appendChild(I),v.appendChild(k)}$.appendChild(v)}s.appendChild($);let D=h("section","manga-panel-card");D.appendChild(h("h2","manga-section-title",d("\u9690\u79C1\u4E0E\u9632\u7AA5\u8BBE\u7F6E"))),D.appendChild(h("p","ext-muted",d("\u5F00\u542F\u540E\u4E66\u67B6\u3001\u7EE7\u7EED\u9605\u8BFB\u4E0E\u8BE6\u60C5\u5C01\u9762\u5747\u4F1A\u81EA\u52A8\u6253\u7801\uFF0C\u914D\u7F6E\u6301\u4E45\u4FDD\u5B58\u5728\u672C\u673A\u3002")));let q=h("div"),V=Le(q,{label:d("\u5F00\u542F\u5C01\u9762\u9A6C\u8D5B\u514B\uFF08\u9632\u7AA5\u6A21\u5F0F\uFF09"),checked:this.data.preferences.privacyMode,onChange:v=>{V.update({checked:v}),this.callbacks.onUpdateGlobalPrefs({privacyMode:v})}});this.disposables.push(V),D.appendChild(q);let Q=h("div","manga-privacy-style-slot"),se=xe(Q,{label:d("\u5C01\u9762\u906E\u7F69\u6837\u5F0F"),value:this.data.preferences.privacyStyle,options:[{id:"mosaic",label:d("\u771F\u50CF\u7D20\u9A6C\u8D5B\u514B\uFF08\u63A8\u8350\uFF09")},{id:"blur",label:d("\u6BDB\u73BB\u7483\u6A21\u7CCA")},{id:"solid",label:d("\u7EAF\u8272\u9690\u85CF\uFF08\u4E0D\u52A0\u8F7D\u5C01\u9762\uFF09")}],onChange:v=>{let W=v;se.update({value:W}),this.callbacks.onUpdateGlobalPrefs({privacyStyle:W})}});this.disposables.push(se),D.appendChild(Q);let Z=h("div"),z=Le(Z,{label:d("\u540C\u65F6\u8131\u654F\u4E66\u540D\uFF08\u4EC5\u4FDD\u7559\u9996\u5B57\uFF09"),checked:this.data.preferences.privacyMaskTitle,onChange:v=>{z.update({checked:v}),this.callbacks.onUpdateGlobalPrefs({privacyMaskTitle:v})}});this.disposables.push(z),D.appendChild(Z),s.appendChild(D);let ee=h("section","manga-panel-card");ee.appendChild(h("h2","manga-section-title",`${d("\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B")} \xB7 v${this.data.version}`));let X=h("div","manga-cap-pills");X.appendChild(h("span","manga-cap-pill is-ok","CBZ / ZIP \u2713")),X.appendChild(h("span","manga-cap-pill is-ok","CBR (RAR4/5 WASM) \u2713")),X.appendChild(h("span",`manga-cap-pill ${this.data.capabilities.pdf?"is-ok":"is-warn"}`,this.data.capabilities.pdf?"PDF (Poppler) \u2713":"PDF (Poppler \u2717)"));let A=this.data.capabilities.imageOptimizer==="cwebp"?d("\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)"):this.data.capabilities.imageOptimizer==="sips"?d("\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)"):d("\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09");X.appendChild(h("span",`manga-cap-pill ${this.data.capabilities.imageOptimizer!=="none"?"is-ok":"is-warn"}`,A)),ee.appendChild(X);let T=this.data.cacheStats,P=h("div","manga-cache-grid");P.appendChild(this.createStatCell(d("\u5C01\u9762\u7F13\u5B58"),Ne(T.thumbsBytes))),P.appendChild(this.createStatCell(d("\u9875\u9762\u7F13\u5B58"),Ne(T.pagesBytes))),P.appendChild(this.createStatCell(d("CBR \u7F13\u5B58"),Ne(T.cbrBytes))),ee.appendChild(P);let le=h("div","ext-actions"),Y=K(le,{label:this.clearingCache?d("\u6E05\u7406\u4E2D\u2026"):d("\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58"),size:"sm",variant:"outline",disabled:this.clearingCache,onClick:()=>{this.handleClearCache()}});this.disposables.push(Y),ee.appendChild(le),s.appendChild(ee)}createStatCell(t,r){let o=h("div","manga-cache-cell");return o.appendChild(h("span","ext-muted",t)),o.appendChild(h("strong","manga-cache-value",r)),o}renderFolderBrowser(){let t=h("div","manga-browser-box"),r=h("div","manga-browser-head");r.appendChild(h("strong","",d("\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55")));let o=h("button","manga-inline-link",d("\u5173\u95ED"));if(o.type="button",o.addEventListener("click",()=>{this.browserState=null,this.browserError=null,this.render()}),r.appendChild(o),t.appendChild(r),this.browserError&&t.appendChild(h("p","ext-notice",this.browserError)),this.browserState){t.appendChild(h("div","manga-browser-path",this.browserState.currentPath));let n=h("div","ext-actions");if(this.browserState.parentPath){let m=h("div"),_=K(m,{label:`\u2191 ${d("\u4E0A\u7EA7\u76EE\u5F55")}`,size:"xs",variant:"outline",onClick:()=>{this.browserState?.parentPath&&this.openDirectoryBrowser(this.browserState.parentPath)}});this.disposables.push(_),n.appendChild(m)}let s=h("div"),a=K(s,{label:this.previewLoading?d("\u626B\u63CF\u4E2D\u2026"):d("\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66"),size:"xs",disabled:this.previewLoading||this.addingRoot,onClick:()=>{if(!this.browserState||this.previewLoading)return;let m=this.browserState.currentPath;this.pathDraft=m,this.browserState=null,this.handlePreviewRoot(m)}});this.disposables.push(a),n.appendChild(s);let l=h("div"),i=K(l,{label:this.addingRoot?d("\u6DFB\u52A0\u4E2D\u2026"):d("\u9009\u5B9A\u5E76\u6DFB\u52A0"),size:"xs",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{!this.browserState||this.addingRoot||this.handleAddRoot(this.browserState.currentPath)}});this.disposables.push(i),n.appendChild(l);let p=h("div"),f=K(p,{label:d("\u4EC5\u586B\u5165\u8DEF\u5F84"),size:"xs",variant:"ghost",onClick:()=>{this.browserState&&(this.pathDraft=this.browserState.currentPath,this.browserState=null,this.render())}});if(this.disposables.push(f),n.appendChild(p),t.appendChild(n),this.browserState.dirs.length===0)t.appendChild(h("p","ext-muted",d("\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939")));else{let m=h("div","manga-browser-list");for(let _ of this.browserState.dirs){let b=h("button","manga-browser-item");if(b.type="button",b.disabled=!_.readable,b.appendChild(h("span","manga-browser-name",`\u{1F4C1} ${_.name}`)),!_.readable)b.appendChild(h("span","ext-muted",d("\u65E0\u8BFB\u53D6\u6743\u9650")));else{let y=[];_.pdfCount&&_.pdfCount>0&&y.push(d("{count} \u4E2A PDF",{count:_.pdfCount})),_.archiveCount&&_.archiveCount>0&&y.push(d("{count} \u538B\u7F29\u5305",{count:_.archiveCount})),_.subDirCount&&_.subDirCount>0&&y.push(d("{count} \u5B50\u76EE\u5F55",{count:_.subDirCount})),y.length>0&&b.appendChild(h("span","manga-browser-hint",y.join(" \xB7 ")))}b.addEventListener("click",()=>{this.openDirectoryBrowser(_.path)}),m.appendChild(b)}t.appendChild(m)}}return t}renderBookPicker(t){let r=h("div","manga-picker-box"),o=h("div","manga-browser-head");o.appendChild(h("strong","",t.rootId?d("\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D"):d("\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D")));let n=h("button","manga-inline-link",d("\u5173\u95ED"));if(n.type="button",n.addEventListener("click",()=>{this.previewState=null,this.previewSelected.clear(),this.render()}),o.appendChild(n),r.appendChild(o),r.appendChild(h("div","manga-browser-path",`${t.label} \xB7 ${t.path}`)),t.books.length===0)return r.appendChild(h("p","ext-muted",d("\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6"))),r;let s=h("div","manga-picker-quick"),a=(C,w)=>{let $=h("button","manga-fmt-chip",C);$.type="button",$.addEventListener("click",()=>{w(),this.render()}),s.appendChild($)};a(d("\u5168\u9009"),()=>{this.previewSelected=new Set(t.books.map(C=>C.relativePath))}),a(d("\u4EC5\u9009 PDF"),()=>{this.previewSelected=new Set(t.books.filter(C=>C.formats.includes("pdf")).map(C=>C.relativePath))}),a(d("\u4EC5\u9009 PDF/\u538B\u7F29\u5305"),()=>{this.previewSelected=new Set(t.books.filter(C=>C.formats.some(w=>w==="pdf"||w==="cbz"||w==="cbr")).map(C=>C.relativePath))}),a(d("\u5168\u4E0D\u9009"),()=>{this.previewSelected.clear()}),r.appendChild(s);let l=h("div","manga-picker-list");for(let C of t.books){let w=this.previewSelected.has(C.relativePath),$=h("label",`manga-picker-row${w?" is-checked":""}`),D=document.createElement("input");D.type="checkbox",D.className="manga-picker-checkbox",D.checked=w,D.addEventListener("change",()=>{D.checked?this.previewSelected.add(C.relativePath):this.previewSelected.delete(C.relativePath),this.render()}),$.appendChild(D);let q=h("div","manga-picker-info");q.appendChild(h("div","manga-picker-title",C.title));let V=[C.formats.map(Q=>Wr[Q]).join("/"),d("{count} \u8BDD",{count:C.chapterCount})];C.folderPath&&V.push(`\u{1F4C1} ${C.folderPath}`),q.appendChild(h("div","ext-muted manga-ellipsis",V.join(" \xB7 "))),$.appendChild(q),l.appendChild($)}r.appendChild(l);let i=h("div","ext-actions manga-picker-footer"),p=h("div"),f=this.previewSelected.size,m=t.books.length,_=this.addingRoot?d("\u4FDD\u5B58\u4E2D\u2026"):t.rootId?d("\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})",{selected:f,total:m}):d("\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})",{selected:f,total:m}),b=K(p,{label:_,size:"sm",disabled:this.addingRoot,onClick:()=>{this.handleCommitPreview()}});this.disposables.push(b),i.appendChild(p);let y=h("div"),N=K(y,{label:d("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.previewState=null,this.previewSelected.clear(),this.render()}});return this.disposables.push(N),i.appendChild(y),r.appendChild(i),r}async handlePreviewRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=d("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=this.data.roots.find(s=>s.path===r),n=o?await this.client.getRootBooks(o.id):await this.client.previewRoot(r,this.labelDraft.trim()||void 0);this.previewState=n,this.previewSelected=new Set(n.books.filter(s=>s.included).map(s=>s.relativePath))}catch(o){this.settingsError=o instanceof Error?o.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleManageRootBooks(t){this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let r=await this.client.getRootBooks(t);this.previewState=r,this.previewSelected=new Set(r.books.filter(o=>o.included).map(o=>o.relativePath))}catch(r){this.settingsError=r instanceof Error?r.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleCommitPreview(){let t=this.previewState;if(!t)return;let r=t.books.filter(o=>!this.previewSelected.has(o.relativePath)).map(o=>o.relativePath);this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{if(t.rootId){let o=await this.client.updateRootSelection(t.rootId,r);this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(l=>l.rootId===t.rootId),s=n.filter(l=>l.formats.includes("pdf")).length,a=d("\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09",{books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}else{let o=await this.client.addRoot(t.path,this.labelDraft.trim()||t.label,r);this.pathDraft="",this.labelDraft="",this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(l=>l.rootId===o.root.id),s=n.filter(l=>l.formats.includes("pdf")).length,a=d("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}this.previewState=null,this.previewSelected.clear()}catch(o){this.settingsError=o instanceof Error?o.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async openDirectoryBrowser(t){this.browserLoading=!0,this.browserError=null,this.render();try{this.browserState=await this.client.browse(t)}catch(r){this.browserError=r instanceof Error?r.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.browserLoading=!1,this.disposed||this.render()}}async handleAddRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=d("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=await this.client.addRoot(r,this.labelDraft.trim()||void 0);this.pathDraft="",this.labelDraft="",this.browserState=null,this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(l=>l.rootId===o.root.id),s=n.filter(l=>l.formats.includes("pdf")).length,a=d("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=a,this.callbacks.onToast("success",a)}catch(o){this.settingsError=o instanceof Error?o.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async handleRemoveRoot(t){this.settingsError=null;try{let r=await this.client.removeRoot(t);this.confirmingRemoveId=null,this.data=r.bootstrap,this.callbacks.onBootstrapReplaced(r.bootstrap)}catch(r){this.settingsError=r instanceof Error?r.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.disposed||this.render()}}async handleClearCache(){this.clearingCache=!0,this.render();try{let t=await this.client.clearCache("all");this.data={...this.data,cacheStats:t.cacheStats},this.callbacks.onBootstrapReplaced(this.data),this.callbacks.onToast("success",d("\u7F13\u5B58\u5DF2\u6E05\u7406"))}catch(t){this.settingsError=t instanceof Error?t.message:d("\u672A\u77E5\u9519\u8BEF")}finally{this.clearingCache=!1,this.disposed||this.render()}}};function Kr(e,t,r=4){if(t<=0)return{start:0,end:-1};let o=Math.max(0,Math.min(t-1,e)),n=Math.max(1,r);return{start:Math.max(0,o-n),end:Math.min(t-1,o+n)}}function Gn(e){return!e.width||!e.height?!1:e.width>e.height*1.15}function Bn(e,t){if(e.length===0)return[];if(!t)return e.map((n,s)=>({groupIndex:s,pageIndices:[n.index]}));let r=[],o=0;for(e.length>1&&(r.push({groupIndex:r.length,pageIndices:[e[0].index]}),o=1);o<e.length;){let n=e[o],s=e[o+1];!s||Gn(n)||Gn(s)?(r.push({groupIndex:r.length,pageIndices:[n.index]}),o+=1):(r.push({groupIndex:r.length,pageIndices:[n.index,s.index]}),o+=2)}return r}function zr(e,t){if(e.length===0)return 0;for(let r=0;r<e.length;r+=1)if(e[r].pageIndices.includes(t))return r;return 0}function Hn(e,t){return e<.3?t==="rtl"?"next":"prev":e>.7?t==="rtl"?"prev":"next":"toggle-ui"}function Fn(e,t,r=48){return Math.abs(e)<r?"none":e<0?t==="rtl"?"prev":"next":t==="rtl"?"next":"prev"}function Xn(e,t){switch(e){case"ArrowLeft":return t==="rtl"?"next":"prev";case"ArrowRight":return t==="rtl"?"prev":"next";case"PageDown":case" ":return"next";case"PageUp":return"prev";case"[":return"prev-chapter";case"]":return"next-chapter";case"f":case"F":return"toggle-fullscreen";case"Escape":return"toggle-ui";default:return"none"}}function $n(e,t){return e.length<=1?[...e]:t==="rtl"?[...e].reverse():[...e]}function O(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}function Vn(e){return e==="image/webp"?"WebP":e==="image/jpeg"?"JPEG":e==="image/png"?"PNG":e==="image/gif"?"GIF":e==="image/avif"?"AVIF":"IMG"}var Lt=class{root;client;opts;payload;chapters;bookPrefs;globalPrefs;devicePrefs;isPhone;isPageSurface;currentPage=0;currentScrollRatio=0;hudVisible=!0;activeDrawer="none";zoomed=!1;immersive=!1;nativeFullscreen=!1;shownFullscreenFallbackHint=!1;fullscreenBtnEl=null;curtainActive=!1;curtainEl=null;lastTransferBadge="";remoteSyncNotice=null;disposables=[];stripSlots=new Map;stripScrollEl=null;pagedStageEl=null;hudRootEl=null;pageSliderEl=null;pageLabelEl=null;transferBadgeEl=null;syncBannerEl=null;drawerHostEl=null;saveTimer=null;scrollTrackRaf=0;lastTapTime=0;touchStartX=0;touchStartY=0;touchMoved=!1;disposed=!1;renderToken=0;onKeyDownBound;onResizeBound;onFullscreenChangeBound;constructor(t){this.opts=t,this.root=t.container,this.client=t.client,this.payload=t.payload,this.chapters=t.chapters,this.bookPrefs=t.bookPrefs,this.globalPrefs=t.globalPrefs,this.devicePrefs=t.devicePrefs,this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface;let r=Math.max(0,t.payload.pages.length-1);this.currentPage=Math.max(0,Math.min(r,t.initialPageIndex)),this.currentScrollRatio=t.initialScrollRatio??0,this.onKeyDownBound=o=>this.handleKeyDown(o),this.onResizeBound=()=>{this.effectiveMode()==="paged"&&this.renderPagedView()},this.onFullscreenChangeBound=()=>this.handleFullscreenChange(),window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("resize",this.onResizeBound),document.addEventListener("fullscreenchange",this.onFullscreenChangeBound),document.addEventListener("webkitfullscreenchange",this.onFullscreenChangeBound),this.renderShell()}effectiveMode(){return this.bookPrefs.readingMode??this.globalPrefs.defaultMode}effectiveDirection(){return this.bookPrefs.readingDirection??this.globalPrefs.defaultDirection}effectiveFit(){return this.bookPrefs.fitMode??this.globalPrefs.defaultFit}effectiveSpread(){return this.isPhone||!this.isPageSurface||this.root.clientWidth<900?!1:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1}effectiveQuality(){return this.devicePrefs.quality}effectiveDarkCanvas(){return this.devicePrefs.darkCanvas??this.globalPrefs.darkCanvas}effectiveStripWidthPct(){return this.isPageSurface?this.devicePrefs.stripMaxWidthPct??this.globalPrefs.stripMaxWidthPct:100}updateContext(t){let r=this.isPhone!==t.isPhone||this.isPageSurface!==t.isPageSurface;this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface,r&&!this.disposed&&this.renderShell()}notifyRemoteProgress(t,r,o){let n=this.payload.progress?.updatedAt??0;if(o<=n||t===this.payload.chapter.id&&Math.abs(r-this.currentPage)<=1)return;let s=this.chapters.find(a=>a.id===t);this.remoteSyncNotice={chapterId:t,chapterTitle:s?.title??this.payload.chapter.title,pageIndex:r},this.renderSyncBanner()}rerender(){this.disposed||this.renderShell()}flushProgressNow(){this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),this.persistProgress()}dispose(){this.disposed=!0,this.flushProgressNow(),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("resize",this.onResizeBound),document.removeEventListener("fullscreenchange",this.onFullscreenChangeBound),document.removeEventListener("webkitfullscreenchange",this.onFullscreenChangeBound),tt(),this.scrollTrackRaf&&cancelAnimationFrame(this.scrollTrackRaf),this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),this.root.replaceChildren()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}releaseAllStripUrls(){for(let t of this.stripSlots.values())t.cacheKey&&(this.client.releasePageUrl(t.cacheKey),t.cacheKey=null),t.img=null;this.stripSlots.clear()}renderShell(){this.renderToken+=1,this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.root.replaceChildren();let t=this.effectiveMode(),r=this.effectiveDarkCanvas(),o=O("div",`manga-reader-shell${r?" is-dark-canvas":""}${this.hudVisible?" hud-visible":" hud-hidden"}${this.zoomed?" is-zoomed":""}${this.immersive?" is-immersive":""}`);this.hudRootEl=o,this.root.appendChild(o);let n=O("header","manga-reader-topbar"),s=O("button","manga-hud-btn",`\u2190 ${d("\u8FD4\u56DE")}`);s.type="button",s.addEventListener("click",()=>{tt(),this.flushProgressNow(),this.opts.onBack()}),n.appendChild(s);let a=this.globalPrefs.privacyMode&&this.globalPrefs.privacyMaskTitle,l=O("div","manga-reader-titles");l.appendChild(O("div","manga-reader-book",De(this.payload.bookTitle,a))),this.payload.chapter.title!==this.payload.bookTitle&&l.appendChild(O("div","manga-reader-chapter",De(this.payload.chapter.title,a))),n.appendChild(l);let i=O("div","manga-hud-group"),p=O("button","manga-hud-btn",d("\u906E\u5C4F"));p.type="button",p.title=d("\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB"),p.addEventListener("click",()=>{this.setCurtainActive(!0)}),i.appendChild(p);let f=O("button",`manga-hud-btn${this.immersive?" is-primary":""}`,this.fullscreenButtonLabel());if(f.type="button",f.title=`${d("\u5168\u5C4F")} (F)`,f.addEventListener("click",()=>{this.toggleFullscreen()}),this.fullscreenBtnEl=f,i.appendChild(f),t==="paged"){let z=O("button","manga-hud-btn",this.zoomed?d("\u8FD8\u539F 1\xD7"):d("\u5C40\u90E8\u653E\u5927"));z.type="button",z.addEventListener("click",()=>{this.zoomed=!this.zoomed,this.renderShell()}),i.appendChild(z)}let m=O("button","manga-hud-btn",d("\u76EE\u5F55"));m.type="button",m.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="chapters"?"none":"chapters",this.renderDrawer()}),i.appendChild(m);let _=O("button","manga-hud-btn",d("\u8BBE\u7F6E"));if(_.type="button",_.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="settings"?"none":"settings",this.renderDrawer()}),i.appendChild(_),this.isPageSurface&&this.opts.onExitPage){let z=O("button","manga-hud-btn",d("\u9000\u51FA\u5168\u5C4F"));z.type="button",z.addEventListener("click",()=>{tt(),this.flushProgressNow(),this.opts.onExitPage?.()}),i.appendChild(z)}n.appendChild(i),o.appendChild(n);let b=O("div","manga-sync-banner-host");this.syncBannerEl=b,o.appendChild(b),this.renderSyncBanner();let y=O("div","manga-reader-stage");if(o.appendChild(y),this.payload.pages.length===0){let z=O("div","manga-reader-empty",d("\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247"));y.appendChild(z)}else t==="strip"?this.mountStripMode(y):this.mountPagedMode(y);let N=O("footer","manga-reader-bottombar"),C=O("button","manga-hud-btn",d("\u4E0A\u4E00\u8BDD"));C.type="button",C.disabled=!this.payload.prevChapterId,C.addEventListener("click",()=>{this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0))}),N.appendChild(C);let w=O("div","manga-slider-wrap"),$=O("div","manga-slider-meta"),D=O("span","manga-page-counter",this.formatPageCounter());this.pageLabelEl=D,$.appendChild(D);let q=O("span","manga-transfer-badge",this.lastTransferBadge);this.transferBadgeEl=q,$.appendChild(q),w.appendChild($);let V=document.createElement("input");V.type="range",V.className="manga-page-slider",V.min="0",V.max=String(Math.max(0,this.payload.pages.length-1)),V.value=String(this.currentPage),V.setAttribute("aria-label",d("\u7B2C {page}/{total} \u9875",{page:this.currentPage+1,total:this.payload.pages.length})),V.addEventListener("input",()=>{let z=Number(V.value);Number.isInteger(z)&&this.jumpToPage(z,!1)}),V.addEventListener("change",()=>{this.scheduleProgressSave(!0)}),this.pageSliderEl=V,w.appendChild(V),N.appendChild(w);let Q=O("button","manga-hud-btn",d("\u4E0B\u4E00\u8BDD"));Q.type="button",Q.disabled=!this.payload.nextChapterId,Q.addEventListener("click",()=>{this.payload.nextChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0))}),N.appendChild(Q),o.appendChild(N);let se=O("div","manga-drawer-host");this.drawerHostEl=se,o.appendChild(se),this.renderDrawer();let Z=O("button","manga-privacy-curtain");Z.type="button",Z.hidden=!this.curtainActive,Z.appendChild(O("div","manga-privacy-curtain-title",`\u{1F512} ${d("\u5DF2\u5F00\u542F\u4E34\u65F6\u906E\u5C4F")}`)),Z.appendChild(O("div","ext-muted",d("\u70B9\u51FB\u4EFB\u610F\u5904\u6216\u6309 H \u6062\u590D\u9605\u8BFB"))),Z.addEventListener("click",()=>{this.setCurtainActive(!1)}),this.curtainEl=Z,o.appendChild(Z)}setCurtainActive(t){this.curtainActive=t,this.curtainEl&&(this.curtainEl.hidden=!t)}fullscreenButtonLabel(){return this.isPageSurface?this.immersive?d("\u9000\u51FA\u6C89\u6D78"):d("\u6C89\u6D78"):this.immersive?this.nativeFullscreen?d("\u9000\u51FA\u5168\u5C4F"):d("\u9000\u51FA\u6C89\u6D78"):d("\u5168\u5C4F")}syncImmersiveUi(){this.hudRootEl&&this.hudRootEl.classList.toggle("is-immersive",this.immersive),this.fullscreenBtnEl&&(this.fullscreenBtnEl.textContent=this.fullscreenButtonLabel(),this.fullscreenBtnEl.classList.toggle("is-primary",this.immersive))}handleFullscreenChange(){if(this.disposed)return;let t=et(),r=this.nativeFullscreen;this.nativeFullscreen=t,r&&!t&&this.immersive?(this.immersive=!1,this.syncImmersiveUi(),this.setHudVisible(!0)):this.syncImmersiveUi()}async toggleFullscreen(){if(this.immersive||this.nativeFullscreen){await this.exitImmersive();return}this.immersive=!0,this.activeDrawer="none",this.renderDrawer(),this.syncImmersiveUi(),this.setHudVisible(!1);let t=document.documentElement??this.hudRootEl;if(!t)return;let r=await Mn(t);this.disposed||(r==="native"?(this.nativeFullscreen=!0,this.syncImmersiveUi()):this.shownFullscreenFallbackHint||(this.shownFullscreenFallbackHint=!0,this.opts.onToast?.("info",d("\u5DF2\u8FDB\u5165\u96F6\u7559\u767D\u6C89\u6D78\u6A21\u5F0F\uFF08\u6574\u7A97\u5168\u5C4F\u53EF\u7528\u53F3\u4E0A\u89D2\u5C55\u5F00\u56FE\u6807\u6216\u4FA7\u680F\u300C\u6269\u5C55\u9875\u9762 \u2192 \u6F2B\u753B\u300D\uFF09"))))}async exitImmersive(){this.immersive=!1,this.nativeFullscreen=!1,await tt(),!this.disposed&&(this.syncImmersiveUi(),this.setHudVisible(!0))}formatPageCounter(){let t=this.payload.pages.length;return t===0?"0 / 0":`${this.currentPage+1} / ${t}`}updateHudMeta(){this.pageLabelEl&&(this.pageLabelEl.textContent=this.formatPageCounter()),this.pageSliderEl&&this.pageSliderEl.value!==String(this.currentPage)&&(this.pageSliderEl.value=String(this.currentPage)),this.transferBadgeEl&&(this.transferBadgeEl.textContent=this.lastTransferBadge)}setHudVisible(t){this.hudVisible=t,this.hudRootEl&&(this.hudRootEl.classList.toggle("hud-visible",t),this.hudRootEl.classList.toggle("hud-hidden",!t))}toggleHud(){if(this.activeDrawer!=="none"){this.activeDrawer="none",this.renderDrawer();return}this.setHudVisible(!this.hudVisible)}renderSyncBanner(){if(!this.syncBannerEl||(this.syncBannerEl.replaceChildren(),!this.remoteSyncNotice))return;let t=this.remoteSyncNotice,r=O("div","manga-sync-banner");r.appendChild(O("span","manga-sync-text",d("\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875",{chapter:t.chapterTitle,page:t.pageIndex+1})));let o=O("div","ext-actions"),n=O("button","manga-hud-btn is-primary",d("\u8DF3\u8F6C"));n.type="button",n.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner(),t.chapterId===this.payload.chapter.id?this.jumpToPage(t.pageIndex,!0):this.opts.onSelectChapter(t.chapterId,t.pageIndex)});let s=O("button","manga-hud-btn",d("\u5FFD\u7565"));s.type="button",s.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner()}),o.appendChild(n),o.appendChild(s),r.appendChild(o),this.syncBannerEl.appendChild(r)}mountStripMode(t){let r=O("div","manga-strip-scroll");this.stripScrollEl=r,t.appendChild(r);let o=O("div","manga-strip-column"),n=this.effectiveStripWidthPct();this.isPageSurface&&n<100&&(o.style.maxWidth=`${Math.round(n/100*1120)}px`),r.appendChild(o);for(let l of this.payload.pages){let i=O("div","manga-strip-slot");i.dataset.pageIndex=String(l.index);let p=l.width&&l.height&&l.width>0&&l.height>0?`${l.width} / ${l.height}`:"720 / 1024";i.style.aspectRatio=p,i.appendChild(O("span","manga-slot-num",`${l.index+1}`)),o.appendChild(i),this.stripSlots.set(l.index,{slot:i,img:null,cacheKey:null,loading:!1})}let s=O("div","manga-chapter-end");s.appendChild(O("div","ext-muted",d("\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E")));let a=this.payload.nextChapterId?this.chapters.find(l=>l.id===this.payload.nextChapterId):null;if(a){let l=O("div"),i=K(l,{label:d("\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}",{title:a.title}),size:"sm",onClick:()=>{this.flushProgressNow(),this.opts.onSelectChapter(a.id,0)}});this.disposables.push(i),s.appendChild(l)}else{s.appendChild(O("div","manga-card-title",d("\u5DF2\u662F\u6700\u540E\u4E00\u8BDD")));let l=O("div"),i=K(l,{label:d("\u8FD4\u56DE\u76EE\u5F55"),size:"sm",variant:"outline",onClick:()=>{this.flushProgressNow(),this.opts.onBack()}});this.disposables.push(i),s.appendChild(l)}o.appendChild(s),r.addEventListener("click",l=>{l.target?.closest("button, a, input, select")||this.toggleHud()}),r.addEventListener("scroll",()=>{this.scrollTrackRaf||(this.scrollTrackRaf=requestAnimationFrame(()=>{this.scrollTrackRaf=0,this.syncStripCurrentPageFromScroll()}))},{passive:!0}),requestAnimationFrame(()=>{this.disposed||(this.scrollStripToPage(this.currentPage,this.currentScrollRatio),this.updateStripVirtualWindow())})}scrollStripToPage(t,r=0){let o=this.stripScrollEl,n=this.stripSlots.get(t);if(!o||!n)return;let s=n.slot.offsetTop+Math.round(n.slot.offsetHeight*Math.max(0,Math.min(.95,r)));o.scrollTop=Math.max(0,s)}syncStripCurrentPageFromScroll(){let t=this.stripScrollEl;if(!t||this.payload.pages.length===0)return;let r=t.scrollTop+Math.min(180,t.clientHeight*.28),o=0,n=this.payload.pages.length-1,s=0;for(;o<=n;){let l=o+n>>1,i=this.stripSlots.get(l);if(!i)break;i.slot.offsetTop<=r?(s=l,o=l+1):n=l-1}let a=this.stripSlots.get(s)?.slot;if(a&&a.offsetHeight>0){let l=Math.max(0,t.scrollTop-a.offsetTop);this.currentScrollRatio=Math.max(0,Math.min(.99,l/a.offsetHeight))}s!==this.currentPage?(this.currentPage=s,this.updateHudMeta(),this.updateStripVirtualWindow(),this.scheduleProgressSave(!1)):this.scheduleProgressSave(!1)}updateStripVirtualWindow(){let t=this.payload.pages.length,r=this.isPhone?3:4,o=Kr(this.currentPage,t,r),n=this.effectiveQuality(),s=this.renderToken;for(let[i,p]of this.stripSlots.entries())(i<o.start||i>o.end)&&(p.img&&(p.img.remove(),p.img=null),p.cacheKey&&(this.client.releasePageUrl(p.cacheKey),p.cacheKey=null),p.loading=!1,p.slot.classList.remove("has-image","has-error"));let a=[];for(let i=o.start;i<=o.end;i+=1)a.push(i);a.sort((i,p)=>Math.abs(i-this.currentPage)-Math.abs(p-this.currentPage));for(let i of a){let p=this.stripSlots.get(i),f=this.payload.pages[i];if(!p||!f||p.img||p.loading)continue;p.loading=!0;let m=Math.abs(i-this.currentPage),_=m===0?0:m<=2?1:3;this.client.loadPage(this.payload.chapter.id,i,n,f.mime,_).then(b=>{if(this.disposed||s!==this.renderToken)return;p.loading=!1;let y=Kr(this.currentPage,t,r);if(i<y.start||i>y.end){this.client.releasePageUrl(b.cacheKey);return}this.mountStripImage(i,p,b),i===this.currentPage&&(this.lastTransferBadge=`${Vn(b.mime)} \xB7 ${Ne(b.byteLength)}`,this.updateHudMeta())}).catch(b=>{p.loading=!1,!(this.disposed||s!==this.renderToken)&&(b instanceof _e&&b.code==="CANCELLED"||this.mountStripError(i,p,b instanceof Error?b.message:d("\u52A0\u8F7D\u5931\u8D25")))})}let l=this.globalPrefs.preloadCount;for(let i=1;i<=l;i+=1){let p=o.end+i,f=this.payload.pages[p];f&&this.client.preloadPage(this.payload.chapter.id,p,n,f.mime,3)}}mountStripImage(t,r,o){let n=O("img","manga-strip-img");n.alt=`Page ${t+1}`,n.decoding="async",n.src=o.url,n.addEventListener("load",()=>{n.naturalWidth>0&&n.naturalHeight>0&&(r.slot.style.aspectRatio=`${n.naturalWidth} / ${n.naturalHeight}`)}),r.slot.replaceChildren(n),r.slot.classList.add("has-image"),r.slot.classList.remove("has-error"),r.img=n,r.cacheKey=o.cacheKey}mountStripError(t,r,o){r.slot.classList.add("has-error");let n=O("div","manga-page-error");n.appendChild(O("div","",`${d("\u52A0\u8F7D\u5931\u8D25")} (P${t+1}): ${o}`));let s=O("button","manga-hud-btn",d("\u91CD\u8BD5"));s.type="button",s.addEventListener("click",a=>{a.stopPropagation(),r.slot.replaceChildren(O("span","manga-slot-num",`${t+1}`)),r.slot.classList.remove("has-error"),this.updateStripVirtualWindow()}),n.appendChild(s),r.slot.replaceChildren(n)}currentSpreadGroups(){return Bn(this.payload.pages,this.effectiveSpread())}mountPagedMode(t){let r=O("div",`manga-paged-stage fit-${this.effectiveFit()}${this.zoomed?" is-zoomed":""}`);this.pagedStageEl=r,t.appendChild(r),r.addEventListener("touchstart",o=>{o.touches.length===1&&(this.touchStartX=o.touches[0].clientX,this.touchStartY=o.touches[0].clientY,this.touchMoved=!1)},{passive:!0}),r.addEventListener("touchmove",o=>{if(o.touches.length!==1)return;let n=Math.abs(o.touches[0].clientX-this.touchStartX),s=Math.abs(o.touches[0].clientY-this.touchStartY);(n>12||s>12)&&(this.touchMoved=!0)},{passive:!0}),r.addEventListener("touchend",o=>{if(this.zoomed||o.changedTouches.length!==1)return;let n=o.changedTouches[0].clientX-this.touchStartX,s=o.changedTouches[0].clientY-this.touchStartY;if(Math.abs(n)>Math.abs(s)*1.25){let a=Fn(n,this.effectiveDirection(),48);if(a==="next"){this.stepPaged(1);return}if(a==="prev"){this.stepPaged(-1);return}}}),r.addEventListener("click",o=>{if(o.target?.closest("button, a, input, select"))return;if(this.touchMoved){this.touchMoved=!1;return}let s=Date.now();if(s-this.lastTapTime<280){this.lastTapTime=0,this.zoomed=!this.zoomed,this.renderShell();return}if(this.lastTapTime=s,this.zoomed){this.toggleHud();return}let a=r.getBoundingClientRect(),l=a.width>0?(o.clientX-a.left)/a.width:.5,i=Hn(l,this.effectiveDirection());i==="next"?this.stepPaged(1):i==="prev"?this.stepPaged(-1):this.toggleHud()}),this.renderPagedView()}renderPagedView(){let t=this.pagedStageEl;if(!t||this.disposed)return;let r=++this.renderToken;this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),t.replaceChildren();let o=this.currentSpreadGroups();if(o.length===0)return;let n=zr(o,this.currentPage),s=o[n],a=$n(s.pageIndices,this.effectiveDirection()),l=this.effectiveQuality(),i=O("div",`manga-paged-frame${a.length>1?" is-spread":""}`);t.appendChild(i);let p=0,f="";for(let N of a){let C=this.payload.pages[N];if(!C)continue;let w=O("div","manga-paged-item");w.appendChild(O("div","manga-page-loading",`${N+1} / ${this.payload.pages.length}`)),i.appendChild(w),this.client.loadPage(this.payload.chapter.id,N,l,C.mime,0).then($=>{if(this.disposed||r!==this.renderToken)return;let D=O("img","manga-paged-img");D.alt=`Page ${N+1}`,D.decoding="async",D.src=$.url,w.replaceChildren(D),p+=$.byteLength,f=$.mime,this.lastTransferBadge=`${Vn(f)} \xB7 ${Ne(p)}`,this.updateHudMeta()}).catch($=>{if(this.disposed||r!==this.renderToken||$ instanceof _e&&$.code==="CANCELLED")return;let D=O("div","manga-page-error");D.appendChild(O("div","",`${d("\u52A0\u8F7D\u5931\u8D25")}: ${$ instanceof Error?$.message:d("\u672A\u77E5\u9519\u8BEF")}`));let q=O("button","manga-hud-btn",d("\u91CD\u8BD5"));q.type="button",q.addEventListener("click",V=>{V.stopPropagation(),this.renderPagedView()}),D.appendChild(q),w.replaceChildren(D)})}if(this.hudVisible&&!this.zoomed){let N=O("div","manga-tap-hint",this.effectiveDirection()==="rtl"?d("\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875"):d("\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875"));t.appendChild(N)}let m=Math.max(...s.pageIndices),_=Math.min(...s.pageIndices),b=Math.max(1,this.globalPrefs.preloadCount);for(let N=1;N<=b;N+=1){let C=this.payload.pages[m+N];C&&this.client.preloadPage(this.payload.chapter.id,C.index,l,C.mime,1)}let y=this.payload.pages[_-1];y&&this.client.preloadPage(this.payload.chapter.id,y.index,l,y.mime,3),this.updateHudMeta()}stepPaged(t){let r=this.currentSpreadGroups();if(r.length===0)return;let n=zr(r,this.currentPage)+t;if(n<0){this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0));return}if(n>=r.length){this.payload.nextChapterId?(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0)):this.setHudVisible(!0);return}this.currentPage=r[n].pageIndices[0],this.currentScrollRatio=0,this.renderPagedView(),this.scheduleProgressSave(!1)}jumpToPage(t,r){let o=Math.max(0,this.payload.pages.length-1),n=Math.max(0,Math.min(o,t));this.currentPage=n,this.currentScrollRatio=0,this.updateHudMeta(),this.effectiveMode()==="strip"?(this.scrollStripToPage(n,0),this.updateStripVirtualWindow()):this.renderPagedView(),this.scheduleProgressSave(r)}handleKeyDown(t){if(this.disposed||t.isComposing||t.keyCode===229)return;let r=t.target;if(r&&(r.tagName==="INPUT"||r.tagName==="TEXTAREA"||r.tagName==="SELECT"))return;if(t.key==="h"||t.key==="H"){t.preventDefault(),this.setCurtainActive(!this.curtainActive);return}if(this.curtainActive){t.key==="Escape"&&(t.preventDefault(),this.setCurtainActive(!1));return}if(t.key==="Escape"&&this.immersive){t.preventDefault(),this.exitImmersive();return}let o=Xn(t.key,this.effectiveDirection());if(o!=="none"){if(o==="toggle-fullscreen"){t.preventDefault(),this.toggleFullscreen();return}if(o==="toggle-ui"){t.preventDefault(),this.toggleHud();return}if(o==="prev-chapter"&&this.payload.prevChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0);return}if(o==="next-chapter"&&this.payload.nextChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0);return}this.effectiveMode()==="paged"&&(o==="next"?(t.preventDefault(),this.stepPaged(1)):o==="prev"&&(t.preventDefault(),this.stepPaged(-1)))}}renderDrawer(){if(!this.drawerHostEl||(this.drawerHostEl.replaceChildren(),this.activeDrawer==="none"))return;let t=O("div","manga-drawer-backdrop");t.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),this.drawerHostEl.appendChild(t);let r=O("aside","manga-drawer-sheet"),o=O("div","manga-drawer-head");o.appendChild(O("strong","",this.activeDrawer==="chapters"?d("\u7AE0\u8282\u76EE\u5F55"):d("\u8BBE\u7F6E")));let n=O("button","manga-hud-btn",d("\u5173\u95ED"));n.type="button",n.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),o.appendChild(n),r.appendChild(o);let s=O("div","manga-drawer-body");this.activeDrawer==="chapters"?this.renderChaptersDrawer(s):this.renderSettingsDrawer(s),r.appendChild(s),this.drawerHostEl.appendChild(r)}renderChaptersDrawer(t){let r=O("div","manga-drawer-list");for(let o of this.chapters){let n=o.id===this.payload.chapter.id,s=O("button",`manga-drawer-chapter${n?" is-current":""}`);s.type="button",s.appendChild(O("span","manga-ellipsis",o.title)),s.appendChild(O("span","ext-muted",o.format.toUpperCase())),s.addEventListener("click",()=>{this.activeDrawer="none",n?this.renderDrawer():(this.flushProgressNow(),this.opts.onSelectChapter(o.id,o.lastPageIndex??0))}),r.appendChild(s)}t.appendChild(r)}renderSettingsDrawer(t){let r=O("div","manga-setting-group"),o=xe(r,{label:d("\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09"),value:this.effectiveQuality(),options:[{id:"saver",label:d("\u7701\u6D41 1080w")},{id:"balanced",label:d("\u5747\u8861 1600w")},{id:"original",label:d("\u539F\u56FE")}],onChange:i=>{let p=i;o.update({value:p}),this.devicePrefs={...this.devicePrefs,quality:p},this.opts.onUpdateDevicePrefs({quality:p}),this.renderShell()}});this.disposables.push(o),r.appendChild(O("p","ext-muted",d("Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002"))),t.appendChild(r);let n=O("div","manga-setting-group"),s=xe(n,{label:d("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:this.effectiveMode(),options:[{id:"strip",label:d("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged",label:d("\u9875\u6F2B\u7FFB\u9875")}],onChange:i=>{let p=i;s.update({value:p}),this.bookPrefs={...this.bookPrefs,readingMode:p},this.zoomed=!1,this.opts.onUpdateBookPrefs({readingMode:p}),this.renderShell()}});if(this.disposables.push(s),t.appendChild(n),this.effectiveMode()==="paged"){let i=O("div","manga-setting-group"),p=xe(i,{label:d("\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09"),value:this.effectiveDirection(),options:[{id:"rtl",label:d("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")},{id:"ltr",label:d("\u4ECE\u5DE6\u5230\u53F3")}],onChange:_=>{let b=_;p.update({value:b}),this.bookPrefs={...this.bookPrefs,readingDirection:b},this.opts.onUpdateBookPrefs({readingDirection:b}),this.renderPagedView()}});this.disposables.push(p),t.appendChild(i);let f=O("div","manga-setting-group"),m=xe(f,{label:d("\u753B\u9762\u9002\u5E94"),value:this.effectiveFit(),options:[{id:"width",label:d("\u9002\u5E94\u5BBD\u5EA6")},{id:"height",label:d("\u9002\u5E94\u9AD8\u5EA6")},{id:"contain",label:d("\u5B8C\u6574\u663E\u793A")}],onChange:_=>{let b=_;m.update({value:b}),this.bookPrefs={...this.bookPrefs,fitMode:b},this.opts.onUpdateBookPrefs({fitMode:b}),this.renderShell()}});if(this.disposables.push(m),t.appendChild(f),!this.isPhone&&this.isPageSurface){let _=O("div","manga-setting-group"),b=Le(_,{label:d("\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09"),checked:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1,onChange:y=>{b.update({checked:y}),this.bookPrefs={...this.bookPrefs,spreadMode:y},this.opts.onUpdateBookPrefs({spreadMode:y}),this.renderPagedView()}});this.disposables.push(b),t.appendChild(_)}}else if(this.isPageSurface){let i=O("div","manga-setting-group"),p=this.effectiveStripWidthPct(),f=O("div","manga-setting-label",`${d("\u6761\u6F2B\u5BBD\u5EA6")} (${p}%)`);i.appendChild(f);let m=document.createElement("input");m.type="range",m.min="55",m.max="100",m.step="5",m.value=String(p),m.className="manga-page-slider",m.addEventListener("input",()=>{let _=Number(m.value);f.textContent=`${d("\u6761\u6F2B\u5BBD\u5EA6")} (${_}%)`,this.devicePrefs={...this.devicePrefs,stripMaxWidthPct:_};let b=this.root.querySelector(".manga-strip-column");b&&(b.style.maxWidth=_<100?`${Math.round(_/100*1120)}px`:"")}),m.addEventListener("change",()=>{this.opts.onUpdateDevicePrefs({stripMaxWidthPct:Number(m.value)})}),i.appendChild(m),t.appendChild(i)}let a=O("div","manga-setting-group"),l=Le(a,{label:d("\u6697\u8272\u9605\u8BFB\u80CC\u666F"),checked:this.effectiveDarkCanvas(),onChange:i=>{l.update({checked:i}),this.devicePrefs={...this.devicePrefs,darkCanvas:i},this.opts.onUpdateDevicePrefs({darkCanvas:i}),this.opts.onUpdateGlobalPrefs({darkCanvas:i}),this.hudRootEl?.classList.toggle("is-dark-canvas",i)}});this.disposables.push(l),t.appendChild(a)}scheduleProgressSave(t){if(this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),t){this.persistProgress();return}this.saveTimer=setTimeout(()=>{this.saveTimer=null,this.persistProgress()},800)}async persistProgress(){if(this.payload.pages.length===0)return;let t=Date.now();try{let r=await this.client.saveProgress({bookId:this.payload.bookId,chapterId:this.payload.chapter.id,position:{kind:"pages",pageIndex:this.currentPage,totalPages:this.payload.pages.length,scrollRatio:this.effectiveMode()==="strip"?Math.round(this.currentScrollRatio*1e3)/1e3:0},updatedAt:t});this.payload.progress=r.progress,this.opts.onProgressSaved(r.progress),!r.accepted&&r.progress.position.kind==="pages"&&(this.remoteSyncNotice={chapterId:r.progress.chapterId,chapterTitle:r.progress.chapterTitle,pageIndex:r.progress.position.pageIndex},this.renderSyncBanner())}catch{}}};function Wn(e){return new Lt(e)}var Kn="device_reader_prefs_v1";function _i(){if(document.getElementById("openchamber-manga-styles"))return;let e=document.createElement("style");e.id="openchamber-manga-styles",e.textContent=`${Cn}
${Ln}`,document.head.appendChild(e)}function Si(e){let t=document.documentElement,r=e.device,o=r?.formFactor==="phone"||!r&&window.innerWidth<=430,n=r?.pointer??(o?"coarse":"fine"),s=e.surface==="page";t.dataset.mangaFormFactor=r?.formFactor??(o?"phone":"desktop"),t.dataset.mangaPointer=n,t.dataset.mangaSurface=e.surface;let a=r?.insets??{top:0,right:0,bottom:0,left:0};return t.style.setProperty("--manga-inset-top",`${Math.max(0,Math.round(a.top))}px`),t.style.setProperty("--manga-inset-right",`${Math.max(0,Math.round(a.right))}px`),t.style.setProperty("--manga-inset-bottom",`${Math.max(0,Math.round(a.bottom))}px`),t.style.setProperty("--manga-inset-left",`${Math.max(0,Math.round(a.left))}px`),{isPhone:o,isPageSurface:s}}function zn(e){return{quality:e?"saver":"balanced"}}function bi(e,t){if(!e||typeof e!="object"||Array.isArray(e))return t;let r=e;return{quality:r.quality==="saver"||r.quality==="balanced"||r.quality==="original"?r.quality:t.quality,...r.readingMode==="strip"||r.readingMode==="paged"?{readingMode:r.readingMode}:{},...typeof r.darkCanvas=="boolean"?{darkCanvas:r.darkCanvas}:{},...typeof r.spreadMode=="boolean"?{spreadMode:r.spreadMode}:{},...typeof r.stripMaxWidthPct=="number"&&Number.isFinite(r.stripMaxWidthPct)?{stripMaxWidthPct:Math.max(55,Math.min(100,Math.round(r.stripMaxWidthPct)))}:{}}}function Ti(){_i(),kn(document),kt.setLocale(navigator.language);let e=document.getElementById("root");if(!e)return;e.className="ext ext-container manga-app";let t=Or(),r=new Ot(t),o=!1,n=!1,s=!1,a=!1,l="loading",i=null,p=null,f=zn(!1),m=null,_=null,b=null,y=null,N=null,C=null,w=0,$=()=>{_&&(_.dispose(),_=null),b&&(b.dispose(),b=null),y&&(y.dispose(),y=null,N=null),C&&(C.dispose(),C=null),e.replaceChildren()},D=g=>{$(),l="loading";let E=document.createElement("div");E.className="manga-center-state",C=Xr(E,{label:g}),e.appendChild(E)},q=(g,E)=>{$(),l="error",m={title:g,body:E};let k=document.createElement("div");k.className="manga-center-state",C=ze(k,{title:g,body:E,action:{label:d("\u91CD\u8BD5\u8FDE\u63A5"),onClick:()=>{J()}}}),e.appendChild(k)},V=(g,E)=>{t.toast({kind:g,message:E}).catch(()=>{})},Q=()=>{t.close().catch(()=>{})},se=g=>{t.storage.set(Ct,{bookId:g.bookId,chapterId:g.chapterId,pageIndex:g.pageIndex,...g.scrollRatio!==void 0?{scrollRatio:g.scrollRatio}:{},updatedAt:g.updatedAt}).catch(()=>{})},Z=()=>{t.storage.delete(Ct).catch(()=>{})},z=async()=>{let g=zn(s);if(!n){f=g;return}try{let E=await t.storage.get(Kn,{scope:"device"});f=bi(E,g)}catch{f=g}},ee=async g=>{if(f={...f,...g},!!n)try{await t.storage.set(Kn,{quality:f.quality,...f.readingMode?{readingMode:f.readingMode}:{},...f.darkCanvas!==void 0?{darkCanvas:f.darkCanvas}:{},...f.spreadMode!==void 0?{spreadMode:f.spreadMode}:{},...f.stripMaxWidthPct!==void 0?{stripMaxWidthPct:f.stripMaxWidthPct}:{}},{scope:"device"})}catch{}},X=g=>{if(i){let E=i.books.map(R=>R.id===g.bookId?{...R,progress:g}:R),k=E.filter(R=>R.progress!==null).sort((R,I)=>(I.progress?.updatedAt??0)-(R.progress?.updatedAt??0)).slice(0,6);i={...i,books:E,recent:k}}if(p&&p.book.id===g.bookId){let E=new Set(g.completedChapterIds);p={...p,progress:g,book:{...p.book,progress:g},chapters:p.chapters.map(k=>({...k,completed:E.has(k.id),lastPageIndex:typeof g.chapterPages[k.id]=="number"?g.chapterPages[k.id]:k.lastPageIndex}))}}},A=()=>{if(!i){J();return}$(),l="library",_=new Ut(e,r,i,{isPageSurface:a,onExitPage:Q,onOpenBook:g=>{Y(g)},onContinueBook:g=>{v(g)},onToggleFavorite:g=>{P(g)},onExcludeBook:async g=>{await T(g)},onUpdateGlobalPrefs:async g=>{try{let E=await r.updatePreferences(g);i&&(i={...i,preferences:E.preferences},_?.updateData(i))}catch(E){V("error",E instanceof Error?E.message:d("\u672A\u77E5\u9519\u8BEF"))}},onRefresh:async()=>{try{let g=await r.rescan();i=g,_?.updateData(g)}catch(g){V("error",g instanceof Error?g.message:d("\u672A\u77E5\u9519\u8BEF"))}},onBootstrapReplaced:g=>{i=g},onToast:V})},T=async g=>{try{let E=await r.excludeBook(g.id);i=E.bootstrap,V("info",d("\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D",{title:E.excludedTitle})),l==="detail"?(p=null,A()):_?.updateData(E.bootstrap)}catch(E){V("error",E instanceof Error?E.message:d("\u672A\u77E5\u9519\u8BEF"))}},P=async g=>{try{let E=await r.updateBookMeta(g.id,{favorite:!g.favorite});if(i){let k=i.books.map(R=>R.id===g.id?{...R,favorite:E.bookPrefs.favorite===!0,bookPrefs:E.bookPrefs}:R);i={...i,books:k},_?.updateData(i)}}catch(E){V("error",E instanceof Error?E.message:d("\u672A\u77E5\u9519\u8BEF"))}},le=g=>{p=g,$(),l="detail";let E=i?.preferences??Ze;b=new Mt(e,r,g,E,{isPageSurface:a,onExitPage:Q,onBack:()=>A(),onOpenChapter:(k,R)=>{W(g,k,R)},onUpdateBookPrefs:async k=>{try{let R=await r.updateBookMeta(g.book.id,k),I={...g,bookPrefs:R.bookPrefs,book:{...g.book,favorite:R.bookPrefs.favorite===!0,bookPrefs:R.bookPrefs}};p=I,i&&(i={...i,books:i.books.map(M=>M.id===g.book.id?I.book:M)}),b?.update(I,i?.preferences??Ze)}catch(R){V("error",R instanceof Error?R.message:d("\u672A\u77E5\u9519\u8BEF"))}},onToggleChapterRead:async(k,R)=>{try{let I=await r.saveProgress({bookId:g.book.id,chapterId:k.id,position:{kind:"pages",pageIndex:R?Math.max(0,(k.pageCount??1)-1):0,totalPages:k.pageCount??1},completed:R,updatedAt:Date.now(),force:!0});X(I.progress),p&&b?.update(p,i?.preferences??Ze)}catch(I){V("error",I instanceof Error?I.message:d("\u672A\u77E5\u9519\u8BEF"))}},onExcludeBook:async()=>{await T(g.book)}})},Y=async g=>{let E=++w;D(g.title);try{let k=await r.getBookDetail(g.id);if(E!==w)return;if(k.chapters.length===1){let R=k.chapters[0],I=k.progress?.chapterId===R.id&&k.progress.position.kind==="pages"?k.progress.position.pageIndex:0,M=k.progress?.chapterId===R.id&&k.progress.position.kind==="pages"?k.progress.position.scrollRatio:0;await W(k,R,I,M);return}le(k)}catch(k){if(E!==w)return;V("error",k instanceof Error?k.message:d("\u52A0\u8F7D\u5931\u8D25")),A()}},v=async g=>{let E=++w;D(g.title);try{let k=await r.getBookDetail(g.id);if(E!==w)return;let R=k.progress,I=(R?k.chapters.find(ge=>ge.id===R.chapterId):null)??k.chapters[0];if(!I){le(k);return}let M=R?.chapterId===I.id&&R.position.kind==="pages"?R.position.pageIndex:0,he=R?.chapterId===I.id&&R.position.kind==="pages"?R.position.scrollRatio:0;await W(k,I,M,he)}catch(k){if(E!==w)return;V("error",k instanceof Error?k.message:d("\u52A0\u8F7D\u5931\u8D25")),A()}},W=async(g,E,k,R=0)=>{let I=++w;p=g,D(E.title);try{let M=await r.getChapterPages(E.id);if(I!==w)return;let he=k,ge=R;M.progress&&M.progress.chapterId===E.id&&M.progress.position.kind==="pages"&&k===0&&(he=M.progress.position.pageIndex,ge=M.progress.position.scrollRatio??0),$(),l="reader",N=g.book.id,se({bookId:g.book.id,chapterId:E.id,pageIndex:he,scrollRatio:ge,updatedAt:Date.now()}),y=Wn({container:e,client:r,payload:M,chapters:g.chapters,initialPageIndex:he,initialScrollRatio:ge,bookPrefs:g.bookPrefs,globalPrefs:i?.preferences??Ze,devicePrefs:f,isPhone:s,isPageSurface:a,onBack:()=>{Z(),g.chapters.length>1&&p?le(p):A()},onExitPage:Q,onSelectChapter:(ie,be)=>{let Ae=(p??g).chapters.find(rt=>rt.id===ie);Ae&&W(p??g,Ae,be,0)},onUpdateBookPrefs:async ie=>{let be=await r.updateBookMeta(g.book.id,ie);p&&p.book.id===g.book.id&&(p={...p,bookPrefs:be.bookPrefs,book:{...p.book,bookPrefs:be.bookPrefs}}),i&&(i={...i,books:i.books.map(Ae=>Ae.id===g.book.id?{...Ae,bookPrefs:be.bookPrefs}:Ae)})},onUpdateGlobalPrefs:async ie=>{let be=await r.updatePreferences(ie);i&&(i={...i,preferences:be.preferences})},onUpdateDevicePrefs:ee,onProgressSaved:ie=>{X(ie),ie.position.kind==="pages"&&se({bookId:ie.bookId,chapterId:ie.chapterId,pageIndex:ie.position.pageIndex,scrollRatio:ie.position.scrollRatio,updatedAt:ie.updatedAt})},onToast:V})}catch(M){if(I!==w)return;V("error",M instanceof Error?M.message:d("\u52A0\u8F7D\u5931\u8D25")),g.chapters.length>1?le(g):A()}},Ee=async g=>{if(!a)return!1;let E;try{E=await t.storage.get(Ct)}catch{return!1}let k=In(E);if(!wn(k,a))return!1;let R=g.books.find(I=>I.id===k.bookId);if(!R)return!1;try{let I=await r.getBookDetail(R.id),M=k.chapterId,he=k.pageIndex,ge=k.scrollRatio??0;I.progress&&I.progress.updatedAt>k.updatedAt&&I.progress.position.kind==="pages"&&(M=I.progress.chapterId,he=I.progress.position.pageIndex,ge=I.progress.position.scrollRatio??0);let ie=I.chapters.find(be=>be.id===M)??I.chapters[0];return ie?(await W(I,ie,he,ge),!0):!1}catch{return!1}},J=async()=>{D(d("\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026"));try{await z();let g=await r.bootstrap();if(i=g,await Ee(g))return;A()}catch(g){if(g instanceof _e&&(g.code==="NO_SERVICE"||g.code==="DISABLED")){q(d("\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743"),d("\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002"));return}q(d("\u52A0\u8F7D\u5931\u8D25"),g instanceof Error?g.message:d("\u672A\u77E5\u9519\u8BEF"))}};D(d("\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026")),t.onReady(g=>{Cr(g,document.documentElement);let E=kt.setLocale(g.locale),k=Si(g);if(s=k.isPhone,a=k.isPageSurface,n=g.features?.deviceStorage===!0,r.configure({supportsBytes:g.features?.serviceBytes===!0,isPhone:s}),!o){o=!0,J();return}_?.setPageSurface(a),b?.setPageSurface(a),y?.updateContext({isPhone:s,isPageSurface:a}),E&&(l==="library"?_?.rerender():l==="detail"?b?.rerender():l==="reader"?y?.rerender():l==="error"&&m&&q(m.title,m.body))}),t.onServiceEvent(g=>{if(g.topic!=="progress-updated"||!g.data||typeof g.data!="object"||Array.isArray(g.data))return;let E=g.data,k=typeof E.bookId=="string"?E.bookId:"",R=typeof E.chapterId=="string"?E.chapterId:"",I=typeof E.pageIndex=="number"?E.pageIndex:0,M=typeof E.updatedAt=="number"?E.updatedAt:0;!k||!R||(l==="reader"&&y&&N===k?y.notifyRemoteProgress(R,I,M):l==="library"&&o&&r.bootstrap().then(he=>{i=he,l==="library"&&_?.updateData(he)}).catch(()=>{}))}),document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){y?.flushProgressNow();return}if(o&&l==="reader"&&N&&y){let g=N;r.getBookDetail(g).then(E=>{E.progress&&E.progress.position.kind==="pages"&&y?.notifyRemoteProgress(E.progress.chapterId,E.progress.position.pageIndex,E.progress.updatedAt)}).catch(()=>{})}})}Ti();})();
