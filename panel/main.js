"use strict";(()=>{var L="openchamber.sdk";var Qe="data-oc-scrolling",kt=`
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
:hover, [${Qe}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${Qe}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${Qe}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${Qe}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function Pt(e){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var Bn=`(${Pt.toString()})(document);`;var b=class extends Error{code;constructor(t,r){super(r),this.name="HostRequestError",this.code=t}},se=(e,t=1024)=>{if(!e.trim()||e.length>t)throw new b("HOST_REJECTED",`Identity must contain 1 to ${t} characters.`)};var Wr=8e3,zr=192e3,jr=12e4;var Hn=e=>{let t=[],r=0,o=0;return{push:n=>{for(t.push(n),o+=n.length;o-r>e&&t.length>1;){let s=t.shift();o-=s?.length??0,r=0}},pull:n=>{let s=0;for(;s<n.length&&t.length>0;){let c=t[0],d=Math.min(n.length-s,c.length-r);n.set(c.subarray(r,r+d),s),s+=d,r+=d,r>=c.length&&(t.shift(),o-=c.length,r=0)}n.fill(0,s)},clear:()=>{t.length=0,r=0,o=0},get size(){return o-r}}},qr=({isEnabled:e,envelope:t,nextId:r,send:o,postClose:n})=>{let s=null;return{open:async()=>{if(s)throw new b("HOST_REJECTED","The microphone is already open in this frame.");if(!e())throw new b("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let p=globalThis.AudioContext;if(!(p instanceof Function))throw new b("UNSUPPORTED","This frame has no Web Audio.");let h=new p;if(h.sampleRate<Wr||h.sampleRate>zr)throw h.close().catch(()=>{}),new b("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let E=h.state==="suspended"?h.resume().catch(()=>{}):void 0,m=Hn(Math.round(h.sampleRate/4)),_=h.createScriptProcessor(1024,1,1);_.onaudioprocess=I=>m.pull(I.outputBuffer.getChannelData(0));let v=h.createMediaStreamDestination();_.connect(v);let X=new Set,y={queue:m,endedListeners:X,release:()=>{_.onaudioprocess=null,_.disconnect(),m.clear();for(let I of v.stream.getTracks())I.stop();h.close().catch(()=>{})}};s=y;try{let I=await o({...t,type:"microphone-open",id:r(),payload:{sampleRate:h.sampleRate}},jr);if(!I||!("opened"in I)||I.opened!==!0)throw new b("HOST_REJECTED","Host did not open the microphone.");if(await E,s!==y)throw new b("DISCONNECTED","The microphone closed while it was opening.")}catch(I){throw s===y&&(s=null),y.release(),n(),I}return{stream:v.stream,close:()=>{s===y&&(s=null,y.release(),n())},onEnded:I=>(X.add(I),()=>{X.delete(I)})}},handleMessage:p=>{if(p.type==="microphone-audio"){s?.queue.push(p.payload.samples);return}let h=s;if(h){s=null,h.release();for(let E of h.endedListeners)try{E(p.payload.reason)}catch(m){console.error(m)}}},release:()=>{s&&(n(),s.release(),s=null)}}};var Zr=/^[a-z][a-z0-9-]{0,39}$/;var Jr=e=>Object(e)===e&&!Array.isArray(e),Mt=(e,t)=>Object.keys(e).every(r=>t.includes(r)),Yr=e=>String(e)===e&&e.length>=1&&e.length<=60,Qr=e=>String(e)===e&&e.length>=1&&e.length<=80,eo=e=>{if(!Array.isArray(e)||e.length>4)return!1;let t=new Set;for(let r of e){if(!Jr(r)||!Zr.test(r.id)||!Yr(r.label)||r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1||t.has(r.id))return!1;if(t.add(r.id),r.kind==="button"){if(!Mt(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!Mt(r,["kind","id","label","value","options","disabled"])||!Qr(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let o=new Set;for(let n of r.options){if(!Jr(n)||!Mt(n,["value","label"])||!Qr(n.value)||!Yr(n.label)||o.has(n.value))return!1;o.add(n.value)}if(!o.has(r.value))return!1}return!0};var Yn=1024*1024;var to=["{id}","{segment}","{segments+}"];var Bi=new Set(to);var ro=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Ki=new Set(ro);var Ut=e=>"bytes"in e?e.bytes.byteLength:e.content.length,oo=(e,t)=>{if(e.path!==t.path||e.readOnly!==t.readOnly)return!1;if(e.encoding==="text"||t.encoding==="text")return e.encoding==="text"&&t.encoding==="text"&&e.content===t.content;if(e.bytes.byteLength!==t.bytes.byteLength)return!1;for(let r=0;r<e.bytes.byteLength;r+=1)if(e.bytes[r]!==t.bytes[r])return!1;return!0};var so=128,io=256,ao=864e5,no=(e,t)=>String(e)===e&&e.length>0&&e.length<=t,Nt=e=>e!=null&&Object(e)===e&&no(e.providerID,so)&&no(e.modelID,io),Zn=e=>!!(e&&"model"in e&&(e.model===null||Nt(e.model))),co=(e,t,r,o)=>({pickModel:async(n={})=>{if(!o())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let s=n.current;if(s!==void 0&&!Nt(s))return r("HOST_REJECTED","current needs a providerID and a modelID.");let c=await e({channel:L,v:1,type:"pick-model",id:t(),payload:s?{current:{providerID:s.providerID,modelID:s.modelID}}:{}},ao);return Zn(c)?c.model:r("HOST_REJECTED","Host did not return a model choice.")}});var Lt=120,Dt=500,Gt=128,lo=e=>!!(e&&"delivered"in e&&(e.delivered===!0||e.delivered===!1&&"reason"in e&&e.reason==="extension-disabled")),po=(e,t,r,o)=>({notify:async n=>{if(!o())return r("UNSUPPORTED","This host does not support extension notifications.");let s=n.title.trim();if(!s||s.length>Lt)return r("HOST_REJECTED",`Notification title must contain 1 to ${Lt} characters.`);let c={title:s};if(n.body!==void 0){let i=n.body.trim();if(!i||i.length>Dt)return r("HOST_REJECTED",`Notification body must contain 1 to ${Dt} characters.`);c.body=i}if(n.tag!==void 0){let i=n.tag.trim();if(!i||i.length>Gt)return r("HOST_REJECTED",`Notification tag must contain 1 to ${Gt} characters.`);c.tag=i}n.showWhenFocused!==void 0&&(c.showWhenFocused=n.showWhenFocused);let d=await e({channel:L,v:1,type:"notify",id:t(),payload:c});return lo(d)?d:r("HOST_REJECTED","Host did not return a notification result.")}});var uo=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var es=new Set(["prototype","constructor"]),Ze=e=>e!=null&&Object(e)!==e&&String(e)===e,Bt=e=>e===!0||e===!1,ts=e=>Ze(e)||Number.isFinite(e)||Bt(e);var we=e=>Ze(e)&&uo.test(e)&&!es.has(e);var ho=e=>{if(e==null||Array.isArray(e)||Object(e)!==e)return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},Me=e=>{if(!ho(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);return t.length>32||!t.every(([r,o])=>"value"in o&&we(r)&&ts(o.value))?!1:new TextEncoder().encode(JSON.stringify(e)).byteLength<=65536},Ht=e=>{if(!ho(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);for(let[r,o]of t){if(!("value"in o))return!1;if(r==="options"){if(o.value!==void 0&&!Me(o.value))return!1}else if(r==="unset"){if(o.value!==void 0&&(!Array.isArray(o.value)||o.value.length>32||!o.value.every(n=>Ze(n)&&we(n))))return!1}else if(r==="replace"){if(o.value!==void 0&&!Bt(o.value))return!1}else return!1}return!0},rs=e=>Array.isArray(e)&&e.length<=32&&e.every(t=>Ze(t)&&we(t)),et=e=>!!(e&&"kind"in e&&e.kind==="opencode-plugin-options"&&Me(e.options)&&rs(e.secretsSet)&&(e.applied===void 0||Bt(e.applied)));var fo={channel:L,v:1},go=e=>e.applied===void 0?{options:e.options,secretsSet:e.secretsSet}:{options:e.options,secretsSet:e.secretsSet,applied:e.applied},os=e=>{if(Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},ns=e=>Object(e)!==e&&String(e)===e,Eo=({send:e,nextId:t,refuse:r,hostSupportsOptions:o,emit:n})=>{let s=new Set,c=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let i=await e({...fo,type:"opencode-plugin-options-get",id:t()});return et(i)?go(i):r("HOST_REJECTED","Host did not return OpenCode plugin options.")},setOpenCodePluginOptions:async(i,p)=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Me(i))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:i};if(p!==void 0){if(p===null||Object(p)!==p||!os(p))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let m=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,_])=>_.enumerable);for(let[_,v]of m)if(!("value"in v)||_!=="unset"&&_!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");p.unset!==void 0&&(h.unset=p.unset),p.replace!==void 0&&(h.replace=p.replace)}if(!Ht(h))return r("HOST_REJECTED","Plugin options update is invalid.");let E=await e({...fo,type:"opencode-plugin-options-set",id:t(),payload:h});return et(E)?go(E):r("HOST_REJECTED","Host did not return updated OpenCode plugin options.")},onOpenCodePluginOptions:i=>(s.add(i),c&&i(c),()=>{s.delete(i)})},push:({payload:i})=>{if(!Me(i.options)||!Array.isArray(i.secretsSet)||!i.secretsSet.every(h=>ns(h)&&we(h)))return;let p=i.applied===void 0?{options:i.options,secretsSet:i.secretsSet}:{options:i.options,secretsSet:i.secretsSet,applied:i.applied};c=p,n(s,p)},dispose:()=>{s.clear(),c=null}}};var mo=(e,t)=>{let r=n=>{e.add(n);let s=t();return s&&n(s),()=>{e.delete(n)}};return{onReady:r,onLocale:n=>{let s=null;return r(c=>{c.locale!==s&&(s=c.locale,n(c.locale))})}}};var _o=/^[A-Za-z0-9_-]{1,80}$/;var So=["left","right","top","bottom"];var To=(e,t=0,r={remaining:16e3})=>{if(--r.remaining<0||t>=32)return!1;if(e===null)return!0;let o=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let n of o)if(!To(n,t+1,r))return!1;return!0},Xt=e=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every(t=>/^(0|[1-9]\d*)$/.test(t)&&Number(t)<e.length)&&e.every(Xt);if(Object(e)===e){let t=Object.getPrototypeOf(e);return(t===null||t===Object.prototype)&&Object.values(e).every(Xt)}return String(e)===e||Number.isFinite(e)},$t=e=>{try{return String(e.id)!==e.id||!_o.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!So.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!To(e.data)||!Xt(e.data)?!1:JSON.stringify(e.data).length<=16e3}catch{return!1}};var bo=/^[0-9a-f]{7,64}$/i,xo=e=>bo.test(e),Ft=255,vo=(e,t,r)=>({openSurface:(o,n)=>e({channel:L,v:1,type:"open-surface",id:t(),payload:n===void 0?{surfaceId:o}:{surfaceId:o,options:n}}),openCommit:o=>xo(o)?e({channel:L,v:1,type:"open-commit",id:t(),payload:{sha:o}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:o})=>{let n=o.trim();return!n||n.length>Ft?r(`Base must contain 1 to ${Ft} characters.`):e({channel:L,v:1,type:"open-walkthrough",id:t(),payload:{base:n}})}});var ss=e=>e<=31||e>=127&&e<=159||e===1564||e===8206||e===8207||e>=8234&&e<=8238||e>=8294&&e<=8297,Ao=e=>{if(e===void 0||String(e)!==e)return;let t="";for(let o=0;o<e.length;o+=1){let n=e.charCodeAt(o);t+=ss(n)?" ":e[o]}let r=t.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},Oo=e=>{if(!e.dirty)return{dirty:!1};let t=Ao(e.reason);return t?{dirty:!0,reason:t}:{dirty:!0}},Ro=e=>{let t=null,r=null,o=n=>{!e.canPost()||!e.isSupported()||r&&r.dirty===n.dirty&&r.reason===n.reason||(r={dirty:n.dirty,reason:n.reason},e.post({...e.envelope,type:"page-dirty",payload:n}))};return{report:n=>{if(!e.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let s=Oo(n);if(!e.hasReady()){t=s;return}o(s)},onReady:n=>{if(!n){t=null,r=null;return}if(t!==null){let s=t;t=null,o(s)}},dispose:()=>{t=null,r=null}}};var Kt=2e3;var Co=["file","directory","other","missing"],Wt=e=>!!(e&&"sessionId"in e),zt=e=>!!(e&&"sent"in e&&!("sessionId"in e));var tt=500,rt=32e3,ko=16e3,Po=128,Io=200,ot=2e3,wo=16e3,Mo=80,Uo=200,No=16e3;var Lo=2e3;var jt=2e4,nt=1024,st=2e6;var it=64e3,at=8e3,qt=4e3;var Jt=96e4,is=60*6e4;var Do=999,Go=1e4,Ve=500,ct=1024,Yt=512,dt=2048,Ke=32,Qt=12e4,Bo=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Ho=["stopped","starting","ready","failed"],as=new Set(Bo),Xo=e=>as.has(e),$o=e=>e&&Xo(e)?e:"HOST_REJECTED",Ue=e=>e===void 0?!1:e===null||e===!0||e===!1||String(e)===e?!0:Number(e)===e?Number.isFinite(e):Array.isArray(e)?e.every(Ue):Object(e)===e?Object.values(e).every(Ue):!1,Fo=e=>Ue(e)&&JSON.stringify(e).length<=No,yo=e=>e?.trim().slice(0,Uo)??"",ye=e=>{let t=e.id.trim().slice(0,Po),r=e.title.trim().slice(0,Io),o=e.url.trim().slice(0,ot),n=e.text?.trim().slice(0,wo),s=e.author?.trim().slice(0,Mo),c=e.kind==="pull"?"pull":"issue",d={providerId:e.providerId.trim(),id:t,title:r||t,url:o,kind:c};if(n&&(d.text=n),s&&(d.author=s),c==="pull"){let i=yo(e.branches?.head),p=yo(e.branches?.base);i&&p&&(d.branches={head:i,base:p})}return Fo(e.data)&&(d.data=e.data),d},Zt=e=>{let t=ye(e);return e.projectId&&(t.projectId=e.projectId),e.navigation&&(t.navigation=e.navigation),e.worktree&&(t.worktree=e.worktree),t},er=e=>{let t={text:e.text.trim().slice(0,ko)};return e.send&&(t.send=!0),t},tr=e=>e===null||!Number.isFinite(e)?null:Math.min(Do,Math.max(0,Math.round(e))),rr=e=>Number.isFinite(e)?Math.min(Go,Math.max(0,Math.ceil(e))):0;var Ne=e=>e.length>0&&e.length<=nt&&!e.includes("\0")&&!e.includes("\\");var We=e=>!e.startsWith("/")||e.includes("\0")||e.includes("\\")||e.includes("://")||e.length>Lo?!1:!e.split("/").some(r=>r==="."||r===".."),cs=new Set(Ho),or=e=>!!(e&&"status"in e&&cs.has(String(e.status))&&!("body"in e)),nr=e=>!!(e&&"content"in e&&String(e.content)===e.content),sr=e=>!!(e&&"written"in e&&e.written===!0),ir=e=>!!(e&&"entries"in e&&Array.isArray(e.entries)),ds=new Set(Co),ar=e=>!!(e&&"kind"in e&&"size"in e&&ds.has(String(e.kind))&&Number.isFinite(e.size)),cr=e=>!!(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),ls=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),ps=e=>Object(e)===e?e:null,Vt=e=>String(e)===e&&e.length>0,us=e=>{if(!Vt(e.id))return null;if(e.ok===!0){let t={channel:L,v:1,type:"result",id:e.id,ok:!0};return Object(e.payload)===e.payload&&(t.payload=e.payload),t}return e.ok===!1&&Vt(e.error)?{channel:L,v:1,type:"result",id:e.id,ok:!1,error:e.error,code:$o(Vt(e.code)?e.code:void 0)}:null},dr=e=>{let t=ps(e);return!t||t.channel!==L||t.v!==1?null:t.type==="result"?us(t):!ls.has(String(t.type))||Object(t.payload)!==t.payload?null:t};var Vo=(e,t,r,o)=>{let n={channel:L,v:1},s=d=>d!==void 0&&(!d.trim()||d.length>1024),c=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:d=>s(d.sessionId)?r("HOST_REJECTED","Identity must contain 1 to 1024 characters."):d.sessionId!==void 0&&!o()?c():e({...n,type:"session-link",id:t(),payload:{...ye(d),sessionId:d.sessionId}}),sessionUnlink:({url:d,sessionId:i})=>{if(s(i))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!o())return c();let p=d.trim().slice(0,ot);return p?e({...n,type:"session-unlink",id:t(),payload:{url:p,sessionId:i}}):r("BAD_PATH","A link URL is required.")}}};var lr=67108864,Ko=3e5,lt=e=>!!(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),Wo=e=>!!(e&&"status"in e&&"bytes"in e&&Number.isInteger(e.status)&&e.bytes instanceof Uint8Array),zo=(e,t,r,o,n)=>{async function s(c){if(!We(c.path))return o();let d=c.responseType==="bytes",i=c.bytes!==void 0||d;if(i&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(c.bytes!==void 0){if(!(c.bytes instanceof Uint8Array)||c.body!==void 0||c.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(c.bytes.byteLength>lr)return r("FILE_TOO_LARGE",`Bytes are over ${lr}.`)}let p={channel:L,v:1,type:"service-request",id:t(),payload:c},h=await(i?e(p,Ko):e(p));if(d){if(Wo(h))return h}else if(lt(h))return h;return r("HOST_REJECTED","Host service request result was empty.")}return s};var jo=e=>{if(!e||Object(e)!==e)return!1;let t=e;if(t.kind==="image"){let r=String(t.mime),o=String(t.dataUrl),n=t.background===null?null:String(t.background);return r===t.mime&&r.length>0&&o===t.dataUrl&&o.startsWith("data:")&&(n===null||n===t.background)}if(t.kind==="symbol"){let r=String(t.symbol),o=t.color===null?null:String(t.color);return r===t.symbol&&r.length>0&&(o===null||o===t.color)}return!1};var qo=(e,t,r,o)=>{let n={channel:L,v:1},s=async c=>{c.kind!=="projects"&&r(c.projectId);let d=await e({...n,type:"workspace-read",id:t(),payload:c});return!d||!("kind"in d)||!("state"in d)||d.kind!==c.kind?o("Host did not return workspace data."):d};return{listProjects:async()=>{let c=await s({kind:"projects"});return c.kind!=="projects"?o("Expected projects."):c},getProjectIcon:async c=>{r(c);let d=await e({...n,type:"project-icon",id:t(),payload:{projectId:c}});return jo(d)?d:o("Host did not return a project icon.")},listWorktrees:async c=>{let d=await s({kind:"worktrees",projectId:c});return d.kind!=="worktrees"?o("Expected worktrees."):d},listSessions:async c=>{let d=await s({kind:"sessions",projectId:c});return d.kind!=="sessions"?o("Expected sessions."):d}}};var Le={channel:L,v:1},pr=e=>Number.isSafeInteger(e)&&e>=0,Jo=e=>Array.isArray(e.plans)&&Array.isArray(e.todos)&&pr(e.plansTotal)&&pr(e.todosTotal)&&(e.complete===!0||e.complete===!1)&&["ready","loading","error"].includes(e.state),Yo=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map;return{calls:{listKnowledge:async(d,i)=>{se(d,1024);let{plansOffset:p,todosOffset:h}=i??{};if([p,h].some(m=>m!==void 0&&!pr(m)))throw new b("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let E=await e({...Le,type:"knowledge-list",id:r(),payload:{projectId:d,plansOffset:p,todosOffset:h}});if(!E||!("kind"in E)||E.kind!=="knowledge"||E.projectId!==d||!Jo(E))throw new b("HOST_REJECTED","Host did not return project knowledge.");return E},onKnowledge:async(d,i)=>{se(d,1024);let p=r(),h=()=>{!s.delete(p)||o()||t({...Le,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:p}})};s.set(p,E=>{E?.kind==="knowledge"&&E.projectId===d&&Jo(E)&&i(E)});try{await e({...Le,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:p,projectId:d}})}catch(E){throw h(),E}return h},readKnowledgePlan:async(d,i)=>{se(d,1024),se(i,1024);let p=await e({...Le,type:"knowledge-read-plan",id:r(),payload:{projectId:d,planId:i}});if(!p||!("id"in p)||p.id!==i||!("title"in p)||String(p.title)!==p.title||!("body"in p)||String(p.body)!==p.body)throw new b("HOST_REJECTED","Host did not return a project plan.");return{id:p.id,title:p.title,body:p.body}},openKnowledgePlan:async(d,i)=>{se(d,1024),se(i,1024),await e({...Le,type:"knowledge-open-plan",id:r(),payload:{projectId:d,planId:i}})}},push:({payload:d})=>{let i=s.get(d.subscriptionId);i&&n([i],d.snapshot)},dispose:()=>{for(let d of s.keys())t({...Le,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:d}});s.clear()}}};var ut={channel:L,v:1},Qo=(e,t)=>!!(e&&"kind"in e&&e.kind==="workflow-runs"&&e.sessionId===t&&Array.isArray(e.runs)&&Number.isSafeInteger(e.runsTotal)&&e.runsTotal>=0&&(e.complete===!0||e.complete===!1)&&["loading","ready","error","unavailable"].includes(e.state)),Zo=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map,c=i=>t({...ut,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:i}});return{calls:{listWorkflowRuns:async(i,p)=>{se(i,1024);let{runsOffset:h}=p??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new b("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let E=await e({...ut,type:"workflow-runs-list",id:r(),payload:{sessionId:i,runsOffset:h}});if(!Qo(E,i))throw new b("HOST_REJECTED","Host did not return workflow runs for that session.");return E},onWorkflowRuns:async(i,p)=>{se(i,1024);let h=r(),E=()=>{s.delete(h)&&!o()&&c(h)};s.set(h,{sessionId:i,listener:p});try{await e({...ut,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:h,sessionId:i}})}catch(m){throw E(),m}return E},openWorkflowRun:async(i,p)=>{se(i,1024),se(p,1024),await e({...ut,type:"workflow-run-open",id:r(),payload:{sessionId:i,runId:p}})}},push:({payload:i})=>{let p=s.get(i.subscriptionId);!p||!Qo(i.snapshot,p.sessionId)||(i.terminal===!0&&s.delete(i.subscriptionId),n([p.listener],i.snapshot))},dispose:()=>{for(let i of s.keys())c(i);s.clear()}}};var en=e=>{let t=Yo(e),r=Zo(e);return{calls:{...t.calls,...r.calls},push:o=>{o.type==="knowledge"?t.push(o):r.push(o)},dispose:()=>{t.dispose(),r.dispose()}}};var Es=e=>e==="any"||e==="me"||e==="created",ms=e=>e==="all"||e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",hr=(e,t,r)=>{let o=e.trim();if(!o||o.length>t)throw new b("HOST_REJECTED",`${r} must contain 1 to ${t} characters.`);return o},ur=(e,t,r)=>e===void 0?void 0:hr(e,t,r),_s=e=>{let t={},r=ur(e.query,Yt,"Query");r!==void 0&&(t.query=r);let o=ur(e.cursor,dt,"Cursor");o!==void 0&&(t.cursor=o);let n=ur(e.state,Ke,"State filter");if(n!==void 0&&(t.state=n),e.people!==void 0){if(!Es(e.people))throw new b("HOST_REJECTED",`Unknown people filter: ${String(e.people)}`);t.people=e.people}if(e.priority!==void 0){if(!ms(e.priority))throw new b("HOST_REJECTED",`Unknown priority filter: ${String(e.priority)}`);t.priority=e.priority}return e.containerId===null?t.containerId=null:e.containerId!==void 0&&(t.containerId=hr(e.containerId,ct,"Container id")),t},Ss=e=>e==="triage"||e==="backlog"||e==="todo"||e==="in-progress"||e==="done"||e==="canceled",Ts=e=>e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",bs=e=>e==="project"||e==="board"||e==="sprint",he=(e,t)=>String(e)===e&&e.length>=1&&e.length<=t,ze=(e,t)=>String(e)===e&&e.length<=t,xe=(e,t)=>e==null||ze(e,t),xs=e=>he(e,2048)&&/^https?:\/\//i.test(e)&&URL.canParse(e),tn=e=>Object(e)===e&&!Array.isArray(e)&&xe(e.name,256)&&xe(e.avatarUrl,2048),vs=e=>Object(e)===e&&!Array.isArray(e)&&(e.id===null||he(e.id,1024))&&ze(e.name,256)&&(e.category===null||Ss(e.category)),As=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&he(e.name,256)&&xe(e.color,32),Os=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&he(e.label,128)&&ze(e.value,1024),Rs=e=>Object(e)===e&&!Array.isArray(e)&&Number.isInteger(e.total)&&e.total>=0&&Number.isInteger(e.done)&&e.done>=0&&(e.more===!0||e.more===!1),ys=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&xe(e.key,64)&&he(e.name,256),Cs=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&xe(e.key,64)&&he(e.name,256)&&(e.kind===void 0||bs(e.kind))&&(e.parent===void 0||e.parent===null||ys(e.parent)),ht=e=>Object(e)===e&&!Array.isArray(e)&&he(e.provider,256)&&he(e.id,1024)&&he(e.identifier,128)&&ze(e.title,4096)&&xs(e.url)&&(e.state===null||vs(e.state))&&(e.priority===void 0||e.priority===null||Ts(e.priority))&&(e.labels===void 0||Array.isArray(e.labels)&&e.labels.length<=100&&e.labels.every(As))&&(e.fields===void 0||Array.isArray(e.fields)&&e.fields.length<=20&&e.fields.every(Os))&&(e.assignee===void 0||e.assignee===null||tn(e.assignee))&&(e.container===void 0||e.container===null||Cs(e.container))&&(e.progress===void 0||e.progress===null||Rs(e.progress))&&xe(e.updatedAt,64)&&(e.parent===void 0||e.parent===null||ht(e.parent)),ks=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&ze(e.body,65536)&&xe(e.createdAt,64)&&(e.author===null||tn(e.author)),Ps=e=>ht(e)&&xe(e.description,262144)&&(e.comments===void 0||Array.isArray(e.comments)&&e.comments.length<=100&&e.comments.every(ks))&&(e.children===void 0||Array.isArray(e.children)&&e.children.length<=100&&e.children.every(ht))&&(e.childrenMore===void 0||e.childrenMore===!0||e.childrenMore===!1),Is=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&Array.isArray(e.items)&&e.items.length<=100&&e.items.every(ht)&&xe(e.cursor,dt)&&(e.hasMore===!0||e.hasMore===!1),ws=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&(e.item===null||Ps(e.item)),Ms=e=>Object(e)===e&&!Array.isArray(e)&&he(e.name,256)&&Array.isArray(e.stateFilters)&&e.stateFilters.length<=Ke&&e.stateFilters.every(t=>he(t,Ke))&&(e.people===!0||e.people===!1)&&(e.priority===!0||e.priority===!1),rn=(e,t)=>!e||!("op"in e)||!("result"in e)||t!==void 0&&e.op!==t?!1:e.op==="list"?Is(e.result):e.op==="get"?ws(e.result):e.op==="filters"?Ms(e.result):!1,fr=({envelope:e,nextId:t,send:r})=>{let o=async n=>{let s=await r({...e,type:"tracker",id:t(),payload:n});if(!rn(s,n.op))throw new b("HOST_REJECTED","Host did not return tracker data.");return s};return{list:async(n={})=>{let s=await o({op:"list",options:_s(n)});if(s.op!=="list")throw new b("HOST_REJECTED","Host did not return tracker items.");return s.result},get:async n=>{let s=await o({op:"get",id:hr(n,ct,"Item id")});if(s.op!=="get")throw new b("HOST_REJECTED","Host did not return the tracker item.");return s.result},filters:async()=>{let n=await o({op:"filters"});if(n.op!=="filters")throw new b("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var on=e=>"key"in e&&"metaKey"in e&&"ctrlKey"in e,Us=e=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s",nn=()=>Promise.reject(new b("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),ft=()=>Promise.reject(new b("BAD_PATH",`File path must be 1 to ${nt} characters without NUL or backslash.`)),gt=e=>{if(e!==void 0){if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new b("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0}},H=e=>(e.value+=1,`oc-${e.value}`),mr=(e={})=>{let t=e.target??("window"in globalThis?window:null);if(!t)throw new b("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=e.acceptSource??(a=>a===t.parent),o=e.requestTimeoutMs??jt,n=e.trackerTimeoutMs??Qt,s=new Set,c=new Set,d=new Set,i=new Set,p=new Set,h=new Set,E=new Set,m=new Set,_=new Set,v=new Set,X=new Set,y=new Set,I=[],M=null,B=null,z=new Set,$=new Set,re=null,oe=null,V=!1,j=new Map,F=new Map,Y=new Map,k=!1,T={value:0},C=null,P=null,ee=!1,g=!1,x=null,A=a=>a?{sessionId:a.id,phase:a.busy?"started":"completed"}:null,R=a=>{t.parent.postMessage(a,"*")},W=()=>{k||t.parent===t||y.size===0||C?.features?.lateGenerateResults!==!0||R({channel:L,v:1,type:"generate-late-listen"})},N=(a,u)=>{for(let w of a)try{w(u)}catch(U){console.error(U)}},Te=a=>{if(!(a instanceof MessageEvent)||!r(a.source))return;let u=dr(a.data);if(!u)return;if(u.type==="workspace"){let U=F.get(u.payload.subscriptionId);U&&N([U],u.payload.snapshot);return}if(u.type==="shells"){let U=Y.get(u.payload.subscriptionId);U&&N([U],u.payload.snapshot);return}if(u.type==="knowledge"||u.type==="workflow-runs")return yt.push(u);if(u.type==="opencode-plugin-options")return Ct.push(u);if(u.type==="microphone-audio"||u.type==="microphone-ended"){Ot.handleMessage(u);return}if(u.type==="ready"){C=u.payload,P=A(u.payload.session),Fe.onReady(u.payload.features?.pageDirtyGuard===!0),N(s,u.payload),N(c,u.payload.directory),N(d,u.payload.session),P&&N(i,P),N(p,u.payload.connection),N(h,u.payload.settings),N(E,u.payload.item),u.payload.block&&N(m,u.payload.block),W();return}if(u.type==="service-event"){N(_,u.payload);return}if(u.type==="generate-late"){y.size===0?I.push(u.payload):N(y,u.payload);return}if(u.type==="directory"){C&&(C={...C,directory:u.payload.directory}),N(c,u.payload.directory);return}if(u.type==="session"){C&&(C={...C,session:u.payload.session}),u.payload.session?P?.sessionId!==u.payload.session.id&&(P=A(u.payload.session)):P=null,N(d,u.payload.session);return}if(u.type==="session-lifecycle"){P=u.payload,N(i,u.payload);return}if(u.type==="connection"){C&&(C={...C,connection:u.payload.connection}),N(p,u.payload.connection);return}if(u.type==="settings"){C&&(C={...C,settings:u.payload.settings}),N(h,u.payload.settings);return}if(u.type==="item"){C&&(C={...C,item:u.payload.item}),N(E,u.payload.item);let U=a.ports[0];U?.postMessage(null),U?.close();return}if(u.type==="status-control-event"){N(v,u.payload);return}if(u.type==="popover-closed"){N(X,u.payload);return}if(u.type==="action"){let U=te=>{k||R({channel:L,v:1,type:"action-result",id:u.id,payload:te})},ne=B;if(!ne){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>ne(u.payload)).then(()=>U({ok:!0}),te=>{let ue=(te instanceof Error?te.message:String(te)).trim();U({ok:!1,error:(ue||"Action failed.").slice(0,Ve)})});return}if(u.type==="file-open"){let U=u.payload;if(oe&&oo(oe,U))return;oe=U,N(z,u.payload);return}if(u.type==="file-saved"){N($,u.payload.version);return}if(u.type==="file-snapshot"){let U=ue=>{k||R({channel:L,v:1,type:"file-snapshot-result",id:u.id,payload:ue})},ne=ue=>U({error:(ue.trim()||"Could not read the edited file.").slice(0,Ve)}),te=re;if(!te){ne("This extension does not edit files.");return}Promise.resolve().then(()=>te(u.payload.purpose)).then(ue=>{if(Ut(ue)>2e7){ne(`The file is over ${2e7} ${"bytes"in ue?"bytes":"characters"}.`);return}if(ue.version.length>256){ne(`The snapshot version is over ${256} characters.`);return}U({snapshot:"bytes"in ue?{bytes:ue.bytes,version:ue.version}:{content:ue.content,version:ue.version}})},ue=>ne(ue instanceof Error?ue.message:String(ue)));return}if(u.type==="resolve"){let U=te=>{R({channel:L,v:1,type:"resolve-result",id:u.id,payload:te})},ne=M;if(!ne){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>ne(u.payload)).then(te=>U({item:te?ye(te):null}),te=>{let ue=(te instanceof Error?te.message:String(te)).trim();U({error:(ue||"Command failed.").slice(0,Ve)})});return}let w=j.get(u.id);if(w){if(clearTimeout(w.timer),j.delete(u.id),u.ok){w.resolve(u.payload);return}w.reject(new b(u.code,u.error))}},Z=(a,u=o)=>k||t.parent===t?Promise.reject(new b("HOST_UNAVAILABLE","No host frame. This page is not in an iframe.")):new Promise((w,U)=>{let ne=setTimeout(()=>{j.delete(a.id),U(new b("HOST_TIMEOUT","Host did not answer in time."))},u);j.set(a.id,{resolve:w,reject:U,timer:ne}),R(a)}),Q=a=>Z(a).then(()=>{}),q={channel:L,v:1},_e=a=>{!k&&t.parent!==t&&R(a)},Fe=Ro({envelope:q,canPost:()=>!k&&t.parent!==t,hasReady:()=>C!==null,isSupported:()=>C?.features?.pageDirtyGuard===!0,post:_e}),Gr=()=>_e({...q,type:"file-save"}),Ot=qr({isEnabled:()=>C?.features?.microphone===!0,envelope:q,nextId:()=>H(T),send:Z,postClose:()=>{!k&&t.parent!==t&&R({...q,type:"microphone-close",id:H(T)})}}),Br=a=>{!on(a)||!Us(a)||(a.preventDefault(),Gr())},Hr=a=>{!on(a)||a.key!=="Escape"||C?.surface!=="popover"||!C.popover||(a.preventDefault(),Vr(C.popover.id,"escape").catch(()=>{}))},qe=()=>{let a=C?.surface==="popover"?C.popover:void 0;if(!a)return;let u=ee||g;x!==u&&(x=u,Kr(a.id,u).catch(()=>{}))},Je=()=>{C?.surface!=="popover"||ee||(ee=!0,qe())},Xr=a=>{C?.surface!=="popover"||a.relatedTarget!==null||!ee||(ee=!1,qe())},$r=()=>{C?.surface!=="popover"||g||(g=!0,qe())},Fr=()=>{C?.surface!=="popover"||!g||(g=!1,qe())},Rt=async(a,u)=>{a.kind!=="projects"&&se(a.projectId);let w=H(T);F.set(w,u);try{await Q({...q,type:"workspace-subscribe",id:H(T),payload:{subscriptionId:w,query:a}})}catch(U){throw F.delete(w),k||R({...q,type:"workspace-unsubscribe",id:H(T),payload:{subscriptionId:w}}),U}return()=>{!F.delete(w)||k||R({...q,type:"workspace-unsubscribe",id:H(T),payload:{subscriptionId:w}})}},Gn=async(a,u)=>{a.kind==="session"&&se(a.sessionId),a.kind==="project"&&se(a.projectId);let w=H(T);Y.set(w,u);try{await Q({...q,type:"shells-subscribe",id:H(T),payload:{subscriptionId:w,scope:a}})}catch(U){throw Y.delete(w),k||R({...q,type:"shells-unsubscribe",id:H(T),payload:{subscriptionId:w}}),U}return()=>{!Y.delete(w)||k||R({...q,type:"shells-unsubscribe",id:H(T),payload:{subscriptionId:w}})}},Ye=async a=>{if("key"in a&&(a.key.length===0||a.key.length>128))throw new b("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(a.op==="set"&&!Ue(a.value))throw new b("HOST_REJECTED","Storage values must be JSON.");if(a.op==="set"&&new TextEncoder().encode(JSON.stringify(a.value)).length>65536)throw new b("HOST_REJECTED","Storage value exceeds 64 KiB.");if(a.scope==="device"&&C?.features?.deviceStorage!==!0)throw new b("UNSUPPORTED","This host does not support device storage.");let u=await Z({...q,type:"storage",id:H(T),payload:a});if(!u||!("storage"in u)||u.op!==a.op)throw new b("HOST_REJECTED","Host did not return storage data.");return u},Vr=(a,u)=>C?.features?.popovers!==!0&&!(C?.surface==="popover"&&C.popover?.id===a)?Promise.reject(new b("UNSUPPORTED","This host does not support popovers.")):Q({...q,type:"popover-close",id:H(T),payload:u?{id:a,reason:u}:{id:a}}),Kr=(a,u)=>C?.features?.popovers!==!0&&!(C?.surface==="popover"&&C.popover?.id===a)?Promise.reject(new b("UNSUPPORTED","This host does not support popovers.")):Q({...q,type:"popover-anchor",id:H(T),payload:{id:a,active:u}}),yt=en({send:Z,post:R,emit:N,nextId:()=>H(T),isDisposed:()=>k}),Ct=Eo({send:Z,emit:N,nextId:()=>H(T),refuse:(a,u)=>Promise.reject(new b(a,u)),hostSupportsOptions:()=>C?.features?.opencodePluginOptions===!0});return t.addEventListener("message",Te),R({...q,type:"hello"}),t.addEventListener("keydown",Hr,!0),t.addEventListener("pointerover",Je),t.addEventListener("pointermove",Je),t.addEventListener("pointerout",Xr),t.addEventListener("focus",$r),t.addEventListener("blur",Fr),{onAction:a=>(B=a,()=>{B===a&&(B=null)}),...qo(Z,()=>H(T),se,a=>Promise.reject(new b("HOST_REJECTED",a))),onProjects:a=>Rt({kind:"projects"},u=>{u.kind==="projects"&&a(u)}),onWorktrees:(a,u)=>Rt({kind:"worktrees",projectId:a},w=>{w.kind==="worktrees"&&u(w)}),onSessions:(a,u)=>Rt({kind:"sessions",projectId:a},w=>{w.kind==="sessions"&&u(w)}),onRunningShells:(a,u)=>Gn(a,u),...yt.calls,readShellOutput:async(a,u)=>{se(a,128);let w=u?.cursor;if(w!==void 0&&(!Number.isInteger(w)||w<0))throw new b("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=u?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>65536))throw new b("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${65536}.`);let te=await Z({...q,type:"shell-output",id:H(T),payload:{shellId:a,cursor:w,tailBytes:U}});if(!te||typeof te.output!="string"||!Number.isFinite(te.cursor))throw new b("HOST_REJECTED","Host did not return shell output.");return te},stopShell:async a=>{if(se(a,128),(await Z({...q,type:"shell-stop",id:H(T),payload:{shellId:a}}))?.stopped!==!0)throw new b("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(a,u)=>{se(a),await Q({...q,type:"open-session",id:H(T),payload:{sessionId:a,messageId:u?.messageId}})},storage:{get:async(a,u)=>{let w=gt(u),U={op:"get",key:a};w&&(U.scope=w);let ne=await Ye(U);return ne.op==="get"&&ne.found?ne.value:void 0},set:async(a,u,w)=>{let U=gt(w),ne={op:"set",key:a,value:u};U&&(ne.scope=U),await Ye(ne)},delete:async(a,u)=>{let w=gt(u),U={op:"delete",key:a};w&&(U.scope=w),await Ye(U)},keys:async a=>{let u=gt(a),w={op:"keys"};u&&(w.scope=u);let U=await Ye(w);if(U.op!=="keys")throw new b("HOST_REJECTED","Expected storage keys.");return U.keys}},...mo(s,()=>C),onDirectory:a=>(c.add(a),C&&a(C.directory),()=>{c.delete(a)}),onSession:a=>(d.add(a),C&&a(C.session),()=>{d.delete(a)}),onSessionLifecycle:a=>(i.add(a),P&&a(P),()=>{i.delete(a)}),onConnection:a=>(p.add(a),C&&a(C.connection),()=>{p.delete(a)}),onSettings:a=>(h.add(a),C&&a(C.settings),()=>{h.delete(a)}),onItem:a=>(E.add(a),C&&a(C.item),()=>{E.delete(a)}),onBlock:a=>(m.add(a),C?.block&&a(C.block),()=>{m.delete(a)}),onServiceEvent:a=>(_.add(a),()=>{_.delete(a)}),onStatusControl:a=>(v.add(a),()=>{v.delete(a)}),onPopoverClosed:a=>(X.add(a),()=>{X.delete(a)}),setStatusControls:a=>C?.features?.statusControls!==!0?Promise.reject(new b("UNSUPPORTED","This host does not support status controls.")):eo(a)?Q({...q,type:"status-controls",id:H(T),payload:{controls:a}}):Promise.reject(new b("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options.")),openPopover:a=>C?.features?.popovers!==!0?Promise.reject(new b("UNSUPPORTED","This host does not support popovers.")):$t(a)?Q({...q,type:"popover-open",id:H(T),payload:a}):Promise.reject(new b("HOST_REJECTED","Popover requests need bounded geometry and JSON data.")),closePopover:Vr,setPopoverAnchorActive:Kr,onResolve:a=>(M=a,()=>{M===a&&(M=null)}),toast:a=>{let u=a.message.trim();return!u||u.length>tt?Promise.reject(new b("HOST_REJECTED",`Toast message must contain 1 to ${tt} characters.`)):a.copy&&a.copy!==!0&&(!a.copy.text.length||a.copy.text.length>rt)?Promise.reject(new b("HOST_REJECTED",`Toast copy text must contain 1 to ${rt} characters.`)):Q({channel:L,v:1,type:"toast",id:H(T),payload:{...a,message:u}})},openUrl:a=>Q({channel:L,v:1,type:"open-url",id:H(T),payload:{url:a}}),...vo(Q,()=>H(T),a=>Promise.reject(new b("HOST_REJECTED",a))),answerBlock:a=>Q({channel:L,v:1,type:"block-answer",id:H(T),payload:{text:a.trim().slice(0,Kt)}}),writeClipboard:a=>Q({channel:L,v:1,type:"clipboard-write",id:H(T),payload:{text:a}}),compose:a=>Q({channel:L,v:1,type:"compose",id:H(T),payload:a}),attach:a=>Q({channel:L,v:1,type:"attach",id:H(T),payload:ye(a)}),startSession:async a=>{a.projectId!==void 0&&se(a.projectId);let u=a.worktree;u&&u!==!0&&(u.kind==="existing"?se(u.directory):(u.name!==void 0&&se(u.name,200),u.baseBranch!==void 0&&se(u.baseBranch,200)));let w=await Z({channel:L,v:1,type:"start-session",id:H(T),payload:Zt(a)},e.requestTimeoutMs??18e4);if(!Wt(w))throw new b("HOST_REJECTED","Host did not return a session.");return w},prompt:a=>Z({channel:L,v:1,type:"prompt",id:H(T),payload:er(a)}).then(u=>{if(!zt(u))throw new b("HOST_REJECTED","Host did not return a prompt result.");return u}),...Vo(Q,()=>H(T),(a,u)=>Promise.reject(new b(a,u)),()=>C?.features?.sessionLinks===!0),...co(Z,()=>H(T),(a,u)=>Promise.reject(new b(a,u)),()=>C?.features?.modelPicker===!0),...po(Z,()=>H(T),(a,u)=>Promise.reject(new b(a,u)),()=>C?.features?.notify===!0),...Ct.calls,close:()=>Q({channel:L,v:1,type:"close",id:H(T)}),oauthStart:()=>Q({channel:L,v:1,type:"oauth-start",id:H(T)}),oauthDisconnect:()=>Q({channel:L,v:1,type:"oauth-disconnect",id:H(T)}),request:a=>(We(a.path)?Z({channel:L,v:1,type:"request",id:H(T),payload:a}):nn()).then(u=>{if(!lt(u))throw new b("HOST_REJECTED","Host request result was empty.");return u}),serviceRequest:zo(Z,()=>H(T),(a,u)=>Promise.reject(new b(a,u)),nn,()=>C?.features?.serviceBytes===!0),serviceStatus:()=>Z({channel:L,v:1,type:"service-status",id:H(T)}).then(a=>{if(!or(a))throw new b("HOST_REJECTED","Host did not return service status.");return a}),tracker:fr({envelope:q,nextId:()=>H(T),send:a=>Z(a,n)}),readFile:a=>(Ne(a)?Z({channel:L,v:1,type:"file-read",id:H(T),payload:{path:a}}):ft()).then(u=>{if(!nr(u))throw new b("HOST_REJECTED","Host did not return file content.");return u}),writeFile:(a,u)=>Ne(a)?u.length>st?Promise.reject(new b("FILE_TOO_LARGE",`Content is over ${st} characters.`)):Z({channel:L,v:1,type:"file-write",id:H(T),payload:{path:a,content:u}}).then(w=>{if(!sr(w))throw new b("HOST_REJECTED","Host did not confirm the write.");return w}):ft(),listDir:a=>(Ne(a)?Z({channel:L,v:1,type:"file-list",id:H(T),payload:{path:a}}):ft()).then(u=>{if(!ir(u))throw new b("HOST_REJECTED","Host did not return directory entries.");return u}),stat:a=>(Ne(a)?Z({channel:L,v:1,type:"file-stat",id:H(T),payload:{path:a}}):ft()).then(u=>{if(!ar(u))throw new b("HOST_REJECTED","Host did not return file status.");return u}),generate:a=>{let u=a.prompt.trim(),w=a.system?.trim();if(u.length===0||u.length>it)return Promise.reject(new b("HOST_REJECTED",`Prompt must be 1 to ${it} characters.`));if(w!==void 0&&(w.length===0||w.length>at))return Promise.reject(new b("HOST_REJECTED",`System prompt must be 1 to ${at} characters.`));let U=a.maxOutputTokens===void 0?void 0:Math.min(qt,Math.max(1,Math.floor(a.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new b("HOST_REJECTED","maxOutputTokens must be a number."));let ne={prompt:u};return w!==void 0&&(ne.system=w),U!==void 0&&(ne.maxOutputTokens=U),Z({channel:L,v:1,type:"generate",id:H(T),payload:ne},e.requestTimeoutMs??Jt).then(te=>{if(!cr(te))throw new b("HOST_REJECTED","Host did not return generated text.");return te})},onLateGenerateResult:a=>{y.add(a);for(let u of I.splice(0))N([a],u);return W(),()=>{y.delete(a)}},openMicrophone:Ot.open,setBadge:a=>Q({channel:L,v:1,type:"badge",id:H(T),payload:{count:tr(a)}}),setHeight:a=>Q({channel:L,v:1,type:"resize",id:H(T),payload:{height:rr(a)}}),onFileOpen:a=>(z.add(a),V||(V=!0,t.addEventListener("keydown",Br,!0)),oe&&a(oe),()=>{z.delete(a)}),onFileSnapshot:a=>(re=a,()=>{re===a&&(re=null)}),onFileSaved:a=>($.add(a),()=>{$.delete(a)}),reportFileChange:a=>_e({...q,type:"file-change",payload:{dirty:a.dirty,edited:a.edited}}),requestFileSave:Gr,reportFileUnsupported:()=>_e({...q,type:"file-unsupported"}),reportPageDirty:Fe.report,dispose:()=>{Fe.dispose();for(let a of F.keys())R({...q,type:"workspace-unsubscribe",id:H(T),payload:{subscriptionId:a}});F.clear();for(let a of Y.keys())R({...q,type:"shells-unsubscribe",id:H(T),payload:{subscriptionId:a}});Y.clear(),yt.dispose(),Ct.dispose(),Ot.release(),k=!0,M=null,B=null,re=null,z.clear(),$.clear(),V&&t.removeEventListener("keydown",Br,!0),t.removeEventListener("message",Te),t.removeEventListener("keydown",Hr,!0),t.removeEventListener("pointerover",Je),t.removeEventListener("pointermove",Je),t.removeEventListener("pointerout",Xr),t.removeEventListener("focus",$r),t.removeEventListener("blur",Fr);for(let a of j.values())clearTimeout(a.timer),a.reject(new b("HOST_UNAVAILABLE","Host client was disposed."));j.clear(),s.clear(),c.clear(),d.clear(),i.clear(),p.clear(),h.clear(),E.clear(),m.clear(),_.clear(),v.clear(),X.clear(),y.clear(),I.length=0}}};var cn=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Ns=10*6e4,pc=new Set(cn);var Ls=10*6e4;var Ds=10*6e4;var Gs=10*6e4;var Bs=10*6e4;var dn=["none","agent","user"];var gc=new Set(dn);var Hs=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Xs=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],ln=(e,t)=>{t.style.colorScheme=e.mode;for(let[r,o]of Hs)t.style.setProperty(r,e.tokens[o]);for(let[r,o,n]of Xs){let s=e.tokens[n]??"";t.style.setProperty(r,s),t.style.setProperty(o,s)}t.style.setProperty("font-family",e.tokens.font),t.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),t.style.setProperty("line-height","1.45"),t.style.setProperty("color",e.tokens.foreground)},_r=(e,t)=>{ln(e.theme,t),t.dataset&&(t.dataset.ocSurface=e.surface,t.dataset.ocTheme=e.theme.mode)};var $s={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},ie=(e,t)=>`var(--${e}, var(--oc-${$s[e]}, ${t}))`,Ae=ie("surface-background","transparent"),mt=ie("surface-elevated","transparent"),Ge=ie("surface-elevated-foreground","inherit"),Ee=ie("surface-foreground","inherit"),de=ie("surface-muted-foreground","gray"),Fs=ie("surface-muted","transparent"),Ce=ie("interactive-border","currentColor"),ge=ie("interactive-hover","transparent"),ke=ie("interactive-active","transparent"),Sr=ie("interactive-selection","transparent"),Tr=ie("interactive-selection-foreground","inherit"),ve=ie("primary","currentColor"),br=ie("primary-text","inherit"),xr=ie("error-text","inherit"),Vs=ie("font-sans","inherit"),vr=ie("font-mono","monospace"),fn=ie("radius","9px"),Ar=`calc(${fn} - 2px)`,pn=`calc(${fn} - 4px)`,le=(e,t,r="transparent")=>`color-mix(in srgb, ${e} ${t}%, ${r})`,un=`background-image: linear-gradient(${ge}, ${ge});`,Or=(e,t="0.5px")=>`box-shadow: inset 0 0 0 ${t} ${e}, var(--oc-sdk-field-lift);`,Rr="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",hn="box-shadow: var(--oc-sdk-lit);",yr=`inset 0 0.5px 0 0 ${le(Ee,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,Ks=`
:root {
  --oc-sdk-edge: ${le(Ee,16)};
  --oc-sdk-field-bg: ${mt};
  --oc-sdk-raised-bg: ${Ae};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${le(Ee,14)};
  --oc-sdk-field-bg: ${le(Ae,50,mt)};
  --oc-sdk-raised-bg: ${mt};
  --oc-sdk-field-lift: ${yr};
  --oc-sdk-raised-lift: ${yr};
  --oc-sdk-lit: ${yr};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,Et=e=>{let t=ie(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${t}; --oc-sdk-tone-text: ${ie(`${e}-text`,"inherit")}; }`},S=e=>`calc(${e}rem / 14)`,Ws=`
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
`,gn=`${Ks}
.oc-sdk { color: ${Ee}; font-family: ${Vs}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${un} }
.oc-sdk-mono { font-family: ${vr}; }
.oc-sdk-muted { color: ${de}; }
${Et("success")}${Et("warning")}${Et("error")}${Et("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${ve}; --oc-sdk-tone-text: ${br}; }

.oc-sdk-btn { border-radius: ${Ar}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${pn}; }
.oc-sdk-btn[data-variant="default"] { color: ${br}; background: ${le(ve,10,Ae)}; border-color: ${le(ve,12)}; ${hn} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${le(ve,16,Ae)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${le(ve,22,Ae)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${Fs}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${ke}, ${ke}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${Ge}; ${Rr} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${ke}, ${ke}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${ge}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${ke}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${ie("status-error","red")}; color: ${xr}; background: ${le("var(--oc-sdk-tone)",7,Ae)}; border-color: ${le("var(--oc-sdk-tone)",12)}; ${hn} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${le("var(--oc-sdk-tone)",9,Ae)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${le("var(--oc-sdk-tone)",11,Ae)}; box-shadow: none; }

.oc-sdk-field-note { color: ${de}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${xr}; }
.oc-sdk-input { border-radius: ${Ar}; background: var(--oc-sdk-field-bg); color: ${Ge}; ${Or("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${de}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Or(le(Ee,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Or(ie("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${vr}; }

.oc-sdk-search-icon { color: ${de}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${ve}; }
.oc-sdk-search-clear { border-radius: ${pn}; color: ${de}; }
.oc-sdk-search-clear:hover { background: ${ge}; color: ${Ee}; }

.oc-sdk-trigger { border-radius: ${Ar}; background: var(--oc-sdk-raised-bg); color: ${Ge}; ${Rr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${ke}, ${ke}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${de}; }
.oc-sdk-trigger-chevron { color: ${de}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${Ge}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${mt}; background-clip: padding-box; color: ${Ge}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${ge}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Sr}; color: ${Tr}; }
.oc-sdk-option-check { color: ${Ee}; }
.oc-sdk-option[data-destructive="true"] { color: ${xr}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${le(ie("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${de}; }
.oc-sdk-popup-empty { color: ${de}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${Ce}; border-radius: 4px; color: ${Ee}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${le(Ee,60,Ce)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${Ce}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${Ae}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${ve}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${un} }
.oc-sdk-check-desc { color: ${de}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${le(Ee,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${de}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Ee}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Tr}; background: ${Sr}; border-color: ${Ce}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Ge}; background: var(--oc-sdk-raised-bg); ${Rr} }
.oc-sdk-tab-count { color: ${de}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${le(Ee,6)}; color: ${de}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${le("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${ge}; }
.oc-sdk-row[aria-selected="true"] { background: ${Sr}; color: ${Tr}; }
.oc-sdk-row-lead { font-family: ${vr}; color: ${de}; }
.oc-sdk-row-sub { color: ${de}; }
.oc-sdk-row-meta { color: ${de}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${de}; }

.oc-sdk-empty-body { color: ${de}; }

.oc-sdk-spinner { color: ${de}; }
.oc-sdk-spinner-ring { border-color: ${Ce}; border-top-color: ${ve}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${le("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${de}; }

.oc-sdk-separator { color: ${de}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${le(Ce,40)}; }

.oc-sdk-progress-label { color: ${de}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${le(Ee,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${ve}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${ie("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${ie("success-text","inherit")}; }

.oc-sdk-text a { color: ${br}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${le(Ce,60)}; }
`,ae=`
${kt}
${Ws}
${gn}`;var En="oc-sdk-ui-style",Be=e=>{for(;e.firstChild;)e.removeChild(e.firstChild)},ce=e=>{let t=document.getElementById(En);if(t instanceof HTMLStyleElement){t.textContent!==e&&(t.textContent=e);return}Pt(document);let r=document.createElement("style");r.id=En,r.textContent=e,document.head.appendChild(r)},G=(e,t)=>{let r=document.createElement(e);return t&&(r.className=t),r},me=e=>{let t=G("button",e);return t.type="button",t},pe=(e,t)=>{let r=t??"";e.textContent!==r&&(e.textContent=r)},Oe=(e,t,r)=>{r==null||r===""?e.removeAttribute(t):e.getAttribute(t)!==r&&e.setAttribute(t,r)},mn=(e,t)=>{let r=o=>{o.target instanceof Node&&e.contains(o.target)||t()};return document.addEventListener("pointerdown",r,!0),()=>{document.removeEventListener("pointerdown",r,!0)}};var zs=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},K=(e,t)=>{ce(ae);let r=t,o=me("oc-sdk oc-sdk-btn"),n=zs(),s=document.createElement("span");o.append(s),e.append(o);let c=()=>{o.dataset.variant=r.variant??"default",o.dataset.size=r.size??"default",o.disabled=!!r.disabled||!!r.loading,o.dataset.loading=r.loading?"true":"false",o.setAttribute("aria-busy",r.loading?"true":"false"),r.loading&&n.parentNode!==o?o.prepend(n):!r.loading&&n.parentNode===o&&n.remove(),pe(s,r.label)},d=()=>{r.disabled||r.loading||r.onClick()};return o.addEventListener("click",d),c(),{update:i=>{r={...r,...i},c()},dispose:()=>{o.removeEventListener("click",d),o.remove()}}};var _t=(e,t)=>{ce(ae);let r=t,o=G("label","oc-sdk oc-sdk-field"),n=G("span","oc-sdk-field-label"),s=r.multiline?G("textarea","oc-sdk-input"):G("input","oc-sdk-input"),c=G("span","oc-sdk-field-note");o.append(n,s,c),e.append(o);let d=()=>{pe(n,r.label),n.hidden=!r.label,s instanceof HTMLInputElement?s.type=r.password?"password":"text":s.rows=r.rows??3,s.value!==r.value&&(s.value=r.value),s.disabled=!!r.disabled,Oe(s,"placeholder",r.placeholder),s.dataset.mono=r.mono?"true":"false";let p=!!r.error;o.dataset.invalid=p?"true":"false",s.setAttribute("aria-invalid",p?"true":"false");let h=r.error??r.helper??"";pe(c,h),c.hidden=h===""},i=()=>{r.onChange(s.value)};return s.addEventListener("input",i),d(),{update:p=>{r={...r,...p},d()},dispose:()=>{s.removeEventListener("input",i),o.remove()}}};var _n="http://www.w3.org/2000/svg",js={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},be=(e,t,r)=>{let o=document.createElementNS(_n,"svg");o.setAttribute("viewBox","0 0 24 24"),o.setAttribute("width",String(t)),o.setAttribute("height",String(t)),o.style.width=S(t),o.style.height=S(t),o.setAttribute("aria-hidden","true"),o.setAttribute("fill","currentColor"),r&&o.setAttribute("class",r);let n=document.createElementNS(_n,"path");return n.setAttribute("d",js[e]),o.append(n),o};var Cr=(e,t)=>{ce(ae);let r=t,o=G("div","oc-sdk oc-sdk-search"),n=G("input","oc-sdk-input");n.type="text",n.spellcheck=!1,n.autocomplete="off",n.setAttribute("role","searchbox");let s=me("oc-sdk-search-clear");s.append(be("close",14)),s.tabIndex=-1,o.append(be("search",16,"oc-sdk-search-icon"),n,s),e.append(o);let c=()=>{let h=r.placeholder??"Search";Oe(n,"placeholder",h),n.setAttribute("aria-label",r.label??h),s.setAttribute("aria-label","Clear search"),n.value!==r.value&&(n.value=r.value),o.dataset.active=r.value.trim()===""?"false":"true"},d=()=>{r.value!==""&&r.onChange(""),n.focus()},i=()=>{r.onChange(n.value)},p=h=>{h.key==="Escape"&&n.value!==""&&(h.preventDefault(),d())};return n.addEventListener("input",i),n.addEventListener("keydown",p),s.addEventListener("click",d),c(),r.autofocus&&n.focus(),{update:h=>{r={...r,...h},c()},dispose:()=>{n.removeEventListener("input",i),n.removeEventListener("keydown",p),s.removeEventListener("click",d),o.remove()}}};var Pe=(e,t="vertical")=>{let[r,o]=t==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];return e.key===r||e.ctrlKey&&e.key.toLowerCase()==="n"?"next":e.key===o||e.ctrlKey&&e.key.toLowerCase()==="p"?"previous":e.key==="Home"?"first":e.key==="End"?"last":null},He=(e,t,r)=>{let o=e.filter(i=>!i.disabled);if(o.length===0)return null;let n=o[0],s=o[o.length-1];if(r==="first"||!n||!s)return n?.id??null;if(r==="last")return s.id;let c=o.findIndex(i=>i.id===t);return c===-1?r==="next"?n.id:s.id:o[Math.min(o.length-1,Math.max(0,c+(r==="next"?1:-1)))]?.id??null};var Sn=(e,t)=>`${e}-${t??""}`,kr=(e,t,r,o)=>{let n=me("oc-sdk-option");n.id=Sn(e,r.id),n.setAttribute("role",t),n.tabIndex=-1,n.disabled=!!r.disabled,t==="option"&&n.setAttribute("aria-selected",r.selected?"true":"false"),n.dataset.destructive=r.destructive?"true":"false";let s=G("span","oc-sdk-option-label");if(s.textContent=r.label,n.append(s),r.hint){let c=G("span","oc-sdk-option-hint");c.textContent=r.hint,n.append(c)}if(t==="option"){n.dataset.mark="check";let c=G("span","oc-sdk-option-check");c.append(be("check",14)),n.append(c)}return n.addEventListener("pointerenter",o.hover),n.addEventListener("click",o.pick),n},Pr=(e,t,r,o)=>{let n=Sn(r,o);for(let s of Array.from(e.children))s instanceof HTMLElement&&s.classList.contains("oc-sdk-option")&&(s.dataset.active=s.id===n?"true":"false");Oe(t,"aria-activedescendant",o?n:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var qs=(e,t)=>{let r=t.getBoundingClientRect();e.style.minWidth=`${Math.round(r.width)}px`,e.style.left=`${Math.round(r.left)}px`,e.style.top=`${Math.round(r.bottom+4)}px`;let o=e.offsetHeight,n=window.innerHeight-r.bottom-8;o>n&&r.top-8>n&&(e.style.top=`${Math.max(8,Math.round(r.top-4-o))}px`);let s=r.left+e.offsetWidth-window.innerWidth+8;s>0&&(e.style.left=`${Math.max(8,Math.round(r.left-s))}px`)},Ir=(e,t,r,o)=>{e.append(r),qs(r,t);let n=mn(e,o),s=()=>{o()},c=d=>{d.target instanceof Node&&r.contains(d.target)||o()};return window.addEventListener("resize",s),window.addEventListener("scroll",c,!0),()=>{n(),window.removeEventListener("resize",s),window.removeEventListener("scroll",c,!0),r.remove()}};var Tn=(e,t)=>{let r=t.trim().toLowerCase();return r?e.filter(o=>o.label.toLowerCase().includes(r)||o.id.toLowerCase().includes(r)):[...e]},Js=0,Se=(e,t)=>{ce(ae);let r=t,o=`oc-sdk-select-${Js+=1}`,n=G("div","oc-sdk oc-sdk-select"),s=G("span","oc-sdk-field-label");s.id=`${o}-label`;let c=me("oc-sdk-trigger");c.setAttribute("aria-haspopup","listbox"),c.setAttribute("aria-labelledby",s.id);let d=G("span","oc-sdk-trigger-value");c.append(d,be("chevron",14,"oc-sdk-trigger-chevron")),n.append(s,c),e.append(n);let i="",p=null,h=null,E=G("div","oc-sdk oc-sdk-popup"),m=G("div","oc-sdk-popup-search"),_=G("input","oc-sdk-input");_.type="text",_.autocomplete="off",m.append(_);let v=G("div");v.setAttribute("role","listbox"),v.tabIndex=-1,E.append(v);let X=()=>Tn(r.options,r.searchable?i:""),y=()=>r.searchable?_:v,I=k=>{p=k,Pr(v,y(),o,k)},M=()=>{Be(v);let k=X();if(k.length===0){let T=G("div","oc-sdk-popup-empty");T.textContent="No matches",v.append(T)}for(let T of k)v.append(kr(o,"option",{...T,selected:T.id===r.value},{hover:()=>I(T.id),pick:()=>$(T.id)}));I(k.some(T=>T.id===p)?p:k[0]?.id??null)},B=()=>{let k=h;h=null,k?.(),i="",_.value="",c.setAttribute("aria-expanded","false")},z=()=>{h||r.disabled||(p=r.value,_.placeholder=r.searchPlaceholder??"Search",r.searchable?E.prepend(m):m.remove(),M(),h=Ir(n,c,E,B),c.setAttribute("aria-expanded","true"),y().focus())},$=k=>{B(),c.focus(),k!==r.value&&r.onChange(k)},re=()=>{h?B():z()},oe=k=>{!h&&Pe(k)&&(k.preventDefault(),z())},V=k=>{let T=Pe(k);T?(k.preventDefault(),I(He(X(),p,T))):k.key==="Enter"?(k.preventDefault(),p&&$(p)):k.key==="Escape"?(k.preventDefault(),B(),c.focus()):r.searchable&&k.target!==_&&k.key.length===1&&!k.ctrlKey&&!k.metaKey&&_.focus()},j=()=>{i=_.value,M()},F=k=>{h&&!(k.relatedTarget instanceof Node&&n.contains(k.relatedTarget))&&B()},Y=()=>{pe(s,r.label),s.hidden=!r.label;let k=r.options.find(T=>T.id===r.value);pe(d,k?.label??r.placeholder??"Select"),d.dataset.empty=k?"false":"true",c.disabled=!!r.disabled,h&&M()};return c.addEventListener("click",re),c.addEventListener("keydown",oe),E.addEventListener("keydown",V),_.addEventListener("input",j),n.addEventListener("focusout",F),Y(),{update:k=>{r={...r,...k},Y()},dispose:()=>{B(),c.removeEventListener("click",re),c.removeEventListener("keydown",oe),E.removeEventListener("keydown",V),_.removeEventListener("input",j),n.removeEventListener("focusout",F),n.remove()}}};var Ys=(e,t,r)=>{ce(ae);let o=t,n=me("oc-sdk oc-sdk-check");n.setAttribute("role",r);let s=G("span",r==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");r==="checkbox"&&s.append(be("check",12));let c=G("span","oc-sdk-check-text"),d=G("span","oc-sdk-check-label"),i=G("span","oc-sdk-check-desc");c.append(d,i),n.append(s,c),e.append(n);let p=()=>{n.setAttribute("aria-checked",o.checked?"true":"false"),n.disabled=!!o.disabled,pe(d,o.label),pe(i,o.description),i.hidden=!o.description},h=()=>{o.disabled||o.onChange(!o.checked)};return n.addEventListener("click",h),p(),{update:E=>{o={...o,...E},p()},dispose:()=>{n.removeEventListener("click",h),n.remove()}}};var St=(e,t)=>Ys(e,t,"switch");var Xe=(e,t)=>{ce(ae);let r=t,o=G("div","oc-sdk oc-sdk-empty"),n=G("h2","oc-sdk-empty-title"),s=G("p","oc-sdk-empty-body"),c=G("div","oc-sdk-empty-action");o.append(n,s,c),e.append(o);let d=null,i=()=>{if(pe(n,r.title),pe(s,r.body),s.hidden=!r.body,c.hidden=!r.action,!r.action){d?.dispose(),d=null;return}let p={label:r.action.label,onClick:r.action.onClick};d?d.update(p):d=K(c,{...p,variant:"outline",size:"sm"})};return i(),{update:p=>{r={...r,...p},i()},dispose:()=>{d?.dispose(),d=null,o.remove()}}};var wr=(e,t={})=>{ce(ae);let r=t,o=G("span","oc-sdk oc-sdk-spinner");o.setAttribute("role","status");let n=G("span","oc-sdk-spinner-ring");n.setAttribute("aria-hidden","true");let s=G("span");o.append(n,s),e.append(o);let c=()=>{o.dataset.size=r.size??"default",pe(s,r.label),s.hidden=!r.label,o.setAttribute("aria-label",r.label??"Loading")};return c(),{update:d=>{r={...r,...d},c()},dispose:()=>{o.remove()}}};var $e=(e,t)=>{ce(ae);let r=t,o=G("div","oc-sdk oc-sdk-banner"),n=G("div","oc-sdk-banner-text"),s=G("div","oc-sdk-banner-title"),c=G("div","oc-sdk-banner-body"),d=G("div","oc-sdk-banner-action");n.append(s,c),o.append(n,d),e.append(o);let i=null,p=()=>{if(o.dataset.tone=r.tone,o.setAttribute("role",r.tone==="error"||r.tone==="warning"?"alert":"status"),pe(s,r.title),pe(c,r.body),c.hidden=!r.body,d.hidden=!r.action,!r.action){i?.dispose(),i=null;return}let h={label:r.action.label,onClick:r.action.onClick};i?i.update(h):i=K(d,{...h,variant:"outline",size:"xs"})};return p(),{update:h=>{r={...r,...h},p()},dispose:()=>{i?.dispose(),i=null,o.remove()}}};var bn=`/* Shared foundation for OpenChamber extensions. Colors and fonts belong to the host. */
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
`;function xn(e=document){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var je={defaultMode:"strip",defaultDirection:"rtl",defaultFit:"width",stripMaxWidthPct:86,darkCanvas:!0,preloadCount:2};var Rm=new Intl.Collator(void 0,{numeric:!0,sensitivity:"base"});function Mr(e){if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return"image/jpeg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return"image/png";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return"image/webp";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return"image/gif";if(e.length>=2&&e[0]===66&&e[1]===77)return"image/bmp";if(e.length>=12&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112){let t=String.fromCharCode(e[8],e[9],e[10],e[11]);if(t==="avif"||t==="avis"||t==="mif1")return"image/avif"}return null}function Ie(e){return!Number.isFinite(e)||e<0?"0 B":e<1024?`${Math.round(e)} B`:e<1024*1024?`${(e/1024).toFixed(e<10*1024?1:0)} KB`:e<1024*1024*1024?`${(e/(1024*1024)).toFixed(1)} MB`:`${(e/(1024*1024*1024)).toFixed(2)} GB`}var fe=class extends Error{code;status;constructor(t,r,o){super(o),this.name="ClientApiError",this.code=t,this.status=r}};function ei(e){let t=atob(e),r=new ArrayBuffer(t.length),o=new Uint8Array(r);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o}function vn(e,t){try{let r=JSON.parse(e);return new fe(r.code||`HTTP_${t}`,t,r.error||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}catch{return new fe(`HTTP_${t}`,t,e.slice(0,200)||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}}function Ur(e){return e instanceof fe?e:e instanceof b?new fe(e.code,503,e.message):e instanceof Error?new fe("CLIENT_ERROR",500,e.message):new fe("CLIENT_ERROR",500,"\u672A\u77E5\u9519\u8BEF")}var Tt=class{host;supportsBytes=!0;maxConcurrent=3;pageCacheCap=24;coverCacheCap=64;activeCount=0;pageGeneration=1;queue=[];queuedByKey=new Map;inFlightByKey=new Map;pageBytesCache=new Map;coverBytesCache=new Map;livePageUrls=new Map;liveCoverUrls=new Map;constructor(t){this.host=t}configure(t){this.supportsBytes=t.supportsBytes,this.maxConcurrent=t.isPhone?2:3,this.pageCacheCap=t.isPhone?12:24,this.trimLru(this.pageBytesCache,this.pageCacheCap)}async requestJson(t,r,o={}){try{let n=await this.host.serviceRequest({method:t,path:r,...o.query?{query:o.query}:{},...o.body!==void 0?{body:JSON.stringify(o.body)}:{}});if(n.status<200||n.status>=300)throw vn(n.body,n.status);return JSON.parse(n.body)}catch(n){throw Ur(n)}}bootstrap(){return this.requestJson("GET","/api/bootstrap")}browse(t){return this.requestJson("GET","/api/fs/browse",{query:t?{path:t}:void 0})}previewRoot(t,r){return this.requestJson("POST","/api/roots/preview",{body:{path:t,...r?{label:r}:{}}})}getRootBooks(t){return this.requestJson("GET","/api/roots/books",{query:{rootId:t}})}updateRootSelection(t,r){return this.requestJson("PUT","/api/roots/selection",{body:{rootId:t,excludedRelativePaths:r}})}excludeBook(t){return this.requestJson("POST","/api/books/exclude",{body:{bookId:t}})}addRoot(t,r,o){return this.requestJson("POST","/api/roots",{body:{path:t,...r?{label:r}:{},...o&&o.length>0?{excludedRelativePaths:o}:{}}})}removeRoot(t){return this.requestJson("DELETE","/api/roots",{query:{id:t}})}rescan(){return this.requestJson("POST","/api/library/rescan",{body:{}})}getBookDetail(t){return this.requestJson("GET","/api/books/detail",{query:{bookId:t}})}getChapterPages(t){return this.requestJson("GET","/api/chapters/pages",{query:{chapterId:t}})}saveProgress(t){return this.requestJson("PUT","/api/progress",{body:t})}updateBookMeta(t,r){return this.requestJson("PATCH","/api/books/meta",{body:{bookId:t,...r}})}updatePreferences(t){return this.requestJson("PATCH","/api/preferences",{body:t})}clearCache(t="all"){return this.clearMemoryCaches(),this.requestJson("POST","/api/cache/clear",{body:{scope:t}})}cancelPendingPages(){this.pageGeneration+=1;for(let t=this.queue.length-1;t>=0;t-=1){let r=this.queue[t];if(!r.isCover){this.queue.splice(t,1),this.queuedByKey.delete(r.key);let o=new fe("CANCELLED",0,"Cancelled");for(let n of r.waiters)n.reject(o)}}}async fetchBinaryEndpoint(t,r,o){try{if(this.supportsBytes){let d=await this.host.serviceRequest({method:"GET",path:t,query:r,responseType:"bytes"});if(d.status<200||d.status>=300){let p=new TextDecoder().decode(d.bytes);throw vn(p,d.status)}let i=Mr(d.bytes)??o;return{bytes:d.bytes,mime:i,byteLength:d.bytes.byteLength}}let n=await this.requestJson("GET",t,{query:{...r,encoding:"base64"}}),s=ei(n.base64),c=Mr(s)??n.mime??o;return{bytes:s,mime:c,byteLength:s.byteLength}}catch(n){throw Ur(n)}}trimLru(t,r){for(;t.size>r;){let o=t.keys().next().value;if(o===void 0)break;t.delete(o)}}putCache(t,r,o){let n=t?this.coverBytesCache:this.pageBytesCache,s=t?this.coverCacheCap:this.pageCacheCap;n.has(r)&&n.delete(r),n.set(r,o),this.trimLru(n,s)}enqueue(t,r,o,n){let s=o?this.coverBytesCache:this.pageBytesCache,c=s.get(t);if(c)return s.delete(t),s.set(t,c),Promise.resolve(c);let d=this.inFlightByKey.get(t);if(d)return d;let i=this.queuedByKey.get(t);if(i)return r<i.priority&&(i.priority=r,this.sortQueue()),new Promise((h,E)=>{i.waiters.push({resolve:h,reject:E})});let p=this.pageGeneration;return new Promise((h,E)=>{let m={key:t,priority:r,generation:p,isCover:o,run:n,waiters:[{resolve:h,reject:E}]};this.queue.push(m),this.queuedByKey.set(t,m),this.sortQueue(),this.pump()})}sortQueue(){this.queue.sort((t,r)=>t.priority-r.priority)}pump(){for(;this.activeCount<this.maxConcurrent&&this.queue.length>0;){let t=this.queue.shift();if(this.queuedByKey.delete(t.key),!t.isCover&&t.generation!==this.pageGeneration){let o=new fe("CANCELLED",0,"Cancelled");for(let n of t.waiters)n.reject(o);continue}this.activeCount+=1;let r=t.run().then(o=>(this.putCache(t.isCover,t.key,o),o)).finally(()=>{this.activeCount-=1,this.inFlightByKey.delete(t.key),this.pump()});this.inFlightByKey.set(t.key,r),r.then(o=>{for(let n of t.waiters)n.resolve(o)},o=>{let n=Ur(o);for(let s of t.waiters)s.reject(n)})}}async loadPage(t,r,o,n,s=0){let c=`page:${t}:${r}:${o}`,d=await this.enqueue(c,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)),i=this.livePageUrls.get(c);return i||(i=URL.createObjectURL(new Blob([d.bytes],{type:d.mime})),this.livePageUrls.set(c,i)),{url:i,mime:d.mime,byteLength:d.byteLength,cacheKey:c}}preloadPage(t,r,o,n,s=1){let c=`page:${t}:${r}:${o}`;this.pageBytesCache.has(c)||this.enqueue(c,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)).catch(()=>{})}releasePageUrl(t){let r=this.livePageUrls.get(t);r&&(URL.revokeObjectURL(r),this.livePageUrls.delete(t))}revokeAllPageUrls(){for(let t of this.livePageUrls.values())URL.revokeObjectURL(t);this.livePageUrls.clear()}async loadCover(t,r,o=360){let n=`cover:${t}:${r}:${o}`,s=await this.enqueue(n,2,!0,()=>this.fetchBinaryEndpoint("/api/cover",{bookId:t,w:String(o)},"image/webp")),c=this.liveCoverUrls.get(n);return c||(c=URL.createObjectURL(new Blob([s.bytes],{type:s.mime})),this.liveCoverUrls.set(n,c)),{url:c,mime:s.mime,byteLength:s.byteLength,cacheKey:n}}clearMemoryCaches(){this.cancelPendingPages(),this.revokeAllPageUrls();for(let t of this.liveCoverUrls.values())URL.revokeObjectURL(t);this.liveCoverUrls.clear(),this.pageBytesCache.clear(),this.coverBytesCache.clear()}dispose(){this.clearMemoryCaches()}};function ti(e){return typeof e=="string"&&e.trim().toLowerCase().startsWith("zh")?"zh-CN":"en"}function ri(e,t){return t?e.replace(/\{([a-zA-Z0-9_]+)\}/g,(r,o)=>{let n=t[o];return n===void 0?r:String(n)}):e}function An(e){let t="zh-CN";return{setLocale:s=>{let c=ti(s);return c===t?!1:(t=c,!0)},getLocale:()=>t,t:(s,c)=>{let d=t==="en"?e[s]??s:s;return ri(d,c)}}}var oi={"\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026":"Connecting to OpenChamber\u2026","\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026":"Loading manga library\u2026",\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743:"Local service is not running or not approved","\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002":"Please enable and approve the local service in OpenChamber Settings \u2192 Extensions \u2192 Manga, then retry.",\u91CD\u8BD5\u8FDE\u63A5:"Retry",\u6F2B\u753B\u4E66\u67B6:"Manga Library","\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026":"Search title, chapter, PDF or subfolder\u2026",\u5168\u90E8:"All",\u5168\u90E8\u683C\u5F0F:"All Formats","\u4EC5\u770B PDF":"PDF",\u56FE\u7247\u76EE\u5F55:"Folder",\u5168\u90E8\u76EE\u5F55:"All Folders","\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026":"Filter subfolder\u2026",\u6839\u76EE\u5F55:"Root","\u5339\u914D\uFF1A{name}":"Matched: {name}","{count} \u4E2A PDF":"{count} PDF","{count} \u538B\u7F29\u5305":"{count} zip/rar","{count} \u5B50\u76EE\u5F55":"{count} dirs",\u6536\u85CF:"Favorites",\u6700\u8FD1\u9605\u8BFB:"Recent",\u540D\u79F0:"Title",\u6700\u8FD1\u66F4\u65B0:"Updated",\u5237\u65B0:"Refresh","\u5237\u65B0\u4E2D\u2026":"Refreshing\u2026",\u4E66\u5E93\u8BBE\u7F6E:"Library",\u7EE7\u7EED\u9605\u8BFB:"Continue Reading",\u5168\u90E8\u6F2B\u753B:"All Comics",\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"No manga folders added yet","\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002":"Add local folders on your OpenChamber host (image folders, CBZ, CBR, PDF). Both desktop and phone can stream and read.",\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"Add Folder",\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B:"No matching comics",\u6E05\u9664\u7B5B\u9009:"Clear filters","{count} \u8BDD":"{count} ch","{count} \u9875":"{count}p","\u7B2C {page}/{total} \u9875":"P{page}/{total}",\u5DF2\u8BFB\u5B8C:"Finished",\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406:"Library & Cache",\u8FD4\u56DE:"Back",\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55:"Configured Library Roots","\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09":"Folder path (supports ~/)","\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga":"e.g. ~/Comics or /Volumes/Manga","\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09":"Display name (optional)",\u6D4F\u89C8\u76EE\u5F55:"Browse",\u6DFB\u52A0:"Add","\u6DFB\u52A0\u4E2D\u2026":"Adding\u2026",\u626B\u63CF\u5E76\u9009\u4E66:"Scan & Pick","\u626B\u63CF\u4E2D\u2026":"Scanning\u2026",\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0:"Add All Directly",\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66:"Scan & Pick Here",\u52FE\u9009\u4E66\u76EE:"Manage Books","\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})":"Save Selection ({selected}/{total})","\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})":"Add Selected ({selected}/{total})","\u4FDD\u5B58\u4E2D\u2026":"Saving\u2026","\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D":"Scan Result: Check Books to Include","\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D":"Manage Books: Check Books to Keep on Shelf",\u5168\u9009:"Select All","\u4EC5\u9009 PDF":"PDF Only","\u4EC5\u9009 PDF/\u538B\u7F29\u5305":"PDF & Archives",\u5168\u4E0D\u9009:"Clear All",\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6:"No readable comics found in this folder","\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09":"Updated selection: {books} books visible ({pdfs} PDF)","\u5DF2\u9690\u85CF {count} \u672C":"{count} hidden",\u79FB\u51FA\u4E66\u67B6:"Remove from Shelf","\u79FB\u51FA\u4E66\u67B6\uFF1F":"Remove from shelf?",\u786E\u8BA4\u79FB\u51FA:"Remove","\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D":'Removed "{title}" from shelf (files untouched; restore in Library Settings)',\u79FB\u9664:"Remove",\u786E\u8BA4\u79FB\u9664:"Confirm Remove",\u53D6\u6D88:"Cancel","\u4EC5\u4ECE\u4E66\u5E93\u5217\u8868\u79FB\u9664\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u4EFB\u4F55\u6F2B\u753B\u6587\u4EF6\u3002":"Only removes the folder from the library list. No files on disk are ever deleted.","\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002":"Saved in ~/.config/openchamber/manga/ so updates or reinstalls keep your folders and progress. Removing never deletes files on disk.",\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55:"Choose Library Folder",\u4E0A\u7EA7\u76EE\u5F55:"Parent",\u9009\u62E9\u5F53\u524D\u76EE\u5F55:"Select This Folder",\u9009\u5B9A\u5E76\u6DFB\u52A0:"Add This Folder",\u4EC5\u586B\u5165\u8DEF\u5F84:"Fill Path Only",\u524D\u5F80\u4E66\u67B6:"Open Shelf","\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09":'Added "{name}": found {books} comics ({pdfs} PDF)',"{books} \u672C \xB7 {pdfs} PDF":"{books} books \xB7 {pdfs} PDF","{books} \u672C":"{books} books",\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939:"No subfolders here",\u65E0\u8BFB\u53D6\u6743\u9650:"No read permission","\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B":"Format & Tailscale Capabilities",\u5C01\u9762\u7F13\u5B58:"Covers",\u9875\u9762\u7F13\u5B58:"Pages","CBR \u7F13\u5B58":"CBR Unpack",\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58:"Clear All Cache","\u6E05\u7406\u4E2D\u2026":"Clearing\u2026",\u7F13\u5B58\u5DF2\u6E05\u7406:"Cache cleared","\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09":"Detected {count} unsupported files (e.g. .cb7 / .epub)","\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB":"Poppler (pdfinfo/pdftoppm) not found on host; install poppler to read PDF comics","\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)":"Optimizer: cwebp (WebP)","\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)":"Optimizer: sips (JPEG)","\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09":"Optimizer: none (original passthrough)",\u5F00\u59CB\u9605\u8BFB:"Start Reading",\u5DF2\u6536\u85CF:"Favorited",\u7AE0\u8282\u76EE\u5F55:"Chapters",\u6B63\u5E8F:"Asc",\u5012\u5E8F:"Desc",\u4EC5\u770B\u672A\u8BFB:"Unread Only",\u6807\u4E3A\u5DF2\u8BFB:"Mark Read",\u6807\u4E3A\u672A\u8BFB:"Mark Unread",\u5DF2\u8BFB:"Read",\u5728\u8BFB:"Reading",\u672A\u8BFB:"Unread",\u76EE\u5F55:"Chapters",\u8BBE\u7F6E:"Settings",\u4E0A\u4E00\u8BDD:"Prev Ch",\u4E0B\u4E00\u8BDD:"Next Ch",\u4E0A\u4E00\u9875:"Prev",\u4E0B\u4E00\u9875:"Next","\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09":"Quality (This Device)","\u7701\u6D41 1080w":"Saver 1080w","\u5747\u8861 1600w":"Balanced 1600w",\u539F\u56FE:"Original","Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002":"Saver 1080w is recommended over Tailscale on phone. Stored per device.","\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09":"Reading Mode (Book)",\u6761\u6F2B\u7AD6\u6ED1:"Vertical Strip",\u9875\u6F2B\u7FFB\u9875:"Paged","\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09":"Page Direction","\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)":"Right to Left (Manga)",\u4ECE\u5DE6\u5230\u53F3:"Left to Right",\u753B\u9762\u9002\u5E94:"Fit Mode",\u9002\u5E94\u5BBD\u5EA6:"Fit Width",\u9002\u5E94\u9AD8\u5EA6:"Fit Height",\u5B8C\u6574\u663E\u793A:"Contain","\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09":"Double-Page Spread (Wide)",\u6761\u6F2B\u5BBD\u5EA6:"Strip Width",\u6697\u8272\u9605\u8BFB\u80CC\u666F:"Dark Reader Canvas",\u5C40\u90E8\u653E\u5927:"Zoom","\u8FD8\u539F 1\xD7":"Reset 1\xD7",\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E:"End of Chapter","\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}":"Next: {title}",\u5DF2\u662F\u6700\u540E\u4E00\u8BDD:"Last Chapter",\u8FD4\u56DE\u76EE\u5F55:"Back to Chapters",\u52A0\u8F7D\u5931\u8D25:"Failed to load",\u91CD\u8BD5:"Retry","\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875":"Synced from another device: {chapter} P{page}",\u8DF3\u8F6C:"Jump",\u5FFD\u7565:"Dismiss",\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247:"No readable images found in this chapter","\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875":"Tap left: Next \xB7 Center: HUD \xB7 Right: Prev","\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875":"Tap left: Prev \xB7 Center: HUD \xB7 Right: Next",\u5173\u95ED:"Close",\u672A\u77E5\u9519\u8BEF:"Unknown error"},bt=An(oi),l=bt.t;var On=`/* openchamber-manga business layout and multi-device reader styles */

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
`;function J(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var xt=class{root;client;callbacks;detail;globalPrefs;descending=!1;unreadOnly=!1;confirmingExclude=!1;disposables=[];disposed=!1;constructor(t,r,o,n,s){this.root=t,this.client=r,this.detail=o,this.globalPrefs=n,this.callbacks=s,this.render()}update(t,r){this.detail=t,this.globalPrefs=r,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}resolveResumeTarget(){let t=this.detail.chapters;if(t.length===0)return null;let r=this.detail.progress;if(r){let o=t.find(n=>n.id===r.chapterId);if(o){let n=r.position.kind==="pages"?r.position.pageIndex:0;return{chapter:o,pageIndex:n}}}return{chapter:t[0],pageIndex:0}}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let{book:t,chapters:r,progress:o,bookPrefs:n}=this.detail,s=J("div","manga-view manga-detail");this.root.appendChild(s);let c=J("header","manga-topbar"),d=J("div"),i=K(d,{label:`\u2190 ${l("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>this.callbacks.onBack()});this.disposables.push(i),c.appendChild(d),c.appendChild(J("h1","manga-h1 manga-ellipsis",t.title)),s.appendChild(c);let p=J("div","manga-scroll-body");s.appendChild(p);let h=J("section","manga-detail-hero"),E=J("div","manga-detail-cover");if(E.appendChild(J("span","manga-cover-fallback",t.title.slice(0,2))),t.hasCover){let P=J("img","manga-cover-img");P.alt=t.title,E.appendChild(P),this.client.loadCover(t.id,t.coverSignature,360).then(ee=>{this.disposed||!P.isConnected||(P.src=ee.url,P.classList.add("is-loaded"))}).catch(()=>{})}h.appendChild(E);let m=J("div","manga-detail-info");m.appendChild(J("h2","manga-detail-title",t.title)),m.appendChild(J("div","ext-muted",`${l("{count} \u8BDD",{count:r.length})} \xB7 ${t.formats.map(P=>P.toUpperCase()).join(" / ")}`));let _=J("div","ext-actions manga-hero-actions"),v=this.resolveResumeTarget();if(v){let P=J("div"),ee=K(P,{label:o?l("\u7EE7\u7EED\u9605\u8BFB"):l("\u5F00\u59CB\u9605\u8BFB"),size:"sm",onClick:()=>this.callbacks.onOpenChapter(v.chapter,v.pageIndex)});this.disposables.push(ee),_.appendChild(P)}let X=J("div"),y=K(X,{label:t.favorite?`\u2605 ${l("\u5DF2\u6536\u85CF")}`:`\u2606 ${l("\u6536\u85CF")}`,size:"sm",variant:t.favorite?"secondary":"outline",onClick:()=>{this.callbacks.onUpdateBookPrefs({favorite:!t.favorite})}});if(this.disposables.push(y),_.appendChild(X),this.confirmingExclude){let P=J("div"),ee=K(P,{label:l("\u786E\u8BA4\u79FB\u51FA"),size:"sm",variant:"destructive",onClick:()=>{this.confirmingExclude=!1,this.callbacks.onExcludeBook()}});this.disposables.push(ee),_.appendChild(P);let g=J("div"),x=K(g,{label:l("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!1,this.render()}});this.disposables.push(x),_.appendChild(g)}else{let P=J("div"),ee=K(P,{label:l("\u79FB\u51FA\u4E66\u67B6"),size:"sm",variant:"ghost",onClick:()=>{this.confirmingExclude=!0,this.render()}});this.disposables.push(ee),_.appendChild(P)}m.appendChild(_);let I=J("div","manga-detail-mode"),M=n.readingMode??this.globalPrefs.defaultMode,B=n.readingDirection??this.globalPrefs.defaultDirection,z=M==="strip"?"strip":B==="rtl"?"paged-rtl":"paged-ltr",$=Se(I,{label:l("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:z,options:[{id:"strip",label:l("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged-rtl",label:`${l("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${l("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")}`},{id:"paged-ltr",label:`${l("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${l("\u4ECE\u5DE6\u5230\u53F3")}`}],onChange:P=>{$.update({value:P}),P==="strip"?this.callbacks.onUpdateBookPrefs({readingMode:"strip"}):P==="paged-rtl"?this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"rtl"}):this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"ltr"})}});this.disposables.push($),m.appendChild(I),h.appendChild(m),p.appendChild(h);let re=J("div","manga-chapter-head");re.appendChild(J("h2","manga-section-title",`${l("\u7AE0\u8282\u76EE\u5F55")} (${r.length})`));let oe=J("div","ext-actions"),V=J("div"),j=K(V,{label:this.descending?l("\u5012\u5E8F"):l("\u6B63\u5E8F"),size:"xs",variant:"outline",onClick:()=>{this.descending=!this.descending,this.render()}});this.disposables.push(j),oe.appendChild(V);let F=J("div"),Y=K(F,{label:l("\u4EC5\u770B\u672A\u8BFB"),size:"xs",variant:this.unreadOnly?"default":"outline",onClick:()=>{this.unreadOnly=!this.unreadOnly,this.render()}});this.disposables.push(Y),oe.appendChild(F),re.appendChild(oe),p.appendChild(re);let k=r.filter(P=>!this.unreadOnly||!P.completed),T=this.descending?[...k].reverse():k,C=J("div","manga-chapter-list");for(let P of T){let ee=o?.chapterId===P.id,g=J("div",`manga-chapter-row${ee?" is-current":""}${P.completed?" is-read":""}`),x=J("button","manga-chapter-open");x.type="button",x.addEventListener("click",()=>{let N=ee&&o?.position.kind==="pages"?o.position.pageIndex:P.lastPageIndex??0;this.callbacks.onOpenChapter(P,N)});let A=J("div","manga-chapter-info");A.appendChild(J("div","manga-chapter-title",P.title));let R=[P.format.toUpperCase()];P.pageCount!==null&&R.push(l("{count} \u9875",{count:P.pageCount})),P.completed?R.push(l("\u5DF2\u8BFB")):P.lastPageIndex!==null&&P.lastPageIndex>0?R.push(`P${P.lastPageIndex+1}`):ee&&R.push(l("\u5728\u8BFB")),A.appendChild(J("div","ext-muted",R.join(" \xB7 "))),x.appendChild(A),g.appendChild(x);let W=J("button","manga-chapter-mark",P.completed?l("\u6807\u4E3A\u672A\u8BFB"):l("\u6807\u4E3A\u5DF2\u8BFB"));W.type="button",W.addEventListener("click",N=>{N.stopPropagation(),this.callbacks.onToggleChapterRead(P,!P.completed)}),g.appendChild(W),C.appendChild(g)}p.appendChild(C)}};function si(e,t){if(!t)return!0;let r=t.indexOf(":");if(r<0)return!0;let o=t.slice(0,r),n=t.slice(r+1);return e.rootId!==o?!1:n?e.folderPath===n||e.folderPath.startsWith(`${n}/`):!0}function Rn(e,t){let r=t.query.trim().toLowerCase(),o=[];for(let n of e){if(t.favoritesOnly&&!n.favorite||t.format!=="all"&&!n.formats.includes(t.format)||!si(n,t.subdirectoryKey))continue;if(!r){o.push({book:n,matchedChapterTitle:null});continue}let s=n.title.toLowerCase().includes(r),c=n.relativePath.toLowerCase().includes(r)||n.folderPath.toLowerCase().includes(r)||n.rootLabel.toLowerCase().includes(r),d=n.formats.some(p=>p.toLowerCase()===r),i=n.chapterTitles.find(p=>p.toLowerCase().includes(r))??null;(s||c||d||i!==null)&&o.push({book:n,matchedChapterTitle:i&&i.toLowerCase()!==n.title.toLowerCase()?i:null})}return o.sort((n,s)=>{if(t.sortBy==="recent"){let c=n.book.progress?.updatedAt??0,d=s.book.progress?.updatedAt??0;return c!==d?d-c:s.book.updatedAt-n.book.updatedAt}return t.sortBy==="updated"&&n.book.updatedAt!==s.book.updatedAt?s.book.updatedAt-n.book.updatedAt:n.book.title.localeCompare(s.book.title,void 0,{numeric:!0,sensitivity:"base"})}),o}function yn(e){let t={all:e.length,pdf:0,cbz:0,cbr:0,folder:0};for(let r of e)for(let o of r.formats)t[o]+=1;return t}var Nr={folder:"DIR",cbz:"CBZ",cbr:"CBR",pdf:"PDF"};function f(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var vt=class{root;client;callbacks;data;searchQuery="";favoritesOnly=!1;formatFilter="all";subdirectoryKey="";sortBy="recent";showSettings=!1;refreshing=!1;pathDraft="";labelDraft="";addingRoot=!1;previewLoading=!1;previewState=null;previewSelected=new Set;confirmingExcludeBookId=null;confirmingRemoveId=null;clearingCache=!1;browserState=null;browserLoading=!1;browserError=null;settingsError=null;settingsNotice=null;disposables=[];coverObserver=null;disposed=!1;constructor(t,r,o,n){this.root=t,this.client=r,this.data=o,this.callbacks=n,this.render()}updateData(t){this.data=t,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[],this.coverObserver&&(this.coverObserver.disconnect(),this.coverObserver=null)}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}filteredMatches(){return Rn(this.data.books,{query:this.searchQuery,favoritesOnly:this.favoritesOnly,format:this.formatFilter,subdirectoryKey:this.subdirectoryKey,sortBy:this.sortBy})}hasActiveFilters(){return!!(this.searchQuery.trim()||this.favoritesOnly||this.formatFilter!=="all"||this.subdirectoryKey)}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let t=f("div","manga-view manga-library");if(this.root.appendChild(t),this.showSettings){this.renderSettingsView(t);return}this.renderShelfView(t)}renderShelfView(t){let r=f("header","manga-topbar"),o=f("div","manga-topbar-title");o.appendChild(f("h1","manga-h1",l("\u6F2B\u753B\u4E66\u67B6"))),r.appendChild(o);let n=f("div","manga-topbar-actions"),s=f("div"),c=K(s,{label:this.refreshing?l("\u5237\u65B0\u4E2D\u2026"):l("\u5237\u65B0"),size:"sm",variant:"ghost",disabled:this.refreshing,onClick:()=>{this.refreshing||(this.refreshing=!0,this.render(),this.callbacks.onRefresh().finally(()=>{this.refreshing=!1,this.disposed||this.render()}))}});this.disposables.push(c),n.appendChild(s);let d=f("div"),i=K(d,{label:l("\u4E66\u5E93\u8BBE\u7F6E"),size:"sm",variant:"outline",onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}});this.disposables.push(i),n.appendChild(d),r.appendChild(n),t.appendChild(r);let p=f("div","manga-scroll-body");if(t.appendChild(p),this.renderNotices(p),this.data.roots.length===0){let V=f("div","manga-empty-wrap"),j=Xe(V,{title:l("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),body:l("\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002"),action:{label:l("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}}});this.disposables.push(j),p.appendChild(V);return}let h=f("div","manga-shelf-controls"),E=f("div","manga-search-slot"),m=Cr(E,{value:this.searchQuery,placeholder:l("\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026"),onChange:V=>{this.searchQuery=V,m.update({value:V}),this.renderShelfGridOnly(oe)}});this.disposables.push(m),h.appendChild(E);let _=yn(this.data.books),v=f("div","manga-format-bar"),X=[{id:"all",label:l("\u5168\u90E8\u683C\u5F0F"),count:_.all},{id:"pdf",label:"PDF",count:_.pdf},{id:"cbz",label:"CBZ",count:_.cbz},{id:"cbr",label:"CBR",count:_.cbr},{id:"folder",label:l("\u56FE\u7247\u76EE\u5F55"),count:_.folder}];for(let V of X){if(V.id!=="all"&&V.id!=="pdf"&&V.count===0)continue;let j=f("button",`manga-fmt-chip${this.formatFilter===V.id?" is-active":""}`,`${V.label} (${V.count})`);j.type="button",j.addEventListener("click",()=>{this.formatFilter=V.id,this.render()}),v.appendChild(j)}h.appendChild(v);let y=f("div","manga-filter-row"),I=f("div","manga-filter-left");if(this.data.subdirectories&&this.data.subdirectories.length>0){let V=f("div","manga-subdir-slot"),j=this.data.roots.length>1,F=[{id:"",label:`${l("\u5168\u90E8\u76EE\u5F55")} (${this.data.books.length})`},...this.data.subdirectories.map(T=>{let C=T.path?j?`${T.rootLabel}/${T.path}`:T.path:j?`${T.rootLabel} (${l("\u6839\u76EE\u5F55")})`:l("\u6839\u76EE\u5F55"),P=T.pdfCount>0?`${T.bookCount} \xB7 ${T.pdfCount} PDF`:String(T.bookCount);return{id:T.key,label:`\u{1F4C1} ${C}`,hint:P}})],Y=F.some(T=>T.id===this.subdirectoryKey)?this.subdirectoryKey:"";this.subdirectoryKey=Y;let k=Se(V,{value:this.subdirectoryKey,options:F,searchable:!0,searchPlaceholder:l("\u6309\u5B50\u76EE\u5F55\u67E5\u627E\u2026"),onChange:T=>{this.subdirectoryKey=T,k.update({value:T}),this.render()}});this.disposables.push(k),I.appendChild(V)}let M=f("div","manga-fav-filter-slot"),B=K(M,{label:this.favoritesOnly?`\u2605 ${l("\u6536\u85CF")}`:l("\u5168\u90E8"),size:"sm",variant:this.favoritesOnly?"default":"outline",onClick:()=>{this.favoritesOnly=!this.favoritesOnly,this.render()}});this.disposables.push(B),I.appendChild(M),y.appendChild(I);let z=f("div","manga-sort-slot"),$=Se(z,{value:this.sortBy,options:[{id:"recent",label:l("\u6700\u8FD1\u9605\u8BFB")},{id:"title",label:l("\u540D\u79F0")},{id:"updated",label:l("\u6700\u8FD1\u66F4\u65B0")}],onChange:V=>{this.sortBy=V,$.update({value:V}),this.renderShelfGridOnly(oe)}});if(this.disposables.push($),y.appendChild(z),h.appendChild(y),p.appendChild(h),this.data.recent.length>0&&!this.hasActiveFilters()){let V=f("section","manga-section");V.appendChild(f("h2","manga-section-title",l("\u7EE7\u7EED\u9605\u8BFB")));let j=f("div","manga-recent-list");for(let F of this.data.recent.slice(0,3))j.appendChild(this.createRecentCard(F));V.appendChild(j),p.appendChild(V)}let re=f("section","manga-section");re.appendChild(f("h2","manga-section-title",l("\u5168\u90E8\u6F2B\u753B")));let oe=f("div");re.appendChild(oe),p.appendChild(re),this.renderShelfGridOnly(oe)}renderNotices(t){let r=f("div","manga-notices"),o=!1;for(let n of this.data.warnings){o=!0;let s=f("div"),c=$e(s,{tone:"warning",title:n.message});this.disposables.push(c),r.appendChild(s)}if(!this.data.capabilities.pdf&&this.data.books.some(n=>n.formats.includes("pdf"))){o=!0;let n=f("div"),s=$e(n,{tone:"warning",title:l("\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB")});this.disposables.push(s),r.appendChild(n)}if(this.data.unsupportedCount>0){o=!0;let n=f("p","ext-notice",l("\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09",{count:this.data.unsupportedCount}));r.appendChild(n)}o&&t.appendChild(r)}ensureCoverObserver(){return this.coverObserver?this.coverObserver:(this.coverObserver=new IntersectionObserver(t=>{for(let r of t){if(!r.isIntersecting)continue;let o=r.target,n=o.dataset.bookId,s=o.dataset.coverSig;!n||!s||o.dataset.loaded==="1"||(o.dataset.loaded="1",this.coverObserver?.unobserve(o),this.client.loadCover(n,s,360).then(c=>{this.disposed||!o.isConnected||(o.src=c.url,o.classList.add("is-loaded"))}).catch(()=>{o.dataset.loaded="err"}))}},{rootMargin:"180px 0px"}),this.coverObserver)}attachLazyCover(t,r){let o=f("div",r),n=f("span","manga-cover-fallback",t.title.slice(0,2));if(o.appendChild(n),t.hasCover){let s=f("img","manga-cover-img");s.alt=t.title,s.decoding="async",s.dataset.bookId=t.id,s.dataset.coverSig=t.coverSignature,o.appendChild(s),this.ensureCoverObserver().observe(s)}return o}createRecentCard(t){let r=f("button","manga-recent-card");r.type="button",r.addEventListener("click",()=>this.callbacks.onContinueBook(t)),r.appendChild(this.attachLazyCover(t,"manga-recent-thumb"));let o=f("div","manga-recent-info");o.appendChild(f("div","manga-card-title",t.title));let n=t.progress,s=[];if(n?.chapterTitle&&n.chapterTitle!==t.title&&s.push(n.chapterTitle),n?.position.kind==="pages"&&n.position.totalPages>0&&s.push(l("\u7B2C {page}/{total} \u9875",{page:n.position.pageIndex+1,total:n.position.totalPages})),o.appendChild(f("div","manga-card-sub",s.join(" \xB7 ")||l("\u7EE7\u7EED\u9605\u8BFB"))),n?.position.kind==="pages"&&n.position.totalPages>0){let c=Math.min(100,Math.round((n.position.pageIndex+1)/n.position.totalPages*100)),d=f("div","manga-progress-track"),i=f("div","manga-progress-fill");i.style.width=`${c}%`,d.appendChild(i),o.appendChild(d)}return r.appendChild(o),r}renderShelfGridOnly(t){t.replaceChildren();let r=this.filteredMatches();if(r.length===0){let n=f("div","manga-empty-wrap"),s=Xe(n,{title:l("\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B"),action:this.hasActiveFilters()?{label:l("\u6E05\u9664\u7B5B\u9009"),onClick:()=>{this.searchQuery="",this.favoritesOnly=!1,this.formatFilter="all",this.subdirectoryKey="",this.render()}}:void 0});this.disposables.push(s),t.appendChild(n);return}let o=f("div","manga-book-grid");for(let n of r)o.appendChild(this.createBookCard(n.book,n.matchedChapterTitle));t.appendChild(o)}createBookCard(t,r){let o=f("div","manga-book-card"),n=f("button","manga-book-open");n.type="button",n.addEventListener("click",()=>this.callbacks.onOpenBook(t));let s=this.attachLazyCover(t,"manga-book-cover"),c=f("div","manga-cover-badges");for(let m of t.formats.slice(0,2))c.appendChild(f("span","manga-format-pill",Nr[m]));if(s.appendChild(c),t.progress?.position.kind==="pages"&&t.progress.position.totalPages>0){let m=Math.min(100,Math.round((t.progress.position.pageIndex+1)/t.progress.position.totalPages*100)),_=f("div","manga-cover-progress"),v=f("div","manga-cover-progress-fill");v.style.width=`${m}%`,_.appendChild(v),s.appendChild(_)}n.appendChild(s);let d=f("div","manga-book-meta");d.appendChild(f("div","manga-card-title",t.title));let i=t.chapterCount>1?l("{count} \u8BDD",{count:t.chapterCount}):t.pageCount!==null?l("{count} \u9875",{count:t.pageCount}):Nr[t.formats[0]??"folder"];d.appendChild(f("div","manga-card-sub",i)),t.folderPath&&d.appendChild(f("div","manga-card-folder",`\u{1F4C1} ${t.folderPath}`)),r&&d.appendChild(f("div","manga-card-match",l("\u5339\u914D\uFF1A{name}",{name:r}))),n.appendChild(d),o.appendChild(n);let p=f("div","manga-card-corner-tools"),h=f("button",`manga-fav-btn${t.favorite?" is-fav":""}`,t.favorite?"\u2605":"\u2606");h.type="button",h.setAttribute("aria-label",l("\u6536\u85CF")),h.addEventListener("click",m=>{m.stopPropagation(),this.callbacks.onToggleFavorite(t)}),p.appendChild(h);let E=f("button","manga-remove-card-btn","\xD7");if(E.type="button",E.setAttribute("aria-label",l("\u79FB\u51FA\u4E66\u67B6")),E.title=l("\u79FB\u51FA\u4E66\u67B6"),E.addEventListener("click",m=>{m.stopPropagation(),this.confirmingExcludeBookId=this.confirmingExcludeBookId===t.id?null:t.id,this.render()}),p.appendChild(E),o.appendChild(p),this.confirmingExcludeBookId===t.id){let m=f("div","manga-card-confirm");m.appendChild(f("span","manga-card-confirm-label",l("\u79FB\u51FA\u4E66\u67B6\uFF1F")));let _=f("div","manga-card-confirm-btns"),v=f("button","manga-mini-btn is-danger",l("\u786E\u8BA4\u79FB\u51FA"));v.type="button",v.addEventListener("click",y=>{y.stopPropagation(),this.confirmingExcludeBookId=null,this.callbacks.onExcludeBook(t)});let X=f("button","manga-mini-btn",l("\u53D6\u6D88"));X.type="button",X.addEventListener("click",y=>{y.stopPropagation(),this.confirmingExcludeBookId=null,this.render()}),_.appendChild(v),_.appendChild(X),m.appendChild(_),o.appendChild(m)}return o}renderSettingsView(t){let r=f("header","manga-topbar"),o=f("div"),n=K(o,{label:`\u2190 ${l("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>{this.showSettings=!1,this.browserState=null,this.confirmingRemoveId=null,this.render()}});this.disposables.push(n),r.appendChild(o),r.appendChild(f("h1","manga-h1",l("\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406"))),t.appendChild(r);let s=f("div","manga-scroll-body manga-settings-body");if(t.appendChild(s),this.settingsError){let F=f("div"),Y=$e(F,{tone:"error",title:this.settingsError});this.disposables.push(Y),s.appendChild(F)}if(this.settingsNotice){let F=f("div"),Y=$e(F,{tone:"success",title:this.settingsNotice,action:{label:l("\u524D\u5F80\u4E66\u67B6"),onClick:()=>{this.showSettings=!1,this.settingsNotice=null,this.browserState=null,this.render()}}});this.disposables.push(Y),s.appendChild(F)}let c=f("section","manga-panel-card");c.appendChild(f("h2","manga-section-title",l("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));let d=f("div"),i=_t(d,{label:l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),placeholder:l("\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga"),value:this.pathDraft,mono:!0,onChange:F=>{this.pathDraft=F,i.update({value:F})}});d.addEventListener("keydown",F=>{F.key==="Enter"&&!F.isComposing&&F.keyCode!==229&&!this.addingRoot&&(F.preventDefault(),this.handleAddRoot())}),this.disposables.push(i),c.appendChild(d);let p=f("div"),h=_t(p,{label:l("\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09"),value:this.labelDraft,onChange:F=>{this.labelDraft=F,h.update({value:F})}});this.disposables.push(h),c.appendChild(p);let E=f("div","ext-actions"),m=f("div"),_=K(m,{label:this.previewLoading?l("\u626B\u63CF\u4E2D\u2026"):l("\u626B\u63CF\u5E76\u9009\u4E66"),size:"sm",disabled:this.previewLoading||this.addingRoot,onClick:()=>{this.handlePreviewRoot()}});this.disposables.push(_),E.appendChild(m);let v=f("div"),X=K(v,{label:this.addingRoot?l("\u6DFB\u52A0\u4E2D\u2026"):l("\u76F4\u63A5\u5168\u90E8\u6DFB\u52A0"),size:"sm",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{this.handleAddRoot()}});this.disposables.push(X),E.appendChild(v);let y=f("div"),I=K(y,{label:l("\u6D4F\u89C8\u76EE\u5F55"),size:"sm",variant:"outline",disabled:this.browserLoading,onClick:()=>{this.openDirectoryBrowser(this.pathDraft.trim()||void 0)}});this.disposables.push(I),E.appendChild(y),c.appendChild(E),(this.browserState||this.browserLoading||this.browserError)&&c.appendChild(this.renderFolderBrowser()),this.previewState&&c.appendChild(this.renderBookPicker(this.previewState)),s.appendChild(c);let M=f("section","manga-panel-card");if(M.appendChild(f("h2","manga-section-title",l("\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55"))),M.appendChild(f("p","ext-muted",l("\u914D\u7F6E\u4FDD\u5B58\u5728 ~/.config/openchamber/manga/\uFF0C\u6269\u5C55\u66F4\u65B0\u6216\u91CD\u88C5\u4E0D\u4F1A\u6E05\u7A7A\u5DF2\u9009\u76EE\u5F55\u4E0E\u8FDB\u5EA6\uFF1B\u79FB\u9664\u4EC5\u53D6\u6D88\u767B\u8BB0\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u6587\u4EF6\u3002"))),this.data.roots.length===0)M.appendChild(f("p","ext-muted",l("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));else{let F=f("div","manga-root-list");for(let Y of this.data.roots){let k=this.data.books.filter(A=>A.rootId===Y.id),T=k.filter(A=>A.formats.includes("pdf")).length,C=this.data.excludedCounts?.[Y.id]??0,P=[T>0?l("{books} \u672C \xB7 {pdfs} PDF",{books:k.length,pdfs:T}):l("{books} \u672C",{books:k.length})];C>0&&P.push(l("\u5DF2\u9690\u85CF {count} \u672C",{count:C}));let ee=f("div","manga-root-row"),g=f("div","manga-root-info");g.appendChild(f("div","manga-root-label",`${Y.label} (${P.join(" \xB7 ")})`)),g.appendChild(f("div","manga-root-path",Y.path)),ee.appendChild(g);let x=f("div","ext-actions");if(this.confirmingRemoveId===Y.id){let A=f("div"),R=K(A,{label:l("\u786E\u8BA4\u79FB\u9664"),size:"xs",variant:"destructive",onClick:()=>{this.handleRemoveRoot(Y.id)}});this.disposables.push(R),x.appendChild(A);let W=f("div"),N=K(W,{label:l("\u53D6\u6D88"),size:"xs",variant:"ghost",onClick:()=>{this.confirmingRemoveId=null,this.render()}});this.disposables.push(N),x.appendChild(W)}else{let A=f("div"),R=K(A,{label:l("\u52FE\u9009\u4E66\u76EE"),size:"xs",variant:"outline",disabled:this.previewLoading,onClick:()=>{this.handleManageRootBooks(Y.id)}});this.disposables.push(R),x.appendChild(A);let W=f("div"),N=K(W,{label:l("\u79FB\u9664"),size:"xs",variant:"outline",onClick:()=>{this.confirmingRemoveId=Y.id,this.render()}});this.disposables.push(N),x.appendChild(W)}ee.appendChild(x),F.appendChild(ee)}M.appendChild(F)}s.appendChild(M);let B=f("section","manga-panel-card");B.appendChild(f("h2","manga-section-title",`${l("\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B")} \xB7 v${this.data.version}`));let z=f("div","manga-cap-pills");z.appendChild(f("span","manga-cap-pill is-ok","CBZ / ZIP \u2713")),z.appendChild(f("span","manga-cap-pill is-ok","CBR (RAR4/5 WASM) \u2713")),z.appendChild(f("span",`manga-cap-pill ${this.data.capabilities.pdf?"is-ok":"is-warn"}`,this.data.capabilities.pdf?"PDF (Poppler) \u2713":"PDF (Poppler \u2717)"));let $=this.data.capabilities.imageOptimizer==="cwebp"?l("\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)"):this.data.capabilities.imageOptimizer==="sips"?l("\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)"):l("\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09");z.appendChild(f("span",`manga-cap-pill ${this.data.capabilities.imageOptimizer!=="none"?"is-ok":"is-warn"}`,$)),B.appendChild(z);let re=this.data.cacheStats,oe=f("div","manga-cache-grid");oe.appendChild(this.createStatCell(l("\u5C01\u9762\u7F13\u5B58"),Ie(re.thumbsBytes))),oe.appendChild(this.createStatCell(l("\u9875\u9762\u7F13\u5B58"),Ie(re.pagesBytes))),oe.appendChild(this.createStatCell(l("CBR \u7F13\u5B58"),Ie(re.cbrBytes))),B.appendChild(oe);let V=f("div","ext-actions"),j=K(V,{label:this.clearingCache?l("\u6E05\u7406\u4E2D\u2026"):l("\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58"),size:"sm",variant:"outline",disabled:this.clearingCache,onClick:()=>{this.handleClearCache()}});this.disposables.push(j),B.appendChild(V),s.appendChild(B)}createStatCell(t,r){let o=f("div","manga-cache-cell");return o.appendChild(f("span","ext-muted",t)),o.appendChild(f("strong","manga-cache-value",r)),o}renderFolderBrowser(){let t=f("div","manga-browser-box"),r=f("div","manga-browser-head");r.appendChild(f("strong","",l("\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55")));let o=f("button","manga-inline-link",l("\u5173\u95ED"));if(o.type="button",o.addEventListener("click",()=>{this.browserState=null,this.browserError=null,this.render()}),r.appendChild(o),t.appendChild(r),this.browserError&&t.appendChild(f("p","ext-notice",this.browserError)),this.browserState){t.appendChild(f("div","manga-browser-path",this.browserState.currentPath));let n=f("div","ext-actions");if(this.browserState.parentPath){let E=f("div"),m=K(E,{label:`\u2191 ${l("\u4E0A\u7EA7\u76EE\u5F55")}`,size:"xs",variant:"outline",onClick:()=>{this.browserState?.parentPath&&this.openDirectoryBrowser(this.browserState.parentPath)}});this.disposables.push(m),n.appendChild(E)}let s=f("div"),c=K(s,{label:this.previewLoading?l("\u626B\u63CF\u4E2D\u2026"):l("\u9009\u5B9A\u5E76\u626B\u63CF\u9009\u4E66"),size:"xs",disabled:this.previewLoading||this.addingRoot,onClick:()=>{if(!this.browserState||this.previewLoading)return;let E=this.browserState.currentPath;this.pathDraft=E,this.browserState=null,this.handlePreviewRoot(E)}});this.disposables.push(c),n.appendChild(s);let d=f("div"),i=K(d,{label:this.addingRoot?l("\u6DFB\u52A0\u4E2D\u2026"):l("\u9009\u5B9A\u5E76\u6DFB\u52A0"),size:"xs",variant:"outline",disabled:this.addingRoot||this.previewLoading,onClick:()=>{!this.browserState||this.addingRoot||this.handleAddRoot(this.browserState.currentPath)}});this.disposables.push(i),n.appendChild(d);let p=f("div"),h=K(p,{label:l("\u4EC5\u586B\u5165\u8DEF\u5F84"),size:"xs",variant:"ghost",onClick:()=>{this.browserState&&(this.pathDraft=this.browserState.currentPath,this.browserState=null,this.render())}});if(this.disposables.push(h),n.appendChild(p),t.appendChild(n),this.browserState.dirs.length===0)t.appendChild(f("p","ext-muted",l("\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939")));else{let E=f("div","manga-browser-list");for(let m of this.browserState.dirs){let _=f("button","manga-browser-item");if(_.type="button",_.disabled=!m.readable,_.appendChild(f("span","manga-browser-name",`\u{1F4C1} ${m.name}`)),!m.readable)_.appendChild(f("span","ext-muted",l("\u65E0\u8BFB\u53D6\u6743\u9650")));else{let v=[];m.pdfCount&&m.pdfCount>0&&v.push(l("{count} \u4E2A PDF",{count:m.pdfCount})),m.archiveCount&&m.archiveCount>0&&v.push(l("{count} \u538B\u7F29\u5305",{count:m.archiveCount})),m.subDirCount&&m.subDirCount>0&&v.push(l("{count} \u5B50\u76EE\u5F55",{count:m.subDirCount})),v.length>0&&_.appendChild(f("span","manga-browser-hint",v.join(" \xB7 ")))}_.addEventListener("click",()=>{this.openDirectoryBrowser(m.path)}),E.appendChild(_)}t.appendChild(E)}}return t}renderBookPicker(t){let r=f("div","manga-picker-box"),o=f("div","manga-browser-head");o.appendChild(f("strong","",t.rootId?l("\u7BA1\u7406\u4E66\u76EE\uFF1A\u52FE\u9009\u4FDD\u7559\u5728\u4E66\u67B6\u4E0A\u7684\u4E66\u7C4D"):l("\u626B\u63CF\u7ED3\u679C\uFF1A\u52FE\u9009\u8981\u52A0\u5165\u4E66\u67B6\u7684\u4E66\u7C4D")));let n=f("button","manga-inline-link",l("\u5173\u95ED"));if(n.type="button",n.addEventListener("click",()=>{this.previewState=null,this.previewSelected.clear(),this.render()}),o.appendChild(n),r.appendChild(o),r.appendChild(f("div","manga-browser-path",`${t.label} \xB7 ${t.path}`)),t.books.length===0)return r.appendChild(f("p","ext-muted",l("\u8BE5\u76EE\u5F55\u4E0B\u672A\u626B\u63CF\u5230\u53EF\u9605\u8BFB\u7684\u6F2B\u753B\u6587\u4EF6"))),r;let s=f("div","manga-picker-quick"),c=(y,I)=>{let M=f("button","manga-fmt-chip",y);M.type="button",M.addEventListener("click",()=>{I(),this.render()}),s.appendChild(M)};c(l("\u5168\u9009"),()=>{this.previewSelected=new Set(t.books.map(y=>y.relativePath))}),c(l("\u4EC5\u9009 PDF"),()=>{this.previewSelected=new Set(t.books.filter(y=>y.formats.includes("pdf")).map(y=>y.relativePath))}),c(l("\u4EC5\u9009 PDF/\u538B\u7F29\u5305"),()=>{this.previewSelected=new Set(t.books.filter(y=>y.formats.some(I=>I==="pdf"||I==="cbz"||I==="cbr")).map(y=>y.relativePath))}),c(l("\u5168\u4E0D\u9009"),()=>{this.previewSelected.clear()}),r.appendChild(s);let d=f("div","manga-picker-list");for(let y of t.books){let I=this.previewSelected.has(y.relativePath),M=f("label",`manga-picker-row${I?" is-checked":""}`),B=document.createElement("input");B.type="checkbox",B.className="manga-picker-checkbox",B.checked=I,B.addEventListener("change",()=>{B.checked?this.previewSelected.add(y.relativePath):this.previewSelected.delete(y.relativePath),this.render()}),M.appendChild(B);let z=f("div","manga-picker-info");z.appendChild(f("div","manga-picker-title",y.title));let $=[y.formats.map(re=>Nr[re]).join("/"),l("{count} \u8BDD",{count:y.chapterCount})];y.folderPath&&$.push(`\u{1F4C1} ${y.folderPath}`),z.appendChild(f("div","ext-muted manga-ellipsis",$.join(" \xB7 "))),M.appendChild(z),d.appendChild(M)}r.appendChild(d);let i=f("div","ext-actions manga-picker-footer"),p=f("div"),h=this.previewSelected.size,E=t.books.length,m=this.addingRoot?l("\u4FDD\u5B58\u4E2D\u2026"):t.rootId?l("\u4FDD\u5B58\u9009\u62E9 ({selected}/{total})",{selected:h,total:E}):l("\u786E\u8BA4\u52A0\u5165\u5DF2\u9009 ({selected}/{total})",{selected:h,total:E}),_=K(p,{label:m,size:"sm",disabled:this.addingRoot,onClick:()=>{this.handleCommitPreview()}});this.disposables.push(_),i.appendChild(p);let v=f("div"),X=K(v,{label:l("\u53D6\u6D88"),size:"sm",variant:"ghost",onClick:()=>{this.previewState=null,this.previewSelected.clear(),this.render()}});return this.disposables.push(X),i.appendChild(v),r.appendChild(i),r}async handlePreviewRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=this.data.roots.find(s=>s.path===r),n=o?await this.client.getRootBooks(o.id):await this.client.previewRoot(r,this.labelDraft.trim()||void 0);this.previewState=n,this.previewSelected=new Set(n.books.filter(s=>s.included).map(s=>s.relativePath))}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleManageRootBooks(t){this.previewLoading=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let r=await this.client.getRootBooks(t);this.previewState=r,this.previewSelected=new Set(r.books.filter(o=>o.included).map(o=>o.relativePath))}catch(r){this.settingsError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.previewLoading=!1,this.disposed||this.render()}}async handleCommitPreview(){let t=this.previewState;if(!t)return;let r=t.books.filter(o=>!this.previewSelected.has(o.relativePath)).map(o=>o.relativePath);this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{if(t.rootId){let o=await this.client.updateRootSelection(t.rootId,r);this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===t.rootId),s=n.filter(d=>d.formats.includes("pdf")).length,c=l("\u5DF2\u66F4\u65B0\u4E66\u76EE\uFF0C\u5F53\u524D\u663E\u793A {books} \u672C\uFF08\u542B {pdfs} \u672C PDF\uFF09",{books:n.length,pdfs:s});this.settingsNotice=c,this.callbacks.onToast("success",c)}else{let o=await this.client.addRoot(t.path,this.labelDraft.trim()||t.label,r);this.pathDraft="",this.labelDraft="",this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===o.root.id),s=n.filter(d=>d.formats.includes("pdf")).length,c=l("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=c,this.callbacks.onToast("success",c)}this.previewState=null,this.previewSelected.clear()}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async openDirectoryBrowser(t){this.browserLoading=!0,this.browserError=null,this.render();try{this.browserState=await this.client.browse(t)}catch(r){this.browserError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.browserLoading=!1,this.disposed||this.render()}}async handleAddRoot(t){let r=(t??this.pathDraft).trim();if(!r){this.settingsError=l("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.addingRoot=!0,this.settingsError=null,this.settingsNotice=null,this.render();try{let o=await this.client.addRoot(r,this.labelDraft.trim()||void 0);this.pathDraft="",this.labelDraft="",this.browserState=null,this.data=o.bootstrap,this.callbacks.onBootstrapReplaced(o.bootstrap);let n=o.bootstrap.books.filter(d=>d.rootId===o.root.id),s=n.filter(d=>d.formats.includes("pdf")).length,c=l("\u5DF2\u6DFB\u52A0\u300C{name}\u300D\uFF0C\u53D1\u73B0 {books} \u672C\u6F2B\u753B\uFF08\u542B {pdfs} \u672C PDF\uFF09",{name:o.root.label,books:n.length,pdfs:s});this.settingsNotice=c,this.callbacks.onToast("success",c)}catch(o){this.settingsError=o instanceof Error?o.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async handleRemoveRoot(t){this.settingsError=null;try{let r=await this.client.removeRoot(t);this.confirmingRemoveId=null,this.data=r.bootstrap,this.callbacks.onBootstrapReplaced(r.bootstrap)}catch(r){this.settingsError=r instanceof Error?r.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.disposed||this.render()}}async handleClearCache(){this.clearingCache=!0,this.render();try{let t=await this.client.clearCache("all");this.data={...this.data,cacheStats:t.cacheStats},this.callbacks.onBootstrapReplaced(this.data),this.callbacks.onToast("success",l("\u7F13\u5B58\u5DF2\u6E05\u7406"))}catch(t){this.settingsError=t instanceof Error?t.message:l("\u672A\u77E5\u9519\u8BEF")}finally{this.clearingCache=!1,this.disposed||this.render()}}};function Lr(e,t,r=4){if(t<=0)return{start:0,end:-1};let o=Math.max(0,Math.min(t-1,e)),n=Math.max(1,r);return{start:Math.max(0,o-n),end:Math.min(t-1,o+n)}}function Cn(e){return!e.width||!e.height?!1:e.width>e.height*1.15}function kn(e,t){if(e.length===0)return[];if(!t)return e.map((n,s)=>({groupIndex:s,pageIndices:[n.index]}));let r=[],o=0;for(e.length>1&&(r.push({groupIndex:r.length,pageIndices:[e[0].index]}),o=1);o<e.length;){let n=e[o],s=e[o+1];!s||Cn(n)||Cn(s)?(r.push({groupIndex:r.length,pageIndices:[n.index]}),o+=1):(r.push({groupIndex:r.length,pageIndices:[n.index,s.index]}),o+=2)}return r}function Dr(e,t){if(e.length===0)return 0;for(let r=0;r<e.length;r+=1)if(e[r].pageIndices.includes(t))return r;return 0}function Pn(e,t){return e<.3?t==="rtl"?"next":"prev":e>.7?t==="rtl"?"prev":"next":"toggle-ui"}function In(e,t,r=48){return Math.abs(e)<r?"none":e<0?t==="rtl"?"prev":"next":t==="rtl"?"next":"prev"}function wn(e,t){switch(e){case"ArrowLeft":return t==="rtl"?"next":"prev";case"ArrowRight":return t==="rtl"?"prev":"next";case"PageDown":case" ":return"next";case"PageUp":return"prev";case"[":return"prev-chapter";case"]":return"next-chapter";case"Escape":return"toggle-ui";default:return"none"}}function Mn(e,t){return e.length<=1?[...e]:t==="rtl"?[...e].reverse():[...e]}function O(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}function Un(e){return e==="image/webp"?"WebP":e==="image/jpeg"?"JPEG":e==="image/png"?"PNG":e==="image/gif"?"GIF":e==="image/avif"?"AVIF":"IMG"}var At=class{root;client;opts;payload;chapters;bookPrefs;globalPrefs;devicePrefs;isPhone;isPageSurface;currentPage=0;currentScrollRatio=0;hudVisible=!0;activeDrawer="none";zoomed=!1;lastTransferBadge="";remoteSyncNotice=null;disposables=[];stripSlots=new Map;stripScrollEl=null;pagedStageEl=null;hudRootEl=null;pageSliderEl=null;pageLabelEl=null;transferBadgeEl=null;syncBannerEl=null;drawerHostEl=null;saveTimer=null;scrollTrackRaf=0;lastTapTime=0;touchStartX=0;touchStartY=0;touchMoved=!1;disposed=!1;renderToken=0;onKeyDownBound;onResizeBound;constructor(t){this.opts=t,this.root=t.container,this.client=t.client,this.payload=t.payload,this.chapters=t.chapters,this.bookPrefs=t.bookPrefs,this.globalPrefs=t.globalPrefs,this.devicePrefs=t.devicePrefs,this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface;let r=Math.max(0,t.payload.pages.length-1);this.currentPage=Math.max(0,Math.min(r,t.initialPageIndex)),this.currentScrollRatio=t.initialScrollRatio??0,this.onKeyDownBound=o=>this.handleKeyDown(o),this.onResizeBound=()=>{this.effectiveMode()==="paged"&&this.renderPagedView()},window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("resize",this.onResizeBound),this.renderShell()}effectiveMode(){return this.bookPrefs.readingMode??this.globalPrefs.defaultMode}effectiveDirection(){return this.bookPrefs.readingDirection??this.globalPrefs.defaultDirection}effectiveFit(){return this.bookPrefs.fitMode??this.globalPrefs.defaultFit}effectiveSpread(){return this.isPhone||!this.isPageSurface||this.root.clientWidth<900?!1:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1}effectiveQuality(){return this.devicePrefs.quality}effectiveDarkCanvas(){return this.devicePrefs.darkCanvas??this.globalPrefs.darkCanvas}effectiveStripWidthPct(){return this.isPageSurface?this.devicePrefs.stripMaxWidthPct??this.globalPrefs.stripMaxWidthPct:100}updateContext(t){let r=this.isPhone!==t.isPhone||this.isPageSurface!==t.isPageSurface;this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface,r&&!this.disposed&&this.renderShell()}notifyRemoteProgress(t,r,o){let n=this.payload.progress?.updatedAt??0;if(o<=n||t===this.payload.chapter.id&&Math.abs(r-this.currentPage)<=1)return;let s=this.chapters.find(c=>c.id===t);this.remoteSyncNotice={chapterId:t,chapterTitle:s?.title??this.payload.chapter.title,pageIndex:r},this.renderSyncBanner()}rerender(){this.disposed||this.renderShell()}flushProgressNow(){this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),this.persistProgress()}dispose(){this.disposed=!0,this.flushProgressNow(),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("resize",this.onResizeBound),this.scrollTrackRaf&&cancelAnimationFrame(this.scrollTrackRaf),this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),this.root.replaceChildren()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}releaseAllStripUrls(){for(let t of this.stripSlots.values())t.cacheKey&&(this.client.releasePageUrl(t.cacheKey),t.cacheKey=null),t.img=null;this.stripSlots.clear()}renderShell(){this.renderToken+=1,this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.root.replaceChildren();let t=this.effectiveMode(),r=this.effectiveDarkCanvas(),o=O("div",`manga-reader-shell${r?" is-dark-canvas":""}${this.hudVisible?" hud-visible":" hud-hidden"}${this.zoomed?" is-zoomed":""}`);this.hudRootEl=o,this.root.appendChild(o);let n=O("header","manga-reader-topbar"),s=O("button","manga-hud-btn",`\u2190 ${l("\u8FD4\u56DE")}`);s.type="button",s.addEventListener("click",()=>{this.flushProgressNow(),this.opts.onBack()}),n.appendChild(s);let c=O("div","manga-reader-titles");c.appendChild(O("div","manga-reader-book",this.payload.bookTitle)),this.payload.chapter.title!==this.payload.bookTitle&&c.appendChild(O("div","manga-reader-chapter",this.payload.chapter.title)),n.appendChild(c);let d=O("div","manga-hud-group");if(t==="paged"){let $=O("button","manga-hud-btn",this.zoomed?l("\u8FD8\u539F 1\xD7"):l("\u5C40\u90E8\u653E\u5927"));$.type="button",$.addEventListener("click",()=>{this.zoomed=!this.zoomed,this.renderShell()}),d.appendChild($)}let i=O("button","manga-hud-btn",l("\u76EE\u5F55"));i.type="button",i.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="chapters"?"none":"chapters",this.renderDrawer()}),d.appendChild(i);let p=O("button","manga-hud-btn",l("\u8BBE\u7F6E"));p.type="button",p.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="settings"?"none":"settings",this.renderDrawer()}),d.appendChild(p),n.appendChild(d),o.appendChild(n);let h=O("div","manga-sync-banner-host");this.syncBannerEl=h,o.appendChild(h),this.renderSyncBanner();let E=O("div","manga-reader-stage");if(o.appendChild(E),this.payload.pages.length===0){let $=O("div","manga-reader-empty",l("\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247"));E.appendChild($)}else t==="strip"?this.mountStripMode(E):this.mountPagedMode(E);let m=O("footer","manga-reader-bottombar"),_=O("button","manga-hud-btn",l("\u4E0A\u4E00\u8BDD"));_.type="button",_.disabled=!this.payload.prevChapterId,_.addEventListener("click",()=>{this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0))}),m.appendChild(_);let v=O("div","manga-slider-wrap"),X=O("div","manga-slider-meta"),y=O("span","manga-page-counter",this.formatPageCounter());this.pageLabelEl=y,X.appendChild(y);let I=O("span","manga-transfer-badge",this.lastTransferBadge);this.transferBadgeEl=I,X.appendChild(I),v.appendChild(X);let M=document.createElement("input");M.type="range",M.className="manga-page-slider",M.min="0",M.max=String(Math.max(0,this.payload.pages.length-1)),M.value=String(this.currentPage),M.setAttribute("aria-label",l("\u7B2C {page}/{total} \u9875",{page:this.currentPage+1,total:this.payload.pages.length})),M.addEventListener("input",()=>{let $=Number(M.value);Number.isInteger($)&&this.jumpToPage($,!1)}),M.addEventListener("change",()=>{this.scheduleProgressSave(!0)}),this.pageSliderEl=M,v.appendChild(M),m.appendChild(v);let B=O("button","manga-hud-btn",l("\u4E0B\u4E00\u8BDD"));B.type="button",B.disabled=!this.payload.nextChapterId,B.addEventListener("click",()=>{this.payload.nextChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0))}),m.appendChild(B),o.appendChild(m);let z=O("div","manga-drawer-host");this.drawerHostEl=z,o.appendChild(z),this.renderDrawer()}formatPageCounter(){let t=this.payload.pages.length;return t===0?"0 / 0":`${this.currentPage+1} / ${t}`}updateHudMeta(){this.pageLabelEl&&(this.pageLabelEl.textContent=this.formatPageCounter()),this.pageSliderEl&&this.pageSliderEl.value!==String(this.currentPage)&&(this.pageSliderEl.value=String(this.currentPage)),this.transferBadgeEl&&(this.transferBadgeEl.textContent=this.lastTransferBadge)}setHudVisible(t){this.hudVisible=t,this.hudRootEl&&(this.hudRootEl.classList.toggle("hud-visible",t),this.hudRootEl.classList.toggle("hud-hidden",!t))}toggleHud(){if(this.activeDrawer!=="none"){this.activeDrawer="none",this.renderDrawer();return}this.setHudVisible(!this.hudVisible)}renderSyncBanner(){if(!this.syncBannerEl||(this.syncBannerEl.replaceChildren(),!this.remoteSyncNotice))return;let t=this.remoteSyncNotice,r=O("div","manga-sync-banner");r.appendChild(O("span","manga-sync-text",l("\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875",{chapter:t.chapterTitle,page:t.pageIndex+1})));let o=O("div","ext-actions"),n=O("button","manga-hud-btn is-primary",l("\u8DF3\u8F6C"));n.type="button",n.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner(),t.chapterId===this.payload.chapter.id?this.jumpToPage(t.pageIndex,!0):this.opts.onSelectChapter(t.chapterId,t.pageIndex)});let s=O("button","manga-hud-btn",l("\u5FFD\u7565"));s.type="button",s.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner()}),o.appendChild(n),o.appendChild(s),r.appendChild(o),this.syncBannerEl.appendChild(r)}mountStripMode(t){let r=O("div","manga-strip-scroll");this.stripScrollEl=r,t.appendChild(r);let o=O("div","manga-strip-column"),n=this.effectiveStripWidthPct();this.isPageSurface&&n<100&&(o.style.maxWidth=`${Math.round(n/100*1120)}px`),r.appendChild(o);for(let d of this.payload.pages){let i=O("div","manga-strip-slot");i.dataset.pageIndex=String(d.index);let p=d.width&&d.height&&d.width>0&&d.height>0?`${d.width} / ${d.height}`:"720 / 1024";i.style.aspectRatio=p,i.appendChild(O("span","manga-slot-num",`${d.index+1}`)),o.appendChild(i),this.stripSlots.set(d.index,{slot:i,img:null,cacheKey:null,loading:!1})}let s=O("div","manga-chapter-end");s.appendChild(O("div","ext-muted",l("\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E")));let c=this.payload.nextChapterId?this.chapters.find(d=>d.id===this.payload.nextChapterId):null;if(c){let d=O("div"),i=K(d,{label:l("\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}",{title:c.title}),size:"sm",onClick:()=>{this.flushProgressNow(),this.opts.onSelectChapter(c.id,0)}});this.disposables.push(i),s.appendChild(d)}else{s.appendChild(O("div","manga-card-title",l("\u5DF2\u662F\u6700\u540E\u4E00\u8BDD")));let d=O("div"),i=K(d,{label:l("\u8FD4\u56DE\u76EE\u5F55"),size:"sm",variant:"outline",onClick:()=>{this.flushProgressNow(),this.opts.onBack()}});this.disposables.push(i),s.appendChild(d)}o.appendChild(s),r.addEventListener("click",d=>{d.target?.closest("button, a, input, select")||this.toggleHud()}),r.addEventListener("scroll",()=>{this.scrollTrackRaf||(this.scrollTrackRaf=requestAnimationFrame(()=>{this.scrollTrackRaf=0,this.syncStripCurrentPageFromScroll()}))},{passive:!0}),requestAnimationFrame(()=>{this.disposed||(this.scrollStripToPage(this.currentPage,this.currentScrollRatio),this.updateStripVirtualWindow())})}scrollStripToPage(t,r=0){let o=this.stripScrollEl,n=this.stripSlots.get(t);if(!o||!n)return;let s=n.slot.offsetTop+Math.round(n.slot.offsetHeight*Math.max(0,Math.min(.95,r)));o.scrollTop=Math.max(0,s)}syncStripCurrentPageFromScroll(){let t=this.stripScrollEl;if(!t||this.payload.pages.length===0)return;let r=t.scrollTop+Math.min(180,t.clientHeight*.28),o=0,n=this.payload.pages.length-1,s=0;for(;o<=n;){let d=o+n>>1,i=this.stripSlots.get(d);if(!i)break;i.slot.offsetTop<=r?(s=d,o=d+1):n=d-1}let c=this.stripSlots.get(s)?.slot;if(c&&c.offsetHeight>0){let d=Math.max(0,t.scrollTop-c.offsetTop);this.currentScrollRatio=Math.max(0,Math.min(.99,d/c.offsetHeight))}s!==this.currentPage?(this.currentPage=s,this.updateHudMeta(),this.updateStripVirtualWindow(),this.scheduleProgressSave(!1)):this.scheduleProgressSave(!1)}updateStripVirtualWindow(){let t=this.payload.pages.length,r=this.isPhone?3:4,o=Lr(this.currentPage,t,r),n=this.effectiveQuality(),s=this.renderToken;for(let[i,p]of this.stripSlots.entries())(i<o.start||i>o.end)&&(p.img&&(p.img.remove(),p.img=null),p.cacheKey&&(this.client.releasePageUrl(p.cacheKey),p.cacheKey=null),p.loading=!1,p.slot.classList.remove("has-image","has-error"));let c=[];for(let i=o.start;i<=o.end;i+=1)c.push(i);c.sort((i,p)=>Math.abs(i-this.currentPage)-Math.abs(p-this.currentPage));for(let i of c){let p=this.stripSlots.get(i),h=this.payload.pages[i];if(!p||!h||p.img||p.loading)continue;p.loading=!0;let E=Math.abs(i-this.currentPage),m=E===0?0:E<=2?1:3;this.client.loadPage(this.payload.chapter.id,i,n,h.mime,m).then(_=>{if(this.disposed||s!==this.renderToken)return;p.loading=!1;let v=Lr(this.currentPage,t,r);if(i<v.start||i>v.end){this.client.releasePageUrl(_.cacheKey);return}this.mountStripImage(i,p,_),i===this.currentPage&&(this.lastTransferBadge=`${Un(_.mime)} \xB7 ${Ie(_.byteLength)}`,this.updateHudMeta())}).catch(_=>{p.loading=!1,!(this.disposed||s!==this.renderToken)&&(_ instanceof fe&&_.code==="CANCELLED"||this.mountStripError(i,p,_ instanceof Error?_.message:l("\u52A0\u8F7D\u5931\u8D25")))})}let d=this.globalPrefs.preloadCount;for(let i=1;i<=d;i+=1){let p=o.end+i,h=this.payload.pages[p];h&&this.client.preloadPage(this.payload.chapter.id,p,n,h.mime,3)}}mountStripImage(t,r,o){let n=O("img","manga-strip-img");n.alt=`Page ${t+1}`,n.decoding="async",n.src=o.url,n.addEventListener("load",()=>{n.naturalWidth>0&&n.naturalHeight>0&&(r.slot.style.aspectRatio=`${n.naturalWidth} / ${n.naturalHeight}`)}),r.slot.replaceChildren(n),r.slot.classList.add("has-image"),r.slot.classList.remove("has-error"),r.img=n,r.cacheKey=o.cacheKey}mountStripError(t,r,o){r.slot.classList.add("has-error");let n=O("div","manga-page-error");n.appendChild(O("div","",`${l("\u52A0\u8F7D\u5931\u8D25")} (P${t+1}): ${o}`));let s=O("button","manga-hud-btn",l("\u91CD\u8BD5"));s.type="button",s.addEventListener("click",c=>{c.stopPropagation(),r.slot.replaceChildren(O("span","manga-slot-num",`${t+1}`)),r.slot.classList.remove("has-error"),this.updateStripVirtualWindow()}),n.appendChild(s),r.slot.replaceChildren(n)}currentSpreadGroups(){return kn(this.payload.pages,this.effectiveSpread())}mountPagedMode(t){let r=O("div",`manga-paged-stage fit-${this.effectiveFit()}${this.zoomed?" is-zoomed":""}`);this.pagedStageEl=r,t.appendChild(r),r.addEventListener("touchstart",o=>{o.touches.length===1&&(this.touchStartX=o.touches[0].clientX,this.touchStartY=o.touches[0].clientY,this.touchMoved=!1)},{passive:!0}),r.addEventListener("touchmove",o=>{if(o.touches.length!==1)return;let n=Math.abs(o.touches[0].clientX-this.touchStartX),s=Math.abs(o.touches[0].clientY-this.touchStartY);(n>12||s>12)&&(this.touchMoved=!0)},{passive:!0}),r.addEventListener("touchend",o=>{if(this.zoomed||o.changedTouches.length!==1)return;let n=o.changedTouches[0].clientX-this.touchStartX,s=o.changedTouches[0].clientY-this.touchStartY;if(Math.abs(n)>Math.abs(s)*1.25){let c=In(n,this.effectiveDirection(),48);if(c==="next"){this.stepPaged(1);return}if(c==="prev"){this.stepPaged(-1);return}}}),r.addEventListener("click",o=>{if(o.target?.closest("button, a, input, select"))return;if(this.touchMoved){this.touchMoved=!1;return}let s=Date.now();if(s-this.lastTapTime<280){this.lastTapTime=0,this.zoomed=!this.zoomed,this.renderShell();return}if(this.lastTapTime=s,this.zoomed){this.toggleHud();return}let c=r.getBoundingClientRect(),d=c.width>0?(o.clientX-c.left)/c.width:.5,i=Pn(d,this.effectiveDirection());i==="next"?this.stepPaged(1):i==="prev"?this.stepPaged(-1):this.toggleHud()}),this.renderPagedView()}renderPagedView(){let t=this.pagedStageEl;if(!t||this.disposed)return;let r=++this.renderToken;this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),t.replaceChildren();let o=this.currentSpreadGroups();if(o.length===0)return;let n=Dr(o,this.currentPage),s=o[n],c=Mn(s.pageIndices,this.effectiveDirection()),d=this.effectiveQuality(),i=O("div",`manga-paged-frame${c.length>1?" is-spread":""}`);t.appendChild(i);let p=0,h="";for(let X of c){let y=this.payload.pages[X];if(!y)continue;let I=O("div","manga-paged-item");I.appendChild(O("div","manga-page-loading",`${X+1} / ${this.payload.pages.length}`)),i.appendChild(I),this.client.loadPage(this.payload.chapter.id,X,d,y.mime,0).then(M=>{if(this.disposed||r!==this.renderToken)return;let B=O("img","manga-paged-img");B.alt=`Page ${X+1}`,B.decoding="async",B.src=M.url,I.replaceChildren(B),p+=M.byteLength,h=M.mime,this.lastTransferBadge=`${Un(h)} \xB7 ${Ie(p)}`,this.updateHudMeta()}).catch(M=>{if(this.disposed||r!==this.renderToken||M instanceof fe&&M.code==="CANCELLED")return;let B=O("div","manga-page-error");B.appendChild(O("div","",`${l("\u52A0\u8F7D\u5931\u8D25")}: ${M instanceof Error?M.message:l("\u672A\u77E5\u9519\u8BEF")}`));let z=O("button","manga-hud-btn",l("\u91CD\u8BD5"));z.type="button",z.addEventListener("click",$=>{$.stopPropagation(),this.renderPagedView()}),B.appendChild(z),I.replaceChildren(B)})}if(this.hudVisible&&!this.zoomed){let X=O("div","manga-tap-hint",this.effectiveDirection()==="rtl"?l("\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875"):l("\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875"));t.appendChild(X)}let E=Math.max(...s.pageIndices),m=Math.min(...s.pageIndices),_=Math.max(1,this.globalPrefs.preloadCount);for(let X=1;X<=_;X+=1){let y=this.payload.pages[E+X];y&&this.client.preloadPage(this.payload.chapter.id,y.index,d,y.mime,1)}let v=this.payload.pages[m-1];v&&this.client.preloadPage(this.payload.chapter.id,v.index,d,v.mime,3),this.updateHudMeta()}stepPaged(t){let r=this.currentSpreadGroups();if(r.length===0)return;let n=Dr(r,this.currentPage)+t;if(n<0){this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0));return}if(n>=r.length){this.payload.nextChapterId?(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0)):this.setHudVisible(!0);return}this.currentPage=r[n].pageIndices[0],this.currentScrollRatio=0,this.renderPagedView(),this.scheduleProgressSave(!1)}jumpToPage(t,r){let o=Math.max(0,this.payload.pages.length-1),n=Math.max(0,Math.min(o,t));this.currentPage=n,this.currentScrollRatio=0,this.updateHudMeta(),this.effectiveMode()==="strip"?(this.scrollStripToPage(n,0),this.updateStripVirtualWindow()):this.renderPagedView(),this.scheduleProgressSave(r)}handleKeyDown(t){if(this.disposed||t.isComposing||t.keyCode===229)return;let r=t.target;if(r&&(r.tagName==="INPUT"||r.tagName==="TEXTAREA"||r.tagName==="SELECT"))return;let o=wn(t.key,this.effectiveDirection());if(o!=="none"){if(o==="toggle-ui"){t.preventDefault(),this.toggleHud();return}if(o==="prev-chapter"&&this.payload.prevChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0);return}if(o==="next-chapter"&&this.payload.nextChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0);return}this.effectiveMode()==="paged"&&(o==="next"?(t.preventDefault(),this.stepPaged(1)):o==="prev"&&(t.preventDefault(),this.stepPaged(-1)))}}renderDrawer(){if(!this.drawerHostEl||(this.drawerHostEl.replaceChildren(),this.activeDrawer==="none"))return;let t=O("div","manga-drawer-backdrop");t.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),this.drawerHostEl.appendChild(t);let r=O("aside","manga-drawer-sheet"),o=O("div","manga-drawer-head");o.appendChild(O("strong","",this.activeDrawer==="chapters"?l("\u7AE0\u8282\u76EE\u5F55"):l("\u8BBE\u7F6E")));let n=O("button","manga-hud-btn",l("\u5173\u95ED"));n.type="button",n.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),o.appendChild(n),r.appendChild(o);let s=O("div","manga-drawer-body");this.activeDrawer==="chapters"?this.renderChaptersDrawer(s):this.renderSettingsDrawer(s),r.appendChild(s),this.drawerHostEl.appendChild(r)}renderChaptersDrawer(t){let r=O("div","manga-drawer-list");for(let o of this.chapters){let n=o.id===this.payload.chapter.id,s=O("button",`manga-drawer-chapter${n?" is-current":""}`);s.type="button",s.appendChild(O("span","manga-ellipsis",o.title)),s.appendChild(O("span","ext-muted",o.format.toUpperCase())),s.addEventListener("click",()=>{this.activeDrawer="none",n?this.renderDrawer():(this.flushProgressNow(),this.opts.onSelectChapter(o.id,o.lastPageIndex??0))}),r.appendChild(s)}t.appendChild(r)}renderSettingsDrawer(t){let r=O("div","manga-setting-group"),o=Se(r,{label:l("\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09"),value:this.effectiveQuality(),options:[{id:"saver",label:l("\u7701\u6D41 1080w")},{id:"balanced",label:l("\u5747\u8861 1600w")},{id:"original",label:l("\u539F\u56FE")}],onChange:i=>{let p=i;o.update({value:p}),this.devicePrefs={...this.devicePrefs,quality:p},this.opts.onUpdateDevicePrefs({quality:p}),this.renderShell()}});this.disposables.push(o),r.appendChild(O("p","ext-muted",l("Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002"))),t.appendChild(r);let n=O("div","manga-setting-group"),s=Se(n,{label:l("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:this.effectiveMode(),options:[{id:"strip",label:l("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged",label:l("\u9875\u6F2B\u7FFB\u9875")}],onChange:i=>{let p=i;s.update({value:p}),this.bookPrefs={...this.bookPrefs,readingMode:p},this.zoomed=!1,this.opts.onUpdateBookPrefs({readingMode:p}),this.renderShell()}});if(this.disposables.push(s),t.appendChild(n),this.effectiveMode()==="paged"){let i=O("div","manga-setting-group"),p=Se(i,{label:l("\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09"),value:this.effectiveDirection(),options:[{id:"rtl",label:l("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")},{id:"ltr",label:l("\u4ECE\u5DE6\u5230\u53F3")}],onChange:m=>{let _=m;p.update({value:_}),this.bookPrefs={...this.bookPrefs,readingDirection:_},this.opts.onUpdateBookPrefs({readingDirection:_}),this.renderPagedView()}});this.disposables.push(p),t.appendChild(i);let h=O("div","manga-setting-group"),E=Se(h,{label:l("\u753B\u9762\u9002\u5E94"),value:this.effectiveFit(),options:[{id:"width",label:l("\u9002\u5E94\u5BBD\u5EA6")},{id:"height",label:l("\u9002\u5E94\u9AD8\u5EA6")},{id:"contain",label:l("\u5B8C\u6574\u663E\u793A")}],onChange:m=>{let _=m;E.update({value:_}),this.bookPrefs={...this.bookPrefs,fitMode:_},this.opts.onUpdateBookPrefs({fitMode:_}),this.renderShell()}});if(this.disposables.push(E),t.appendChild(h),!this.isPhone&&this.isPageSurface){let m=O("div","manga-setting-group"),_=St(m,{label:l("\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09"),checked:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1,onChange:v=>{_.update({checked:v}),this.bookPrefs={...this.bookPrefs,spreadMode:v},this.opts.onUpdateBookPrefs({spreadMode:v}),this.renderPagedView()}});this.disposables.push(_),t.appendChild(m)}}else if(this.isPageSurface){let i=O("div","manga-setting-group"),p=this.effectiveStripWidthPct(),h=O("div","manga-setting-label",`${l("\u6761\u6F2B\u5BBD\u5EA6")} (${p}%)`);i.appendChild(h);let E=document.createElement("input");E.type="range",E.min="55",E.max="100",E.step="5",E.value=String(p),E.className="manga-page-slider",E.addEventListener("input",()=>{let m=Number(E.value);h.textContent=`${l("\u6761\u6F2B\u5BBD\u5EA6")} (${m}%)`,this.devicePrefs={...this.devicePrefs,stripMaxWidthPct:m};let _=this.root.querySelector(".manga-strip-column");_&&(_.style.maxWidth=m<100?`${Math.round(m/100*1120)}px`:"")}),E.addEventListener("change",()=>{this.opts.onUpdateDevicePrefs({stripMaxWidthPct:Number(E.value)})}),i.appendChild(E),t.appendChild(i)}let c=O("div","manga-setting-group"),d=St(c,{label:l("\u6697\u8272\u9605\u8BFB\u80CC\u666F"),checked:this.effectiveDarkCanvas(),onChange:i=>{d.update({checked:i}),this.devicePrefs={...this.devicePrefs,darkCanvas:i},this.opts.onUpdateDevicePrefs({darkCanvas:i}),this.opts.onUpdateGlobalPrefs({darkCanvas:i}),this.hudRootEl?.classList.toggle("is-dark-canvas",i)}});this.disposables.push(d),t.appendChild(c)}scheduleProgressSave(t){if(this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),t){this.persistProgress();return}this.saveTimer=setTimeout(()=>{this.saveTimer=null,this.persistProgress()},800)}async persistProgress(){if(this.payload.pages.length===0)return;let t=Date.now();try{let r=await this.client.saveProgress({bookId:this.payload.bookId,chapterId:this.payload.chapter.id,position:{kind:"pages",pageIndex:this.currentPage,totalPages:this.payload.pages.length,scrollRatio:this.effectiveMode()==="strip"?Math.round(this.currentScrollRatio*1e3)/1e3:0},updatedAt:t});this.payload.progress=r.progress,this.opts.onProgressSaved(r.progress),!r.accepted&&r.progress.position.kind==="pages"&&(this.remoteSyncNotice={chapterId:r.progress.chapterId,chapterTitle:r.progress.chapterTitle,pageIndex:r.progress.position.pageIndex},this.renderSyncBanner())}catch{}}};function Nn(e){return new At(e)}var Ln="device_reader_prefs_v1";function ii(){if(document.getElementById("openchamber-manga-styles"))return;let e=document.createElement("style");e.id="openchamber-manga-styles",e.textContent=`${bn}
${On}`,document.head.appendChild(e)}function ai(e){let t=document.documentElement,r=e.device,o=r?.formFactor==="phone"||!r&&window.innerWidth<=430,n=r?.pointer??(o?"coarse":"fine"),s=e.surface==="page";t.dataset.mangaFormFactor=r?.formFactor??(o?"phone":"desktop"),t.dataset.mangaPointer=n,t.dataset.mangaSurface=e.surface;let c=r?.insets??{top:0,right:0,bottom:0,left:0};return t.style.setProperty("--manga-inset-top",`${Math.max(0,Math.round(c.top))}px`),t.style.setProperty("--manga-inset-right",`${Math.max(0,Math.round(c.right))}px`),t.style.setProperty("--manga-inset-bottom",`${Math.max(0,Math.round(c.bottom))}px`),t.style.setProperty("--manga-inset-left",`${Math.max(0,Math.round(c.left))}px`),{isPhone:o,isPageSurface:s}}function Dn(e){return{quality:e?"saver":"balanced"}}function ci(e,t){if(!e||typeof e!="object"||Array.isArray(e))return t;let r=e;return{quality:r.quality==="saver"||r.quality==="balanced"||r.quality==="original"?r.quality:t.quality,...r.readingMode==="strip"||r.readingMode==="paged"?{readingMode:r.readingMode}:{},...typeof r.darkCanvas=="boolean"?{darkCanvas:r.darkCanvas}:{},...typeof r.spreadMode=="boolean"?{spreadMode:r.spreadMode}:{},...typeof r.stripMaxWidthPct=="number"&&Number.isFinite(r.stripMaxWidthPct)?{stripMaxWidthPct:Math.max(55,Math.min(100,Math.round(r.stripMaxWidthPct)))}:{}}}function di(){ii(),xn(document),bt.setLocale(navigator.language);let e=document.getElementById("root");if(!e)return;e.className="ext ext-container manga-app";let t=mr(),r=new Tt(t),o=!1,n=!1,s=!1,c=!1,d="loading",i=null,p=null,h=Dn(!1),E=null,m=null,_=null,v=null,X=null,y=null,I=0,M=()=>{m&&(m.dispose(),m=null),_&&(_.dispose(),_=null),v&&(v.dispose(),v=null,X=null),y&&(y.dispose(),y=null),e.replaceChildren()},B=g=>{M(),d="loading";let x=document.createElement("div");x.className="manga-center-state",y=wr(x,{label:g}),e.appendChild(x)},z=(g,x)=>{M(),d="error",E={title:g,body:x};let A=document.createElement("div");A.className="manga-center-state",y=Xe(A,{title:g,body:x,action:{label:l("\u91CD\u8BD5\u8FDE\u63A5"),onClick:()=>{ee()}}}),e.appendChild(A)},$=(g,x)=>{t.toast({kind:g,message:x}).catch(()=>{})},re=async()=>{let g=Dn(s);if(!n){h=g;return}try{let x=await t.storage.get(Ln,{scope:"device"});h=ci(x,g)}catch{h=g}},oe=async g=>{if(h={...h,...g},!!n)try{await t.storage.set(Ln,{quality:h.quality,...h.readingMode?{readingMode:h.readingMode}:{},...h.darkCanvas!==void 0?{darkCanvas:h.darkCanvas}:{},...h.spreadMode!==void 0?{spreadMode:h.spreadMode}:{},...h.stripMaxWidthPct!==void 0?{stripMaxWidthPct:h.stripMaxWidthPct}:{}},{scope:"device"})}catch{}},V=g=>{if(i){let x=i.books.map(R=>R.id===g.bookId?{...R,progress:g}:R),A=x.filter(R=>R.progress!==null).sort((R,W)=>(W.progress?.updatedAt??0)-(R.progress?.updatedAt??0)).slice(0,6);i={...i,books:x,recent:A}}if(p&&p.book.id===g.bookId){let x=new Set(g.completedChapterIds);p={...p,progress:g,book:{...p.book,progress:g},chapters:p.chapters.map(A=>({...A,completed:x.has(A.id),lastPageIndex:typeof g.chapterPages[A.id]=="number"?g.chapterPages[A.id]:A.lastPageIndex}))}}},j=()=>{if(!i){ee();return}M(),d="library",m=new vt(e,r,i,{onOpenBook:g=>{T(g)},onContinueBook:g=>{C(g)},onToggleFavorite:g=>{Y(g)},onExcludeBook:async g=>{await F(g)},onRefresh:async()=>{try{let g=await r.rescan();i=g,m?.updateData(g)}catch(g){$("error",g instanceof Error?g.message:l("\u672A\u77E5\u9519\u8BEF"))}},onBootstrapReplaced:g=>{i=g},onToast:$})},F=async g=>{try{let x=await r.excludeBook(g.id);i=x.bootstrap,$("info",l("\u5DF2\u79FB\u51FA\u300C{title}\u300D\uFF0C\u53EF\u5728\u4E66\u5E93\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u52FE\u9009\u6062\u590D",{title:x.excludedTitle})),d==="detail"?(p=null,j()):m?.updateData(x.bootstrap)}catch(x){$("error",x instanceof Error?x.message:l("\u672A\u77E5\u9519\u8BEF"))}},Y=async g=>{try{let x=await r.updateBookMeta(g.id,{favorite:!g.favorite});if(i){let A=i.books.map(R=>R.id===g.id?{...R,favorite:x.bookPrefs.favorite===!0,bookPrefs:x.bookPrefs}:R);i={...i,books:A},m?.updateData(i)}}catch(x){$("error",x instanceof Error?x.message:l("\u672A\u77E5\u9519\u8BEF"))}},k=g=>{p=g,M(),d="detail";let x=i?.preferences??je;_=new xt(e,r,g,x,{onBack:()=>j(),onOpenChapter:(A,R)=>{P(g,A,R)},onUpdateBookPrefs:async A=>{try{let R=await r.updateBookMeta(g.book.id,A),W={...g,bookPrefs:R.bookPrefs,book:{...g.book,favorite:R.bookPrefs.favorite===!0,bookPrefs:R.bookPrefs}};p=W,i&&(i={...i,books:i.books.map(N=>N.id===g.book.id?W.book:N)}),_?.update(W,i?.preferences??je)}catch(R){$("error",R instanceof Error?R.message:l("\u672A\u77E5\u9519\u8BEF"))}},onToggleChapterRead:async(A,R)=>{try{let W=await r.saveProgress({bookId:g.book.id,chapterId:A.id,position:{kind:"pages",pageIndex:R?Math.max(0,(A.pageCount??1)-1):0,totalPages:A.pageCount??1},completed:R,updatedAt:Date.now(),force:!0});V(W.progress),p&&_?.update(p,i?.preferences??je)}catch(W){$("error",W instanceof Error?W.message:l("\u672A\u77E5\u9519\u8BEF"))}},onExcludeBook:async()=>{await F(g.book)}})},T=async g=>{let x=++I;B(g.title);try{let A=await r.getBookDetail(g.id);if(x!==I)return;if(A.chapters.length===1){let R=A.chapters[0],W=A.progress?.chapterId===R.id&&A.progress.position.kind==="pages"?A.progress.position.pageIndex:0,N=A.progress?.chapterId===R.id&&A.progress.position.kind==="pages"?A.progress.position.scrollRatio:0;await P(A,R,W,N);return}k(A)}catch(A){if(x!==I)return;$("error",A instanceof Error?A.message:l("\u52A0\u8F7D\u5931\u8D25")),j()}},C=async g=>{let x=++I;B(g.title);try{let A=await r.getBookDetail(g.id);if(x!==I)return;let R=A.progress,W=(R?A.chapters.find(Z=>Z.id===R.chapterId):null)??A.chapters[0];if(!W){k(A);return}let N=R?.chapterId===W.id&&R.position.kind==="pages"?R.position.pageIndex:0,Te=R?.chapterId===W.id&&R.position.kind==="pages"?R.position.scrollRatio:0;await P(A,W,N,Te)}catch(A){if(x!==I)return;$("error",A instanceof Error?A.message:l("\u52A0\u8F7D\u5931\u8D25")),j()}},P=async(g,x,A,R=0)=>{let W=++I;p=g,B(x.title);try{let N=await r.getChapterPages(x.id);if(W!==I)return;let Te=A,Z=R;N.progress&&N.progress.chapterId===x.id&&N.progress.position.kind==="pages"&&A===0&&(Te=N.progress.position.pageIndex,Z=N.progress.position.scrollRatio??0),M(),d="reader",X=g.book.id,v=Nn({container:e,client:r,payload:N,chapters:g.chapters,initialPageIndex:Te,initialScrollRatio:Z,bookPrefs:g.bookPrefs,globalPrefs:i?.preferences??je,devicePrefs:h,isPhone:s,isPageSurface:c,onBack:()=>{g.chapters.length>1&&p?k(p):j()},onSelectChapter:(Q,q)=>{let _e=(p??g).chapters.find(Fe=>Fe.id===Q);_e&&P(p??g,_e,q,0)},onUpdateBookPrefs:async Q=>{let q=await r.updateBookMeta(g.book.id,Q);p&&p.book.id===g.book.id&&(p={...p,bookPrefs:q.bookPrefs,book:{...p.book,bookPrefs:q.bookPrefs}}),i&&(i={...i,books:i.books.map(_e=>_e.id===g.book.id?{..._e,bookPrefs:q.bookPrefs}:_e)})},onUpdateGlobalPrefs:async Q=>{let q=await r.updatePreferences(Q);i&&(i={...i,preferences:q.preferences})},onUpdateDevicePrefs:oe,onProgressSaved:Q=>{V(Q)}})}catch(N){if(W!==I)return;$("error",N instanceof Error?N.message:l("\u52A0\u8F7D\u5931\u8D25")),g.chapters.length>1?k(g):j()}},ee=async()=>{B(l("\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026"));try{await re(),i=await r.bootstrap(),j()}catch(g){if(g instanceof fe&&(g.code==="NO_SERVICE"||g.code==="DISABLED")){z(l("\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743"),l("\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002"));return}z(l("\u52A0\u8F7D\u5931\u8D25"),g instanceof Error?g.message:l("\u672A\u77E5\u9519\u8BEF"))}};B(l("\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026")),t.onReady(g=>{_r(g,document.documentElement);let x=bt.setLocale(g.locale),A=ai(g);if(s=A.isPhone,c=A.isPageSurface,n=g.features?.deviceStorage===!0,r.configure({supportsBytes:g.features?.serviceBytes===!0,isPhone:s}),!o){o=!0,ee();return}v?.updateContext({isPhone:s,isPageSurface:c}),x&&(d==="library"?m?.rerender():d==="detail"?_?.rerender():d==="reader"?v?.rerender():d==="error"&&E&&z(E.title,E.body))}),t.onServiceEvent(g=>{if(g.topic!=="progress-updated"||!g.data||typeof g.data!="object"||Array.isArray(g.data))return;let x=g.data,A=typeof x.bookId=="string"?x.bookId:"",R=typeof x.chapterId=="string"?x.chapterId:"",W=typeof x.pageIndex=="number"?x.pageIndex:0,N=typeof x.updatedAt=="number"?x.updatedAt:0;!A||!R||(d==="reader"&&v&&X===A?v.notifyRemoteProgress(R,W,N):d==="library"&&o&&r.bootstrap().then(Te=>{i=Te,d==="library"&&m?.updateData(Te)}).catch(()=>{}))}),document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){v?.flushProgressNow();return}if(o&&d==="reader"&&X&&v){let g=X;r.getBookDetail(g).then(x=>{x.progress&&x.progress.position.kind==="pages"&&v?.notifyRemoteProgress(x.progress.chapterId,x.progress.position.pageIndex,x.progress.updatedAt)}).catch(()=>{})}})}di();})();
