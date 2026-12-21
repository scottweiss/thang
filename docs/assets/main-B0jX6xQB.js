const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/rack-CDkB6JhE.js","assets/wav-xujVLxuE.js"])))=>i.map(i=>d[i]);
var Pe=Object.defineProperty;var Ee=(s,e,t)=>e in s?Pe(s,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):s[e]=t;var y=(s,e,t)=>Ee(s,typeof e!="symbol"?e+"":e,t);import{_ as Be,d as de,E as se,f as ge,t as ae,s as Re,a as ee,b as K,e as he,n as ve,c as Ie,g as De,h as ye,i as He,D as ke,P as _e,p as Ne,S as ze}from"./wav-xujVLxuE.js";let B,L,R,J,re=.8,le=de(),Q;async function Ve(s,e){Q=s,(!B||B.state==="closed")&&(B=new AudioContext,J=void 0,L=void 0,R=void 0);const t=B;t.onstatechange=()=>{t===B&&t.state==="closed"&&Q&&e()};const a=t.resume();J||(J=Be(()=>import("./rack-CDkB6JhE.js").then(o=>o.a),__vite__mapDeps([0,1])).then(async({createRack:o})=>{const r=await o(t,()=>Q==null?void 0:Q());if(t!==B||t.state==="closed")throw new Error("Audio context closed");L=r.rack,R=r.repl,L.setVolume(re),L.setMix(le)}).catch(o=>{throw t===B&&(J=void 0),o})),await Promise.all([a,J])}async function qe(s){return L?L.samples.prepare(s):!1}function Oe(){return!!R&&(B==null?void 0:B.state)!=="closed"}async function Ue(){B&&B.state!=="running"&&B.state!=="closed"&&await B.resume()}async function Me(s){if(!R)throw new Error("Audio has not started");if(!await R.evaluate(s))throw R.state.evalError??new Error("Could not play this pattern")}function Fe(s){re=Math.min(1,Math.max(0,s)),L==null||L.setVolume(re)}function ne(s){le=s,L==null||L.setMix(le)}function je(s){R==null||R.setCps(s/240)}function Y(){Q=void 0,R==null||R.stop(),L==null||L.release()}async function Ge(){await(B==null?void 0:B.suspend())}function X(){return(B==null?void 0:B.currentTime)??0}function Se(){const s=R==null?void 0:R.scheduler;return s!=null&&s.started?Math.max(0,s.now()-.05*s.cps):0}function Qe(){const s=R==null?void 0:R.scheduler;if(!(s!=null&&s.started))return 0;const e=Math.ceil(s.lastEnd*1e3)/1e3;return L==null||L.release(X()+Math.max(0,(e-Se())/s.cps-.02)),e}function We(){return(L==null?void 0:L.analyser)??null}function Ke(){var s;return(s=L==null?void 0:L.recent)==null?void 0:s.snapshot()}function we(s,e){return e.solo&&!s.getPiece().voicing[e.solo]?{...e,solo:void 0}:e}class Je{constructor(e){y(this,"engine");y(this,"mix");y(this,"patches");y(this,"status","ready");y(this,"startedAt",0);y(this,"clockStartedAt",0);y(this,"canResume",!1);y(this,"listener");y(this,"prevChord","");y(this,"prevSection","");y(this,"session",0);y(this,"fallback",!1);y(this,"onClosed",()=>{++this.session,Y(),this.canResume=!1,this.status="error",this.emit()});y(this,"tick",()=>{if(this.status!=="playing")return;const e=Re(Se(),(X()-this.clockStartedAt)*1e3);this.engine.syncToCycle(e)?this.refresh():this.emit()});this.engine=e?ge(e):new se("downtempo"),this.mix=we(this.engine,(e==null?void 0:e.mix)??de()),this.patches=(e==null?void 0:e.patches)??{}}onState(e){this.listener=e,this.emit()}take(){return ae(this.engine,this.mix,this.patches)}originalVoicing(){return this.engine.getOriginalVoicing()}sections(){return this.engine.getPiece().sections}warmSamples(){const e=this.engine.getPiece().voicing;Oe()&&qe(e).then(t=>{this.engine.getPiece().voicing===e&&(this.fallback=!t,this.emit())})}async start(e){if(this.status==="playing"||this.status==="loading")return;e&&e!==this.engine.getMood()&&this.setMood(e);const t=++this.session;this.status="loading",this.emit();try{if(await Ve(this.tick,this.onClosed),t!==this.session)return;if(ne(this.mix),this.warmSamples(),!this.canResume&&(this.engine.beginAt(0),this.clockStartedAt=X(),this.startedAt=this.clockStartedAt,await Me(this.engine.getScheduledCode()),t!==this.session)){this.status!=="loading"&&Y();return}this.canResume=!0,this.status="playing",this.emit()}catch(a){t===this.session&&this.fail(a)}}pause(){if(this.status!=="playing")return;this.status="paused";const e=++this.session;Ge().catch(t=>{e===this.session&&this.fail(t)}),this.emit()}stop(){++this.session,Y(),this.canResume=!1,this.status="ready",this.engine.seekSection(0),this.emit()}toggle(){this.status==="loading"?this.stop():this.status==="playing"?this.pause():this.start()}fail(e){console.error("Playback failed",e),this.onClosed()}recover(){if(this.fallback&&this.warmSamples(),this.status!=="playing")return;const e=this.session;Ue().catch(t=>{e===this.session&&this.fail(t)})}anchor(){return this.status==="playing"?Qe():(this.canResume&&(Y(),this.canResume=!1),0)}setMood(e){e!==this.engine.getMood()&&this.load(ae(new se(e)))}regenerate(){const e=new se(this.engine.getMood());this.load(ae(e,this.mix,this.patches))}load(e){const t=ge(e);t.beginAt(this.anchor()),this.engine=t,this.startedAt=X(),this.mix=we(t,e.mix),this.patches=e.patches,this.fallback=!1,ne(this.mix),this.warmSamples(),this.refresh(!0)}skipPhrase(){this.engine.skipPhrase(this.anchor()),this.refresh(!0)}previousPhrase(){this.engine.previousPhrase(this.anchor()),this.refresh(!0)}skipSection(){this.engine.skipSection(this.anchor()),this.refresh(!0)}seek(e,t=0){var a;(a=this.sections()[e])!=null&&a.phrases[t]&&(this.engine.seekSection(e,this.anchor(),t),this.refresh(!0))}varyPhrase(){const e=this.engine,{sectionIndex:t,phraseIndex:a}=e.snapshot(),o=e.varyPhrase();return e.beginAt(this.anchor()),this.refresh(!0),()=>{if(this.engine!==e||!o())return;const r=e.snapshot();r.sectionIndex===t&&r.phraseIndex===a&&e.beginAt(this.anchor()),this.refresh(!0)}}toggleLoop(){this.engine.setLoopSection(!this.engine.snapshot().loopSection),this.refresh()}setTempo(e){this.engine.setTempo(e),this.canResume&&je(this.engine.getTempo()),this.emit()}setRoot(e){this.engine.setRoot(e),this.engine.beginAt(this.anchor()),this.refresh(!0)}setSwing(e){this.engine.setSwing(e),this.refresh()}setMix(e){this.mix=e,ne(e),this.emit()}setPatches(e){this.patches=e,this.engine.setPatches(e),this.warmSamples(),this.refresh()}refresh(e=!1){if(this.canResume){const t=this.session;Me(this.engine.getScheduledCode()).catch(a=>{t===this.session&&this.fail(a)})}this.emit(e)}snapshot(){return{...this.engine.snapshot(),elapsed:this.canResume?Math.max(0,X()-this.startedAt):0,status:this.status,playing:this.status==="playing",chordChanged:!1,sectionChanged:!1,fallback:this.fallback}}emit(e=!1){if(!this.listener)return;const t=this.snapshot(),a=`${t.seed}:${t.sectionIndex}`,o=`${a}:${t.phraseIndex}:${t.currentChordDegree}:${t.currentChordQuality}`;t.chordChanged=e||o!==this.prevChord,t.sectionChanged=a!==this.prevSection,this.prevChord=o,this.prevSection=a,this.listener(t)}}function Xe(s,e,t){return new Promise((a,o)=>{if(e.aborted)return o(new DOMException("Cancelled","AbortError"));const r=document.createElement("iframe");r.hidden=!0,r.title="Audio renderer",r.src="/thang/render.html";let d=0,l;function u(){clearTimeout(l),l=window.setTimeout(()=>p(new Error("Export stalled. Try a shorter selection.")),18e4)}const i=()=>p(new DOMException("Cancelled","AbortError"));function p(c){clearTimeout(l),window.removeEventListener("message",h),e.removeEventListener("abort",i),r.remove(),c&&o(c)}function h(c){if(c.source!==r.contentWindow||c.origin!==location.origin)return;const f=c.data;f!=null&&f.ready?r.contentWindow.postMessage(s,location.origin):typeof(f==null?void 0:f.progress)=="number"&&f.progress>d?(u(),d=f.progress,t(d)):f!=null&&f.error?p(new Error(f.error)):(f==null?void 0:f.data)instanceof ArrayBuffer&&(p(),a(f))}e.addEventListener("abort",i,{once:!0}),window.addEventListener("message",h),u(),document.body.append(r)})}/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ze={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xe=([s,e,t])=>{const a=document.createElementNS("http://www.w3.org/2000/svg",s);return Object.keys(e).forEach(o=>{a.setAttribute(o,String(e[o]))}),t!=null&&t.length&&t.forEach(o=>{const r=xe(o);a.appendChild(r)}),a},Ye=(s,e={})=>{const a={...Ze,...e};return xe(["svg",a,s])};/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const et=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const tt=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const st=[["rect",{width:"12",height:"12",x:"2",y:"10",rx:"2",ry:"2"}],["path",{d:"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"}],["path",{d:"M6 18h.01"}],["path",{d:"M10 14h.01"}],["path",{d:"M15 6h.01"}],["path",{d:"M18 9h.01"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const at=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const nt=[["path",{d:"m19 6-5.2-3.9a.5.5 0 0 0-.8.4V18"}],["circle",{cx:"9",cy:"18",r:"4"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ot=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const it=[["path",{d:"M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const rt=[["path",{d:"M10 8h.01"}],["path",{d:"M12 12h.01"}],["path",{d:"M14 8h.01"}],["path",{d:"M16 12h.01"}],["path",{d:"M18 8h.01"}],["path",{d:"M6 8h.01"}],["path",{d:"M7 16h10"}],["path",{d:"M8 12h.01"}],["rect",{width:"20",height:"16",x:"2",y:"4",rx:"2"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lt=[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ct=[["path",{d:"m16 6 4 14"}],["path",{d:"M12 6v14"}],["path",{d:"M8 8v12"}],["path",{d:"M4 4v16"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const dt=[["path",{d:"M9 17H7A5 5 0 0 1 7 7h2"}],["path",{d:"M15 7h2a5 5 0 1 1 0 10h-2"}],["line",{x1:"8",x2:"16",y1:"12",y2:"12"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ht=[["path",{d:"M16 5H3"}],["path",{d:"M11 12H3"}],["path",{d:"M11 19H3"}],["path",{d:"M21 16V5"}],["circle",{cx:"18",cy:"16",r:"3"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ut=[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pt=[["path",{d:"M8 3H5a2 2 0 0 0-2 2v3"}],["path",{d:"M21 8V5a2 2 0 0 0-2-2h-3"}],["path",{d:"M3 16v3a2 2 0 0 0 2 2h3"}],["path",{d:"M16 21h3a2 2 0 0 0 2-2v-3"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ft=[["path",{d:"M12 11.4V9.1"}],["path",{d:"m12 17 6.59-6.59"}],["path",{d:"m15.05 5.7-.218-.691a3 3 0 0 0-5.663 0L4.418 19.695A1 1 0 0 0 5.37 21h13.253a1 1 0 0 0 .951-1.31L18.45 16.2"}],["circle",{cx:"20",cy:"9",r:"2"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mt=[["path",{d:"M8 3v3a2 2 0 0 1-2 2H3"}],["path",{d:"M21 8h-3a2 2 0 0 1-2-2V3"}],["path",{d:"M3 16h3a2 2 0 0 1 2 2v3"}],["path",{d:"M16 21v-3a2 2 0 0 1 2-2h3"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bt=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gt=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vt=[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yt=[["path",{d:"M10 13v4"}],["path",{d:"M14 13v4"}],["path",{d:"M18 13v4"}],["path",{d:"M2 13h20"}],["path",{d:"M22 11.5A3.5 3.5 0 0 0 18.5 8a3.52 3.52 0 0 1-3.173-2A7 7 0 0 0 2 9v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z"}],["path",{d:"M6 13v4"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const kt=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Mt=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wt=[["path",{d:"m17 2 4 4-4 4"}],["path",{d:"M3 11v-1a4 4 0 0 1 4-4h14"}],["path",{d:"m7 22-4-4 4-4"}],["path",{d:"M21 13v1a4 4 0 0 1-4 4H3"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $t=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const St=[["path",{d:"m18 14 4 4-4 4"}],["path",{d:"m18 2 4 4-4 4"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xt=[["path",{d:"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z"}],["path",{d:"M3 20V4"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ct=[["path",{d:"M21 4v16"}],["path",{d:"M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const At=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Tt=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{d:"M20 2v4"}],["path",{d:"M22 4h-4"}],["circle",{cx:"4",cy:"20",r:"2"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Lt=[["path",{d:"M10 11v6"}],["path",{d:"M14 11v6"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{d:"M3 6h18"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Pt=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}],["path",{d:"M16 9a5 5 0 0 1 0 6"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Et=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}],["path",{d:"M16 9a5 5 0 0 1 0 6"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bt=[["path",{d:"M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z"}],["path",{d:"m16.5 14.5 5-5"}],["path",{d:"m16.5 9.5 5 5"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Rt=[["path",{d:"M2 12q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 19q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 5q2.5 2 5 0t5 0 5 0 5 0"}]];/**
 * @license lucide v1.90.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const It=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]],Dt={Check:et,ChevronDown:tt,Dices:st,Download:at,Heart:ot,Endless:it,Keyboard:rt,ListMusic:ht,Sparkles:Tt,Library:ct,Link2:dt,LoaderCircle:ut,Maximize:pt,Metronome:ft,Minimize:mt,Minus:bt,Music2:nt,Pause:gt,Pencil:vt,Piano:yt,Play:kt,Plus:Mt,Repeat:wt,RotateCcw:$t,Shuffle:St,SkipBack:xt,SkipForward:Ct,SlidersHorizontal:At,LayoutGrid:lt,Trash2:Lt,Volume1:Pt,Volume2:Et,VolumeX:Bt,Waves:Rt,X:It};function $(s,e=18,t=!1){return Ye(Dt[s],{"aria-hidden":"true",width:e,height:e,"stroke-width":1.85,fill:t?"currentColor":"none"}).outerHTML}function N(s,e,t,a=19,o=!1){return`<button type="button" class="icon-btn" id="${s}" aria-label="${e}" title="${e}">${$(t,a,o)}</button>`}function F(s,e,t,a=19,o=!1){s.title!==e&&(s.title=e,s.setAttribute("aria-label",e),s.innerHTML=$(t,a,o))}function m(s){return document.getElementById(s)}function te(s){const e=Number(s.min),t=100*(s.valueAsNumber-e)/(Number(s.max)-e);s.style.setProperty("--fill",`${t}%`)}function Ht(s){const e=a=>String(Math.floor(a)).padStart(2,"0"),t=Math.floor(s/3600);return`${t?t+":":""}${e(s/60%60)}:${e(s%60)}`}function q(s,e,t,a,o,r,d,l){return{name:s,accent:e,sky:t,haze:a,sun:o,glow:r,line:d,shadow:l}}const O={downtempo:q("Downtempo","#ff8556","#1d1929","#bf4839","#fff1bd","#ff6633","#ffa25f","#af67b4"),plantasia:q("Plantasia","#a6dc6d","#0e2626","#3f9569","#ffefab","#f0ae4a","#c7e95d","#3dd3a1"),trance:q("Trance","#af91ff","#1a1539","#6f49bc","#fff0ff","#fe6fe5","#e591ff","#698bff"),ambient:q("Ambient","#80c8ff","#0d2039","#315f9b","#fbf8e9","#a4e5fd","#81daff","#8895eb"),lofi:q("Lo-fi","#eeb768","#2a1926","#a9505f","#fff4d6","#ffa265","#ffce82","#da8298"),disco:q("Disco","#f28bc4","#311632","#bb3761","#fff4bb","#ff9b48","#ff99a2","#e364dc"),avril:q("Avril","#ffc5a3","#2c202b","#91504b","#faf6dc","#f7a276","#ffe2b0","#e79085"),blockhead:q("Blockhead","#ed916f","#221b24","#b4482a","#ffe0b5","#fe803b","#f97450","#dc9855"),flim:q("Flim","#92d7cf","#102b36","#408592","#fffde2","#9deec2","#91f7e7","#8498d5"),xtal:q("Xtal","#93abff","#151933","#4b59a1","#fff2ff","#e7a2fb","#84afff","#d58afa"),syro:q("Syro","#d1dc69","#1c271e","#708d3f","#fffed2","#d7f564","#edf969","#48bea2"),dnb:q("Drum & Bass","#db90ff","#201536","#a5448b","#ffe9dd","#ff608d","#ff8ae2","#938aff")},Ce="1234567890qw",oe=s=>{var e;return(e=Ce[ee.indexOf(s)])==null?void 0:e.toUpperCase()};function _(s,e){return Array.from({length:s},(t,a)=>e(a)).join("")}function _t(s,e,t,a=0){return _(s,o=>`<ellipse cx="0" cy="${a}" rx="${e}" ry="${t}" transform="rotate(${o*(a?360:180)/s})"/>`)}function Ae(s){let e;switch(s){case"downtempo":e=_(7,t=>`<path d="M-25 ${4*t-8} C-14 ${4*t-29} -7 ${4*t+7} 3 ${4*t-11} S16 ${4*t-25} 25 ${4*t-17}"/>`);break;case"trance":e=_t(12,10,24);break;case"ambient":e=_(8,t=>`<ellipse cx="0" cy="${12-3.7*t}" rx="${25-Math.abs(3-t)*1.4}" ry="8.7"/>`);break;case"lofi":e=_(7,t=>`<path d="M${-23+t*3.35} 16 V1 a${23-t*3.35} ${23-t*3.35} 0 0 1 ${46-t*6.7} 0 V16"/>`);break;case"disco":e=`<g transform="rotate(-25)"><circle r="22"/>${_(3,t=>`<ellipse rx="${(t+1)*6.6}" ry="22"/>`)}${_(5,t=>`<path d="M${-Math.sqrt(484-(t-2)**2*64)} ${(t-2)*8} h${2*Math.sqrt(484-(t-2)**2*64)}"/>`)}</g>`;break;case"plantasia":e='<path d="M0 23V-5 M0 17 Q-17 17 -22 -1 Q-5 0 0 17 M0 9 Q16 12 23 -9 Q6 -9 0 9 M0 -4 Q-13 -12 -2 -26 Q10 -15 0 -4"/>'+_(3,t=>`<path d="M-22 -1 Q${-7-t*4} ${2+t*5} 0 17 M23 -9 Q${9+t*4} ${-5+t*4} 0 9 M-2 -26 Q${-6+t*6} -15 0 -4"/>`);break;case"avril":e=_(10,t=>`<ellipse cx="0" cy="-12" rx="5.7" ry="12.2" transform="rotate(${t*36})"/>`);break;case"blockhead":e=_(6,t=>`<path d="M0 ${-23+4.55*t} l21 11 -21 11 -21 -11 Z"/>`);break;case"flim":e=_(5,t=>`<path transform="translate(-5 3) scale(${1-.16*t})" d="M0 -22 Q1 -2 20 0 Q2 2 0 22 Q-2 1 -20 0 Q-2 -2 0 -22Z"/>`)+'<path d="M15 -24 Q15 -14 24 -14 Q15 -13 15 -4 Q14 -13 6 -14 Q14 -14 15 -24Z" fill="currentColor"/>';break;case"xtal":e=_(7,t=>`<rect x="-16" y="-16" width="32" height="32" rx="2" transform="rotate(${45+t*8}) scale(${1-t*.115})"/>`);break;case"syro":e=_(9,t=>`<ellipse cx="${(t-4)*3.25}" cy="0" rx="10" ry="22" transform="rotate(${32*Math.sin(t*.7)})"/>`);break;case"dnb":e=_(15,t=>{const a=3+16*(.5+.5*Math.sin(.85*t-1.25))+t%2*4;return`<path stroke-width="2" d="M${-24.5+3.5*t} ${-a} v${2*a}"/>`});break}return`<svg class="mood-mark" viewBox="-29 -29 58 58" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${e}</svg>`}const Te=s=>s==="last"?sessionStorage:localStorage;function ue(s){try{return Te(s).getItem("thang."+s)}catch{return null}}function pe(s,e){try{return Te(s).setItem("thang."+s,e),!0}catch{return!1}}const fe="library.v1";function j(){try{const s=JSON.parse(ue(fe)??"[]");return Array.isArray(s)?s.filter(e=>e&&typeof e.name=="string"&&Number.isFinite(e.savedAt)&&K(e.recipe)):[]}catch{return[]}}function Z(s){return pe(fe,JSON.stringify(s))}function Nt(s,e){return{recipe:he(s),name:`${O[s.mood].name} ${String(e+1).padStart(2,"0")}`,savedAt:Date.now()}}const zt=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];class Vt{constructor(e,t,a){y(this,"dialog",m("modal"));y(this,"body",m("modalContent"));y(this,"cancel");this.runtime=e,this.changed=t,this.notify=a,this.dialog.addEventListener("click",o=>{o.target===this.dialog&&this.dialog.close()}),m("closeModal").onclick=()=>this.dialog.close(),this.dialog.addEventListener("close",()=>{var o;(o=this.cancel)==null||o.call(this),this.cancel=void 0,this.body.replaceChildren()})}show(e,t){m("modalTitle").textContent=e,this.body.innerHTML=t,this.dialog.open||this.dialog.showModal()}shortcuts(){const e=[["Play or pause","Space"],["Previous / next phrase","← →"],["Next section","S"],["Loop section","L"],["Generate new take","N"],["Save take","B"],["Mixer / moods","M"],["Score / moods","G"],["Vary current phrase","R"],["Toggle immersive view","F"],["Close view","Esc"],["Show shortcuts","?"]];this.show("Keyboard shortcuts",`<dl class="hotkeys">${e.map(([t,a])=>`<div><dt>${t}</dt><dd><kbd>${a}</kbd></dd></div>`).join("")}</dl>
      <p class="footnote">Use the keys marked on each mood to switch directly. C also skips to the next phrase.</p>`)}tune(e){const t=this.runtime.take(),{scaleType:a}=this.runtime.snapshot().key;this.show("Tempo & key",`<div class="tune">
      <div class="tune-label"><label for="bpm">Tempo</label>
        <div class="stepper">${N("slower","One BPM slower","Minus",16)}
        <output id="bpmText"></output>${N("faster","One BPM faster","Plus",16)}</div>
      </div>
      <input type="range" id="bpm" min="50" max="200" value="${t.tempo}">
      <div class="tune-label"><label for="root">Key</label>
        <select id="root">${zt.map(p=>`<option value="${p}" ${ve(t.root)===ve(p)?"selected":""}>${p.replace("#","♯").replace("b","♭")} ${a}</option>`).join("")}</select>
      </div>
      <div class="tune-label"><label for="swing">Swing</label><output id="swingText"></output></div>
      <input type="range" id="swing" min="0" max="35" value="${Math.round(t.swing*100)}">
      <div class="dialog-actions"><button class="secondary" id="tap">Tap tempo</button>
        <button class="primary" id="done">Done</button></div></div>`);const o=m("bpm"),r=m("swing"),d=m("root"),l=()=>{te(o),te(r),m("bpmText").textContent=o.value+" BPM",m("swingText").textContent=r.value+"%"};l();const u=p=>{o.valueAsNumber=p,this.runtime.setTempo(o.valueAsNumber),this.changed(),l()};m("slower").onclick=()=>u(o.valueAsNumber-1),m("faster").onclick=()=>u(o.valueAsNumber+1),o.oninput=()=>u(o.valueAsNumber),r.oninput=l,r.onchange=()=>{this.runtime.setSwing(r.valueAsNumber/100),this.changed()},d.onchange=()=>{this.runtime.setRoot(d.value),this.changed()};const i=[];m("tap").onclick=()=>{const p=performance.now();p-i[i.length-1]>1600&&(i.length=0),i.push(p),i.length>6&&i.shift(),i.length>1&&p!==i[0]&&u(Math.round(6e4*(i.length-1)/(p-i[0]))),m("tap").textContent=i.length===1?"Tap again":"Tap tempo"},m("done").onclick=()=>this.dialog.close(),(e==="key"?d:o).focus()}library(){const e=j();this.show("Saved takes",e.length?'<p class="footnote">Saved in this browser. Open a take to play it or share its link.</p><div id="savedList"></div>':`<div class="empty-state">${$("Heart",32)}<h3>No saved takes yet</h3><p>Use the heart next to a mood to save the music and your mix in this browser.</p></div>`);for(const t of e){const a=K(t.recipe),o=document.createElement("div");o.className="saved-row",o.style.setProperty("--art",O[a.mood].accent),o.innerHTML=`<button class="open-take">${Ae(a.mood)}<span><strong></strong>
        <small>${O[a.mood].name} · ${a.root} · ${a.tempo} BPM</small></span></button>
        ${N("","Rename take","Pencil",16)}${N("","Remove take","Trash2",16)}`,o.querySelector("strong").textContent=t.name;const[r,d,l]=o.querySelectorAll("button");d.removeAttribute("id"),l.removeAttribute("id"),r.onclick=()=>{this.runtime.load(a),this.changed(),this.dialog.close()},d.onclick=()=>this.rename(t),l.onclick=()=>{if(!Z(j().filter(u=>u.recipe!==t.recipe))){this.dialog.close(),this.notify("Could not change saved takes in this browser.");return}this.changed(),this.dialog.close(),this.notify("Take removed",()=>{Z([t,...j().filter(u=>u.recipe!==t.recipe)]),this.changed()})},m("savedList").append(o)}}rename(e){this.show("Rename take",`<form id="rename">
      <label for="name">Name</label>
      <input id="name" required maxlength="60" autocomplete="off">
      <div class="dialog-actions"><button type="button" class="secondary" id="back">Cancel</button>
      <button type="submit" class="primary">Save</button></div></form>`);const t=m("name");t.value=e.name,t.select(),m("back").onclick=()=>this.library(),m("rename").onsubmit=a=>{if(a.preventDefault(),!t.value.trim())return;const o=j().map(r=>r.recipe===e.recipe?{...r,name:t.value.trim()}:r);Z(o)?this.library():(this.dialog.close(),this.notify("Could not rename this take."))}}export(){const e=this.runtime.take(),t=this.runtime.snapshot(),a=Ke(),o=a?a.length/a.sampleRate:0,r=new Date().toISOString().slice(0,19).replaceAll(":","-");a&&Ie(a);const d=he(e),l=location.origin+location.pathname+"#"+d,u=this.runtime.sections().reduce((T,E)=>T+E.shape.bars,0),i=`${O[e.mood].name} · ${e.root} ${t.key.scaleType} · ${e.tempo} BPM`;this.show("Export take",`<p class="footnote">${i}</p>
      <button class="copy-link secondary" id="copy">${$("Link2")} Copy endless playback link</button>
      <input id="copyText" hidden readonly aria-label="Playback link">
      <div class="or"><span>or download</span></div>
      <label for="length">Range</label>
      <select id="length">
        <option value="all">Full arrangement · ${u} bars</option>
        <option value="section">Current section · ${t.sectionType} · ${t.phrasesInSection*4} bars</option>
        <option value="phrase">Current loop · 4 bars</option>
        ${a?`<option value="recent">Live mix · last ${Number(o.toFixed(o<1?2:1))} s</option>`:""}
      </select>
      <fieldset id="formats"><legend>Format</legend>
        <label><input type="radio" name="format" value="wav" checked>${$("Waves")} WAV audio</label>
        <label><input type="radio" name="format" value="midi">${$("Piano")} MIDI tracks</label>
      </fieldset>
      <p class="footnote" id="formatHelp">Stereo, 44.1 kHz, 16-bit. Includes your current mix.</p>
      <button id="download" class="primary wide">${$("Download")} Download WAV</button>
      <div id="renderStatus" role="status"></div>`);const p=m("copy");p.onclick=async()=>{try{await navigator.clipboard.writeText(l),p.innerHTML=$("Check")+" Link copied"}catch{const T=m("copyText");T.value=l,T.hidden=!1,T.select()}};const h=m("download"),c=m("length"),f=m("formats"),M=m("renderStatus"),P=()=>f.querySelector("input:checked").value,b=f.querySelector("[value=midi]"),g=f.querySelector("[value=wav]");let S=!1;const k=()=>{const T=c.value==="recent";T&&!b.disabled?(S=b.checked,g.checked=!0):!T&&b.disabled&&S&&(b.checked=!0),b.disabled=T;const E=P()==="wav";h.innerHTML=$("Download")+(E?" Download WAV":" Download MIDI"),M.replaceChildren(),m("formatHelp").textContent=T&&a?`What played just before you opened Export, including live changes. Stereo, ${a.sampleRate/1e3} kHz, 16-bit.`:E?"Stereo, 44.1 kHz, 16-bit. Includes your current mix.":"Separate MIDI tracks with tempo, dynamics and section markers."};f.onchange=c.onchange=k;const C=new AbortController;let A="";this.cancel=()=>{C.abort(),A&&URL.revokeObjectURL(A)},h.onclick=async()=>{h.disabled=f.disabled=c.disabled=!0,h.innerHTML=$("LoaderCircle")+" Rendering…",M.textContent="Playback continues. Close this window to cancel.";const T=P(),E=c.value==="recent"&&a,U=c.value==="all"?void 0:t.sectionIndex,I=c.value==="phrase"?t.phraseIndex:void 0;try{const D=E?{data:await De(E),fallback:!1}:await Xe({type:"render",recipe:d,format:T,section:U,phrase:I},C.signal,n=>{h.innerHTML=$("LoaderCircle")+` Rendering ${Math.floor(n*100)}%`});if(C.signal.aborted)return;A&&URL.revokeObjectURL(A),A=URL.createObjectURL(new Blob([D.data],{type:T==="wav"?"audio/wav":"audio/midi"}));const z=document.createElement("a");z.href=A,z.download=E?`thang-live-${r}Z.wav`:qt(e,T,U===void 0?"":t.sectionType,I),z.textContent="Download again",k(),M.textContent=D.fallback?"Used synthesized sounds for unavailable samples. ":"File ready. ",M.append(z),z.click()}catch(D){C.signal.aborted||(k(),M.textContent=D instanceof Error?D.message:"Could not render this take.")}finally{h.disabled=f.disabled=c.disabled=!1}}}}function qt(s,e,t,a){const o=(t&&"-"+t)+(a===void 0?"":"-"+(a+1));return`thang-${s.mood}-${s.tempo}bpm-${s.seed.toString(36)}-${s.generation+1}${o}.${e==="wav"?"wav":"mid"}`}const $e={bass:"Bass",chord:"Chords",lead:"Lead",pad:"Pad",pulse:"Drums",arp:"Arpeggio",color:"Details"},Ot={gm_acoustic_bass:"Upright bass",gm_epiano1:"Electric piano",gm_epiano2:"Reed piano",gm_slap_bass_1:"Slap bass",gm_electric_guitar_jazz:"Jazz guitar",gm_clavinet:"Clavinet",gm_string_ensemble_1:"Strings",gm_string_ensemble_2:"String section",gm_voice_oohs:"Choir",gm_alto_sax:"Alto sax",gm_piano:"Grand piano",gm_music_box:"Music box",gm_orchestral_harp:"Harp",gm_fretless_bass:"Fretless bass",gm_brass_section:"Brass",gm_muted_trumpet:"Muted trumpet"};function Ut(s){const e=s.sound;if(e==="supersaw")return s.spread===0?"Reese bass":s.unison===5?"Wide saw":"Warm pad";if(e==="sine")return s.fmIndex?s.fmH===3.5?"FM glass":"FM synth":"Sub bass";if(e==="sawtooth")return s.lpenv===4?"Plucked synth":"Sawtooth";const t=e.replace(/^gm_/,"").replaceAll("_"," ");return Ot[e]??t[0].toUpperCase()+t.slice(1)}class Ft{constructor(e,t,a){y(this,"current","");this.panel=e,this.runtime=t,this.changed=a,e.addEventListener("input",o=>{const r=o.target;if(!(r instanceof HTMLInputElement))return;const d=r.dataset.level,{mix:l}=t.take();t.setMix({...l,levels:{...l.levels,[d]:r.valueAsNumber}}),this.changed()}),e.addEventListener("change",o=>{const r=o.target;if(!(r instanceof HTMLSelectElement))return;const d=r.dataset.patch,l={...t.take().patches};r.value?d==="pulse"?l.pulse=r.value:l[d]=r.value:delete l[d],t.setPatches(l),this.changed()}),e.addEventListener("click",o=>{const r=o.target.closest("button");if(!r)return;const d=r.dataset.track,{mix:l}=t.take();if(r.dataset.action==="solo"){const u=l.solo===d?void 0:d;t.setMix({...l,solo:u,muted:l.muted.filter(i=>i!==u)})}else if(r.dataset.action==="mute"){const u=l.muted.includes(d)?l.muted.filter(i=>i!==d):[...l.muted,d];t.setMix({...l,muted:u,solo:l.solo===d?void 0:l.solo})}else r.dataset.action==="reset"&&(t.setMix(de()),t.setPatches({}));this.changed()})}showCue(e,t,a){const o=this.runtime.sections(),r=a.filter(c=>ye(t,c)>0),d=c=>r.some(f=>o[c].shape.activeRoles.has(f)),l=m("mixCue");if(l.hidden=d(e.sectionIndex),l.hidden)return;const u=o.map((c,f)=>(e.sectionIndex+1+f)%o.length).find(d),i=l.querySelector("button"),p=t.solo?$e[t.solo]:"your mix",h=c=>o[c].type[0].toUpperCase()+o[c].type.slice(1);l.querySelector("span").textContent=u===void 0?"All parts are silent.":`${h(e.sectionIndex)} is silent in this mix.`,i.hidden=u===void 0&&!this.panel.hidden,i.textContent=u===void 0?"Open mixer →":`Hear ${p} in ${h(u)} →`,i.onclick=()=>{u!==void 0?this.runtime.seek(u):(m("mixTab").click(),m("mixTab").focus())}}render(e,t=!1){var i,p;if(!t&&!e.sectionChanged)return;const a=this.runtime.originalVoicing(),o=He(a),{mix:r,patches:d}=this.runtime.take();if(this.showCue(e,r,o),this.panel.hidden)return;const l=this.runtime.sections()[e.sectionIndex].shape.activeRoles,u=`${e.mood}:${e.seed}`;u!==this.current&&(this.current=u,this.panel.innerHTML=o.map(h=>{var g,S;const c=$e[h],f=(S=(g=a.pulse)==null?void 0:g.kick)==null?void 0:S.bank,M=h==="pulse"?ke[f]:Ut(a[h]),P=h==="pulse"?Object.entries(ke):Object.entries(_e).map(([k,C])=>[k,C.name]),b=`<label class="patch-select">
          <select data-patch="${h}" aria-label="${c} instrument">
            <option value="">${M} · Default</option>
            <optgroup label="${h==="pulse"?"Drum machines":"Instruments"}">
              ${P.filter(([k])=>h!=="pulse"||k!==f).map(([k,C])=>`<option value="${k}">${C}</option>`).join("")}
            </optgroup>
          </select>${$("ChevronDown",14)}
        </label>`;return`<div class="track" data-role="${h}">
          <span class="track-name"><i></i>${c}</span>${b}
          <input type="range" aria-label="${c} level" min="0" max="150" data-level="${h}">
          <output></output>
          <button data-action="mute" data-track="${h}" title="Mute ${c}" aria-label="Mute ${c}">M</button>
          <button data-action="solo" data-track="${h}" title="Solo ${c}" aria-label="Solo ${c}">S</button>
        </div>`}).join("")+`<div class="mixer-footer">
        <small>A lit dot marks a part in this section.</small>
        <button class="link-btn" data-action="reset">${$("RotateCcw",14)} Reset mix</button></div>`);for(const h of o){const c=this.panel.querySelector(`[data-role="${h}"]`),f=c.querySelector("input"),M=r.levels[h]??100;f.valueAsNumber!==M&&(f.valueAsNumber=M),te(f),f.setAttribute("aria-valuetext",M+"%"),c.querySelector("output").textContent=M+"%",c.querySelector('[data-action="mute"]').setAttribute("aria-pressed",String(r.muted.includes(h))),c.querySelector('[data-action="solo"]').setAttribute("aria-pressed",String(r.solo===h)),c.classList.toggle("silent",!ye(r,h)),c.classList.toggle("present",l.has(h)),c.querySelector(".track-name").setAttribute("title",l.has(h)?"Active in this section":"Enters in another section");const P=d[h];c.querySelector("select").value=h==="pulse"&&P===((p=(i=a.pulse)==null?void 0:i.kick)==null?void 0:p.bank)?"":P??""}}}class jt{constructor(e,t){y(this,"sections");y(this,"root","");y(this,"active");y(this,"bar",-1);this.panel=e,this.runtime=t,e.addEventListener("click",a=>{const o=a.target.closest("[data-phrase]");o&&t.seek(Number(o.dataset.part),Number(o.dataset.phrase))})}render(e){var r,d,l,u,i,p,h;const t=this.runtime.sections();if(this.sections!==t||this.root!==e.key.root){const c=this.panel.contains(document.activeElement)?document.activeElement.id:"",{edits:f}=this.runtime.take();this.root=e.key.root,this.sections=t,this.active=void 0;let M=1;const P=t.map((b,g)=>{const S=b.type[0].toUpperCase()+b.type.slice(1),k=b.phrases.map((C,A)=>{const T=Ne(C,e.key),E=f[`${g}${A}`]!==void 0,U=M;M+=C.bars;const I=T.map((D,z)=>`<span>${D===T[z-1]?"–":D}</span>`).join("");return`<button class="phrase${E?" edited":""}" id="phrase-${g}-${A}" data-part="${g}" data-phrase="${A}"
            aria-label="${S} phrase ${A+1}, bars ${U} to ${M-1}, ${T.join(", ")}${E?", varied":""}"
            aria-pressed="false">
            <small>${String(U).padStart(2,"0")}</small>${I}
          </button>`}).join("");return`<div class="score-row"><h3>${S}</h3><div class="phrase-grid">${k}</div></div>`}).join("");this.panel.innerHTML=`${P}<div class="score-footer">
        <span>Pass ${e.generation+1} · ${M-1} bars</span>
        <small>Select four bars to cue them. Variations last for this pass.</small></div>`,c&&((r=document.getElementById(c))==null||r.focus({preventScroll:!0}))}const a=`phrase-${e.sectionIndex}-${e.phraseIndex}`;((d=this.active)==null?void 0:d.id)!==a&&((l=this.active)==null||l.setAttribute("aria-pressed","false"),(i=(u=this.active)==null?void 0:u.querySelector("[aria-current]"))==null||i.removeAttribute("aria-current"),this.active=document.getElementById(a),this.active.setAttribute("aria-pressed","true"),this.bar=-1);const o=Math.floor(e.phrasePosition);this.bar!==o&&((p=this.active.querySelector("[aria-current]"))==null||p.removeAttribute("aria-current"),(h=this.active.querySelectorAll("span")[o])==null||h.setAttribute("aria-current","true"),this.bar=o)}}const ie=Math.PI*2,{sin:W,cos:Le,exp:Gt,pow:Qt}=Math,ce=s=>Gt(-s*s);function Wt(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296)}function Kt(s,e,t,a,o){const r=Wt(o),d=e<=650&&t<=410,l=d||e<t*1.65,u=e*(l?.687:.738),i=Math.min(t*(d?.19:.288),e*(l?.22:.14)),p=d?Math.max(t*.59,144+i):t*(l?.534:.456);s.fillStyle=a.sky,s.fillRect(0,0,e,t),s.save(),s.translate(u,p),s.scale(1.55,1);const h=s.createRadialGradient(0,0,0,0,0,i*3.15);h.addColorStop(0,a.glow),h.addColorStop(.29,a.haze+"ef"),h.addColorStop(.61,a.haze+"63"),h.addColorStop(1,a.sky+"00"),s.fillStyle=h,s.fillRect(-e,-t,e*2,t*2),s.restore();for(let g=0;g<e*t/410;g++){const S=r()*e,k=r()*t*.84;if(Math.hypot(S-u,k-p)<i)continue;const C=.21+Qt(r(),4)*.89;s.globalAlpha=.2+r()*.66,s.fillStyle=g%4?"#fff3dc":a.line,s.beginPath(),s.arc(S,k,C,0,ie),s.fill(),C>.9&&g%5===0&&(s.fillRect(S-.32,k-3.5,.64,7),s.fillRect(S-2.5,k-.32,5,.64))}s.globalAlpha=1;const c=s.createRadialGradient(u,p,i*.98,u,p,i*1.65);c.addColorStop(0,a.glow+"bb"),c.addColorStop(.3,a.glow+"43"),c.addColorStop(1,a.glow+"00"),s.fillStyle=c,s.fillRect(u-i*2,p-i*2,i*4,i*4),s.save(),s.beginPath(),s.arc(u,p,i,0,ie),s.clip();const f=s.createLinearGradient(u,p-i,u,p+i*.78);f.addColorStop(0,a.sun),f.addColorStop(.58,a.line),f.addColorStop(1,a.glow),s.fillStyle=f,s.fillRect(u-i,p-i,i*2,i*2),s.fillStyle=a.haze;for(let g=1;g<=13;g++)s.globalAlpha=Math.min(1,g/7),s.fillRect(u-i,p+(g-5)*.109*i,2*i,(.004+g*.0036)*i);s.restore(),s.lineWidth=.65;for(const[g,S,k,C]of[[1.17,3.1,6.4,"66"],[1.56,3.25,5.74,"42"],[2.29,3.48,5.92,"32"]])s.beginPath(),s.arc(u,p,i*g,S,k),s.strokeStyle=a.sun+C,s.stroke();for(const[g,S,k]of[[1.17,3.91,2.6],[1.56,5.44,3.35],[2.29,3.68,1.8]])s.beginPath(),s.arc(u+Le(S)*i*g,p+W(S)*i*g,k,0,ie),s.fillStyle=a.sun,s.fill();const M=document.createElement("canvas");M.width=M.height=180;const P=M.getContext("2d"),b=P.createImageData(180,180);for(let g=0;g<b.data.length;g+=4){const S=r();b.data[g]=b.data[g+1]=b.data[g+2]=S<.5?0:255,b.data[g+3]=Math.abs(S-.5)*29}P.putImageData(b,0,0),s.fillStyle=s.createPattern(M,"repeat"),s.fillRect(0,0,e,t)}function Jt(s,e){const t=s<=650&&e<=410,a=t||s<e*1.65,o=Math.min(260,Math.max(98,Math.round(s/5.8))),r=t?.742:a?.72:.611;return{points:Array.from({length:o+1},(l,u)=>{const i=u/o,p=a?.15+i*.82:i,h=r+(a?0:.135*ce((p-.13)/.24));return{x:i*s,u:p,base:h}}),height:t?.53:a?.65:1}}function Xt(s,e,t,a,o,r,d,l,u,i){const p=Math.min(1.2,Math.max(.75,t/350)),h=Math.round(41*p),c=r*.38,f=i*.58,M=.55+.045*W(c+f),P=o.height*(1+d*.19);s.lineWidth=.85,s.lineJoin="bevel";for(let b=0;b<3;b++){const g=s.createLinearGradient(0,0,e,0);g.addColorStop(0,b===2?a.line:a.shadow),g.addColorStop(.33,a.shadow),g.addColorStop(.54,b===1?a.line:a.glow),g.addColorStop(.74,b===0?a.sun:a.line),g.addColorStop(1,b===0?a.line:a.shadow);const S=s.createLinearGradient(0,t*.34,0,t*.98);S.addColorStop(0,b===0?a.haze:a.sky),S.addColorStop(.55,b===0?a.sky:"#15121e"),S.addColorStop(1,"#0d0c12");const k=b===2?h:Math.round(.83*h);s.strokeStyle=g;for(let C=0;C<k;C++){const A=C/k,T=c+A*2.45+b*1.25,E=f+r*.2-A*3.1;s.beginPath();for(const{x:U,u:I,base:D}of o.points){const z=ce((I-M+A*.105+b*.038)/(b===0?.092:.13)),n=ce((I-.99-A*.11+b*.04)/.123),v=W(I*19+T)*.034+Le(I*34-E)*(.013+l*.018)+W(I*63+E+3*W(I*13+T))*(.005+u*.019),w=z*(.265-b*.049)+n*(.3-b*.012)+.052*W(I*13-E+b)+v*(.65+z+n*.85),H=D+.077*b+(b===2?.34:.244)*A-w*P;s.lineTo(U,H*t)}C===0&&(s.lineTo(e,t+20),s.lineTo(0,t+20),s.closePath(),s.fillStyle=S,s.fill()),s.globalAlpha=(1-A*.77)*(C===0?1:.8+u*.19),s.stroke()}s.globalAlpha=1}}class Zt{constructor(e){y(this,"ctx");y(this,"sky",document.createElement("canvas"));y(this,"data",new Uint8Array(1024));y(this,"state");y(this,"frame");y(this,"grid");y(this,"width",0);y(this,"height",0);y(this,"visible",!0);y(this,"last",0);y(this,"time",0);y(this,"bass",0);y(this,"mid",0);y(this,"high",0);y(this,"reduced",matchMedia("(prefers-reduced-motion: reduce)"));y(this,"loop",e=>{if(this.frame=requestAnimationFrame(this.loop),this.last&&e-this.last<49)return;this.last&&(this.time+=Math.min(.08,(e-this.last)/1e3)),this.last=e;const t=We();if(t){t.getByteFrequencyData(this.data);const a=(o,r)=>{let d=0;for(let l=o;l<r;l++)d=Math.max(d,this.data[l]);return Math.max(0,(d-65)/190)};this.bass+=(a(1,8)-this.bass)*.2,this.mid+=(a(8,68)-this.mid)*.19,this.high+=(a(68,480)-this.high)*.35}this.draw()});this.canvas=e,this.ctx=e.getContext("2d",{alpha:!1}),new ResizeObserver(()=>this.resize()).observe(e),new IntersectionObserver(([t])=>{const a=t.intersectionRatio>=.01;a!==this.visible&&(this.visible=a,this.refresh())},{threshold:.01}).observe(e),this.reduced.addEventListener("change",()=>this.refresh()),document.addEventListener("visibilitychange",()=>this.refresh())}update(e){var o,r,d;const t=e.mood!==((o=this.state)==null?void 0:o.mood)||e.seed!==((r=this.state)==null?void 0:r.seed),a=e.playing!==((d=this.state)==null?void 0:d.playing);this.state=e,t&&(this.time=0,this.bass=this.mid=this.high=0,this.resize(!0)),a&&this.refresh()}refresh(){var e;this.frame!==void 0&&cancelAnimationFrame(this.frame),this.frame=void 0,this.last=0,this.visible&&((e=this.state)!=null&&e.playing)&&!this.reduced.matches&&!document.hidden&&(this.frame=requestAnimationFrame(this.loop))}resize(e=!1){const{clientWidth:t,clientHeight:a}=this.canvas;if(!this.state||!t||!a)return;const o=Math.min(devicePixelRatio,2,2200/t,1600/a);if(!e&&this.width===t&&this.height===a&&this.canvas.width===Math.round(t*o))return;this.width=t,this.height=a,this.grid=Jt(t,a),this.canvas.width=this.sky.width=Math.round(t*o),this.canvas.height=this.sky.height=Math.round(a*o);const r=this.sky.getContext("2d",{alpha:!1});r.setTransform(o,0,0,o,0,0),this.ctx.setTransform(o,0,0,o,0,0),Kt(r,t,a,O[this.state.mood],this.state.seed),this.draw()}draw(){if(!this.state||!this.grid)return;const{width:e,height:t}=this;this.ctx.drawImage(this.sky,0,0,e,t),Xt(this.ctx,e,t,O[this.state.mood],this.grid,this.time,this.bass,this.mid,this.high,this.state.seed%97/97-.5)}}const Yt=ze.map(s=>s[0].toUpperCase()+s.slice(1)),x=s=>m(s);function es(){return`<header class="topbar">
    <h1><img src="/thang/thang.svg" width="36" height="36" alt="">thang</h1>
    <nav aria-label="Player tools">
      ${N("helpBtn","Keyboard shortcuts (?)","Keyboard",21)}
      <button class="plain" id="libraryBtn">${$("Library",19)} Library</button>
      <button class="secondary" id="exportBtn">${$("Download",17)} Export</button>
    </nav>
  </header>
  <main>
    <section class="player" aria-label="Music player">
      <div class="landscape" id="landscape">
        <canvas id="visualizer" aria-hidden="true"></canvas>
        <div class="shade"></div>
        ${N("expandBtn","Immersive view (F)","Maximize",18)}
        <div class="now-playing">
          <div class="eyebrow"><span class="mode" id="mode">${$("Endless",19)} Endless</span>
            <span class="hairline"></span><span id="elapsedDisplay">00:00</span>
            <span class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          </div>
          <div class="title-row">
            <h2 id="moodName"></h2>${N("saveBtn","Save take (B)","Heart",24)}
          </div>
          <div class="metadata">
            <button class="meta-button" id="tempoBtn" title="Set tempo and swing">${$("Metronome",17)}
              <span id="tempoDisplay"></span>${$("ChevronDown",14)}</button>
            <span class="v-rule"></span>
            <button class="meta-button" id="keyBtn" title="Change key">${$("Piano",17)}
              <span id="keyDisplay"></span>${$("ChevronDown",14)}</button>
            <span class="v-rule"></span>
            <button class="harmony" id="chordBtn" title="Show score (G)">${$("Music2",16)}<span id="chordDisplay"></span></button>
          </div>
        </div>
        <div class="timeline" role="group" aria-label="Jump to a section">
          ${Yt.map((s,e)=>`<button data-section="${e}" class="segment" aria-label="Jump to ${s}">
            <span class="segment-label">${s}<span class="phrase-count"></span></span>
            <span class="track-line"><span></span></span>
          </button>`).join("")}
        </div>
      </div>
      <div class="transport">
        <div class="take-tools">
          <button id="newBtn" class="secondary" title="Generate a new take (N)">${$("Dices",19)}<span>New take</span></button>
          ${N("loopBtn","Loop section (L)","Repeat",20)}
        </div>
        <div class="play-tools">
          ${N("prevBtn","Previous phrase (←)","SkipBack",20,!0)}
          ${N("playBtn","Play (Space)","Play",25,!0)}
          ${N("nextBtn","Next phrase (→)","SkipForward",20,!0)}
        </div>
        <div class="volume">
          ${N("muteBtn","Mute","Volume2",20)}
          <input id="volume" min="0" max="100" type="range" aria-label="Master volume">
        </div>
      </div>
    </section>
    <div id="playbackIssue" role="status" hidden></div>
    <section class="deck" aria-label="Sound controls">
      <div class="deck-header">
        <div role="tablist" aria-label="Control panel">
          <button role="tab" id="moodTab" aria-controls="moodSelector" aria-selected="true">${$("LayoutGrid",17)} Moods</button>
          <button role="tab" id="mixTab" aria-controls="mixPanel" aria-selected="false" tabindex="-1">${$("SlidersHorizontal",18)} Mixer</button>
          <button role="tab" id="scoreTab" aria-controls="scorePanel" aria-selected="false" tabindex="-1">${$("ListMusic",18)} Score</button>
        </div>
        <button id="shuffleBtn" class="link-btn" aria-label="Random mood">${$("Shuffle",16)}<span>Random mood</span></button>
        <button id="tuneBtn" class="link-btn" aria-label="Tempo and swing" hidden>${$("Metronome",16)}<span>Tempo &amp; swing</span></button>
        <button id="varyBtn" class="link-btn" aria-label="Vary phrase" title="Recompose the current four bars (R)" hidden>${$("Sparkles",16)}<span>Vary phrase</span></button>
      </div>
      <div id="mixCue" role="status" hidden><span></span><button class="link-btn"></button></div>
      <div class="mood-selector" id="moodSelector" role="tabpanel" aria-labelledby="moodTab">
        ${ee.map(s=>`<button class="mood-btn" data-mood="${s}" style="--art:${O[s].accent}"
            aria-keyshortcuts="${oe(s)}" title="${O[s].name} (${oe(s)})">
          <kbd aria-hidden="true">${oe(s)}</kbd>${Ae(s)}<span>${O[s].name}</span>
        </button>`).join("")}
      </div>
      <div id="mixPanel" role="tabpanel" aria-labelledby="mixTab" hidden></div>
      <div id="scorePanel" role="tabpanel" aria-labelledby="scoreTab" hidden></div>
    </section>
  </main>
  <dialog id="modal" aria-labelledby="modalTitle">
    <div class="dialog-shell">
      <div class="dialog-heading"><h2 id="modalTitle"></h2>${N("closeModal","Close","X",20)}</div>
      <div id="modalContent"></div>
    </div>
  </dialog>
  <div id="toast" role="status" hidden><span></span><button class="link-btn">Undo</button></div>`}function ts(){const s=m("volume");let e=80;const t=o=>{const r=Math.min(100,Math.max(0,o));r>0&&(e=r),Fe(r/100),s.valueAsNumber=r,s.setAttribute("aria-valuetext",r+"%"),te(s),F(x("muteBtn"),r?"Mute":"Unmute",r?r<50?"Volume1":"Volume2":"VolumeX",20),pe("volume",String(r))},a=Number(ue("volume")??80);t(Number.isFinite(a)?a:80),s.oninput=()=>t(s.valueAsNumber),x("muteBtn").onclick=()=>t(s.valueAsNumber?0:e)}function ss(s,e){s.innerHTML=es();const t=m("visualizer"),a=new Zt(t),o=Array.from(s.querySelectorAll("[data-section]")),r=Array.from(s.querySelectorAll(".mood-btn")),d=x("playBtn"),l=m("toast");let u=0,i,p="",h=!1;const c=(n,v)=>{l.querySelector("span").textContent=n;const w=l.querySelector("button");w.hidden=!v,w.onclick=()=>{l.hidden=!0,v==null||v()},l.hidden=!1,clearTimeout(u),u=window.setTimeout(()=>{l.hidden=!0},v?6500:2600)};function f(){const n=j().some(w=>w.recipe===p),v=x("saveBtn");v.setAttribute("aria-pressed",String(n)),F(v,n?"Remove saved take (B)":"Save take (B)","Heart",24,n)}function M(){p=he(e.take()),location.hash&&location.hash.slice(1)!==p&&history.replaceState(null,"",location.pathname+location.search),pe("last",p),f(),b.render(e.snapshot(),!0)}const P=new Vt(e,M,c),b=new Ft(m("mixPanel"),e,M),g=new jt(m("scorePanel"),e);ts();function S(){const n=j(),v=n.find(V=>V.recipe===p),w=n.filter(V=>{var G;return((G=K(V.recipe))==null?void 0:G.mood)===e.snapshot().mood}).length,H=v?n.filter(V=>V!==v):[Nt(e.take(),w),...n];if(!Z(H)){c("Storage unavailable. Use Export to copy a link.");return}f(),v?c("Removed from library",()=>{Z([v,...j().filter(V=>V.recipe!==v.recipe)]),f()}):c("Saved to your library")}const k=["moodTab","mixTab","scoreTab"],C={moodTab:"shuffleBtn",mixTab:"tuneBtn",scoreTab:"varyBtn"};function A(n){h&&E();for(const v of k){const w=x(v),H=v===n;w.setAttribute("aria-selected",String(H)),w.tabIndex=H?0:-1,m(w.getAttribute("aria-controls")).hidden=!H,m(C[v]).hidden=!H}b.render(e.snapshot(),!0),n==="scoreTab"&&g.render(e.snapshot())}function T(){const n=e.varyPhrase();M(),c("New variation for these four bars",()=>{n(),M()})}function E(){h=!h,document.body.classList.toggle("immersive",h);const n=x("expandBtn");F(n,h?"Exit immersive view (Esc)":"Immersive view (F)",h?"Minimize":"Maximize",18),n.focus({preventScroll:!0})}function U(){const n=e.take();e.regenerate(),c("New take generated",()=>e.load(n))}function I(n){l.hidden=!0,e.setMood(n)}d.onclick=()=>e.toggle(),x("newBtn").onclick=U,x("prevBtn").onclick=()=>e.previousPhrase(),x("nextBtn").onclick=()=>e.skipPhrase(),x("loopBtn").onclick=()=>e.toggleLoop(),x("expandBtn").onclick=E,x("helpBtn").onclick=()=>P.shortcuts(),x("tempoBtn").onclick=x("tuneBtn").onclick=()=>P.tune("tempo"),x("keyBtn").onclick=()=>P.tune("key"),x("saveBtn").onclick=S,x("libraryBtn").onclick=()=>P.library(),x("exportBtn").onclick=()=>P.export();for(const n of k)x(n).onclick=()=>A(n);x("chordBtn").onclick=()=>{var n;A("scoreTab"),x("scoreTab").focus({preventScroll:!0}),(n=m("scorePanel").querySelector("[aria-pressed=true]"))==null||n.scrollIntoView({block:"nearest"})},x("varyBtn").onclick=T,x("shuffleBtn").onclick=()=>{const n=e.snapshot().mood,v=ee.filter(w=>w!==n);I(v[Math.floor(Math.random()*v.length)])};for(const n of r)n.onclick=()=>I(n.dataset.mood);o.forEach((n,v)=>{n.onclick=()=>e.seek(v)}),window.addEventListener("storage",n=>{(n.key==="thang."+fe||!n.key)&&f()}),window.addEventListener("hashchange",()=>{const n=K(location.hash);n&&(e.load(n),M())});let D=!1;document.addEventListener("pointerdown",()=>{D=!1}),document.addEventListener("keydown",n=>{const v=n.target;if(n.key==="Tab"&&(D=!0),n.defaultPrevented||n.ctrlKey||n.altKey||n.metaKey||m("modal").open)return;if(n.key==="Escape"&&h){E();return}if(v.matches("input,textarea,select")||v.isContentEditable||n.key===" "&&D&&v.closest("button")&&v!==d)return;if(n.repeat){n.key===" "&&n.preventDefault();return}if(v.getAttribute("role")==="tab"&&["ArrowRight","ArrowLeft","Home","End"].includes(n.key)){n.preventDefault();const V=k.indexOf(v.id),G=n.key==="ArrowRight"?1:-1,be=n.key==="Home"?0:n.key==="End"?k.length-1:(V+G+k.length)%k.length;A(k[be]),x(k[be]).focus();return}const w=n.key.toLowerCase(),H=w.length===1?Ce.indexOf(w):-1;if(H>=0)I(ee[H]);else switch(w){case" ":e.toggle();break;case"c":case"arrowright":e.skipPhrase();break;case"arrowleft":e.previousPhrase();break;case"s":e.skipSection();break;case"n":U();break;case"l":e.toggleLoop();break;case"b":S();break;case"m":A(m("mixPanel").hidden?"mixTab":"moodTab");break;case"g":A(m("scorePanel").hidden?"scoreTab":"moodTab");break;case"r":T();break;case"f":E();break;case"?":P.shortcuts();break;default:return}n.preventDefault()});function z(n){((i==null?void 0:i.sectionIndex)!==n.sectionIndex||(i==null?void 0:i.mood)!==n.mood||(i==null?void 0:i.phraseIndex)!==n.phraseIndex)&&o.forEach((w,H)=>{const V=H===n.sectionIndex,G=e.sections()[H];w.setAttribute("aria-pressed",String(V)),w.style.setProperty("--bars",String(G.shape.bars)),w.style.setProperty("--position","0%"),w.querySelector(".phrase-count").textContent=V?`${n.phraseIndex+1}/${n.phrasesInSection}`:""});const v=(n.phraseIndex+n.phrasePosition/4)/n.phrasesInSection;o[n.sectionIndex].style.setProperty("--position",`${Math.max(.01,v)*100}%`)}e.onState(n=>{const v=(i==null?void 0:i.mood)!==n.mood||(i==null?void 0:i.seed)!==n.seed||i.generation!==n.generation;if(v&&(l.hidden=!0,document.body.dataset.mood=n.mood,document.body.style.setProperty("--accent",O[n.mood].accent),m("moodName").textContent=O[n.mood].name,document.title=`${O[n.mood].name} · thang`,r.forEach(w=>w.setAttribute("aria-pressed",String(w.dataset.mood===n.mood))),M()),n.status!==(i==null?void 0:i.status)&&(document.body.classList.toggle("playing",n.playing),n.playing?F(d,"Pause (Space)","Pause",25,!0):n.status==="loading"?F(d,"Cancel loading","LoaderCircle",25):F(d,"Play (Space)","Play",25,!0)),n.status!==(i==null?void 0:i.status)||n.fallback!==(i==null?void 0:i.fallback)){const w=m("playbackIssue");w.hidden=!n.fallback&&n.status!=="error",w.textContent=n.status==="error"?"Audio could not start. Press Play to retry.":n.fallback?"Some samples were unavailable. Synths are filling in.":""}if(v||n.loopSection!==(i==null?void 0:i.loopSection)||n.sectionIndex!==(i==null?void 0:i.sectionIndex)){x("loopBtn").setAttribute("aria-pressed",String(n.loopSection)),F(x("loopBtn"),n.loopSection?"Return to endless play (L)":"Loop section (L)","Repeat",20);const w=n.generation?` · ${n.generation+1}`:"";m("mode").innerHTML=n.loopSection?$("Repeat",16)+" Looping "+n.sectionType:$("Endless",19)+" Endless"+w}(v||(i==null?void 0:i.key.root)!==n.key.root)&&(m("keyDisplay").textContent=`${n.key.root.replace("#","♯").replace("b","♭")} ${n.key.scaleType}`),n.tempo!==(i==null?void 0:i.tempo)&&(m("tempoDisplay").textContent=`${n.tempo} BPM`),(n.chordChanged||v)&&(m("chordDisplay").textContent=n.chords[Math.floor(n.phrasePosition)],x("chordBtn").title=`${n.chords.join("  →  ")} · Show score (G)`,x("chordBtn").setAttribute("aria-label",`${m("chordDisplay").textContent}, show score`)),(!i||Math.floor(n.elapsed)!==Math.floor(i.elapsed))&&(m("elapsedDisplay").textContent=Ht(n.elapsed)),z(n),b.render(n),m("scorePanel").hidden||g.render(n),a.update(n),i=n})}const me=new Je(K(location.hash)??K(ue("last")??""));ss(document.getElementById("app"),me);window.addEventListener("online",()=>me.recover());document.addEventListener("visibilitychange",()=>{document.hidden||me.recover()});
