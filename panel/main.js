"use strict";(()=>{var k="openchamber.sdk";var Ye="data-oc-scrolling",Pt=`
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
:hover, [${Ye}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${Ye}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${Ye}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${Ye}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function kt(e){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var Dn=`(${kt.toString()})(document);`;var m=class extends Error{code;constructor(t,r){super(r),this.name="HostRequestError",this.code=t}},te=(e,t=1024)=>{if(!e.trim()||e.length>t)throw new m("HOST_REJECTED",`Identity must contain 1 to ${t} characters.`)};var Kr=8e3,Wr=192e3,zr=12e4;var Gn=e=>{let t=[],r=0,o=0;return{push:n=>{for(t.push(n),o+=n.length;o-r>e&&t.length>1;){let s=t.shift();o-=s?.length??0,r=0}},pull:n=>{let s=0;for(;s<n.length&&t.length>0;){let c=t[0],d=Math.min(n.length-s,c.length-r);n.set(c.subarray(r,r+d),s),s+=d,r+=d,r>=c.length&&(t.shift(),o-=c.length,r=0)}n.fill(0,s)},clear:()=>{t.length=0,r=0,o=0},get size(){return o-r}}},jr=({isEnabled:e,envelope:t,nextId:r,send:o,postClose:n})=>{let s=null;return{open:async()=>{if(s)throw new m("HOST_REJECTED","The microphone is already open in this frame.");if(!e())throw new m("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let l=globalThis.AudioContext;if(!(l instanceof Function))throw new m("UNSUPPORTED","This frame has no Web Audio.");let h=new l;if(h.sampleRate<Kr||h.sampleRate>Wr)throw h.close().catch(()=>{}),new m("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let _=h.state==="suspended"?h.resume().catch(()=>{}):void 0,O=Gn(Math.round(h.sampleRate/4)),S=h.createScriptProcessor(1024,1,1);S.onaudioprocess=I=>O.pull(I.outputBuffer.getChannelData(0));let y=h.createMediaStreamDestination();S.connect(y);let $=new Set,H={queue:O,endedListeners:$,release:()=>{S.onaudioprocess=null,S.disconnect(),O.clear();for(let I of y.stream.getTracks())I.stop();h.close().catch(()=>{})}};s=H;try{let I=await o({...t,type:"microphone-open",id:r(),payload:{sampleRate:h.sampleRate}},zr);if(!I||!("opened"in I)||I.opened!==!0)throw new m("HOST_REJECTED","Host did not open the microphone.");if(await _,s!==H)throw new m("DISCONNECTED","The microphone closed while it was opening.")}catch(I){throw s===H&&(s=null),H.release(),n(),I}return{stream:y.stream,close:()=>{s===H&&(s=null,H.release(),n())},onEnded:I=>($.add(I),()=>{$.delete(I)})}},handleMessage:l=>{if(l.type==="microphone-audio"){s?.queue.push(l.payload.samples);return}let h=s;if(h){s=null,h.release();for(let _ of h.endedListeners)try{_(l.payload.reason)}catch(O){console.error(O)}}},release:()=>{s&&(n(),s.release(),s=null)}}};var Qr=/^[a-z][a-z0-9-]{0,39}$/;var qr=e=>Object(e)===e&&!Array.isArray(e),Mt=(e,t)=>Object.keys(e).every(r=>t.includes(r)),Jr=e=>String(e)===e&&e.length>=1&&e.length<=60,Yr=e=>String(e)===e&&e.length>=1&&e.length<=80,Zr=e=>{if(!Array.isArray(e)||e.length>4)return!1;let t=new Set;for(let r of e){if(!qr(r)||!Qr.test(r.id)||!Jr(r.label)||r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1||t.has(r.id))return!1;if(t.add(r.id),r.kind==="button"){if(!Mt(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!Mt(r,["kind","id","label","value","options","disabled"])||!Yr(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let o=new Set;for(let n of r.options){if(!qr(n)||!Mt(n,["value","label"])||!Yr(n.value)||!Jr(n.label)||o.has(n.value))return!1;o.add(n.value)}if(!o.has(r.value))return!1}return!0};var qn=1024*1024;var eo=["{id}","{segment}","{segments+}"];var Li=new Set(eo);var to=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var $i=new Set(to);var Ut=e=>"bytes"in e?e.bytes.byteLength:e.content.length,ro=(e,t)=>{if(e.path!==t.path||e.readOnly!==t.readOnly)return!1;if(e.encoding==="text"||t.encoding==="text")return e.encoding==="text"&&t.encoding==="text"&&e.content===t.content;if(e.bytes.byteLength!==t.bytes.byteLength)return!1;for(let r=0;r<e.bytes.byteLength;r+=1)if(e.bytes[r]!==t.bytes[r])return!1;return!0};var no=128,so=256,io=864e5,oo=(e,t)=>String(e)===e&&e.length>0&&e.length<=t,Nt=e=>e!=null&&Object(e)===e&&oo(e.providerID,no)&&oo(e.modelID,so),Yn=e=>!!(e&&"model"in e&&(e.model===null||Nt(e.model))),ao=(e,t,r,o)=>({pickModel:async(n={})=>{if(!o())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let s=n.current;if(s!==void 0&&!Nt(s))return r("HOST_REJECTED","current needs a providerID and a modelID.");let c=await e({channel:k,v:1,type:"pick-model",id:t(),payload:s?{current:{providerID:s.providerID,modelID:s.modelID}}:{}},io);return Yn(c)?c.model:r("HOST_REJECTED","Host did not return a model choice.")}});var Lt=120,Dt=500,Gt=128,co=e=>!!(e&&"delivered"in e&&(e.delivered===!0||e.delivered===!1&&"reason"in e&&e.reason==="extension-disabled")),lo=(e,t,r,o)=>({notify:async n=>{if(!o())return r("UNSUPPORTED","This host does not support extension notifications.");let s=n.title.trim();if(!s||s.length>Lt)return r("HOST_REJECTED",`Notification title must contain 1 to ${Lt} characters.`);let c={title:s};if(n.body!==void 0){let i=n.body.trim();if(!i||i.length>Dt)return r("HOST_REJECTED",`Notification body must contain 1 to ${Dt} characters.`);c.body=i}if(n.tag!==void 0){let i=n.tag.trim();if(!i||i.length>Gt)return r("HOST_REJECTED",`Notification tag must contain 1 to ${Gt} characters.`);c.tag=i}n.showWhenFocused!==void 0&&(c.showWhenFocused=n.showWhenFocused);let d=await e({channel:k,v:1,type:"notify",id:t(),payload:c});return co(d)?d:r("HOST_REJECTED","Host did not return a notification result.")}});var po=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var Qn=new Set(["prototype","constructor"]),Qe=e=>e!=null&&Object(e)!==e&&String(e)===e,Ht=e=>e===!0||e===!1,Zn=e=>Qe(e)||Number.isFinite(e)||Ht(e);var we=e=>Qe(e)&&po.test(e)&&!Qn.has(e);var uo=e=>{if(e==null||Array.isArray(e)||Object(e)!==e)return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},Me=e=>{if(!uo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);return t.length>32||!t.every(([r,o])=>"value"in o&&we(r)&&Zn(o.value))?!1:new TextEncoder().encode(JSON.stringify(e)).byteLength<=65536},Bt=e=>{if(!uo(e))return!1;let t=Object.entries(Object.getOwnPropertyDescriptors(e)).filter(([,r])=>r.enumerable);for(let[r,o]of t){if(!("value"in o))return!1;if(r==="options"){if(o.value!==void 0&&!Me(o.value))return!1}else if(r==="unset"){if(o.value!==void 0&&(!Array.isArray(o.value)||o.value.length>32||!o.value.every(n=>Qe(n)&&we(n))))return!1}else if(r==="replace"){if(o.value!==void 0&&!Ht(o.value))return!1}else return!1}return!0},es=e=>Array.isArray(e)&&e.length<=32&&e.every(t=>Qe(t)&&we(t)),Ze=e=>!!(e&&"kind"in e&&e.kind==="opencode-plugin-options"&&Me(e.options)&&es(e.secretsSet)&&(e.applied===void 0||Ht(e.applied)));var ho={channel:k,v:1},fo=e=>e.applied===void 0?{options:e.options,secretsSet:e.secretsSet}:{options:e.options,secretsSet:e.secretsSet,applied:e.applied},ts=e=>{if(Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype},rs=e=>Object(e)!==e&&String(e)===e,go=({send:e,nextId:t,refuse:r,hostSupportsOptions:o,emit:n})=>{let s=new Set,c=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let i=await e({...ho,type:"opencode-plugin-options-get",id:t()});return Ze(i)?fo(i):r("HOST_REJECTED","Host did not return OpenCode plugin options.")},setOpenCodePluginOptions:async(i,l)=>{if(!o())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Me(i))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:i};if(l!==void 0){if(l===null||Object(l)!==l||!ts(l))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let O=Object.entries(Object.getOwnPropertyDescriptors(l)).filter(([,S])=>S.enumerable);for(let[S,y]of O)if(!("value"in y)||S!=="unset"&&S!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");l.unset!==void 0&&(h.unset=l.unset),l.replace!==void 0&&(h.replace=l.replace)}if(!Bt(h))return r("HOST_REJECTED","Plugin options update is invalid.");let _=await e({...ho,type:"opencode-plugin-options-set",id:t(),payload:h});return Ze(_)?fo(_):r("HOST_REJECTED","Host did not return updated OpenCode plugin options.")},onOpenCodePluginOptions:i=>(s.add(i),c&&i(c),()=>{s.delete(i)})},push:({payload:i})=>{if(!Me(i.options)||!Array.isArray(i.secretsSet)||!i.secretsSet.every(h=>rs(h)&&we(h)))return;let l=i.applied===void 0?{options:i.options,secretsSet:i.secretsSet}:{options:i.options,secretsSet:i.secretsSet,applied:i.applied};c=l,n(s,l)},dispose:()=>{s.clear(),c=null}}};var Eo=(e,t)=>{let r=n=>{e.add(n);let s=t();return s&&n(s),()=>{e.delete(n)}};return{onReady:r,onLocale:n=>{let s=null;return r(c=>{c.locale!==s&&(s=c.locale,n(c.locale))})}}};var _o=/^[A-Za-z0-9_-]{1,80}$/;var mo=["left","right","top","bottom"];var So=(e,t=0,r={remaining:16e3})=>{if(--r.remaining<0||t>=32)return!1;if(e===null)return!0;let o=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let n of o)if(!So(n,t+1,r))return!1;return!0},Xt=e=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every(t=>/^(0|[1-9]\d*)$/.test(t)&&Number(t)<e.length)&&e.every(Xt);if(Object(e)===e){let t=Object.getPrototypeOf(e);return(t===null||t===Object.prototype)&&Object.values(e).every(Xt)}return String(e)===e||Number.isFinite(e)},$t=e=>{try{return String(e.id)!==e.id||!_o.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!mo.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!So(e.data)||!Xt(e.data)?!1:JSON.stringify(e.data).length<=16e3}catch{return!1}};var To=/^[0-9a-f]{7,64}$/i,bo=e=>To.test(e),Vt=255,xo=(e,t,r)=>({openSurface:(o,n)=>e({channel:k,v:1,type:"open-surface",id:t(),payload:n===void 0?{surfaceId:o}:{surfaceId:o,options:n}}),openCommit:o=>bo(o)?e({channel:k,v:1,type:"open-commit",id:t(),payload:{sha:o}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:o})=>{let n=o.trim();return!n||n.length>Vt?r(`Base must contain 1 to ${Vt} characters.`):e({channel:k,v:1,type:"open-walkthrough",id:t(),payload:{base:n}})}});var os=e=>e<=31||e>=127&&e<=159||e===1564||e===8206||e===8207||e>=8234&&e<=8238||e>=8294&&e<=8297,Oo=e=>{if(e===void 0||String(e)!==e)return;let t="";for(let o=0;o<e.length;o+=1){let n=e.charCodeAt(o);t+=os(n)?" ":e[o]}let r=t.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},Ao=e=>{if(!e.dirty)return{dirty:!1};let t=Oo(e.reason);return t?{dirty:!0,reason:t}:{dirty:!0}},Ro=e=>{let t=null,r=null,o=n=>{!e.canPost()||!e.isSupported()||r&&r.dirty===n.dirty&&r.reason===n.reason||(r={dirty:n.dirty,reason:n.reason},e.post({...e.envelope,type:"page-dirty",payload:n}))};return{report:n=>{if(!e.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let s=Ao(n);if(!e.hasReady()){t=s;return}o(s)},onReady:n=>{if(!n){t=null,r=null;return}if(t!==null){let s=t;t=null,o(s)}},dispose:()=>{t=null,r=null}}};var Kt=2e3;var yo=["file","directory","other","missing"],Wt=e=>!!(e&&"sessionId"in e),zt=e=>!!(e&&"sent"in e&&!("sessionId"in e));var et=500,tt=32e3,Co=16e3,Po=128,ko=200,rt=2e3,Io=16e3,wo=80,Mo=200,Uo=16e3;var No=2e3;var jt=2e4,ot=1024,nt=2e6;var st=64e3,it=8e3,qt=4e3;var Jt=96e4,ns=60*6e4;var Lo=999,Do=1e4,$e=500,at=1024,Yt=512,ct=2048,Ve=32,Qt=12e4,Go=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Ho=["stopped","starting","ready","failed"],ss=new Set(Go),Bo=e=>ss.has(e),Xo=e=>e&&Bo(e)?e:"HOST_REJECTED",Ue=e=>e===void 0?!1:e===null||e===!0||e===!1||String(e)===e?!0:Number(e)===e?Number.isFinite(e):Array.isArray(e)?e.every(Ue):Object(e)===e?Object.values(e).every(Ue):!1,$o=e=>Ue(e)&&JSON.stringify(e).length<=Uo,vo=e=>e?.trim().slice(0,Mo)??"",ve=e=>{let t=e.id.trim().slice(0,Po),r=e.title.trim().slice(0,ko),o=e.url.trim().slice(0,rt),n=e.text?.trim().slice(0,Io),s=e.author?.trim().slice(0,wo),c=e.kind==="pull"?"pull":"issue",d={providerId:e.providerId.trim(),id:t,title:r||t,url:o,kind:c};if(n&&(d.text=n),s&&(d.author=s),c==="pull"){let i=vo(e.branches?.head),l=vo(e.branches?.base);i&&l&&(d.branches={head:i,base:l})}return $o(e.data)&&(d.data=e.data),d},Zt=e=>{let t=ve(e);return e.projectId&&(t.projectId=e.projectId),e.navigation&&(t.navigation=e.navigation),e.worktree&&(t.worktree=e.worktree),t},er=e=>{let t={text:e.text.trim().slice(0,Co)};return e.send&&(t.send=!0),t},tr=e=>e===null||!Number.isFinite(e)?null:Math.min(Lo,Math.max(0,Math.round(e))),rr=e=>Number.isFinite(e)?Math.min(Do,Math.max(0,Math.ceil(e))):0;var Ne=e=>e.length>0&&e.length<=ot&&!e.includes("\0")&&!e.includes("\\");var Fe=e=>!e.startsWith("/")||e.includes("\0")||e.includes("\\")||e.includes("://")||e.length>No?!1:!e.split("/").some(r=>r==="."||r===".."),is=new Set(Ho),or=e=>!!(e&&"status"in e&&is.has(String(e.status))&&!("body"in e)),nr=e=>!!(e&&"content"in e&&String(e.content)===e.content),sr=e=>!!(e&&"written"in e&&e.written===!0),ir=e=>!!(e&&"entries"in e&&Array.isArray(e.entries)),as=new Set(yo),ar=e=>!!(e&&"kind"in e&&"size"in e&&as.has(String(e.kind))&&Number.isFinite(e.size)),cr=e=>!!(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),cs=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),ds=e=>Object(e)===e?e:null,Ft=e=>String(e)===e&&e.length>0,ls=e=>{if(!Ft(e.id))return null;if(e.ok===!0){let t={channel:k,v:1,type:"result",id:e.id,ok:!0};return Object(e.payload)===e.payload&&(t.payload=e.payload),t}return e.ok===!1&&Ft(e.error)?{channel:k,v:1,type:"result",id:e.id,ok:!1,error:e.error,code:Xo(Ft(e.code)?e.code:void 0)}:null},dr=e=>{let t=ds(e);return!t||t.channel!==k||t.v!==1?null:t.type==="result"?ls(t):!cs.has(String(t.type))||Object(t.payload)!==t.payload?null:t};var Vo=(e,t,r,o)=>{let n={channel:k,v:1},s=d=>d!==void 0&&(!d.trim()||d.length>1024),c=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:d=>s(d.sessionId)?r("HOST_REJECTED","Identity must contain 1 to 1024 characters."):d.sessionId!==void 0&&!o()?c():e({...n,type:"session-link",id:t(),payload:{...ve(d),sessionId:d.sessionId}}),sessionUnlink:({url:d,sessionId:i})=>{if(s(i))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!o())return c();let l=d.trim().slice(0,rt);return l?e({...n,type:"session-unlink",id:t(),payload:{url:l,sessionId:i}}):r("BAD_PATH","A link URL is required.")}}};var lr=67108864,Fo=3e5,dt=e=>!!(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),Ko=e=>!!(e&&"status"in e&&"bytes"in e&&Number.isInteger(e.status)&&e.bytes instanceof Uint8Array),Wo=(e,t,r,o,n)=>{async function s(c){if(!Fe(c.path))return o();let d=c.responseType==="bytes",i=c.bytes!==void 0||d;if(i&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(c.bytes!==void 0){if(!(c.bytes instanceof Uint8Array)||c.body!==void 0||c.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(c.bytes.byteLength>lr)return r("FILE_TOO_LARGE",`Bytes are over ${lr}.`)}let l={channel:k,v:1,type:"service-request",id:t(),payload:c},h=await(i?e(l,Fo):e(l));if(d){if(Ko(h))return h}else if(dt(h))return h;return r("HOST_REJECTED","Host service request result was empty.")}return s};var zo=e=>{if(!e||Object(e)!==e)return!1;let t=e;if(t.kind==="image"){let r=String(t.mime),o=String(t.dataUrl),n=t.background===null?null:String(t.background);return r===t.mime&&r.length>0&&o===t.dataUrl&&o.startsWith("data:")&&(n===null||n===t.background)}if(t.kind==="symbol"){let r=String(t.symbol),o=t.color===null?null:String(t.color);return r===t.symbol&&r.length>0&&(o===null||o===t.color)}return!1};var jo=(e,t,r,o)=>{let n={channel:k,v:1},s=async c=>{c.kind!=="projects"&&r(c.projectId);let d=await e({...n,type:"workspace-read",id:t(),payload:c});return!d||!("kind"in d)||!("state"in d)||d.kind!==c.kind?o("Host did not return workspace data."):d};return{listProjects:async()=>{let c=await s({kind:"projects"});return c.kind!=="projects"?o("Expected projects."):c},getProjectIcon:async c=>{r(c);let d=await e({...n,type:"project-icon",id:t(),payload:{projectId:c}});return zo(d)?d:o("Host did not return a project icon.")},listWorktrees:async c=>{let d=await s({kind:"worktrees",projectId:c});return d.kind!=="worktrees"?o("Expected worktrees."):d},listSessions:async c=>{let d=await s({kind:"sessions",projectId:c});return d.kind!=="sessions"?o("Expected sessions."):d}}};var Le={channel:k,v:1},pr=e=>Number.isSafeInteger(e)&&e>=0,qo=e=>Array.isArray(e.plans)&&Array.isArray(e.todos)&&pr(e.plansTotal)&&pr(e.todosTotal)&&(e.complete===!0||e.complete===!1)&&["ready","loading","error"].includes(e.state),Jo=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map;return{calls:{listKnowledge:async(d,i)=>{te(d,1024);let{plansOffset:l,todosOffset:h}=i??{};if([l,h].some(O=>O!==void 0&&!pr(O)))throw new m("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let _=await e({...Le,type:"knowledge-list",id:r(),payload:{projectId:d,plansOffset:l,todosOffset:h}});if(!_||!("kind"in _)||_.kind!=="knowledge"||_.projectId!==d||!qo(_))throw new m("HOST_REJECTED","Host did not return project knowledge.");return _},onKnowledge:async(d,i)=>{te(d,1024);let l=r(),h=()=>{!s.delete(l)||o()||t({...Le,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:l}})};s.set(l,_=>{_?.kind==="knowledge"&&_.projectId===d&&qo(_)&&i(_)});try{await e({...Le,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:l,projectId:d}})}catch(_){throw h(),_}return h},readKnowledgePlan:async(d,i)=>{te(d,1024),te(i,1024);let l=await e({...Le,type:"knowledge-read-plan",id:r(),payload:{projectId:d,planId:i}});if(!l||!("id"in l)||l.id!==i||!("title"in l)||String(l.title)!==l.title||!("body"in l)||String(l.body)!==l.body)throw new m("HOST_REJECTED","Host did not return a project plan.");return{id:l.id,title:l.title,body:l.body}},openKnowledgePlan:async(d,i)=>{te(d,1024),te(i,1024),await e({...Le,type:"knowledge-open-plan",id:r(),payload:{projectId:d,planId:i}})}},push:({payload:d})=>{let i=s.get(d.subscriptionId);i&&n([i],d.snapshot)},dispose:()=>{for(let d of s.keys())t({...Le,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:d}});s.clear()}}};var pt={channel:k,v:1},Yo=(e,t)=>!!(e&&"kind"in e&&e.kind==="workflow-runs"&&e.sessionId===t&&Array.isArray(e.runs)&&Number.isSafeInteger(e.runsTotal)&&e.runsTotal>=0&&(e.complete===!0||e.complete===!1)&&["loading","ready","error","unavailable"].includes(e.state)),Qo=({send:e,post:t,nextId:r,isDisposed:o,emit:n})=>{let s=new Map,c=i=>t({...pt,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:i}});return{calls:{listWorkflowRuns:async(i,l)=>{te(i,1024);let{runsOffset:h}=l??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new m("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let _=await e({...pt,type:"workflow-runs-list",id:r(),payload:{sessionId:i,runsOffset:h}});if(!Yo(_,i))throw new m("HOST_REJECTED","Host did not return workflow runs for that session.");return _},onWorkflowRuns:async(i,l)=>{te(i,1024);let h=r(),_=()=>{s.delete(h)&&!o()&&c(h)};s.set(h,{sessionId:i,listener:l});try{await e({...pt,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:h,sessionId:i}})}catch(O){throw _(),O}return _},openWorkflowRun:async(i,l)=>{te(i,1024),te(l,1024),await e({...pt,type:"workflow-run-open",id:r(),payload:{sessionId:i,runId:l}})}},push:({payload:i})=>{let l=s.get(i.subscriptionId);!l||!Yo(i.snapshot,l.sessionId)||(i.terminal===!0&&s.delete(i.subscriptionId),n([l.listener],i.snapshot))},dispose:()=>{for(let i of s.keys())c(i);s.clear()}}};var Zo=e=>{let t=Jo(e),r=Qo(e);return{calls:{...t.calls,...r.calls},push:o=>{o.type==="knowledge"?t.push(o):r.push(o)},dispose:()=>{t.dispose(),r.dispose()}}};var fs=e=>e==="any"||e==="me"||e==="created",gs=e=>e==="all"||e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",hr=(e,t,r)=>{let o=e.trim();if(!o||o.length>t)throw new m("HOST_REJECTED",`${r} must contain 1 to ${t} characters.`);return o},ur=(e,t,r)=>e===void 0?void 0:hr(e,t,r),Es=e=>{let t={},r=ur(e.query,Yt,"Query");r!==void 0&&(t.query=r);let o=ur(e.cursor,ct,"Cursor");o!==void 0&&(t.cursor=o);let n=ur(e.state,Ve,"State filter");if(n!==void 0&&(t.state=n),e.people!==void 0){if(!fs(e.people))throw new m("HOST_REJECTED",`Unknown people filter: ${String(e.people)}`);t.people=e.people}if(e.priority!==void 0){if(!gs(e.priority))throw new m("HOST_REJECTED",`Unknown priority filter: ${String(e.priority)}`);t.priority=e.priority}return e.containerId===null?t.containerId=null:e.containerId!==void 0&&(t.containerId=hr(e.containerId,at,"Container id")),t},_s=e=>e==="triage"||e==="backlog"||e==="todo"||e==="in-progress"||e==="done"||e==="canceled",ms=e=>e==="none"||e==="urgent"||e==="high"||e==="medium"||e==="low",Ss=e=>e==="project"||e==="board"||e==="sprint",he=(e,t)=>String(e)===e&&e.length>=1&&e.length<=t,Ke=(e,t)=>String(e)===e&&e.length<=t,Te=(e,t)=>e==null||Ke(e,t),Ts=e=>he(e,2048)&&/^https?:\/\//i.test(e)&&URL.canParse(e),en=e=>Object(e)===e&&!Array.isArray(e)&&Te(e.name,256)&&Te(e.avatarUrl,2048),bs=e=>Object(e)===e&&!Array.isArray(e)&&(e.id===null||he(e.id,1024))&&Ke(e.name,256)&&(e.category===null||_s(e.category)),xs=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&he(e.name,256)&&Te(e.color,32),Os=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&he(e.label,128)&&Ke(e.value,1024),As=e=>Object(e)===e&&!Array.isArray(e)&&Number.isInteger(e.total)&&e.total>=0&&Number.isInteger(e.done)&&e.done>=0&&(e.more===!0||e.more===!1),Rs=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&Te(e.key,64)&&he(e.name,256),vs=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&Te(e.key,64)&&he(e.name,256)&&(e.kind===void 0||Ss(e.kind))&&(e.parent===void 0||e.parent===null||Rs(e.parent)),ut=e=>Object(e)===e&&!Array.isArray(e)&&he(e.provider,256)&&he(e.id,1024)&&he(e.identifier,128)&&Ke(e.title,4096)&&Ts(e.url)&&(e.state===null||bs(e.state))&&(e.priority===void 0||e.priority===null||ms(e.priority))&&(e.labels===void 0||Array.isArray(e.labels)&&e.labels.length<=100&&e.labels.every(xs))&&(e.fields===void 0||Array.isArray(e.fields)&&e.fields.length<=20&&e.fields.every(Os))&&(e.assignee===void 0||e.assignee===null||en(e.assignee))&&(e.container===void 0||e.container===null||vs(e.container))&&(e.progress===void 0||e.progress===null||As(e.progress))&&Te(e.updatedAt,64)&&(e.parent===void 0||e.parent===null||ut(e.parent)),ys=e=>Object(e)===e&&!Array.isArray(e)&&he(e.id,1024)&&Ke(e.body,65536)&&Te(e.createdAt,64)&&(e.author===null||en(e.author)),Cs=e=>ut(e)&&Te(e.description,262144)&&(e.comments===void 0||Array.isArray(e.comments)&&e.comments.length<=100&&e.comments.every(ys))&&(e.children===void 0||Array.isArray(e.children)&&e.children.length<=100&&e.children.every(ut))&&(e.childrenMore===void 0||e.childrenMore===!0||e.childrenMore===!1),Ps=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&Array.isArray(e.items)&&e.items.length<=100&&e.items.every(ut)&&Te(e.cursor,ct)&&(e.hasMore===!0||e.hasMore===!1),ks=e=>Object(e)!==e||Array.isArray(e)?!1:e.connected===!1?!0:e.connected===!0&&(e.item===null||Cs(e.item)),Is=e=>Object(e)===e&&!Array.isArray(e)&&he(e.name,256)&&Array.isArray(e.stateFilters)&&e.stateFilters.length<=Ve&&e.stateFilters.every(t=>he(t,Ve))&&(e.people===!0||e.people===!1)&&(e.priority===!0||e.priority===!1),tn=(e,t)=>!e||!("op"in e)||!("result"in e)||t!==void 0&&e.op!==t?!1:e.op==="list"?Ps(e.result):e.op==="get"?ks(e.result):e.op==="filters"?Is(e.result):!1,fr=({envelope:e,nextId:t,send:r})=>{let o=async n=>{let s=await r({...e,type:"tracker",id:t(),payload:n});if(!tn(s,n.op))throw new m("HOST_REJECTED","Host did not return tracker data.");return s};return{list:async(n={})=>{let s=await o({op:"list",options:Es(n)});if(s.op!=="list")throw new m("HOST_REJECTED","Host did not return tracker items.");return s.result},get:async n=>{let s=await o({op:"get",id:hr(n,at,"Item id")});if(s.op!=="get")throw new m("HOST_REJECTED","Host did not return the tracker item.");return s.result},filters:async()=>{let n=await o({op:"filters"});if(n.op!=="filters")throw new m("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var rn=e=>"key"in e&&"metaKey"in e&&"ctrlKey"in e,ws=e=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s",on=()=>Promise.reject(new m("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),ht=()=>Promise.reject(new m("BAD_PATH",`File path must be 1 to ${ot} characters without NUL or backslash.`)),ft=e=>{if(e!==void 0){if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new m("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0}},N=e=>(e.value+=1,`oc-${e.value}`),_r=(e={})=>{let t=e.target??("window"in globalThis?window:null);if(!t)throw new m("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=e.acceptSource??(a=>a===t.parent),o=e.requestTimeoutMs??jt,n=e.trackerTimeoutMs??Qt,s=new Set,c=new Set,d=new Set,i=new Set,l=new Set,h=new Set,_=new Set,O=new Set,S=new Set,y=new Set,$=new Set,H=new Set,I=[],L=null,B=null,V=new Set,X=new Set,le=null,ue=null,Z=!1,J=new Map,pe=new Map,ce=new Map,v=!1,T={value:0},b=null,U=null,f=!1,R=!1,A=null,D=a=>a?{sessionId:a.id,phase:a.busy?"started":"completed"}:null,G=a=>{t.parent.postMessage(a,"*")},Y=()=>{v||t.parent===t||H.size===0||b?.features?.lateGenerateResults!==!0||G({channel:k,v:1,type:"generate-late-listen"})},F=(a,p)=>{for(let C of a)try{C(p)}catch(P){console.error(P)}},Ae=a=>{if(!(a instanceof MessageEvent)||!r(a.source))return;let p=dr(a.data);if(!p)return;if(p.type==="workspace"){let P=pe.get(p.payload.subscriptionId);P&&F([P],p.payload.snapshot);return}if(p.type==="shells"){let P=ce.get(p.payload.subscriptionId);P&&F([P],p.payload.snapshot);return}if(p.type==="knowledge"||p.type==="workflow-runs")return yt.push(p);if(p.type==="opencode-plugin-options")return Ct.push(p);if(p.type==="microphone-audio"||p.type==="microphone-ended"){Rt.handleMessage(p);return}if(p.type==="ready"){b=p.payload,U=D(p.payload.session),At.onReady(p.payload.features?.pageDirtyGuard===!0),F(s,p.payload),F(c,p.payload.directory),F(d,p.payload.session),U&&F(i,U),F(l,p.payload.connection),F(h,p.payload.settings),F(_,p.payload.item),p.payload.block&&F(O,p.payload.block),Y();return}if(p.type==="service-event"){F(S,p.payload);return}if(p.type==="generate-late"){H.size===0?I.push(p.payload):F(H,p.payload);return}if(p.type==="directory"){b&&(b={...b,directory:p.payload.directory}),F(c,p.payload.directory);return}if(p.type==="session"){b&&(b={...b,session:p.payload.session}),p.payload.session?U?.sessionId!==p.payload.session.id&&(U=D(p.payload.session)):U=null,F(d,p.payload.session);return}if(p.type==="session-lifecycle"){U=p.payload,F(i,p.payload);return}if(p.type==="connection"){b&&(b={...b,connection:p.payload.connection}),F(l,p.payload.connection);return}if(p.type==="settings"){b&&(b={...b,settings:p.payload.settings}),F(h,p.payload.settings);return}if(p.type==="item"){b&&(b={...b,item:p.payload.item}),F(_,p.payload.item);let P=a.ports[0];P?.postMessage(null),P?.close();return}if(p.type==="status-control-event"){F(y,p.payload);return}if(p.type==="popover-closed"){F($,p.payload);return}if(p.type==="action"){let P=Q=>{v||G({channel:k,v:1,type:"action-result",id:p.id,payload:Q})},ee=B;if(!ee){P({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>ee(p.payload)).then(()=>P({ok:!0}),Q=>{let de=(Q instanceof Error?Q.message:String(Q)).trim();P({ok:!1,error:(de||"Action failed.").slice(0,$e)})});return}if(p.type==="file-open"){let P=p.payload;if(ue&&ro(ue,P))return;ue=P,F(V,p.payload);return}if(p.type==="file-saved"){F(X,p.payload.version);return}if(p.type==="file-snapshot"){let P=de=>{v||G({channel:k,v:1,type:"file-snapshot-result",id:p.id,payload:de})},ee=de=>P({error:(de.trim()||"Could not read the edited file.").slice(0,$e)}),Q=le;if(!Q){ee("This extension does not edit files.");return}Promise.resolve().then(()=>Q(p.payload.purpose)).then(de=>{if(Ut(de)>2e7){ee(`The file is over ${2e7} ${"bytes"in de?"bytes":"characters"}.`);return}if(de.version.length>256){ee(`The snapshot version is over ${256} characters.`);return}P({snapshot:"bytes"in de?{bytes:de.bytes,version:de.version}:{content:de.content,version:de.version}})},de=>ee(de instanceof Error?de.message:String(de)));return}if(p.type==="resolve"){let P=Q=>{G({channel:k,v:1,type:"resolve-result",id:p.id,payload:Q})},ee=L;if(!ee){P({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>ee(p.payload)).then(Q=>P({item:Q?ve(Q):null}),Q=>{let de=(Q instanceof Error?Q.message:String(Q)).trim();P({error:(de||"Command failed.").slice(0,$e)})});return}let C=J.get(p.id);if(C){if(clearTimeout(C.timer),J.delete(p.id),p.ok){C.resolve(p.payload);return}C.reject(new m(p.code,p.error))}},W=(a,p=o)=>v||t.parent===t?Promise.reject(new m("HOST_UNAVAILABLE","No host frame. This page is not in an iframe.")):new Promise((C,P)=>{let ee=setTimeout(()=>{J.delete(a.id),P(new m("HOST_TIMEOUT","Host did not answer in time."))},p);J.set(a.id,{resolve:C,reject:P,timer:ee}),G(a)}),z=a=>W(a).then(()=>{}),K={channel:k,v:1},Ie=a=>{!v&&t.parent!==t&&G(a)},At=Ro({envelope:K,canPost:()=>!v&&t.parent!==t,hasReady:()=>b!==null,isSupported:()=>b?.features?.pageDirtyGuard===!0,post:Ie}),Dr=()=>Ie({...K,type:"file-save"}),Rt=jr({isEnabled:()=>b?.features?.microphone===!0,envelope:K,nextId:()=>N(T),send:W,postClose:()=>{!v&&t.parent!==t&&G({...K,type:"microphone-close",id:N(T)})}}),Gr=a=>{!rn(a)||!ws(a)||(a.preventDefault(),Dr())},Hr=a=>{!rn(a)||a.key!=="Escape"||b?.surface!=="popover"||!b.popover||(a.preventDefault(),Vr(b.popover.id,"escape").catch(()=>{}))},je=()=>{let a=b?.surface==="popover"?b.popover:void 0;if(!a)return;let p=f||R;A!==p&&(A=p,Fr(a.id,p).catch(()=>{}))},qe=()=>{b?.surface!=="popover"||f||(f=!0,je())},Br=a=>{b?.surface!=="popover"||a.relatedTarget!==null||!f||(f=!1,je())},Xr=()=>{b?.surface!=="popover"||R||(R=!0,je())},$r=()=>{b?.surface!=="popover"||!R||(R=!1,je())},vt=async(a,p)=>{a.kind!=="projects"&&te(a.projectId);let C=N(T);pe.set(C,p);try{await z({...K,type:"workspace-subscribe",id:N(T),payload:{subscriptionId:C,query:a}})}catch(P){throw pe.delete(C),v||G({...K,type:"workspace-unsubscribe",id:N(T),payload:{subscriptionId:C}}),P}return()=>{!pe.delete(C)||v||G({...K,type:"workspace-unsubscribe",id:N(T),payload:{subscriptionId:C}})}},Ln=async(a,p)=>{a.kind==="session"&&te(a.sessionId),a.kind==="project"&&te(a.projectId);let C=N(T);ce.set(C,p);try{await z({...K,type:"shells-subscribe",id:N(T),payload:{subscriptionId:C,scope:a}})}catch(P){throw ce.delete(C),v||G({...K,type:"shells-unsubscribe",id:N(T),payload:{subscriptionId:C}}),P}return()=>{!ce.delete(C)||v||G({...K,type:"shells-unsubscribe",id:N(T),payload:{subscriptionId:C}})}},Je=async a=>{if("key"in a&&(a.key.length===0||a.key.length>128))throw new m("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(a.op==="set"&&!Ue(a.value))throw new m("HOST_REJECTED","Storage values must be JSON.");if(a.op==="set"&&new TextEncoder().encode(JSON.stringify(a.value)).length>65536)throw new m("HOST_REJECTED","Storage value exceeds 64 KiB.");if(a.scope==="device"&&b?.features?.deviceStorage!==!0)throw new m("UNSUPPORTED","This host does not support device storage.");let p=await W({...K,type:"storage",id:N(T),payload:a});if(!p||!("storage"in p)||p.op!==a.op)throw new m("HOST_REJECTED","Host did not return storage data.");return p},Vr=(a,p)=>b?.features?.popovers!==!0&&!(b?.surface==="popover"&&b.popover?.id===a)?Promise.reject(new m("UNSUPPORTED","This host does not support popovers.")):z({...K,type:"popover-close",id:N(T),payload:p?{id:a,reason:p}:{id:a}}),Fr=(a,p)=>b?.features?.popovers!==!0&&!(b?.surface==="popover"&&b.popover?.id===a)?Promise.reject(new m("UNSUPPORTED","This host does not support popovers.")):z({...K,type:"popover-anchor",id:N(T),payload:{id:a,active:p}}),yt=Zo({send:W,post:G,emit:F,nextId:()=>N(T),isDisposed:()=>v}),Ct=go({send:W,emit:F,nextId:()=>N(T),refuse:(a,p)=>Promise.reject(new m(a,p)),hostSupportsOptions:()=>b?.features?.opencodePluginOptions===!0});return t.addEventListener("message",Ae),G({...K,type:"hello"}),t.addEventListener("keydown",Hr,!0),t.addEventListener("pointerover",qe),t.addEventListener("pointermove",qe),t.addEventListener("pointerout",Br),t.addEventListener("focus",Xr),t.addEventListener("blur",$r),{onAction:a=>(B=a,()=>{B===a&&(B=null)}),...jo(W,()=>N(T),te,a=>Promise.reject(new m("HOST_REJECTED",a))),onProjects:a=>vt({kind:"projects"},p=>{p.kind==="projects"&&a(p)}),onWorktrees:(a,p)=>vt({kind:"worktrees",projectId:a},C=>{C.kind==="worktrees"&&p(C)}),onSessions:(a,p)=>vt({kind:"sessions",projectId:a},C=>{C.kind==="sessions"&&p(C)}),onRunningShells:(a,p)=>Ln(a,p),...yt.calls,readShellOutput:async(a,p)=>{te(a,128);let C=p?.cursor;if(C!==void 0&&(!Number.isInteger(C)||C<0))throw new m("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let P=p?.tailBytes;if(P!==void 0&&(!Number.isInteger(P)||P<1||P>65536))throw new m("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${65536}.`);let Q=await W({...K,type:"shell-output",id:N(T),payload:{shellId:a,cursor:C,tailBytes:P}});if(!Q||typeof Q.output!="string"||!Number.isFinite(Q.cursor))throw new m("HOST_REJECTED","Host did not return shell output.");return Q},stopShell:async a=>{if(te(a,128),(await W({...K,type:"shell-stop",id:N(T),payload:{shellId:a}}))?.stopped!==!0)throw new m("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(a,p)=>{te(a),await z({...K,type:"open-session",id:N(T),payload:{sessionId:a,messageId:p?.messageId}})},storage:{get:async(a,p)=>{let C=ft(p),P={op:"get",key:a};C&&(P.scope=C);let ee=await Je(P);return ee.op==="get"&&ee.found?ee.value:void 0},set:async(a,p,C)=>{let P=ft(C),ee={op:"set",key:a,value:p};P&&(ee.scope=P),await Je(ee)},delete:async(a,p)=>{let C=ft(p),P={op:"delete",key:a};C&&(P.scope=C),await Je(P)},keys:async a=>{let p=ft(a),C={op:"keys"};p&&(C.scope=p);let P=await Je(C);if(P.op!=="keys")throw new m("HOST_REJECTED","Expected storage keys.");return P.keys}},...Eo(s,()=>b),onDirectory:a=>(c.add(a),b&&a(b.directory),()=>{c.delete(a)}),onSession:a=>(d.add(a),b&&a(b.session),()=>{d.delete(a)}),onSessionLifecycle:a=>(i.add(a),U&&a(U),()=>{i.delete(a)}),onConnection:a=>(l.add(a),b&&a(b.connection),()=>{l.delete(a)}),onSettings:a=>(h.add(a),b&&a(b.settings),()=>{h.delete(a)}),onItem:a=>(_.add(a),b&&a(b.item),()=>{_.delete(a)}),onBlock:a=>(O.add(a),b?.block&&a(b.block),()=>{O.delete(a)}),onServiceEvent:a=>(S.add(a),()=>{S.delete(a)}),onStatusControl:a=>(y.add(a),()=>{y.delete(a)}),onPopoverClosed:a=>($.add(a),()=>{$.delete(a)}),setStatusControls:a=>b?.features?.statusControls!==!0?Promise.reject(new m("UNSUPPORTED","This host does not support status controls.")):Zr(a)?z({...K,type:"status-controls",id:N(T),payload:{controls:a}}):Promise.reject(new m("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options.")),openPopover:a=>b?.features?.popovers!==!0?Promise.reject(new m("UNSUPPORTED","This host does not support popovers.")):$t(a)?z({...K,type:"popover-open",id:N(T),payload:a}):Promise.reject(new m("HOST_REJECTED","Popover requests need bounded geometry and JSON data.")),closePopover:Vr,setPopoverAnchorActive:Fr,onResolve:a=>(L=a,()=>{L===a&&(L=null)}),toast:a=>{let p=a.message.trim();return!p||p.length>et?Promise.reject(new m("HOST_REJECTED",`Toast message must contain 1 to ${et} characters.`)):a.copy&&a.copy!==!0&&(!a.copy.text.length||a.copy.text.length>tt)?Promise.reject(new m("HOST_REJECTED",`Toast copy text must contain 1 to ${tt} characters.`)):z({channel:k,v:1,type:"toast",id:N(T),payload:{...a,message:p}})},openUrl:a=>z({channel:k,v:1,type:"open-url",id:N(T),payload:{url:a}}),...xo(z,()=>N(T),a=>Promise.reject(new m("HOST_REJECTED",a))),answerBlock:a=>z({channel:k,v:1,type:"block-answer",id:N(T),payload:{text:a.trim().slice(0,Kt)}}),writeClipboard:a=>z({channel:k,v:1,type:"clipboard-write",id:N(T),payload:{text:a}}),compose:a=>z({channel:k,v:1,type:"compose",id:N(T),payload:a}),attach:a=>z({channel:k,v:1,type:"attach",id:N(T),payload:ve(a)}),startSession:async a=>{a.projectId!==void 0&&te(a.projectId);let p=a.worktree;p&&p!==!0&&(p.kind==="existing"?te(p.directory):(p.name!==void 0&&te(p.name,200),p.baseBranch!==void 0&&te(p.baseBranch,200)));let C=await W({channel:k,v:1,type:"start-session",id:N(T),payload:Zt(a)},e.requestTimeoutMs??18e4);if(!Wt(C))throw new m("HOST_REJECTED","Host did not return a session.");return C},prompt:a=>W({channel:k,v:1,type:"prompt",id:N(T),payload:er(a)}).then(p=>{if(!zt(p))throw new m("HOST_REJECTED","Host did not return a prompt result.");return p}),...Vo(z,()=>N(T),(a,p)=>Promise.reject(new m(a,p)),()=>b?.features?.sessionLinks===!0),...ao(W,()=>N(T),(a,p)=>Promise.reject(new m(a,p)),()=>b?.features?.modelPicker===!0),...lo(W,()=>N(T),(a,p)=>Promise.reject(new m(a,p)),()=>b?.features?.notify===!0),...Ct.calls,close:()=>z({channel:k,v:1,type:"close",id:N(T)}),oauthStart:()=>z({channel:k,v:1,type:"oauth-start",id:N(T)}),oauthDisconnect:()=>z({channel:k,v:1,type:"oauth-disconnect",id:N(T)}),request:a=>(Fe(a.path)?W({channel:k,v:1,type:"request",id:N(T),payload:a}):on()).then(p=>{if(!dt(p))throw new m("HOST_REJECTED","Host request result was empty.");return p}),serviceRequest:Wo(W,()=>N(T),(a,p)=>Promise.reject(new m(a,p)),on,()=>b?.features?.serviceBytes===!0),serviceStatus:()=>W({channel:k,v:1,type:"service-status",id:N(T)}).then(a=>{if(!or(a))throw new m("HOST_REJECTED","Host did not return service status.");return a}),tracker:fr({envelope:K,nextId:()=>N(T),send:a=>W(a,n)}),readFile:a=>(Ne(a)?W({channel:k,v:1,type:"file-read",id:N(T),payload:{path:a}}):ht()).then(p=>{if(!nr(p))throw new m("HOST_REJECTED","Host did not return file content.");return p}),writeFile:(a,p)=>Ne(a)?p.length>nt?Promise.reject(new m("FILE_TOO_LARGE",`Content is over ${nt} characters.`)):W({channel:k,v:1,type:"file-write",id:N(T),payload:{path:a,content:p}}).then(C=>{if(!sr(C))throw new m("HOST_REJECTED","Host did not confirm the write.");return C}):ht(),listDir:a=>(Ne(a)?W({channel:k,v:1,type:"file-list",id:N(T),payload:{path:a}}):ht()).then(p=>{if(!ir(p))throw new m("HOST_REJECTED","Host did not return directory entries.");return p}),stat:a=>(Ne(a)?W({channel:k,v:1,type:"file-stat",id:N(T),payload:{path:a}}):ht()).then(p=>{if(!ar(p))throw new m("HOST_REJECTED","Host did not return file status.");return p}),generate:a=>{let p=a.prompt.trim(),C=a.system?.trim();if(p.length===0||p.length>st)return Promise.reject(new m("HOST_REJECTED",`Prompt must be 1 to ${st} characters.`));if(C!==void 0&&(C.length===0||C.length>it))return Promise.reject(new m("HOST_REJECTED",`System prompt must be 1 to ${it} characters.`));let P=a.maxOutputTokens===void 0?void 0:Math.min(qt,Math.max(1,Math.floor(a.maxOutputTokens)));if(P!==void 0&&!Number.isFinite(P))return Promise.reject(new m("HOST_REJECTED","maxOutputTokens must be a number."));let ee={prompt:p};return C!==void 0&&(ee.system=C),P!==void 0&&(ee.maxOutputTokens=P),W({channel:k,v:1,type:"generate",id:N(T),payload:ee},e.requestTimeoutMs??Jt).then(Q=>{if(!cr(Q))throw new m("HOST_REJECTED","Host did not return generated text.");return Q})},onLateGenerateResult:a=>{H.add(a);for(let p of I.splice(0))F([a],p);return Y(),()=>{H.delete(a)}},openMicrophone:Rt.open,setBadge:a=>z({channel:k,v:1,type:"badge",id:N(T),payload:{count:tr(a)}}),setHeight:a=>z({channel:k,v:1,type:"resize",id:N(T),payload:{height:rr(a)}}),onFileOpen:a=>(V.add(a),Z||(Z=!0,t.addEventListener("keydown",Gr,!0)),ue&&a(ue),()=>{V.delete(a)}),onFileSnapshot:a=>(le=a,()=>{le===a&&(le=null)}),onFileSaved:a=>(X.add(a),()=>{X.delete(a)}),reportFileChange:a=>Ie({...K,type:"file-change",payload:{dirty:a.dirty,edited:a.edited}}),requestFileSave:Dr,reportFileUnsupported:()=>Ie({...K,type:"file-unsupported"}),reportPageDirty:At.report,dispose:()=>{At.dispose();for(let a of pe.keys())G({...K,type:"workspace-unsubscribe",id:N(T),payload:{subscriptionId:a}});pe.clear();for(let a of ce.keys())G({...K,type:"shells-unsubscribe",id:N(T),payload:{subscriptionId:a}});ce.clear(),yt.dispose(),Ct.dispose(),Rt.release(),v=!0,L=null,B=null,le=null,V.clear(),X.clear(),Z&&t.removeEventListener("keydown",Gr,!0),t.removeEventListener("message",Ae),t.removeEventListener("keydown",Hr,!0),t.removeEventListener("pointerover",qe),t.removeEventListener("pointermove",qe),t.removeEventListener("pointerout",Br),t.removeEventListener("focus",Xr),t.removeEventListener("blur",$r);for(let a of J.values())clearTimeout(a.timer),a.reject(new m("HOST_UNAVAILABLE","Host client was disposed."));J.clear(),s.clear(),c.clear(),d.clear(),i.clear(),l.clear(),h.clear(),_.clear(),O.clear(),S.clear(),y.clear(),$.clear(),H.clear(),I.length=0}}};var an=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Ms=10*6e4,cc=new Set(an);var Us=10*6e4;var Ns=10*6e4;var Ls=10*6e4;var Ds=10*6e4;var cn=["none","agent","user"];var uc=new Set(cn);var Gs=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Hs=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],dn=(e,t)=>{t.style.colorScheme=e.mode;for(let[r,o]of Gs)t.style.setProperty(r,e.tokens[o]);for(let[r,o,n]of Hs){let s=e.tokens[n]??"";t.style.setProperty(r,s),t.style.setProperty(o,s)}t.style.setProperty("font-family",e.tokens.font),t.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),t.style.setProperty("line-height","1.45"),t.style.setProperty("color",e.tokens.foreground)},mr=(e,t)=>{dn(e.theme,t),t.dataset&&(t.dataset.ocSurface=e.surface,t.dataset.ocTheme=e.theme.mode)};var Bs={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},re=(e,t)=>`var(--${e}, var(--oc-${Bs[e]}, ${t}))`,xe=re("surface-background","transparent"),Et=re("surface-elevated","transparent"),Ge=re("surface-elevated-foreground","inherit"),Ee=re("surface-foreground","inherit"),se=re("surface-muted-foreground","gray"),Xs=re("surface-muted","transparent"),ye=re("interactive-border","currentColor"),ge=re("interactive-hover","transparent"),Ce=re("interactive-active","transparent"),Sr=re("interactive-selection","transparent"),Tr=re("interactive-selection-foreground","inherit"),be=re("primary","currentColor"),br=re("primary-text","inherit"),xr=re("error-text","inherit"),$s=re("font-sans","inherit"),Or=re("font-mono","monospace"),hn=re("radius","9px"),Ar=`calc(${hn} - 2px)`,ln=`calc(${hn} - 4px)`,ie=(e,t,r="transparent")=>`color-mix(in srgb, ${e} ${t}%, ${r})`,pn=`background-image: linear-gradient(${ge}, ${ge});`,Rr=(e,t="0.5px")=>`box-shadow: inset 0 0 0 ${t} ${e}, var(--oc-sdk-field-lift);`,vr="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",un="box-shadow: var(--oc-sdk-lit);",yr=`inset 0 0.5px 0 0 ${ie(Ee,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,Vs=`
:root {
  --oc-sdk-edge: ${ie(Ee,16)};
  --oc-sdk-field-bg: ${Et};
  --oc-sdk-raised-bg: ${xe};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${ie(Ee,14)};
  --oc-sdk-field-bg: ${ie(xe,50,Et)};
  --oc-sdk-raised-bg: ${Et};
  --oc-sdk-field-lift: ${yr};
  --oc-sdk-raised-lift: ${yr};
  --oc-sdk-lit: ${yr};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,gt=e=>{let t=re(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${t}; --oc-sdk-tone-text: ${re(`${e}-text`,"inherit")}; }`},g=e=>`calc(${e}rem / 14)`,Fs=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${g(8)}; height: ${g(32)}; padding: 0 ${g(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${g(6)}; height: ${g(28)}; padding: 0 ${g(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${g(4)}; height: ${g(24)}; padding: 0 ${g(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${g(14)}; height: ${g(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${g(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${g(32)}; padding: 0 ${g(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${g(8)} ${g(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${g(34)}; padding-right: ${g(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${g(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${g(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${g(24)}; height: ${g(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${g(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${g(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${g(28)}; padding: 0 ${g(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${g(2)}; min-width: ${g(160)}; max-width: calc(100vw - ${g(16)}); max-height: min(${g(320)}, calc(100vh - ${g(16)})); overflow: auto; padding: ${g(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${g(2)} ${g(2)} ${g(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${g(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${g(8)}; width: 100%; padding: ${g(6)} ${g(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${g(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${g(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${g(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${g(14)}; height: ${g(14)}; margin-top: ${g(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${g(36)}; height: ${g(20)}; --oc-sdk-thumb-travel: ${g(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${g(2)}; left: ${g(2)}; width: ${g(16)}; height: ${g(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${g(2)}; padding: ${g(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${g(6)}; height: ${g(28)}; padding: 0 ${g(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${g(1)} ${g(6)}; font-size: ${g(11)}; font-weight: 500; line-height: ${g(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${g(8)}; width: 100%; padding: ${g(6)} ${g(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${g(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${g(16)} ${g(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${g(4)}; padding: ${g(40)} ${g(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${g(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${g(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${g(16)}; height: ${g(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${g(12)}; height: ${g(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${g(12)}; padding: ${g(8)} ${g(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${g(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${g(8)}; width: 100%; margin: ${g(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${g(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${g(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${g(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${g(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${g(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${g(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${g(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${g(36)}; height: ${g(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${g(44)}; }
  .oc-sdk-check { min-height: ${g(36)}; padding: ${g(8)} 0; }
}
`,fn=`${Vs}
.oc-sdk { color: ${Ee}; font-family: ${$s}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${pn} }
.oc-sdk-mono { font-family: ${Or}; }
.oc-sdk-muted { color: ${se}; }
${gt("success")}${gt("warning")}${gt("error")}${gt("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${be}; --oc-sdk-tone-text: ${br}; }

.oc-sdk-btn { border-radius: ${Ar}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${ln}; }
.oc-sdk-btn[data-variant="default"] { color: ${br}; background: ${ie(be,10,xe)}; border-color: ${ie(be,12)}; ${un} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${ie(be,16,xe)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${ie(be,22,xe)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${Xs}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${Ce}, ${Ce}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${Ge}; ${vr} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${Ce}, ${Ce}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${ge}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${Ce}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${re("status-error","red")}; color: ${xr}; background: ${ie("var(--oc-sdk-tone)",7,xe)}; border-color: ${ie("var(--oc-sdk-tone)",12)}; ${un} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${ie("var(--oc-sdk-tone)",9,xe)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${ie("var(--oc-sdk-tone)",11,xe)}; box-shadow: none; }

.oc-sdk-field-note { color: ${se}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${xr}; }
.oc-sdk-input { border-radius: ${Ar}; background: var(--oc-sdk-field-bg); color: ${Ge}; ${Rr("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${se}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Rr(ie(Ee,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Rr(re("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Or}; }

.oc-sdk-search-icon { color: ${se}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${be}; }
.oc-sdk-search-clear { border-radius: ${ln}; color: ${se}; }
.oc-sdk-search-clear:hover { background: ${ge}; color: ${Ee}; }

.oc-sdk-trigger { border-radius: ${Ar}; background: var(--oc-sdk-raised-bg); color: ${Ge}; ${vr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${ge}, ${ge}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${Ce}, ${Ce}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${se}; }
.oc-sdk-trigger-chevron { color: ${se}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${Ge}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${Et}; background-clip: padding-box; color: ${Ge}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${ge}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Sr}; color: ${Tr}; }
.oc-sdk-option-check { color: ${Ee}; }
.oc-sdk-option[data-destructive="true"] { color: ${xr}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${ie(re("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${se}; }
.oc-sdk-popup-empty { color: ${se}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${ye}; border-radius: 4px; color: ${Ee}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${ie(Ee,60,ye)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${ye}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${xe}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${be}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${pn} }
.oc-sdk-check-desc { color: ${se}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${ie(Ee,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${se}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Ee}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Tr}; background: ${Sr}; border-color: ${ye}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Ge}; background: var(--oc-sdk-raised-bg); ${vr} }
.oc-sdk-tab-count { color: ${se}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${ie(Ee,6)}; color: ${se}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${ie("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${ge}; }
.oc-sdk-row[aria-selected="true"] { background: ${Sr}; color: ${Tr}; }
.oc-sdk-row-lead { font-family: ${Or}; color: ${se}; }
.oc-sdk-row-sub { color: ${se}; }
.oc-sdk-row-meta { color: ${se}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${se}; }

.oc-sdk-empty-body { color: ${se}; }

.oc-sdk-spinner { color: ${se}; }
.oc-sdk-spinner-ring { border-color: ${ye}; border-top-color: ${be}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${ie("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${se}; }

.oc-sdk-separator { color: ${se}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${ie(ye,40)}; }

.oc-sdk-progress-label { color: ${se}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${ie(Ee,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${be}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${re("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${re("success-text","inherit")}; }

.oc-sdk-text a { color: ${br}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${ie(ye,60)}; }
`,oe=`
${Pt}
${Fs}
${fn}`;var gn="oc-sdk-ui-style",He=e=>{for(;e.firstChild;)e.removeChild(e.firstChild)},ne=e=>{let t=document.getElementById(gn);if(t instanceof HTMLStyleElement){t.textContent!==e&&(t.textContent=e);return}kt(document);let r=document.createElement("style");r.id=gn,r.textContent=e,document.head.appendChild(r)},M=(e,t)=>{let r=document.createElement(e);return t&&(r.className=t),r},_e=e=>{let t=M("button",e);return t.type="button",t},ae=(e,t)=>{let r=t??"";e.textContent!==r&&(e.textContent=r)},Oe=(e,t,r)=>{r==null||r===""?e.removeAttribute(t):e.getAttribute(t)!==r&&e.setAttribute(t,r)},En=(e,t)=>{let r=o=>{o.target instanceof Node&&e.contains(o.target)||t()};return document.addEventListener("pointerdown",r,!0),()=>{document.removeEventListener("pointerdown",r,!0)}};var Ks=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},j=(e,t)=>{ne(oe);let r=t,o=_e("oc-sdk oc-sdk-btn"),n=Ks(),s=document.createElement("span");o.append(s),e.append(o);let c=()=>{o.dataset.variant=r.variant??"default",o.dataset.size=r.size??"default",o.disabled=!!r.disabled||!!r.loading,o.dataset.loading=r.loading?"true":"false",o.setAttribute("aria-busy",r.loading?"true":"false"),r.loading&&n.parentNode!==o?o.prepend(n):!r.loading&&n.parentNode===o&&n.remove(),ae(s,r.label)},d=()=>{r.disabled||r.loading||r.onClick()};return o.addEventListener("click",d),c(),{update:i=>{r={...r,...i},c()},dispose:()=>{o.removeEventListener("click",d),o.remove()}}};var _t=(e,t)=>{ne(oe);let r=t,o=M("label","oc-sdk oc-sdk-field"),n=M("span","oc-sdk-field-label"),s=r.multiline?M("textarea","oc-sdk-input"):M("input","oc-sdk-input"),c=M("span","oc-sdk-field-note");o.append(n,s,c),e.append(o);let d=()=>{ae(n,r.label),n.hidden=!r.label,s instanceof HTMLInputElement?s.type=r.password?"password":"text":s.rows=r.rows??3,s.value!==r.value&&(s.value=r.value),s.disabled=!!r.disabled,Oe(s,"placeholder",r.placeholder),s.dataset.mono=r.mono?"true":"false";let l=!!r.error;o.dataset.invalid=l?"true":"false",s.setAttribute("aria-invalid",l?"true":"false");let h=r.error??r.helper??"";ae(c,h),c.hidden=h===""},i=()=>{r.onChange(s.value)};return s.addEventListener("input",i),d(),{update:l=>{r={...r,...l},d()},dispose:()=>{s.removeEventListener("input",i),o.remove()}}};var _n="http://www.w3.org/2000/svg",Ws={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},me=(e,t,r)=>{let o=document.createElementNS(_n,"svg");o.setAttribute("viewBox","0 0 24 24"),o.setAttribute("width",String(t)),o.setAttribute("height",String(t)),o.style.width=g(t),o.style.height=g(t),o.setAttribute("aria-hidden","true"),o.setAttribute("fill","currentColor"),r&&o.setAttribute("class",r);let n=document.createElementNS(_n,"path");return n.setAttribute("d",Ws[e]),o.append(n),o};var Cr=(e,t)=>{ne(oe);let r=t,o=M("div","oc-sdk oc-sdk-search"),n=M("input","oc-sdk-input");n.type="text",n.spellcheck=!1,n.autocomplete="off",n.setAttribute("role","searchbox");let s=_e("oc-sdk-search-clear");s.append(me("close",14)),s.tabIndex=-1,o.append(me("search",16,"oc-sdk-search-icon"),n,s),e.append(o);let c=()=>{let h=r.placeholder??"Search";Oe(n,"placeholder",h),n.setAttribute("aria-label",r.label??h),s.setAttribute("aria-label","Clear search"),n.value!==r.value&&(n.value=r.value),o.dataset.active=r.value.trim()===""?"false":"true"},d=()=>{r.value!==""&&r.onChange(""),n.focus()},i=()=>{r.onChange(n.value)},l=h=>{h.key==="Escape"&&n.value!==""&&(h.preventDefault(),d())};return n.addEventListener("input",i),n.addEventListener("keydown",l),s.addEventListener("click",d),c(),r.autofocus&&n.focus(),{update:h=>{r={...r,...h},c()},dispose:()=>{n.removeEventListener("input",i),n.removeEventListener("keydown",l),s.removeEventListener("click",d),o.remove()}}};var Pe=(e,t="vertical")=>{let[r,o]=t==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];return e.key===r||e.ctrlKey&&e.key.toLowerCase()==="n"?"next":e.key===o||e.ctrlKey&&e.key.toLowerCase()==="p"?"previous":e.key==="Home"?"first":e.key==="End"?"last":null},Be=(e,t,r)=>{let o=e.filter(i=>!i.disabled);if(o.length===0)return null;let n=o[0],s=o[o.length-1];if(r==="first"||!n||!s)return n?.id??null;if(r==="last")return s.id;let c=o.findIndex(i=>i.id===t);return c===-1?r==="next"?n.id:s.id:o[Math.min(o.length-1,Math.max(0,c+(r==="next"?1:-1)))]?.id??null};var mn=(e,t)=>`${e}-${t??""}`,Pr=(e,t,r,o)=>{let n=_e("oc-sdk-option");n.id=mn(e,r.id),n.setAttribute("role",t),n.tabIndex=-1,n.disabled=!!r.disabled,t==="option"&&n.setAttribute("aria-selected",r.selected?"true":"false"),n.dataset.destructive=r.destructive?"true":"false";let s=M("span","oc-sdk-option-label");if(s.textContent=r.label,n.append(s),r.hint){let c=M("span","oc-sdk-option-hint");c.textContent=r.hint,n.append(c)}if(t==="option"){n.dataset.mark="check";let c=M("span","oc-sdk-option-check");c.append(me("check",14)),n.append(c)}return n.addEventListener("pointerenter",o.hover),n.addEventListener("click",o.pick),n},kr=(e,t,r,o)=>{let n=mn(r,o);for(let s of Array.from(e.children))s instanceof HTMLElement&&s.classList.contains("oc-sdk-option")&&(s.dataset.active=s.id===n?"true":"false");Oe(t,"aria-activedescendant",o?n:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var zs=(e,t)=>{let r=t.getBoundingClientRect();e.style.minWidth=`${Math.round(r.width)}px`,e.style.left=`${Math.round(r.left)}px`,e.style.top=`${Math.round(r.bottom+4)}px`;let o=e.offsetHeight,n=window.innerHeight-r.bottom-8;o>n&&r.top-8>n&&(e.style.top=`${Math.max(8,Math.round(r.top-4-o))}px`);let s=r.left+e.offsetWidth-window.innerWidth+8;s>0&&(e.style.left=`${Math.max(8,Math.round(r.left-s))}px`)},Ir=(e,t,r,o)=>{e.append(r),zs(r,t);let n=En(e,o),s=()=>{o()},c=d=>{d.target instanceof Node&&r.contains(d.target)||o()};return window.addEventListener("resize",s),window.addEventListener("scroll",c,!0),()=>{n(),window.removeEventListener("resize",s),window.removeEventListener("scroll",c,!0),r.remove()}};var Sn=(e,t)=>{let r=t.trim().toLowerCase();return r?e.filter(o=>o.label.toLowerCase().includes(r)||o.id.toLowerCase().includes(r)):[...e]},js=0,Se=(e,t)=>{ne(oe);let r=t,o=`oc-sdk-select-${js+=1}`,n=M("div","oc-sdk oc-sdk-select"),s=M("span","oc-sdk-field-label");s.id=`${o}-label`;let c=_e("oc-sdk-trigger");c.setAttribute("aria-haspopup","listbox"),c.setAttribute("aria-labelledby",s.id);let d=M("span","oc-sdk-trigger-value");c.append(d,me("chevron",14,"oc-sdk-trigger-chevron")),n.append(s,c),e.append(n);let i="",l=null,h=null,_=M("div","oc-sdk oc-sdk-popup"),O=M("div","oc-sdk-popup-search"),S=M("input","oc-sdk-input");S.type="text",S.autocomplete="off",O.append(S);let y=M("div");y.setAttribute("role","listbox"),y.tabIndex=-1,_.append(y);let $=()=>Sn(r.options,r.searchable?i:""),H=()=>r.searchable?S:y,I=v=>{l=v,kr(y,H(),o,v)},L=()=>{He(y);let v=$();if(v.length===0){let T=M("div","oc-sdk-popup-empty");T.textContent="No matches",y.append(T)}for(let T of v)y.append(Pr(o,"option",{...T,selected:T.id===r.value},{hover:()=>I(T.id),pick:()=>X(T.id)}));I(v.some(T=>T.id===l)?l:v[0]?.id??null)},B=()=>{let v=h;h=null,v?.(),i="",S.value="",c.setAttribute("aria-expanded","false")},V=()=>{h||r.disabled||(l=r.value,S.placeholder=r.searchPlaceholder??"Search",r.searchable?_.prepend(O):O.remove(),L(),h=Ir(n,c,_,B),c.setAttribute("aria-expanded","true"),H().focus())},X=v=>{B(),c.focus(),v!==r.value&&r.onChange(v)},le=()=>{h?B():V()},ue=v=>{!h&&Pe(v)&&(v.preventDefault(),V())},Z=v=>{let T=Pe(v);T?(v.preventDefault(),I(Be($(),l,T))):v.key==="Enter"?(v.preventDefault(),l&&X(l)):v.key==="Escape"?(v.preventDefault(),B(),c.focus()):r.searchable&&v.target!==S&&v.key.length===1&&!v.ctrlKey&&!v.metaKey&&S.focus()},J=()=>{i=S.value,L()},pe=v=>{h&&!(v.relatedTarget instanceof Node&&n.contains(v.relatedTarget))&&B()},ce=()=>{ae(s,r.label),s.hidden=!r.label;let v=r.options.find(T=>T.id===r.value);ae(d,v?.label??r.placeholder??"Select"),d.dataset.empty=v?"false":"true",c.disabled=!!r.disabled,h&&L()};return c.addEventListener("click",le),c.addEventListener("keydown",ue),_.addEventListener("keydown",Z),S.addEventListener("input",J),n.addEventListener("focusout",pe),ce(),{update:v=>{r={...r,...v},ce()},dispose:()=>{B(),c.removeEventListener("click",le),c.removeEventListener("keydown",ue),_.removeEventListener("keydown",Z),S.removeEventListener("input",J),n.removeEventListener("focusout",pe),n.remove()}}};var qs=(e,t,r)=>{ne(oe);let o=t,n=_e("oc-sdk oc-sdk-check");n.setAttribute("role",r);let s=M("span",r==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");r==="checkbox"&&s.append(me("check",12));let c=M("span","oc-sdk-check-text"),d=M("span","oc-sdk-check-label"),i=M("span","oc-sdk-check-desc");c.append(d,i),n.append(s,c),e.append(n);let l=()=>{n.setAttribute("aria-checked",o.checked?"true":"false"),n.disabled=!!o.disabled,ae(d,o.label),ae(i,o.description),i.hidden=!o.description},h=()=>{o.disabled||o.onChange(!o.checked)};return n.addEventListener("click",h),l(),{update:_=>{o={...o,..._},l()},dispose:()=>{n.removeEventListener("click",h),n.remove()}}};var mt=(e,t)=>qs(e,t,"switch");var Xe=(e,t)=>{ne(oe);let r=t,o=M("div","oc-sdk oc-sdk-empty"),n=M("h2","oc-sdk-empty-title"),s=M("p","oc-sdk-empty-body"),c=M("div","oc-sdk-empty-action");o.append(n,s,c),e.append(o);let d=null,i=()=>{if(ae(n,r.title),ae(s,r.body),s.hidden=!r.body,c.hidden=!r.action,!r.action){d?.dispose(),d=null;return}let l={label:r.action.label,onClick:r.action.onClick};d?d.update(l):d=j(c,{...l,variant:"outline",size:"sm"})};return i(),{update:l=>{r={...r,...l},i()},dispose:()=>{d?.dispose(),d=null,o.remove()}}};var wr=(e,t={})=>{ne(oe);let r=t,o=M("span","oc-sdk oc-sdk-spinner");o.setAttribute("role","status");let n=M("span","oc-sdk-spinner-ring");n.setAttribute("aria-hidden","true");let s=M("span");o.append(n,s),e.append(o);let c=()=>{o.dataset.size=r.size??"default",ae(s,r.label),s.hidden=!r.label,o.setAttribute("aria-label",r.label??"Loading")};return c(),{update:d=>{r={...r,...d},c()},dispose:()=>{o.remove()}}};var We=(e,t)=>{ne(oe);let r=t,o=M("div","oc-sdk oc-sdk-banner"),n=M("div","oc-sdk-banner-text"),s=M("div","oc-sdk-banner-title"),c=M("div","oc-sdk-banner-body"),d=M("div","oc-sdk-banner-action");n.append(s,c),o.append(n,d),e.append(o);let i=null,l=()=>{if(o.dataset.tone=r.tone,o.setAttribute("role",r.tone==="error"||r.tone==="warning"?"alert":"status"),ae(s,r.title),ae(c,r.body),c.hidden=!r.body,d.hidden=!r.action,!r.action){i?.dispose(),i=null;return}let h={label:r.action.label,onClick:r.action.onClick};i?i.update(h):i=j(d,{...h,variant:"outline",size:"xs"})};return l(),{update:h=>{r={...r,...h},l()},dispose:()=>{i?.dispose(),i=null,o.remove()}}};var Tn=`/* Shared foundation for OpenChamber extensions. Colors and fonts belong to the host. */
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
`;function bn(e=document){let t=e.documentElement;if(t.hasAttribute("data-oc-scrollbar-activity"))return;t.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;e.addEventListener("scroll",o=>{let n=o.target===e?t:o.target;if(!(n instanceof Element))return;n.hasAttribute("data-oc-scrolling")||n.setAttribute("data-oc-scrolling","");let s=r.get(n);s!==void 0&&clearTimeout(s),r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var ze={defaultMode:"strip",defaultDirection:"rtl",defaultFit:"width",stripMaxWidthPct:86,darkCanvas:!0,preloadCount:2};var O_=new Intl.Collator(void 0,{numeric:!0,sensitivity:"base"});function Mr(e){if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return"image/jpeg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return"image/png";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return"image/webp";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return"image/gif";if(e.length>=2&&e[0]===66&&e[1]===77)return"image/bmp";if(e.length>=12&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112){let t=String.fromCharCode(e[8],e[9],e[10],e[11]);if(t==="avif"||t==="avis"||t==="mif1")return"image/avif"}return null}function ke(e){return!Number.isFinite(e)||e<0?"0 B":e<1024?`${Math.round(e)} B`:e<1024*1024?`${(e/1024).toFixed(e<10*1024?1:0)} KB`:e<1024*1024*1024?`${(e/(1024*1024)).toFixed(1)} MB`:`${(e/(1024*1024*1024)).toFixed(2)} GB`}var fe=class extends Error{code;status;constructor(t,r,o){super(o),this.name="ClientApiError",this.code=t,this.status=r}};function Qs(e){let t=atob(e),r=new ArrayBuffer(t.length),o=new Uint8Array(r);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o}function xn(e,t){try{let r=JSON.parse(e);return new fe(r.code||`HTTP_${t}`,t,r.error||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}catch{return new fe(`HTTP_${t}`,t,e.slice(0,200)||`\u8BF7\u6C42\u5931\u8D25 (${t})`)}}function Ur(e){return e instanceof fe?e:e instanceof m?new fe(e.code,503,e.message):e instanceof Error?new fe("CLIENT_ERROR",500,e.message):new fe("CLIENT_ERROR",500,"\u672A\u77E5\u9519\u8BEF")}var St=class{host;supportsBytes=!0;maxConcurrent=3;pageCacheCap=24;coverCacheCap=64;activeCount=0;pageGeneration=1;queue=[];queuedByKey=new Map;inFlightByKey=new Map;pageBytesCache=new Map;coverBytesCache=new Map;livePageUrls=new Map;liveCoverUrls=new Map;constructor(t){this.host=t}configure(t){this.supportsBytes=t.supportsBytes,this.maxConcurrent=t.isPhone?2:3,this.pageCacheCap=t.isPhone?12:24,this.trimLru(this.pageBytesCache,this.pageCacheCap)}async requestJson(t,r,o={}){try{let n=await this.host.serviceRequest({method:t,path:r,...o.query?{query:o.query}:{},...o.body!==void 0?{body:JSON.stringify(o.body)}:{}});if(n.status<200||n.status>=300)throw xn(n.body,n.status);return JSON.parse(n.body)}catch(n){throw Ur(n)}}bootstrap(){return this.requestJson("GET","/api/bootstrap")}browse(t){return this.requestJson("GET","/api/fs/browse",{query:t?{path:t}:void 0})}addRoot(t,r){return this.requestJson("POST","/api/roots",{body:{path:t,...r?{label:r}:{}}})}removeRoot(t){return this.requestJson("DELETE","/api/roots",{query:{id:t}})}rescan(){return this.requestJson("POST","/api/library/rescan",{body:{}})}getBookDetail(t){return this.requestJson("GET","/api/books/detail",{query:{bookId:t}})}getChapterPages(t){return this.requestJson("GET","/api/chapters/pages",{query:{chapterId:t}})}saveProgress(t){return this.requestJson("PUT","/api/progress",{body:t})}updateBookMeta(t,r){return this.requestJson("PATCH","/api/books/meta",{body:{bookId:t,...r}})}updatePreferences(t){return this.requestJson("PATCH","/api/preferences",{body:t})}clearCache(t="all"){return this.clearMemoryCaches(),this.requestJson("POST","/api/cache/clear",{body:{scope:t}})}cancelPendingPages(){this.pageGeneration+=1;for(let t=this.queue.length-1;t>=0;t-=1){let r=this.queue[t];if(!r.isCover){this.queue.splice(t,1),this.queuedByKey.delete(r.key);let o=new fe("CANCELLED",0,"Cancelled");for(let n of r.waiters)n.reject(o)}}}async fetchBinaryEndpoint(t,r,o){try{if(this.supportsBytes){let d=await this.host.serviceRequest({method:"GET",path:t,query:r,responseType:"bytes"});if(d.status<200||d.status>=300){let l=new TextDecoder().decode(d.bytes);throw xn(l,d.status)}let i=Mr(d.bytes)??o;return{bytes:d.bytes,mime:i,byteLength:d.bytes.byteLength}}let n=await this.requestJson("GET",t,{query:{...r,encoding:"base64"}}),s=Qs(n.base64),c=Mr(s)??n.mime??o;return{bytes:s,mime:c,byteLength:s.byteLength}}catch(n){throw Ur(n)}}trimLru(t,r){for(;t.size>r;){let o=t.keys().next().value;if(o===void 0)break;t.delete(o)}}putCache(t,r,o){let n=t?this.coverBytesCache:this.pageBytesCache,s=t?this.coverCacheCap:this.pageCacheCap;n.has(r)&&n.delete(r),n.set(r,o),this.trimLru(n,s)}enqueue(t,r,o,n){let s=o?this.coverBytesCache:this.pageBytesCache,c=s.get(t);if(c)return s.delete(t),s.set(t,c),Promise.resolve(c);let d=this.inFlightByKey.get(t);if(d)return d;let i=this.queuedByKey.get(t);if(i)return r<i.priority&&(i.priority=r,this.sortQueue()),new Promise((h,_)=>{i.waiters.push({resolve:h,reject:_})});let l=this.pageGeneration;return new Promise((h,_)=>{let O={key:t,priority:r,generation:l,isCover:o,run:n,waiters:[{resolve:h,reject:_}]};this.queue.push(O),this.queuedByKey.set(t,O),this.sortQueue(),this.pump()})}sortQueue(){this.queue.sort((t,r)=>t.priority-r.priority)}pump(){for(;this.activeCount<this.maxConcurrent&&this.queue.length>0;){let t=this.queue.shift();if(this.queuedByKey.delete(t.key),!t.isCover&&t.generation!==this.pageGeneration){let o=new fe("CANCELLED",0,"Cancelled");for(let n of t.waiters)n.reject(o);continue}this.activeCount+=1;let r=t.run().then(o=>(this.putCache(t.isCover,t.key,o),o)).finally(()=>{this.activeCount-=1,this.inFlightByKey.delete(t.key),this.pump()});this.inFlightByKey.set(t.key,r),r.then(o=>{for(let n of t.waiters)n.resolve(o)},o=>{let n=Ur(o);for(let s of t.waiters)s.reject(n)})}}async loadPage(t,r,o,n,s=0){let c=`page:${t}:${r}:${o}`,d=await this.enqueue(c,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)),i=this.livePageUrls.get(c);return i||(i=URL.createObjectURL(new Blob([d.bytes],{type:d.mime})),this.livePageUrls.set(c,i)),{url:i,mime:d.mime,byteLength:d.byteLength,cacheKey:c}}preloadPage(t,r,o,n,s=1){let c=`page:${t}:${r}:${o}`;this.pageBytesCache.has(c)||this.enqueue(c,s,!1,()=>this.fetchBinaryEndpoint("/api/page",{chapterId:t,page:String(r),quality:o},n)).catch(()=>{})}releasePageUrl(t){let r=this.livePageUrls.get(t);r&&(URL.revokeObjectURL(r),this.livePageUrls.delete(t))}revokeAllPageUrls(){for(let t of this.livePageUrls.values())URL.revokeObjectURL(t);this.livePageUrls.clear()}async loadCover(t,r,o=360){let n=`cover:${t}:${r}:${o}`,s=await this.enqueue(n,2,!0,()=>this.fetchBinaryEndpoint("/api/cover",{bookId:t,w:String(o)},"image/webp")),c=this.liveCoverUrls.get(n);return c||(c=URL.createObjectURL(new Blob([s.bytes],{type:s.mime})),this.liveCoverUrls.set(n,c)),{url:c,mime:s.mime,byteLength:s.byteLength,cacheKey:n}}clearMemoryCaches(){this.cancelPendingPages(),this.revokeAllPageUrls();for(let t of this.liveCoverUrls.values())URL.revokeObjectURL(t);this.liveCoverUrls.clear(),this.pageBytesCache.clear(),this.coverBytesCache.clear()}dispose(){this.clearMemoryCaches()}};function Zs(e){return typeof e=="string"&&e.trim().toLowerCase().startsWith("zh")?"zh-CN":"en"}function ei(e,t){return t?e.replace(/\{([a-zA-Z0-9_]+)\}/g,(r,o)=>{let n=t[o];return n===void 0?r:String(n)}):e}function On(e){let t="zh-CN";return{setLocale:s=>{let c=Zs(s);return c===t?!1:(t=c,!0)},getLocale:()=>t,t:(s,c)=>{let d=t==="en"?e[s]??s:s;return ei(d,c)}}}var ti={"\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026":"Connecting to OpenChamber\u2026","\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026":"Loading manga library\u2026",\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743:"Local service is not running or not approved","\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002":"Please enable and approve the local service in OpenChamber Settings \u2192 Extensions \u2192 Manga, then retry.",\u91CD\u8BD5\u8FDE\u63A5:"Retry",\u6F2B\u753B\u4E66\u67B6:"Manga Library","\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026":"Search title or path\u2026",\u5168\u90E8:"All",\u6536\u85CF:"Favorites",\u6700\u8FD1\u9605\u8BFB:"Recent",\u540D\u79F0:"Title",\u6700\u8FD1\u66F4\u65B0:"Updated",\u5237\u65B0:"Refresh","\u5237\u65B0\u4E2D\u2026":"Refreshing\u2026",\u4E66\u5E93\u8BBE\u7F6E:"Library",\u7EE7\u7EED\u9605\u8BFB:"Continue Reading",\u5168\u90E8\u6F2B\u753B:"All Comics",\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"No manga folders added yet","\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002":"Add local folders on your OpenChamber host (image folders, CBZ, CBR, PDF). Both desktop and phone can stream and read.",\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55:"Add Folder",\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B:"No matching comics",\u6E05\u9664\u7B5B\u9009:"Clear filters","{count} \u8BDD":"{count} ch","{count} \u9875":"{count}p","\u7B2C {page}/{total} \u9875":"P{page}/{total}",\u5DF2\u8BFB\u5B8C:"Finished",\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406:"Library & Cache",\u8FD4\u56DE:"Back",\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55:"Configured Library Roots","\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09":"Folder path (supports ~/)","\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga":"e.g. ~/Comics or /Volumes/Manga","\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09":"Display name (optional)",\u6D4F\u89C8\u76EE\u5F55:"Browse",\u6DFB\u52A0:"Add","\u6DFB\u52A0\u4E2D\u2026":"Adding\u2026",\u79FB\u9664:"Remove",\u786E\u8BA4\u79FB\u9664:"Confirm Remove",\u53D6\u6D88:"Cancel","\u4EC5\u4ECE\u4E66\u5E93\u5217\u8868\u79FB\u9664\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u4EFB\u4F55\u6F2B\u753B\u6587\u4EF6\u3002":"Only removes the folder from the library list. No files on disk are ever deleted.",\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55:"Choose Library Folder",\u4E0A\u7EA7\u76EE\u5F55:"Parent",\u9009\u62E9\u5F53\u524D\u76EE\u5F55:"Select This Folder",\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939:"No subfolders here",\u65E0\u8BFB\u53D6\u6743\u9650:"No read permission","\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B":"Format & Tailscale Capabilities",\u5C01\u9762\u7F13\u5B58:"Covers",\u9875\u9762\u7F13\u5B58:"Pages","CBR \u7F13\u5B58":"CBR Unpack",\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58:"Clear All Cache","\u6E05\u7406\u4E2D\u2026":"Clearing\u2026",\u7F13\u5B58\u5DF2\u6E05\u7406:"Cache cleared","\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09":"Detected {count} unsupported files (e.g. .cb7 / .epub)","\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB":"Poppler (pdfinfo/pdftoppm) not found on host; install poppler to read PDF comics","\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)":"Optimizer: cwebp (WebP)","\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)":"Optimizer: sips (JPEG)","\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09":"Optimizer: none (original passthrough)",\u5F00\u59CB\u9605\u8BFB:"Start Reading",\u5DF2\u6536\u85CF:"Favorited",\u7AE0\u8282\u76EE\u5F55:"Chapters",\u6B63\u5E8F:"Asc",\u5012\u5E8F:"Desc",\u4EC5\u770B\u672A\u8BFB:"Unread Only",\u6807\u4E3A\u5DF2\u8BFB:"Mark Read",\u6807\u4E3A\u672A\u8BFB:"Mark Unread",\u5DF2\u8BFB:"Read",\u5728\u8BFB:"Reading",\u672A\u8BFB:"Unread",\u76EE\u5F55:"Chapters",\u8BBE\u7F6E:"Settings",\u4E0A\u4E00\u8BDD:"Prev Ch",\u4E0B\u4E00\u8BDD:"Next Ch",\u4E0A\u4E00\u9875:"Prev",\u4E0B\u4E00\u9875:"Next","\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09":"Quality (This Device)","\u7701\u6D41 1080w":"Saver 1080w","\u5747\u8861 1600w":"Balanced 1600w",\u539F\u56FE:"Original","Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002":"Saver 1080w is recommended over Tailscale on phone. Stored per device.","\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09":"Reading Mode (Book)",\u6761\u6F2B\u7AD6\u6ED1:"Vertical Strip",\u9875\u6F2B\u7FFB\u9875:"Paged","\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09":"Page Direction","\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)":"Right to Left (Manga)",\u4ECE\u5DE6\u5230\u53F3:"Left to Right",\u753B\u9762\u9002\u5E94:"Fit Mode",\u9002\u5E94\u5BBD\u5EA6:"Fit Width",\u9002\u5E94\u9AD8\u5EA6:"Fit Height",\u5B8C\u6574\u663E\u793A:"Contain","\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09":"Double-Page Spread (Wide)",\u6761\u6F2B\u5BBD\u5EA6:"Strip Width",\u6697\u8272\u9605\u8BFB\u80CC\u666F:"Dark Reader Canvas",\u5C40\u90E8\u653E\u5927:"Zoom","\u8FD8\u539F 1\xD7":"Reset 1\xD7",\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E:"End of Chapter","\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}":"Next: {title}",\u5DF2\u662F\u6700\u540E\u4E00\u8BDD:"Last Chapter",\u8FD4\u56DE\u76EE\u5F55:"Back to Chapters",\u52A0\u8F7D\u5931\u8D25:"Failed to load",\u91CD\u8BD5:"Retry","\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875":"Synced from another device: {chapter} P{page}",\u8DF3\u8F6C:"Jump",\u5FFD\u7565:"Dismiss",\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247:"No readable images found in this chapter","\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875":"Tap left: Next \xB7 Center: HUD \xB7 Right: Prev","\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875":"Tap left: Prev \xB7 Center: HUD \xB7 Right: Next",\u5173\u95ED:"Close",\u672A\u77E5\u9519\u8BEF:"Unknown error"},Tt=On(ti),u=Tt.t;var An=`/* openchamber-manga business layout and multi-device reader styles */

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

.manga-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.manga-sort-slot {
  min-width: 128px;
  flex: 1;
  max-width: 190px;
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

.manga-fav-btn {
  position: absolute;
  right: 5px;
  top: 5px;
  z-index: 3;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 0;
  background: rgba(15, 18, 24, 0.56);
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
`;function q(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var bt=class{root;client;callbacks;detail;globalPrefs;descending=!1;unreadOnly=!1;disposables=[];disposed=!1;constructor(t,r,o,n,s){this.root=t,this.client=r,this.detail=o,this.globalPrefs=n,this.callbacks=s,this.render()}update(t,r){this.detail=t,this.globalPrefs=r,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}resolveResumeTarget(){let t=this.detail.chapters;if(t.length===0)return null;let r=this.detail.progress;if(r){let o=t.find(n=>n.id===r.chapterId);if(o){let n=r.position.kind==="pages"?r.position.pageIndex:0;return{chapter:o,pageIndex:n}}}return{chapter:t[0],pageIndex:0}}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let{book:t,chapters:r,progress:o,bookPrefs:n}=this.detail,s=q("div","manga-view manga-detail");this.root.appendChild(s);let c=q("header","manga-topbar"),d=q("div"),i=j(d,{label:`\u2190 ${u("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>this.callbacks.onBack()});this.disposables.push(i),c.appendChild(d),c.appendChild(q("h1","manga-h1 manga-ellipsis",t.title)),s.appendChild(c);let l=q("div","manga-scroll-body");s.appendChild(l);let h=q("section","manga-detail-hero"),_=q("div","manga-detail-cover");if(_.appendChild(q("span","manga-cover-fallback",t.title.slice(0,2))),t.hasCover){let U=q("img","manga-cover-img");U.alt=t.title,_.appendChild(U),this.client.loadCover(t.id,t.coverSignature,360).then(f=>{this.disposed||!U.isConnected||(U.src=f.url,U.classList.add("is-loaded"))}).catch(()=>{})}h.appendChild(_);let O=q("div","manga-detail-info");O.appendChild(q("h2","manga-detail-title",t.title)),O.appendChild(q("div","ext-muted",`${u("{count} \u8BDD",{count:r.length})} \xB7 ${t.formats.map(U=>U.toUpperCase()).join(" / ")}`));let S=q("div","ext-actions manga-hero-actions"),y=this.resolveResumeTarget();if(y){let U=q("div"),f=j(U,{label:o?u("\u7EE7\u7EED\u9605\u8BFB"):u("\u5F00\u59CB\u9605\u8BFB"),size:"sm",onClick:()=>this.callbacks.onOpenChapter(y.chapter,y.pageIndex)});this.disposables.push(f),S.appendChild(U)}let $=q("div"),H=j($,{label:t.favorite?`\u2605 ${u("\u5DF2\u6536\u85CF")}`:`\u2606 ${u("\u6536\u85CF")}`,size:"sm",variant:t.favorite?"secondary":"outline",onClick:()=>{this.callbacks.onUpdateBookPrefs({favorite:!t.favorite})}});this.disposables.push(H),S.appendChild($),O.appendChild(S);let I=q("div","manga-detail-mode"),L=n.readingMode??this.globalPrefs.defaultMode,B=n.readingDirection??this.globalPrefs.defaultDirection,V=L==="strip"?"strip":B==="rtl"?"paged-rtl":"paged-ltr",X=Se(I,{label:u("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:V,options:[{id:"strip",label:u("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged-rtl",label:`${u("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${u("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")}`},{id:"paged-ltr",label:`${u("\u9875\u6F2B\u7FFB\u9875")} \xB7 ${u("\u4ECE\u5DE6\u5230\u53F3")}`}],onChange:U=>{X.update({value:U}),U==="strip"?this.callbacks.onUpdateBookPrefs({readingMode:"strip"}):U==="paged-rtl"?this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"rtl"}):this.callbacks.onUpdateBookPrefs({readingMode:"paged",readingDirection:"ltr"})}});this.disposables.push(X),O.appendChild(I),h.appendChild(O),l.appendChild(h);let le=q("div","manga-chapter-head");le.appendChild(q("h2","manga-section-title",`${u("\u7AE0\u8282\u76EE\u5F55")} (${r.length})`));let ue=q("div","ext-actions"),Z=q("div"),J=j(Z,{label:this.descending?u("\u5012\u5E8F"):u("\u6B63\u5E8F"),size:"xs",variant:"outline",onClick:()=>{this.descending=!this.descending,this.render()}});this.disposables.push(J),ue.appendChild(Z);let pe=q("div"),ce=j(pe,{label:u("\u4EC5\u770B\u672A\u8BFB"),size:"xs",variant:this.unreadOnly?"default":"outline",onClick:()=>{this.unreadOnly=!this.unreadOnly,this.render()}});this.disposables.push(ce),ue.appendChild(pe),le.appendChild(ue),l.appendChild(le);let v=r.filter(U=>!this.unreadOnly||!U.completed),T=this.descending?[...v].reverse():v,b=q("div","manga-chapter-list");for(let U of T){let f=o?.chapterId===U.id,R=q("div",`manga-chapter-row${f?" is-current":""}${U.completed?" is-read":""}`),A=q("button","manga-chapter-open");A.type="button",A.addEventListener("click",()=>{let F=f&&o?.position.kind==="pages"?o.position.pageIndex:U.lastPageIndex??0;this.callbacks.onOpenChapter(U,F)});let D=q("div","manga-chapter-info");D.appendChild(q("div","manga-chapter-title",U.title));let G=[U.format.toUpperCase()];U.pageCount!==null&&G.push(u("{count} \u9875",{count:U.pageCount})),U.completed?G.push(u("\u5DF2\u8BFB")):U.lastPageIndex!==null&&U.lastPageIndex>0?G.push(`P${U.lastPageIndex+1}`):f&&G.push(u("\u5728\u8BFB")),D.appendChild(q("div","ext-muted",G.join(" \xB7 "))),A.appendChild(D),R.appendChild(A);let Y=q("button","manga-chapter-mark",U.completed?u("\u6807\u4E3A\u672A\u8BFB"):u("\u6807\u4E3A\u5DF2\u8BFB"));Y.type="button",Y.addEventListener("click",F=>{F.stopPropagation(),this.callbacks.onToggleChapterRead(U,!U.completed)}),R.appendChild(Y),b.appendChild(R)}l.appendChild(b)}};var Rn={folder:"DIR",cbz:"CBZ",cbr:"CBR",pdf:"PDF"};function E(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}var xt=class{root;client;callbacks;data;searchQuery="";favoritesOnly=!1;sortBy="recent";showSettings=!1;refreshing=!1;pathDraft="";labelDraft="";addingRoot=!1;confirmingRemoveId=null;clearingCache=!1;browserState=null;browserLoading=!1;browserError=null;settingsError=null;disposables=[];coverObserver=null;disposed=!1;constructor(t,r,o,n){this.root=t,this.client=r,this.data=o,this.callbacks=n,this.render()}updateData(t){this.data=t,this.render()}rerender(){this.render()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[],this.coverObserver&&(this.coverObserver.disconnect(),this.coverObserver=null)}dispose(){this.disposed=!0,this.clearDisposables(),this.root.replaceChildren()}filteredBooks(){let t=this.searchQuery.trim().toLowerCase(),r=this.data.books.filter(o=>this.favoritesOnly&&!o.favorite?!1:t?o.title.toLowerCase().includes(t)||o.relativePath.toLowerCase().includes(t):!0);return r.sort((o,n)=>{if(this.sortBy==="recent"){let s=o.progress?.updatedAt??0,c=n.progress?.updatedAt??0;return s!==c?c-s:n.updatedAt-o.updatedAt}return this.sortBy==="updated"&&o.updatedAt!==n.updatedAt?n.updatedAt-o.updatedAt:o.title.localeCompare(n.title,void 0,{numeric:!0,sensitivity:"base"})}),r}render(){if(this.disposed)return;this.clearDisposables(),this.root.replaceChildren();let t=E("div","manga-view manga-library");if(this.root.appendChild(t),this.showSettings){this.renderSettingsView(t);return}this.renderShelfView(t)}renderShelfView(t){let r=E("header","manga-topbar"),o=E("div","manga-topbar-title");o.appendChild(E("h1","manga-h1",u("\u6F2B\u753B\u4E66\u67B6"))),r.appendChild(o);let n=E("div","manga-topbar-actions"),s=E("div"),c=j(s,{label:this.refreshing?u("\u5237\u65B0\u4E2D\u2026"):u("\u5237\u65B0"),size:"sm",variant:"ghost",disabled:this.refreshing,onClick:()=>{this.refreshing||(this.refreshing=!0,this.render(),this.callbacks.onRefresh().finally(()=>{this.refreshing=!1,this.disposed||this.render()}))}});this.disposables.push(c),n.appendChild(s);let d=E("div"),i=j(d,{label:u("\u4E66\u5E93\u8BBE\u7F6E"),size:"sm",variant:"outline",onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}});this.disposables.push(i),n.appendChild(d),r.appendChild(n),t.appendChild(r);let l=E("div","manga-scroll-body");if(t.appendChild(l),this.renderNotices(l),this.data.roots.length===0){let V=E("div","manga-empty-wrap"),X=Xe(V,{title:u("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),body:u("\u6DFB\u52A0\u5BBF\u4E3B\u673A\u4E0A\u7684\u6F2B\u753B\u6587\u4EF6\u5939\uFF08\u652F\u6301\u56FE\u7247\u76EE\u5F55\u3001CBZ\u3001CBR\u3001PDF\uFF09\uFF0C\u7535\u8111\u548C\u624B\u673A\u5747\u53EF\u76F4\u63A5\u9605\u8BFB\u3002"),action:{label:u("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55"),onClick:()=>{this.showSettings=!0,this.settingsError=null,this.render()}}});this.disposables.push(X),l.appendChild(V);return}let h=E("div","manga-shelf-controls"),_=E("div","manga-search-slot"),O=Cr(_,{value:this.searchQuery,placeholder:u("\u641C\u7D22\u6F2B\u753B\u540D\u6216\u8DEF\u5F84\u2026"),onChange:V=>{this.searchQuery=V,O.update({value:V}),this.renderShelfGridOnly(B)}});this.disposables.push(O),h.appendChild(_);let S=E("div","manga-filter-row"),y=E("div"),$=j(y,{label:this.favoritesOnly?`\u2605 ${u("\u6536\u85CF")}`:u("\u5168\u90E8"),size:"sm",variant:this.favoritesOnly?"default":"outline",onClick:()=>{this.favoritesOnly=!this.favoritesOnly,this.render()}});this.disposables.push($),S.appendChild(y);let H=E("div","manga-sort-slot"),I=Se(H,{value:this.sortBy,options:[{id:"recent",label:u("\u6700\u8FD1\u9605\u8BFB")},{id:"title",label:u("\u540D\u79F0")},{id:"updated",label:u("\u6700\u8FD1\u66F4\u65B0")}],onChange:V=>{this.sortBy=V,I.update({value:V}),this.renderShelfGridOnly(B)}});if(this.disposables.push(I),S.appendChild(H),h.appendChild(S),l.appendChild(h),this.data.recent.length>0&&!this.searchQuery.trim()&&!this.favoritesOnly){let V=E("section","manga-section");V.appendChild(E("h2","manga-section-title",u("\u7EE7\u7EED\u9605\u8BFB")));let X=E("div","manga-recent-list");for(let le of this.data.recent.slice(0,3))X.appendChild(this.createRecentCard(le));V.appendChild(X),l.appendChild(V)}let L=E("section","manga-section");L.appendChild(E("h2","manga-section-title",u("\u5168\u90E8\u6F2B\u753B")));let B=E("div");L.appendChild(B),l.appendChild(L),this.renderShelfGridOnly(B)}renderNotices(t){let r=E("div","manga-notices"),o=!1;for(let n of this.data.warnings){o=!0;let s=E("div"),c=We(s,{tone:"warning",title:n.message});this.disposables.push(c),r.appendChild(s)}if(!this.data.capabilities.pdf&&this.data.books.some(n=>n.formats.includes("pdf"))){o=!0;let n=E("div"),s=We(n,{tone:"warning",title:u("\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0CPDF \u6F2B\u753B\u9700\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB")});this.disposables.push(s),r.appendChild(n)}if(this.data.unsupportedCount>0){o=!0;let n=E("p","ext-notice",u("\u68C0\u6D4B\u5230 {count} \u4E2A\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\u6587\u4EF6\uFF08\u5982 .cb7 / .epub\uFF09",{count:this.data.unsupportedCount}));r.appendChild(n)}o&&t.appendChild(r)}ensureCoverObserver(){return this.coverObserver?this.coverObserver:(this.coverObserver=new IntersectionObserver(t=>{for(let r of t){if(!r.isIntersecting)continue;let o=r.target,n=o.dataset.bookId,s=o.dataset.coverSig;!n||!s||o.dataset.loaded==="1"||(o.dataset.loaded="1",this.coverObserver?.unobserve(o),this.client.loadCover(n,s,360).then(c=>{this.disposed||!o.isConnected||(o.src=c.url,o.classList.add("is-loaded"))}).catch(()=>{o.dataset.loaded="err"}))}},{rootMargin:"180px 0px"}),this.coverObserver)}attachLazyCover(t,r){let o=E("div",r),n=E("span","manga-cover-fallback",t.title.slice(0,2));if(o.appendChild(n),t.hasCover){let s=E("img","manga-cover-img");s.alt=t.title,s.decoding="async",s.dataset.bookId=t.id,s.dataset.coverSig=t.coverSignature,o.appendChild(s),this.ensureCoverObserver().observe(s)}return o}createRecentCard(t){let r=E("button","manga-recent-card");r.type="button",r.addEventListener("click",()=>this.callbacks.onContinueBook(t)),r.appendChild(this.attachLazyCover(t,"manga-recent-thumb"));let o=E("div","manga-recent-info");o.appendChild(E("div","manga-card-title",t.title));let n=t.progress,s=[];if(n?.chapterTitle&&n.chapterTitle!==t.title&&s.push(n.chapterTitle),n?.position.kind==="pages"&&n.position.totalPages>0&&s.push(u("\u7B2C {page}/{total} \u9875",{page:n.position.pageIndex+1,total:n.position.totalPages})),o.appendChild(E("div","manga-card-sub",s.join(" \xB7 ")||u("\u7EE7\u7EED\u9605\u8BFB"))),n?.position.kind==="pages"&&n.position.totalPages>0){let c=Math.min(100,Math.round((n.position.pageIndex+1)/n.position.totalPages*100)),d=E("div","manga-progress-track"),i=E("div","manga-progress-fill");i.style.width=`${c}%`,d.appendChild(i),o.appendChild(d)}return r.appendChild(o),r}renderShelfGridOnly(t){t.replaceChildren();let r=this.filteredBooks();if(r.length===0){let n=E("div","manga-empty-wrap"),s=Xe(n,{title:u("\u6CA1\u6709\u5339\u914D\u7684\u6F2B\u753B"),action:this.searchQuery||this.favoritesOnly?{label:u("\u6E05\u9664\u7B5B\u9009"),onClick:()=>{this.searchQuery="",this.favoritesOnly=!1,this.render()}}:void 0});this.disposables.push(s),t.appendChild(n);return}let o=E("div","manga-book-grid");for(let n of r)o.appendChild(this.createBookCard(n));t.appendChild(o)}createBookCard(t){let r=E("div","manga-book-card"),o=E("button","manga-book-open");o.type="button",o.addEventListener("click",()=>this.callbacks.onOpenBook(t));let n=this.attachLazyCover(t,"manga-book-cover"),s=E("div","manga-cover-badges");for(let l of t.formats.slice(0,2))s.appendChild(E("span","manga-format-pill",Rn[l]));if(n.appendChild(s),t.progress?.position.kind==="pages"&&t.progress.position.totalPages>0){let l=Math.min(100,Math.round((t.progress.position.pageIndex+1)/t.progress.position.totalPages*100)),h=E("div","manga-cover-progress"),_=E("div","manga-cover-progress-fill");_.style.width=`${l}%`,h.appendChild(_),n.appendChild(h)}o.appendChild(n);let c=E("div","manga-book-meta");c.appendChild(E("div","manga-card-title",t.title));let d=t.chapterCount>1?u("{count} \u8BDD",{count:t.chapterCount}):t.pageCount!==null?u("{count} \u9875",{count:t.pageCount}):Rn[t.formats[0]??"folder"];c.appendChild(E("div","manga-card-sub",d)),o.appendChild(c),r.appendChild(o);let i=E("button",`manga-fav-btn${t.favorite?" is-fav":""}`,t.favorite?"\u2605":"\u2606");return i.type="button",i.setAttribute("aria-label",u("\u6536\u85CF")),i.addEventListener("click",l=>{l.stopPropagation(),this.callbacks.onToggleFavorite(t)}),r.appendChild(i),r}renderSettingsView(t){let r=E("header","manga-topbar"),o=E("div"),n=j(o,{label:`\u2190 ${u("\u8FD4\u56DE")}`,size:"sm",variant:"ghost",onClick:()=>{this.showSettings=!1,this.browserState=null,this.confirmingRemoveId=null,this.render()}});this.disposables.push(n),r.appendChild(o),r.appendChild(E("h1","manga-h1",u("\u4E66\u5E93\u4E0E\u7F13\u5B58\u7BA1\u7406"))),t.appendChild(r);let s=E("div","manga-scroll-body manga-settings-body");if(t.appendChild(s),this.settingsError){let Z=E("div"),J=We(Z,{tone:"error",title:this.settingsError});this.disposables.push(J),s.appendChild(Z)}let c=E("section","manga-panel-card");c.appendChild(E("h2","manga-section-title",u("\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));let d=E("div"),i=_t(d,{label:u("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),placeholder:u("\u4F8B\u5982 ~/Comics \u6216 /Volumes/Manga"),value:this.pathDraft,mono:!0,onChange:Z=>{this.pathDraft=Z,i.update({value:Z})}});this.disposables.push(i),c.appendChild(d);let l=E("div"),h=_t(l,{label:u("\u663E\u793A\u540D\u79F0\uFF08\u53EF\u9009\uFF09"),value:this.labelDraft,onChange:Z=>{this.labelDraft=Z,h.update({value:Z})}});this.disposables.push(h),c.appendChild(l);let _=E("div","ext-actions"),O=E("div"),S=j(O,{label:this.addingRoot?u("\u6DFB\u52A0\u4E2D\u2026"):u("\u6DFB\u52A0"),size:"sm",disabled:this.addingRoot,onClick:()=>{this.handleAddRoot()}});this.disposables.push(S),_.appendChild(O);let y=E("div"),$=j(y,{label:u("\u6D4F\u89C8\u76EE\u5F55"),size:"sm",variant:"outline",disabled:this.browserLoading,onClick:()=>{this.openDirectoryBrowser(this.pathDraft.trim()||void 0)}});this.disposables.push($),_.appendChild(y),c.appendChild(_),(this.browserState||this.browserLoading||this.browserError)&&c.appendChild(this.renderFolderBrowser()),s.appendChild(c);let H=E("section","manga-panel-card");if(H.appendChild(E("h2","manga-section-title",u("\u5DF2\u6DFB\u52A0\u7684\u6F2B\u753B\u6839\u76EE\u5F55"))),H.appendChild(E("p","ext-muted",u("\u4EC5\u4ECE\u4E66\u5E93\u5217\u8868\u79FB\u9664\uFF0C\u7EDD\u4E0D\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u4EFB\u4F55\u6F2B\u753B\u6587\u4EF6\u3002"))),this.data.roots.length===0)H.appendChild(E("p","ext-muted",u("\u8FD8\u6CA1\u6709\u6DFB\u52A0\u6F2B\u753B\u76EE\u5F55")));else{let Z=E("div","manga-root-list");for(let J of this.data.roots){let pe=E("div","manga-root-row"),ce=E("div","manga-root-info");ce.appendChild(E("div","manga-root-label",J.label)),ce.appendChild(E("div","manga-root-path",J.path)),pe.appendChild(ce);let v=E("div","ext-actions");if(this.confirmingRemoveId===J.id){let T=E("div"),b=j(T,{label:u("\u786E\u8BA4\u79FB\u9664"),size:"xs",variant:"destructive",onClick:()=>{this.handleRemoveRoot(J.id)}});this.disposables.push(b),v.appendChild(T);let U=E("div"),f=j(U,{label:u("\u53D6\u6D88"),size:"xs",variant:"ghost",onClick:()=>{this.confirmingRemoveId=null,this.render()}});this.disposables.push(f),v.appendChild(U)}else{let T=E("div"),b=j(T,{label:u("\u79FB\u9664"),size:"xs",variant:"outline",onClick:()=>{this.confirmingRemoveId=J.id,this.render()}});this.disposables.push(b),v.appendChild(T)}pe.appendChild(v),Z.appendChild(pe)}H.appendChild(Z)}s.appendChild(H);let I=E("section","manga-panel-card");I.appendChild(E("h2","manga-section-title",u("\u683C\u5F0F\u4E0E Tailscale \u4F18\u5316\u80FD\u529B")));let L=E("div","manga-cap-pills");L.appendChild(E("span","manga-cap-pill is-ok","CBZ / ZIP \u2713")),L.appendChild(E("span","manga-cap-pill is-ok","CBR (RAR4/5 WASM) \u2713")),L.appendChild(E("span",`manga-cap-pill ${this.data.capabilities.pdf?"is-ok":"is-warn"}`,this.data.capabilities.pdf?"PDF (Poppler) \u2713":"PDF (Poppler \u2717)"));let B=this.data.capabilities.imageOptimizer==="cwebp"?u("\u56FE\u50CF\u538B\u7F29\uFF1Acwebp (WebP \u7701\u6D41)"):this.data.capabilities.imageOptimizer==="sips"?u("\u56FE\u50CF\u538B\u7F29\uFF1Asips (JPEG \u7701\u6D41)"):u("\u56FE\u50CF\u538B\u7F29\uFF1A\u672A\u68C0\u6D4B\u5230\u7F16\u7801\u5668\uFF08\u539F\u56FE\u76F4\u51FA\uFF09");L.appendChild(E("span",`manga-cap-pill ${this.data.capabilities.imageOptimizer!=="none"?"is-ok":"is-warn"}`,B)),I.appendChild(L);let V=this.data.cacheStats,X=E("div","manga-cache-grid");X.appendChild(this.createStatCell(u("\u5C01\u9762\u7F13\u5B58"),ke(V.thumbsBytes))),X.appendChild(this.createStatCell(u("\u9875\u9762\u7F13\u5B58"),ke(V.pagesBytes))),X.appendChild(this.createStatCell(u("CBR \u7F13\u5B58"),ke(V.cbrBytes))),I.appendChild(X);let le=E("div","ext-actions"),ue=j(le,{label:this.clearingCache?u("\u6E05\u7406\u4E2D\u2026"):u("\u6E05\u7A7A\u5168\u90E8\u7F13\u5B58"),size:"sm",variant:"outline",disabled:this.clearingCache,onClick:()=>{this.handleClearCache()}});this.disposables.push(ue),I.appendChild(le),s.appendChild(I)}createStatCell(t,r){let o=E("div","manga-cache-cell");return o.appendChild(E("span","ext-muted",t)),o.appendChild(E("strong","manga-cache-value",r)),o}renderFolderBrowser(){let t=E("div","manga-browser-box"),r=E("div","manga-browser-head");r.appendChild(E("strong","",u("\u9009\u62E9\u6F2B\u753B\u6839\u76EE\u5F55")));let o=E("button","manga-inline-link",u("\u5173\u95ED"));if(o.type="button",o.addEventListener("click",()=>{this.browserState=null,this.browserError=null,this.render()}),r.appendChild(o),t.appendChild(r),this.browserError&&t.appendChild(E("p","ext-notice",this.browserError)),this.browserState){t.appendChild(E("div","manga-browser-path",this.browserState.currentPath));let n=E("div","ext-actions");if(this.browserState.parentPath){let d=E("div"),i=j(d,{label:`\u2191 ${u("\u4E0A\u7EA7\u76EE\u5F55")}`,size:"xs",variant:"outline",onClick:()=>{this.browserState?.parentPath&&this.openDirectoryBrowser(this.browserState.parentPath)}});this.disposables.push(i),n.appendChild(d)}let s=E("div"),c=j(s,{label:u("\u9009\u62E9\u5F53\u524D\u76EE\u5F55"),size:"xs",onClick:()=>{this.browserState&&(this.pathDraft=this.browserState.currentPath,this.browserState=null,this.render())}});if(this.disposables.push(c),n.appendChild(s),t.appendChild(n),this.browserState.dirs.length===0)t.appendChild(E("p","ext-muted",u("\u8BE5\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939")));else{let d=E("div","manga-browser-list");for(let i of this.browserState.dirs){let l=E("button","manga-browser-item");l.type="button",l.disabled=!i.readable,l.appendChild(E("span","manga-browser-name",`\u{1F4C1} ${i.name}`)),i.readable||l.appendChild(E("span","ext-muted",u("\u65E0\u8BFB\u53D6\u6743\u9650"))),l.addEventListener("click",()=>{this.openDirectoryBrowser(i.path)}),d.appendChild(l)}t.appendChild(d)}}return t}async openDirectoryBrowser(t){this.browserLoading=!0,this.browserError=null,this.render();try{this.browserState=await this.client.browse(t)}catch(r){this.browserError=r instanceof Error?r.message:u("\u672A\u77E5\u9519\u8BEF")}finally{this.browserLoading=!1,this.disposed||this.render()}}async handleAddRoot(){let t=this.pathDraft.trim();if(!t){this.settingsError=u("\u76EE\u5F55\u8DEF\u5F84\uFF08\u652F\u6301 ~/ \u5F00\u5934\uFF09"),this.render();return}this.addingRoot=!0,this.settingsError=null,this.render();try{let r=await this.client.addRoot(t,this.labelDraft.trim()||void 0);this.pathDraft="",this.labelDraft="",this.browserState=null,this.data=r.bootstrap,this.callbacks.onBootstrapReplaced(r.bootstrap),this.callbacks.onToast("success",`${u("\u6DFB\u52A0")}: ${r.root.label}`)}catch(r){this.settingsError=r instanceof Error?r.message:u("\u672A\u77E5\u9519\u8BEF")}finally{this.addingRoot=!1,this.disposed||this.render()}}async handleRemoveRoot(t){this.settingsError=null;try{let r=await this.client.removeRoot(t);this.confirmingRemoveId=null,this.data=r.bootstrap,this.callbacks.onBootstrapReplaced(r.bootstrap)}catch(r){this.settingsError=r instanceof Error?r.message:u("\u672A\u77E5\u9519\u8BEF")}finally{this.disposed||this.render()}}async handleClearCache(){this.clearingCache=!0,this.render();try{let t=await this.client.clearCache("all");this.data={...this.data,cacheStats:t.cacheStats},this.callbacks.onBootstrapReplaced(this.data),this.callbacks.onToast("success",u("\u7F13\u5B58\u5DF2\u6E05\u7406"))}catch(t){this.settingsError=t instanceof Error?t.message:u("\u672A\u77E5\u9519\u8BEF")}finally{this.clearingCache=!1,this.disposed||this.render()}}};function Nr(e,t,r=4){if(t<=0)return{start:0,end:-1};let o=Math.max(0,Math.min(t-1,e)),n=Math.max(1,r);return{start:Math.max(0,o-n),end:Math.min(t-1,o+n)}}function vn(e){return!e.width||!e.height?!1:e.width>e.height*1.15}function yn(e,t){if(e.length===0)return[];if(!t)return e.map((n,s)=>({groupIndex:s,pageIndices:[n.index]}));let r=[],o=0;for(e.length>1&&(r.push({groupIndex:r.length,pageIndices:[e[0].index]}),o=1);o<e.length;){let n=e[o],s=e[o+1];!s||vn(n)||vn(s)?(r.push({groupIndex:r.length,pageIndices:[n.index]}),o+=1):(r.push({groupIndex:r.length,pageIndices:[n.index,s.index]}),o+=2)}return r}function Lr(e,t){if(e.length===0)return 0;for(let r=0;r<e.length;r+=1)if(e[r].pageIndices.includes(t))return r;return 0}function Cn(e,t){return e<.3?t==="rtl"?"next":"prev":e>.7?t==="rtl"?"prev":"next":"toggle-ui"}function Pn(e,t,r=48){return Math.abs(e)<r?"none":e<0?t==="rtl"?"prev":"next":t==="rtl"?"next":"prev"}function kn(e,t){switch(e){case"ArrowLeft":return t==="rtl"?"next":"prev";case"ArrowRight":return t==="rtl"?"prev":"next";case"PageDown":case" ":return"next";case"PageUp":return"prev";case"[":return"prev-chapter";case"]":return"next-chapter";case"Escape":return"toggle-ui";default:return"none"}}function In(e,t){return e.length<=1?[...e]:t==="rtl"?[...e].reverse():[...e]}function x(e,t,r){let o=document.createElement(e);return t&&(o.className=t),r!==void 0&&(o.textContent=r),o}function wn(e){return e==="image/webp"?"WebP":e==="image/jpeg"?"JPEG":e==="image/png"?"PNG":e==="image/gif"?"GIF":e==="image/avif"?"AVIF":"IMG"}var Ot=class{root;client;opts;payload;chapters;bookPrefs;globalPrefs;devicePrefs;isPhone;isPageSurface;currentPage=0;currentScrollRatio=0;hudVisible=!0;activeDrawer="none";zoomed=!1;lastTransferBadge="";remoteSyncNotice=null;disposables=[];stripSlots=new Map;stripScrollEl=null;pagedStageEl=null;hudRootEl=null;pageSliderEl=null;pageLabelEl=null;transferBadgeEl=null;syncBannerEl=null;drawerHostEl=null;saveTimer=null;scrollTrackRaf=0;lastTapTime=0;touchStartX=0;touchStartY=0;touchMoved=!1;disposed=!1;renderToken=0;onKeyDownBound;onResizeBound;constructor(t){this.opts=t,this.root=t.container,this.client=t.client,this.payload=t.payload,this.chapters=t.chapters,this.bookPrefs=t.bookPrefs,this.globalPrefs=t.globalPrefs,this.devicePrefs=t.devicePrefs,this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface;let r=Math.max(0,t.payload.pages.length-1);this.currentPage=Math.max(0,Math.min(r,t.initialPageIndex)),this.currentScrollRatio=t.initialScrollRatio??0,this.onKeyDownBound=o=>this.handleKeyDown(o),this.onResizeBound=()=>{this.effectiveMode()==="paged"&&this.renderPagedView()},window.addEventListener("keydown",this.onKeyDownBound),window.addEventListener("resize",this.onResizeBound),this.renderShell()}effectiveMode(){return this.bookPrefs.readingMode??this.globalPrefs.defaultMode}effectiveDirection(){return this.bookPrefs.readingDirection??this.globalPrefs.defaultDirection}effectiveFit(){return this.bookPrefs.fitMode??this.globalPrefs.defaultFit}effectiveSpread(){return this.isPhone||!this.isPageSurface||this.root.clientWidth<900?!1:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1}effectiveQuality(){return this.devicePrefs.quality}effectiveDarkCanvas(){return this.devicePrefs.darkCanvas??this.globalPrefs.darkCanvas}effectiveStripWidthPct(){return this.isPageSurface?this.devicePrefs.stripMaxWidthPct??this.globalPrefs.stripMaxWidthPct:100}updateContext(t){let r=this.isPhone!==t.isPhone||this.isPageSurface!==t.isPageSurface;this.isPhone=t.isPhone,this.isPageSurface=t.isPageSurface,r&&!this.disposed&&this.renderShell()}notifyRemoteProgress(t,r,o){let n=this.payload.progress?.updatedAt??0;if(o<=n||t===this.payload.chapter.id&&Math.abs(r-this.currentPage)<=1)return;let s=this.chapters.find(c=>c.id===t);this.remoteSyncNotice={chapterId:t,chapterTitle:s?.title??this.payload.chapter.title,pageIndex:r},this.renderSyncBanner()}rerender(){this.disposed||this.renderShell()}flushProgressNow(){this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),this.persistProgress()}dispose(){this.disposed=!0,this.flushProgressNow(),window.removeEventListener("keydown",this.onKeyDownBound),window.removeEventListener("resize",this.onResizeBound),this.scrollTrackRaf&&cancelAnimationFrame(this.scrollTrackRaf),this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),this.root.replaceChildren()}clearDisposables(){for(let t of this.disposables)t.dispose();this.disposables=[]}releaseAllStripUrls(){for(let t of this.stripSlots.values())t.cacheKey&&(this.client.releasePageUrl(t.cacheKey),t.cacheKey=null),t.img=null;this.stripSlots.clear()}renderShell(){this.renderToken+=1,this.clearDisposables(),this.releaseAllStripUrls(),this.client.cancelPendingPages(),this.root.replaceChildren();let t=this.effectiveMode(),r=this.effectiveDarkCanvas(),o=x("div",`manga-reader-shell${r?" is-dark-canvas":""}${this.hudVisible?" hud-visible":" hud-hidden"}${this.zoomed?" is-zoomed":""}`);this.hudRootEl=o,this.root.appendChild(o);let n=x("header","manga-reader-topbar"),s=x("button","manga-hud-btn",`\u2190 ${u("\u8FD4\u56DE")}`);s.type="button",s.addEventListener("click",()=>{this.flushProgressNow(),this.opts.onBack()}),n.appendChild(s);let c=x("div","manga-reader-titles");c.appendChild(x("div","manga-reader-book",this.payload.bookTitle)),this.payload.chapter.title!==this.payload.bookTitle&&c.appendChild(x("div","manga-reader-chapter",this.payload.chapter.title)),n.appendChild(c);let d=x("div","manga-hud-group");if(t==="paged"){let X=x("button","manga-hud-btn",this.zoomed?u("\u8FD8\u539F 1\xD7"):u("\u5C40\u90E8\u653E\u5927"));X.type="button",X.addEventListener("click",()=>{this.zoomed=!this.zoomed,this.renderShell()}),d.appendChild(X)}let i=x("button","manga-hud-btn",u("\u76EE\u5F55"));i.type="button",i.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="chapters"?"none":"chapters",this.renderDrawer()}),d.appendChild(i);let l=x("button","manga-hud-btn",u("\u8BBE\u7F6E"));l.type="button",l.addEventListener("click",()=>{this.activeDrawer=this.activeDrawer==="settings"?"none":"settings",this.renderDrawer()}),d.appendChild(l),n.appendChild(d),o.appendChild(n);let h=x("div","manga-sync-banner-host");this.syncBannerEl=h,o.appendChild(h),this.renderSyncBanner();let _=x("div","manga-reader-stage");if(o.appendChild(_),this.payload.pages.length===0){let X=x("div","manga-reader-empty",u("\u7AE0\u8282\u5185\u6CA1\u6709\u53EF\u663E\u793A\u7684\u56FE\u7247"));_.appendChild(X)}else t==="strip"?this.mountStripMode(_):this.mountPagedMode(_);let O=x("footer","manga-reader-bottombar"),S=x("button","manga-hud-btn",u("\u4E0A\u4E00\u8BDD"));S.type="button",S.disabled=!this.payload.prevChapterId,S.addEventListener("click",()=>{this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0))}),O.appendChild(S);let y=x("div","manga-slider-wrap"),$=x("div","manga-slider-meta"),H=x("span","manga-page-counter",this.formatPageCounter());this.pageLabelEl=H,$.appendChild(H);let I=x("span","manga-transfer-badge",this.lastTransferBadge);this.transferBadgeEl=I,$.appendChild(I),y.appendChild($);let L=document.createElement("input");L.type="range",L.className="manga-page-slider",L.min="0",L.max=String(Math.max(0,this.payload.pages.length-1)),L.value=String(this.currentPage),L.setAttribute("aria-label",u("\u7B2C {page}/{total} \u9875",{page:this.currentPage+1,total:this.payload.pages.length})),L.addEventListener("input",()=>{let X=Number(L.value);Number.isInteger(X)&&this.jumpToPage(X,!1)}),L.addEventListener("change",()=>{this.scheduleProgressSave(!0)}),this.pageSliderEl=L,y.appendChild(L),O.appendChild(y);let B=x("button","manga-hud-btn",u("\u4E0B\u4E00\u8BDD"));B.type="button",B.disabled=!this.payload.nextChapterId,B.addEventListener("click",()=>{this.payload.nextChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0))}),O.appendChild(B),o.appendChild(O);let V=x("div","manga-drawer-host");this.drawerHostEl=V,o.appendChild(V),this.renderDrawer()}formatPageCounter(){let t=this.payload.pages.length;return t===0?"0 / 0":`${this.currentPage+1} / ${t}`}updateHudMeta(){this.pageLabelEl&&(this.pageLabelEl.textContent=this.formatPageCounter()),this.pageSliderEl&&this.pageSliderEl.value!==String(this.currentPage)&&(this.pageSliderEl.value=String(this.currentPage)),this.transferBadgeEl&&(this.transferBadgeEl.textContent=this.lastTransferBadge)}setHudVisible(t){this.hudVisible=t,this.hudRootEl&&(this.hudRootEl.classList.toggle("hud-visible",t),this.hudRootEl.classList.toggle("hud-hidden",!t))}toggleHud(){if(this.activeDrawer!=="none"){this.activeDrawer="none",this.renderDrawer();return}this.setHudVisible(!this.hudVisible)}renderSyncBanner(){if(!this.syncBannerEl||(this.syncBannerEl.replaceChildren(),!this.remoteSyncNotice))return;let t=this.remoteSyncNotice,r=x("div","manga-sync-banner");r.appendChild(x("span","manga-sync-text",u("\u53E6\u4E00\u7AEF\u5DF2\u8BFB\u81F3\u300C{chapter}\u300D\u7B2C {page} \u9875",{chapter:t.chapterTitle,page:t.pageIndex+1})));let o=x("div","ext-actions"),n=x("button","manga-hud-btn is-primary",u("\u8DF3\u8F6C"));n.type="button",n.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner(),t.chapterId===this.payload.chapter.id?this.jumpToPage(t.pageIndex,!0):this.opts.onSelectChapter(t.chapterId,t.pageIndex)});let s=x("button","manga-hud-btn",u("\u5FFD\u7565"));s.type="button",s.addEventListener("click",()=>{this.remoteSyncNotice=null,this.renderSyncBanner()}),o.appendChild(n),o.appendChild(s),r.appendChild(o),this.syncBannerEl.appendChild(r)}mountStripMode(t){let r=x("div","manga-strip-scroll");this.stripScrollEl=r,t.appendChild(r);let o=x("div","manga-strip-column"),n=this.effectiveStripWidthPct();this.isPageSurface&&n<100&&(o.style.maxWidth=`${Math.round(n/100*1120)}px`),r.appendChild(o);for(let d of this.payload.pages){let i=x("div","manga-strip-slot");i.dataset.pageIndex=String(d.index);let l=d.width&&d.height&&d.width>0&&d.height>0?`${d.width} / ${d.height}`:"720 / 1024";i.style.aspectRatio=l,i.appendChild(x("span","manga-slot-num",`${d.index+1}`)),o.appendChild(i),this.stripSlots.set(d.index,{slot:i,img:null,cacheKey:null,loading:!1})}let s=x("div","manga-chapter-end");s.appendChild(x("div","ext-muted",u("\u5DF2\u5230\u672C\u8BDD\u672B\u5C3E")));let c=this.payload.nextChapterId?this.chapters.find(d=>d.id===this.payload.nextChapterId):null;if(c){let d=x("div"),i=j(d,{label:u("\u8FDB\u5165\u4E0B\u4E00\u8BDD\uFF1A{title}",{title:c.title}),size:"sm",onClick:()=>{this.flushProgressNow(),this.opts.onSelectChapter(c.id,0)}});this.disposables.push(i),s.appendChild(d)}else{s.appendChild(x("div","manga-card-title",u("\u5DF2\u662F\u6700\u540E\u4E00\u8BDD")));let d=x("div"),i=j(d,{label:u("\u8FD4\u56DE\u76EE\u5F55"),size:"sm",variant:"outline",onClick:()=>{this.flushProgressNow(),this.opts.onBack()}});this.disposables.push(i),s.appendChild(d)}o.appendChild(s),r.addEventListener("click",d=>{d.target?.closest("button, a, input, select")||this.toggleHud()}),r.addEventListener("scroll",()=>{this.scrollTrackRaf||(this.scrollTrackRaf=requestAnimationFrame(()=>{this.scrollTrackRaf=0,this.syncStripCurrentPageFromScroll()}))},{passive:!0}),requestAnimationFrame(()=>{this.disposed||(this.scrollStripToPage(this.currentPage,this.currentScrollRatio),this.updateStripVirtualWindow())})}scrollStripToPage(t,r=0){let o=this.stripScrollEl,n=this.stripSlots.get(t);if(!o||!n)return;let s=n.slot.offsetTop+Math.round(n.slot.offsetHeight*Math.max(0,Math.min(.95,r)));o.scrollTop=Math.max(0,s)}syncStripCurrentPageFromScroll(){let t=this.stripScrollEl;if(!t||this.payload.pages.length===0)return;let r=t.scrollTop+Math.min(180,t.clientHeight*.28),o=0,n=this.payload.pages.length-1,s=0;for(;o<=n;){let d=o+n>>1,i=this.stripSlots.get(d);if(!i)break;i.slot.offsetTop<=r?(s=d,o=d+1):n=d-1}let c=this.stripSlots.get(s)?.slot;if(c&&c.offsetHeight>0){let d=Math.max(0,t.scrollTop-c.offsetTop);this.currentScrollRatio=Math.max(0,Math.min(.99,d/c.offsetHeight))}s!==this.currentPage?(this.currentPage=s,this.updateHudMeta(),this.updateStripVirtualWindow(),this.scheduleProgressSave(!1)):this.scheduleProgressSave(!1)}updateStripVirtualWindow(){let t=this.payload.pages.length,r=this.isPhone?3:4,o=Nr(this.currentPage,t,r),n=this.effectiveQuality(),s=this.renderToken;for(let[i,l]of this.stripSlots.entries())(i<o.start||i>o.end)&&(l.img&&(l.img.remove(),l.img=null),l.cacheKey&&(this.client.releasePageUrl(l.cacheKey),l.cacheKey=null),l.loading=!1,l.slot.classList.remove("has-image","has-error"));let c=[];for(let i=o.start;i<=o.end;i+=1)c.push(i);c.sort((i,l)=>Math.abs(i-this.currentPage)-Math.abs(l-this.currentPage));for(let i of c){let l=this.stripSlots.get(i),h=this.payload.pages[i];if(!l||!h||l.img||l.loading)continue;l.loading=!0;let _=Math.abs(i-this.currentPage),O=_===0?0:_<=2?1:3;this.client.loadPage(this.payload.chapter.id,i,n,h.mime,O).then(S=>{if(this.disposed||s!==this.renderToken)return;l.loading=!1;let y=Nr(this.currentPage,t,r);if(i<y.start||i>y.end){this.client.releasePageUrl(S.cacheKey);return}this.mountStripImage(i,l,S),i===this.currentPage&&(this.lastTransferBadge=`${wn(S.mime)} \xB7 ${ke(S.byteLength)}`,this.updateHudMeta())}).catch(S=>{l.loading=!1,!(this.disposed||s!==this.renderToken)&&(S instanceof fe&&S.code==="CANCELLED"||this.mountStripError(i,l,S instanceof Error?S.message:u("\u52A0\u8F7D\u5931\u8D25")))})}let d=this.globalPrefs.preloadCount;for(let i=1;i<=d;i+=1){let l=o.end+i,h=this.payload.pages[l];h&&this.client.preloadPage(this.payload.chapter.id,l,n,h.mime,3)}}mountStripImage(t,r,o){let n=x("img","manga-strip-img");n.alt=`Page ${t+1}`,n.decoding="async",n.src=o.url,n.addEventListener("load",()=>{n.naturalWidth>0&&n.naturalHeight>0&&(r.slot.style.aspectRatio=`${n.naturalWidth} / ${n.naturalHeight}`)}),r.slot.replaceChildren(n),r.slot.classList.add("has-image"),r.slot.classList.remove("has-error"),r.img=n,r.cacheKey=o.cacheKey}mountStripError(t,r,o){r.slot.classList.add("has-error");let n=x("div","manga-page-error");n.appendChild(x("div","",`${u("\u52A0\u8F7D\u5931\u8D25")} (P${t+1}): ${o}`));let s=x("button","manga-hud-btn",u("\u91CD\u8BD5"));s.type="button",s.addEventListener("click",c=>{c.stopPropagation(),r.slot.replaceChildren(x("span","manga-slot-num",`${t+1}`)),r.slot.classList.remove("has-error"),this.updateStripVirtualWindow()}),n.appendChild(s),r.slot.replaceChildren(n)}currentSpreadGroups(){return yn(this.payload.pages,this.effectiveSpread())}mountPagedMode(t){let r=x("div",`manga-paged-stage fit-${this.effectiveFit()}${this.zoomed?" is-zoomed":""}`);this.pagedStageEl=r,t.appendChild(r),r.addEventListener("touchstart",o=>{o.touches.length===1&&(this.touchStartX=o.touches[0].clientX,this.touchStartY=o.touches[0].clientY,this.touchMoved=!1)},{passive:!0}),r.addEventListener("touchmove",o=>{if(o.touches.length!==1)return;let n=Math.abs(o.touches[0].clientX-this.touchStartX),s=Math.abs(o.touches[0].clientY-this.touchStartY);(n>12||s>12)&&(this.touchMoved=!0)},{passive:!0}),r.addEventListener("touchend",o=>{if(this.zoomed||o.changedTouches.length!==1)return;let n=o.changedTouches[0].clientX-this.touchStartX,s=o.changedTouches[0].clientY-this.touchStartY;if(Math.abs(n)>Math.abs(s)*1.25){let c=Pn(n,this.effectiveDirection(),48);if(c==="next"){this.stepPaged(1);return}if(c==="prev"){this.stepPaged(-1);return}}}),r.addEventListener("click",o=>{if(o.target?.closest("button, a, input, select"))return;if(this.touchMoved){this.touchMoved=!1;return}let s=Date.now();if(s-this.lastTapTime<280){this.lastTapTime=0,this.zoomed=!this.zoomed,this.renderShell();return}if(this.lastTapTime=s,this.zoomed){this.toggleHud();return}let c=r.getBoundingClientRect(),d=c.width>0?(o.clientX-c.left)/c.width:.5,i=Cn(d,this.effectiveDirection());i==="next"?this.stepPaged(1):i==="prev"?this.stepPaged(-1):this.toggleHud()}),this.renderPagedView()}renderPagedView(){let t=this.pagedStageEl;if(!t||this.disposed)return;let r=++this.renderToken;this.client.cancelPendingPages(),this.client.revokeAllPageUrls(),t.replaceChildren();let o=this.currentSpreadGroups();if(o.length===0)return;let n=Lr(o,this.currentPage),s=o[n],c=In(s.pageIndices,this.effectiveDirection()),d=this.effectiveQuality(),i=x("div",`manga-paged-frame${c.length>1?" is-spread":""}`);t.appendChild(i);let l=0,h="";for(let $ of c){let H=this.payload.pages[$];if(!H)continue;let I=x("div","manga-paged-item");I.appendChild(x("div","manga-page-loading",`${$+1} / ${this.payload.pages.length}`)),i.appendChild(I),this.client.loadPage(this.payload.chapter.id,$,d,H.mime,0).then(L=>{if(this.disposed||r!==this.renderToken)return;let B=x("img","manga-paged-img");B.alt=`Page ${$+1}`,B.decoding="async",B.src=L.url,I.replaceChildren(B),l+=L.byteLength,h=L.mime,this.lastTransferBadge=`${wn(h)} \xB7 ${ke(l)}`,this.updateHudMeta()}).catch(L=>{if(this.disposed||r!==this.renderToken||L instanceof fe&&L.code==="CANCELLED")return;let B=x("div","manga-page-error");B.appendChild(x("div","",`${u("\u52A0\u8F7D\u5931\u8D25")}: ${L instanceof Error?L.message:u("\u672A\u77E5\u9519\u8BEF")}`));let V=x("button","manga-hud-btn",u("\u91CD\u8BD5"));V.type="button",V.addEventListener("click",X=>{X.stopPropagation(),this.renderPagedView()}),B.appendChild(V),I.replaceChildren(B)})}if(this.hudVisible&&!this.zoomed){let $=x("div","manga-tap-hint",this.effectiveDirection()==="rtl"?u("\u70B9\u5DE6\u533A\u4E0B\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0A\u4E00\u9875"):u("\u70B9\u5DE6\u533A\u4E0A\u4E00\u9875 \xB7 \u70B9\u4E2D\u533A\u663E\u9690\u680F \xB7 \u70B9\u53F3\u533A\u4E0B\u4E00\u9875"));t.appendChild($)}let _=Math.max(...s.pageIndices),O=Math.min(...s.pageIndices),S=Math.max(1,this.globalPrefs.preloadCount);for(let $=1;$<=S;$+=1){let H=this.payload.pages[_+$];H&&this.client.preloadPage(this.payload.chapter.id,H.index,d,H.mime,1)}let y=this.payload.pages[O-1];y&&this.client.preloadPage(this.payload.chapter.id,y.index,d,y.mime,3),this.updateHudMeta()}stepPaged(t){let r=this.currentSpreadGroups();if(r.length===0)return;let n=Lr(r,this.currentPage)+t;if(n<0){this.payload.prevChapterId&&(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0));return}if(n>=r.length){this.payload.nextChapterId?(this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0)):this.setHudVisible(!0);return}this.currentPage=r[n].pageIndices[0],this.currentScrollRatio=0,this.renderPagedView(),this.scheduleProgressSave(!1)}jumpToPage(t,r){let o=Math.max(0,this.payload.pages.length-1),n=Math.max(0,Math.min(o,t));this.currentPage=n,this.currentScrollRatio=0,this.updateHudMeta(),this.effectiveMode()==="strip"?(this.scrollStripToPage(n,0),this.updateStripVirtualWindow()):this.renderPagedView(),this.scheduleProgressSave(r)}handleKeyDown(t){if(this.disposed||t.isComposing||t.keyCode===229)return;let r=t.target;if(r&&(r.tagName==="INPUT"||r.tagName==="TEXTAREA"||r.tagName==="SELECT"))return;let o=kn(t.key,this.effectiveDirection());if(o!=="none"){if(o==="toggle-ui"){t.preventDefault(),this.toggleHud();return}if(o==="prev-chapter"&&this.payload.prevChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.prevChapterId,0);return}if(o==="next-chapter"&&this.payload.nextChapterId){t.preventDefault(),this.flushProgressNow(),this.opts.onSelectChapter(this.payload.nextChapterId,0);return}this.effectiveMode()==="paged"&&(o==="next"?(t.preventDefault(),this.stepPaged(1)):o==="prev"&&(t.preventDefault(),this.stepPaged(-1)))}}renderDrawer(){if(!this.drawerHostEl||(this.drawerHostEl.replaceChildren(),this.activeDrawer==="none"))return;let t=x("div","manga-drawer-backdrop");t.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),this.drawerHostEl.appendChild(t);let r=x("aside","manga-drawer-sheet"),o=x("div","manga-drawer-head");o.appendChild(x("strong","",this.activeDrawer==="chapters"?u("\u7AE0\u8282\u76EE\u5F55"):u("\u8BBE\u7F6E")));let n=x("button","manga-hud-btn",u("\u5173\u95ED"));n.type="button",n.addEventListener("click",()=>{this.activeDrawer="none",this.renderDrawer()}),o.appendChild(n),r.appendChild(o);let s=x("div","manga-drawer-body");this.activeDrawer==="chapters"?this.renderChaptersDrawer(s):this.renderSettingsDrawer(s),r.appendChild(s),this.drawerHostEl.appendChild(r)}renderChaptersDrawer(t){let r=x("div","manga-drawer-list");for(let o of this.chapters){let n=o.id===this.payload.chapter.id,s=x("button",`manga-drawer-chapter${n?" is-current":""}`);s.type="button",s.appendChild(x("span","manga-ellipsis",o.title)),s.appendChild(x("span","ext-muted",o.format.toUpperCase())),s.addEventListener("click",()=>{this.activeDrawer="none",n?this.renderDrawer():(this.flushProgressNow(),this.opts.onSelectChapter(o.id,o.lastPageIndex??0))}),r.appendChild(s)}t.appendChild(r)}renderSettingsDrawer(t){let r=x("div","manga-setting-group"),o=Se(r,{label:u("\u753B\u8D28\uFF08\u672C\u8BBE\u5907\uFF09"),value:this.effectiveQuality(),options:[{id:"saver",label:u("\u7701\u6D41 1080w")},{id:"balanced",label:u("\u5747\u8861 1600w")},{id:"original",label:u("\u539F\u56FE")}],onChange:i=>{let l=i;o.update({value:l}),this.devicePrefs={...this.devicePrefs,quality:l},this.opts.onUpdateDevicePrefs({quality:l}),this.renderShell()}});this.disposables.push(o),r.appendChild(x("p","ext-muted",u("Tailscale \u624B\u673A\u63A8\u8350\u7701\u6D41\u6863\uFF0C\u4EC5\u6309\u672C\u8BBE\u5907\u72EC\u7ACB\u8BB0\u5FC6\uFF0C\u4E0D\u5F71\u54CD\u7535\u8111\u753B\u8D28\u3002"))),t.appendChild(r);let n=x("div","manga-setting-group"),s=Se(n,{label:u("\u9605\u8BFB\u6A21\u5F0F\uFF08\u672C\u4E66\uFF09"),value:this.effectiveMode(),options:[{id:"strip",label:u("\u6761\u6F2B\u7AD6\u6ED1")},{id:"paged",label:u("\u9875\u6F2B\u7FFB\u9875")}],onChange:i=>{let l=i;s.update({value:l}),this.bookPrefs={...this.bookPrefs,readingMode:l},this.zoomed=!1,this.opts.onUpdateBookPrefs({readingMode:l}),this.renderShell()}});if(this.disposables.push(s),t.appendChild(n),this.effectiveMode()==="paged"){let i=x("div","manga-setting-group"),l=Se(i,{label:u("\u7FFB\u9875\u65B9\u5411\uFF08\u9875\u6F2B\uFF09"),value:this.effectiveDirection(),options:[{id:"rtl",label:u("\u4ECE\u53F3\u5230\u5DE6 (\u65E5\u6F2B)")},{id:"ltr",label:u("\u4ECE\u5DE6\u5230\u53F3")}],onChange:O=>{let S=O;l.update({value:S}),this.bookPrefs={...this.bookPrefs,readingDirection:S},this.opts.onUpdateBookPrefs({readingDirection:S}),this.renderPagedView()}});this.disposables.push(l),t.appendChild(i);let h=x("div","manga-setting-group"),_=Se(h,{label:u("\u753B\u9762\u9002\u5E94"),value:this.effectiveFit(),options:[{id:"width",label:u("\u9002\u5E94\u5BBD\u5EA6")},{id:"height",label:u("\u9002\u5E94\u9AD8\u5EA6")},{id:"contain",label:u("\u5B8C\u6574\u663E\u793A")}],onChange:O=>{let S=O;_.update({value:S}),this.bookPrefs={...this.bookPrefs,fitMode:S},this.opts.onUpdateBookPrefs({fitMode:S}),this.renderShell()}});if(this.disposables.push(_),t.appendChild(h),!this.isPhone&&this.isPageSurface){let O=x("div","manga-setting-group"),S=mt(O,{label:u("\u53CC\u9875\u8DE8\u9875\uFF08\u5BBD\u5C4F\uFF09"),checked:this.bookPrefs.spreadMode??this.devicePrefs.spreadMode??!1,onChange:y=>{S.update({checked:y}),this.bookPrefs={...this.bookPrefs,spreadMode:y},this.opts.onUpdateBookPrefs({spreadMode:y}),this.renderPagedView()}});this.disposables.push(S),t.appendChild(O)}}else if(this.isPageSurface){let i=x("div","manga-setting-group"),l=this.effectiveStripWidthPct(),h=x("div","manga-setting-label",`${u("\u6761\u6F2B\u5BBD\u5EA6")} (${l}%)`);i.appendChild(h);let _=document.createElement("input");_.type="range",_.min="55",_.max="100",_.step="5",_.value=String(l),_.className="manga-page-slider",_.addEventListener("input",()=>{let O=Number(_.value);h.textContent=`${u("\u6761\u6F2B\u5BBD\u5EA6")} (${O}%)`,this.devicePrefs={...this.devicePrefs,stripMaxWidthPct:O};let S=this.root.querySelector(".manga-strip-column");S&&(S.style.maxWidth=O<100?`${Math.round(O/100*1120)}px`:"")}),_.addEventListener("change",()=>{this.opts.onUpdateDevicePrefs({stripMaxWidthPct:Number(_.value)})}),i.appendChild(_),t.appendChild(i)}let c=x("div","manga-setting-group"),d=mt(c,{label:u("\u6697\u8272\u9605\u8BFB\u80CC\u666F"),checked:this.effectiveDarkCanvas(),onChange:i=>{d.update({checked:i}),this.devicePrefs={...this.devicePrefs,darkCanvas:i},this.opts.onUpdateDevicePrefs({darkCanvas:i}),this.opts.onUpdateGlobalPrefs({darkCanvas:i}),this.hudRootEl?.classList.toggle("is-dark-canvas",i)}});this.disposables.push(d),t.appendChild(c)}scheduleProgressSave(t){if(this.saveTimer&&(clearTimeout(this.saveTimer),this.saveTimer=null),t){this.persistProgress();return}this.saveTimer=setTimeout(()=>{this.saveTimer=null,this.persistProgress()},800)}async persistProgress(){if(this.payload.pages.length===0)return;let t=Date.now();try{let r=await this.client.saveProgress({bookId:this.payload.bookId,chapterId:this.payload.chapter.id,position:{kind:"pages",pageIndex:this.currentPage,totalPages:this.payload.pages.length,scrollRatio:this.effectiveMode()==="strip"?Math.round(this.currentScrollRatio*1e3)/1e3:0},updatedAt:t});this.payload.progress=r.progress,this.opts.onProgressSaved(r.progress),!r.accepted&&r.progress.position.kind==="pages"&&(this.remoteSyncNotice={chapterId:r.progress.chapterId,chapterTitle:r.progress.chapterTitle,pageIndex:r.progress.position.pageIndex},this.renderSyncBanner())}catch{}}};function Mn(e){return new Ot(e)}var Un="device_reader_prefs_v1";function oi(){if(document.getElementById("openchamber-manga-styles"))return;let e=document.createElement("style");e.id="openchamber-manga-styles",e.textContent=`${Tn}
${An}`,document.head.appendChild(e)}function ni(e){let t=document.documentElement,r=e.device,o=r?.formFactor==="phone"||!r&&window.innerWidth<=430,n=r?.pointer??(o?"coarse":"fine"),s=e.surface==="page";t.dataset.mangaFormFactor=r?.formFactor??(o?"phone":"desktop"),t.dataset.mangaPointer=n,t.dataset.mangaSurface=e.surface;let c=r?.insets??{top:0,right:0,bottom:0,left:0};return t.style.setProperty("--manga-inset-top",`${Math.max(0,Math.round(c.top))}px`),t.style.setProperty("--manga-inset-right",`${Math.max(0,Math.round(c.right))}px`),t.style.setProperty("--manga-inset-bottom",`${Math.max(0,Math.round(c.bottom))}px`),t.style.setProperty("--manga-inset-left",`${Math.max(0,Math.round(c.left))}px`),{isPhone:o,isPageSurface:s}}function Nn(e){return{quality:e?"saver":"balanced"}}function si(e,t){if(!e||typeof e!="object"||Array.isArray(e))return t;let r=e;return{quality:r.quality==="saver"||r.quality==="balanced"||r.quality==="original"?r.quality:t.quality,...r.readingMode==="strip"||r.readingMode==="paged"?{readingMode:r.readingMode}:{},...typeof r.darkCanvas=="boolean"?{darkCanvas:r.darkCanvas}:{},...typeof r.spreadMode=="boolean"?{spreadMode:r.spreadMode}:{},...typeof r.stripMaxWidthPct=="number"&&Number.isFinite(r.stripMaxWidthPct)?{stripMaxWidthPct:Math.max(55,Math.min(100,Math.round(r.stripMaxWidthPct)))}:{}}}function ii(){oi(),bn(document),Tt.setLocale(navigator.language);let e=document.getElementById("root");if(!e)return;e.className="ext ext-container manga-app";let t=_r(),r=new St(t),o=!1,n=!1,s=!1,c=!1,d="loading",i=null,l=null,h=Nn(!1),_=null,O=null,S=null,y=null,$=null,H=null,I=0,L=()=>{O&&(O.dispose(),O=null),S&&(S.dispose(),S=null),y&&(y.dispose(),y=null,$=null),H&&(H.dispose(),H=null),e.replaceChildren()},B=f=>{L(),d="loading";let R=document.createElement("div");R.className="manga-center-state",H=wr(R,{label:f}),e.appendChild(R)},V=(f,R)=>{L(),d="error",_={title:f,body:R};let A=document.createElement("div");A.className="manga-center-state",H=Xe(A,{title:f,body:R,action:{label:u("\u91CD\u8BD5\u8FDE\u63A5"),onClick:()=>{U()}}}),e.appendChild(A)},X=(f,R)=>{t.toast({kind:f,message:R}).catch(()=>{})},le=async()=>{let f=Nn(s);if(!n){h=f;return}try{let R=await t.storage.get(Un,{scope:"device"});h=si(R,f)}catch{h=f}},ue=async f=>{if(h={...h,...f},!!n)try{await t.storage.set(Un,{quality:h.quality,...h.readingMode?{readingMode:h.readingMode}:{},...h.darkCanvas!==void 0?{darkCanvas:h.darkCanvas}:{},...h.spreadMode!==void 0?{spreadMode:h.spreadMode}:{},...h.stripMaxWidthPct!==void 0?{stripMaxWidthPct:h.stripMaxWidthPct}:{}},{scope:"device"})}catch{}},Z=f=>{if(i){let R=i.books.map(D=>D.id===f.bookId?{...D,progress:f}:D),A=R.filter(D=>D.progress!==null).sort((D,G)=>(G.progress?.updatedAt??0)-(D.progress?.updatedAt??0)).slice(0,6);i={...i,books:R,recent:A}}if(l&&l.book.id===f.bookId){let R=new Set(f.completedChapterIds);l={...l,progress:f,book:{...l.book,progress:f},chapters:l.chapters.map(A=>({...A,completed:R.has(A.id),lastPageIndex:typeof f.chapterPages[A.id]=="number"?f.chapterPages[A.id]:A.lastPageIndex}))}}},J=()=>{if(!i){U();return}L(),d="library",O=new xt(e,r,i,{onOpenBook:f=>{v(f)},onContinueBook:f=>{T(f)},onToggleFavorite:f=>{pe(f)},onRefresh:async()=>{try{let f=await r.rescan();i=f,O?.updateData(f)}catch(f){X("error",f instanceof Error?f.message:u("\u672A\u77E5\u9519\u8BEF"))}},onBootstrapReplaced:f=>{i=f},onToast:X})},pe=async f=>{try{let R=await r.updateBookMeta(f.id,{favorite:!f.favorite});if(i){let A=i.books.map(D=>D.id===f.id?{...D,favorite:R.bookPrefs.favorite===!0,bookPrefs:R.bookPrefs}:D);i={...i,books:A},O?.updateData(i)}}catch(R){X("error",R instanceof Error?R.message:u("\u672A\u77E5\u9519\u8BEF"))}},ce=f=>{l=f,L(),d="detail";let R=i?.preferences??ze;S=new bt(e,r,f,R,{onBack:()=>J(),onOpenChapter:(A,D)=>{b(f,A,D)},onUpdateBookPrefs:async A=>{try{let D=await r.updateBookMeta(f.book.id,A),G={...f,bookPrefs:D.bookPrefs,book:{...f.book,favorite:D.bookPrefs.favorite===!0,bookPrefs:D.bookPrefs}};l=G,i&&(i={...i,books:i.books.map(Y=>Y.id===f.book.id?G.book:Y)}),S?.update(G,i?.preferences??ze)}catch(D){X("error",D instanceof Error?D.message:u("\u672A\u77E5\u9519\u8BEF"))}},onToggleChapterRead:async(A,D)=>{try{let G=await r.saveProgress({bookId:f.book.id,chapterId:A.id,position:{kind:"pages",pageIndex:D?Math.max(0,(A.pageCount??1)-1):0,totalPages:A.pageCount??1},completed:D,updatedAt:Date.now(),force:!0});Z(G.progress),l&&S?.update(l,i?.preferences??ze)}catch(G){X("error",G instanceof Error?G.message:u("\u672A\u77E5\u9519\u8BEF"))}}})},v=async f=>{let R=++I;B(f.title);try{let A=await r.getBookDetail(f.id);if(R!==I)return;if(A.chapters.length===1){let D=A.chapters[0],G=A.progress?.chapterId===D.id&&A.progress.position.kind==="pages"?A.progress.position.pageIndex:0,Y=A.progress?.chapterId===D.id&&A.progress.position.kind==="pages"?A.progress.position.scrollRatio:0;await b(A,D,G,Y);return}ce(A)}catch(A){if(R!==I)return;X("error",A instanceof Error?A.message:u("\u52A0\u8F7D\u5931\u8D25")),J()}},T=async f=>{let R=++I;B(f.title);try{let A=await r.getBookDetail(f.id);if(R!==I)return;let D=A.progress,G=(D?A.chapters.find(Ae=>Ae.id===D.chapterId):null)??A.chapters[0];if(!G){ce(A);return}let Y=D?.chapterId===G.id&&D.position.kind==="pages"?D.position.pageIndex:0,F=D?.chapterId===G.id&&D.position.kind==="pages"?D.position.scrollRatio:0;await b(A,G,Y,F)}catch(A){if(R!==I)return;X("error",A instanceof Error?A.message:u("\u52A0\u8F7D\u5931\u8D25")),J()}},b=async(f,R,A,D=0)=>{let G=++I;l=f,B(R.title);try{let Y=await r.getChapterPages(R.id);if(G!==I)return;let F=A,Ae=D;Y.progress&&Y.progress.chapterId===R.id&&Y.progress.position.kind==="pages"&&A===0&&(F=Y.progress.position.pageIndex,Ae=Y.progress.position.scrollRatio??0),L(),d="reader",$=f.book.id,y=Mn({container:e,client:r,payload:Y,chapters:f.chapters,initialPageIndex:F,initialScrollRatio:Ae,bookPrefs:f.bookPrefs,globalPrefs:i?.preferences??ze,devicePrefs:h,isPhone:s,isPageSurface:c,onBack:()=>{f.chapters.length>1&&l?ce(l):J()},onSelectChapter:(W,z)=>{let K=(l??f).chapters.find(Ie=>Ie.id===W);K&&b(l??f,K,z,0)},onUpdateBookPrefs:async W=>{let z=await r.updateBookMeta(f.book.id,W);l&&l.book.id===f.book.id&&(l={...l,bookPrefs:z.bookPrefs,book:{...l.book,bookPrefs:z.bookPrefs}}),i&&(i={...i,books:i.books.map(K=>K.id===f.book.id?{...K,bookPrefs:z.bookPrefs}:K)})},onUpdateGlobalPrefs:async W=>{let z=await r.updatePreferences(W);i&&(i={...i,preferences:z.preferences})},onUpdateDevicePrefs:ue,onProgressSaved:W=>{Z(W)}})}catch(Y){if(G!==I)return;X("error",Y instanceof Error?Y.message:u("\u52A0\u8F7D\u5931\u8D25")),f.chapters.length>1?ce(f):J()}},U=async()=>{B(u("\u6B63\u5728\u52A0\u8F7D\u6F2B\u753B\u4E66\u5E93\u2026"));try{await le(),i=await r.bootstrap(),J()}catch(f){if(f instanceof fe&&(f.code==="NO_SERVICE"||f.code==="DISABLED")){V(u("\u672C\u5730\u670D\u52A1\u672A\u542F\u52A8\u6216\u672A\u6388\u6743"),u("\u8BF7\u5728 OpenChamber\u300C\u8BBE\u7F6E \u2192 \u6269\u5C55 \u2192 \u6F2B\u753B\u300D\u4E2D\u542F\u7528\u5E76\u5141\u8BB8\u672C\u5730\u670D\u52A1\uFF0C\u7136\u540E\u5237\u65B0\u3002"));return}V(u("\u52A0\u8F7D\u5931\u8D25"),f instanceof Error?f.message:u("\u672A\u77E5\u9519\u8BEF"))}};B(u("\u6B63\u5728\u8FDE\u63A5 OpenChamber\u2026")),t.onReady(f=>{mr(f,document.documentElement);let R=Tt.setLocale(f.locale),A=ni(f);if(s=A.isPhone,c=A.isPageSurface,n=f.features?.deviceStorage===!0,r.configure({supportsBytes:f.features?.serviceBytes===!0,isPhone:s}),!o){o=!0,U();return}y?.updateContext({isPhone:s,isPageSurface:c}),R&&(d==="library"?O?.rerender():d==="detail"?S?.rerender():d==="reader"?y?.rerender():d==="error"&&_&&V(_.title,_.body))}),t.onServiceEvent(f=>{if(f.topic!=="progress-updated"||!f.data||typeof f.data!="object"||Array.isArray(f.data))return;let R=f.data,A=typeof R.bookId=="string"?R.bookId:"",D=typeof R.chapterId=="string"?R.chapterId:"",G=typeof R.pageIndex=="number"?R.pageIndex:0,Y=typeof R.updatedAt=="number"?R.updatedAt:0;!A||!D||(d==="reader"&&y&&$===A?y.notifyRemoteProgress(D,G,Y):d==="library"&&o&&r.bootstrap().then(F=>{i=F,d==="library"&&O?.updateData(F)}).catch(()=>{}))}),document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){y?.flushProgressNow();return}if(o&&d==="reader"&&$&&y){let f=$;r.getBookDetail(f).then(R=>{R.progress&&R.progress.position.kind==="pages"&&y?.notifyRemoteProgress(R.progress.chapterId,R.progress.position.pageIndex,R.progress.updatedAt)}).catch(()=>{})}})}ii();})();
