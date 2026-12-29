const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/rack-BT3zQp0Z.js","assets/moods-4VNYVQk4.js"])))=>i.map(i=>d[i]);
var Ns=Object.defineProperty;var Hs=(r,e,t)=>e in r?Ns(r,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[e]=t;var p=(r,e,t)=>Hs(r,typeof e!="symbol"?e+"":e,t);import{_ as Fs,n as _s,d as Gt,E as kt,f as at,t as wt,M as Mt,a as ws,r as Os,s as Ms,v as Bs,b as Ds,H as j,g as rt,c as ke,e as Ge,h as he,L as ge,i as Us,j as Ks,k as ne,l as is,m as Gs,D as Ts,P as Ss,o as Lt,p as Xe,q as lt,u as jt,w as js,x as Ws,y as Vs,z as Ys,A as He,B as Xs,C as Zs,S as Js,F as It,G as Qs,I as Tt,J as ei}from"./moods-4VNYVQk4.js";const ti="/thang/assets/mic.worklet-B2kkXLQj.js";async function si(r,e){var s;if(!((s=navigator.mediaDevices)!=null&&s.getUserMedia)||!r.audioWorklet)throw new Error("This browser cannot listen to a microphone.");const t=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!1,noiseSuppression:!1,autoGainControl:!1}}),i=()=>t.getTracks().forEach(o=>o.stop());try{await r.audioWorklet.addModule(ti);const o=r.createMediaStreamSource(t),n=new AudioWorkletNode(r,"thang-mic",{numberOfOutputs:0,channelCount:1,channelCountMode:"explicit"});return n.port.onmessage=({data:a})=>e(a),o.connect(n),{sampleRate:r.sampleRate,close(){n.port.onmessage=null,o.disconnect(),n.port.postMessage("close"),i()}}}catch(o){throw i(),o}}let G,O,Y,Be,Ct=.8,qt=Gt(),Nt=0;const Es=[];let Ce,ot=()=>{};async function St(r,e){Ce=r,(!G||G.state==="closed")&&(G=new AudioContext,Be=void 0,O=void 0,Y=void 0);const t=G;t.onstatechange=()=>{t===G&&t.state==="closed"&&Ce&&e()};const i=t.resume();if(ot(),t.state!=="running"){const s=()=>void t.resume().catch(()=>{});for(const o of["pointerup","touchend"])addEventListener(o,s,!0);ot=()=>{for(const o of["pointerup","touchend"])removeEventListener(o,s,!0)},i.then(ot,()=>{})}Be||(Be=Fs(()=>import("./rack-BT3zQp0Z.js").then(s=>s.a),__vite__mapDeps([0,1])).then(async({createRack:s})=>{const o=await s(t,()=>Ce==null?void 0:Ce());if(t!==G||t.state==="closed")throw new Error("Audio context closed");O=o.rack,Y=o.repl,O.setVolume(Ct),O.setMix(qt),O.setLevel(Nt),O.onNote=n=>{for(const a of Es)a(n)}}).catch(s=>{throw t===G&&(Be=void 0),s})),await Promise.all([i,Be])}async function ii(r){return O?O.samples.prepare(r):!1}function oi(){return!!Y&&(G==null?void 0:G.state)!=="closed"}async function ni(){G&&G.state!=="running"&&G.state!=="closed"&&await G.resume()}async function ai(r){if(!Y)throw new Error("Audio has not started");if(!await Y.evaluate(r))throw Y.state.evalError??new Error("Could not play this pattern")}function ri(r){Ct=Math.min(1,Math.max(0,r)),O==null||O.setVolume(Ct)}function Et(r){qt=r,O==null||O.setMix(qt)}function zt(r){Nt=r,O==null||O.setLevel(Nt)}function li(r){Es.push(r)}function ci(r,e,t,i){O==null||O.hold(r,e,t,i/240)}function os(r){O==null||O.letGo(r)}async function hi(r){if(!G)throw new Error("Audio has not started");return si(G,r)}function di(r){Y==null||Y.setCps(r/240)}function Je(){Ce=void 0,Y==null||Y.stop(),O==null||O.release()}async function ui(){ot(),await(G==null?void 0:G.suspend())}function qe(){return(G==null?void 0:G.currentTime)??0}function pi(){return G?Math.max(0,G.currentTime-(G.outputLatency||G.baseLatency||0)):0}function yt(){const r=Y==null?void 0:Y.scheduler;return r!=null&&r.started?Math.max(0,r.now()-.05*r.cps):0}function Ht(){const r=Y==null?void 0:Y.scheduler;return r!=null&&r.started?Math.ceil(r.lastEnd*1e3)/1e3:0}function fi(r=0,e=0){const t=Y==null?void 0:Y.scheduler;if(!(t!=null&&t.started))return 0;const i=e?_s(Ht(),r,e):Ht();return O==null||O.release(qe()+Math.max(0,(i-yt())/t.cps-.02),e>0),i}function mi(){var r;return(r=O==null?void 0:O.recent)==null?void 0:r.snapshot()}const ns=.25,gi=1,as=4;function rs(r,e){return e.solo&&!r.getPiece().voicing[e.solo]?{...e,solo:void 0}:e}class vi{constructor(e){p(this,"engine");p(this,"mix");p(this,"patches");p(this,"word");p(this,"status","ready");p(this,"startedAt",0);p(this,"clockStartedAt",0);p(this,"canResume",!1);p(this,"kept",{bar:0,elapsed:0});p(this,"listener");p(this,"prevChord","");p(this,"prevSection","");p(this,"session",0);p(this,"fallback",!1);p(this,"written",0);p(this,"pressed",new Set);p(this,"latest","");p(this,"released",0);p(this,"onClosed",()=>{++this.session,Je(),this.canResume=!1,this.status="error",this.emit()});p(this,"tick",()=>{if(this.status!=="playing")return;const e=Ds(yt(),(qe()-this.clockStartedAt)*1e3);this.engine.syncToCycle(e),e>this.written-as+.3?this.refresh():this.emit()});this.engine=e?at(e):new kt("downtempo"),this.mix=rs(this.engine,(e==null?void 0:e.mix)??Gt()),this.patches=(e==null?void 0:e.patches)??{},this.word=e==null?void 0:e.word}onState(e){this.listener=e,this.emit()}take(){return{...wt(this.engine,this.mix,this.patches),...this.word&&{word:this.word}}}originalVoicing(){return this.engine.getOriginalVoicing()}sections(){return this.engine.getPiece().sections}nextSection(){return this.engine.getNextSection()}warmSamples(){const e=this.engine.getPiece().voicing;oi()&&ii(e).then(t=>{this.engine.getPiece().voicing===e&&(this.fallback=!t,this.emit())})}async start(e){if(this.status==="playing"||this.status==="loading")return;e&&e!==this.engine.getMood()&&this.setMood(e);const t=++this.session;this.status="loading",this.emit();try{if(await St(this.tick,this.onClosed),t!==this.session)return;if(Et(this.mix),zt(Mt[this.engine.getMood()]),this.warmSamples(),!this.canResume&&(this.engine.beginAt(-this.kept.bar),this.engine.syncToCycle(0),this.clockStartedAt=qe(),this.startedAt=this.clockStartedAt-this.kept.elapsed,await this.write(),t!==this.session)){this.status!=="loading"&&Je();return}this.canResume=!0,this.kept={bar:0,elapsed:0},this.status="playing",this.emit()}catch(i){t===this.session&&this.fail(i)}}pause(){if(this.status!=="playing")return;this.status="paused";const e=++this.session;ui().catch(t=>{e===this.session&&this.fail(t)}),this.emit()}stop(){++this.session,this.rewind(),Je(),this.status="ready",this.engine.seekSection(0),this.emit()}toggle(){this.status==="loading"?this.stop():this.status==="playing"?this.pause():this.start()}fail(e){console.error("Playback failed",e),this.onClosed()}recover(){if(this.fallback&&this.warmSamples(),this.status!=="playing")return;const e=this.session;ni().catch(t=>{e===this.session&&this.fail(t)})}jump(e,t=ns){if(this.status==="playing"){const i=this.engine,s=i.getPhraseStartCycle(),o=t?i.sounding(Ht()):void 0;e(fi(s,t)),this.engine.leadIn(o);return}this.rewind(),e(0)}rewind(){this.kept={bar:0,elapsed:0},this.canResume&&(Je(),this.canResume=!1)}setMood(e){e!==this.engine.getMood()&&this.load({...wt(new kt(e,ws(),0,this.engine.getHook())),word:this.word})}setWord(e){this.word=e,this.emit()}regenerate(){const{mood:e,seed:t}=this.engine.snapshot(),i=new kt(e,Os(t),0,this.engine.getHook());this.load({...wt(i,this.mix,this.patches),word:this.word})}load(e){const t=at(e);this.jump(i=>{t.beginAt(i),this.engine=t},t.getTempo()===this.engine.getTempo()?ns:0),this.startedAt=qe(),this.mix=rs(t,e.mix),this.patches=e.patches,this.word=e.word,this.fallback=!1,Et(this.mix),zt(Mt[t.getMood()]),this.warmSamples(),this.refresh(!0)}skipPhrase(){this.jump(e=>this.engine.skipPhrase(e)),this.refresh(!0)}previousPhrase(){this.jump(e=>this.engine.previousPhrase(e)),this.refresh(!0)}skipSection(){this.jump(e=>this.engine.skipSection(e)),this.refresh(!0)}seek(e,t=0){var i;(i=this.sections()[e])!=null&&i.phrases[t]&&(this.jump(s=>this.engine.seekSection(e,s,t)),this.refresh(!0))}varyPhrase(){const e=this.engine,{sectionIndex:t,phraseIndex:i}=e.snapshot();let s=()=>!1;return this.jump(o=>{s=e.varyPhrase(),e.beginAt(o)}),this.refresh(!0),()=>{if(this.engine!==e)return!1;const o=e.snapshot();let n=!1;return o.sectionIndex!==t||o.phraseIndex!==i?n=s():this.jump(a=>{n=s(),n&&e.beginAt(a)}),this.refresh(!0),n}}toggleLoop(){this.engine.setLoopSection(!this.engine.snapshot().loopSection),this.refresh()}setTempo(e){this.engine.setTempo(e),this.canResume&&di(this.engine.getTempo()),this.emit()}setRoot(e){this.jump(t=>{this.engine.setRoot(e),this.engine.beginAt(t)}),this.refresh(!0)}phraseStart(){return this.engine.getPhraseStartCycle()}hook(){return this.engine.getHook()}setHook(e,{root:t,cue:i=!1}={}){const s=()=>{this.engine.setHook(e),t&&this.engine.setRoot(t)};i?this.jump(o=>{s(),this.engine.seekSection(this.sections().findIndex(n=>n.type==="peak"),o)},gi):s(),this.refresh(!0)}async press(e,t,i=.8){if(this.status==="loading")return;if(this.status==="paused"&&this.canResume){const{elapsed:h,phrasePosition:d}=this.snapshot();this.rewind(),this.kept={bar:Math.floor(d),elapsed:h}}if(this.pressed.add(e),this.latest=e,this.status!=="playing"&&(await St(this.tick,this.onClosed),zt(Mt[this.engine.getMood()]),this.warmSamples(),!this.pressed.has(e)&&(e!==this.latest||performance.now()-this.released>300)))return;const{voicing:s,key:o,tempo:n}=this.engine.getPiece(),a=s.lead?"lead":"color",l=s[a],c=Ms(t,o.root,o.scaleType,4+(l.octaveOffset??0)),f=l.gain*(.5+i*.65)*(this.status==="playing"?1.2:1.8);ci(e,Bs({...l,gain:f},c),a,n),this.pressed.has(e)||os(e)}release(e){this.pressed.delete(e),this.released=performance.now(),os(e)}async listen(e){++this.session,this.rewind(),this.engine.beginAt(0),this.status="listening";const t=this.session;this.emit();try{await St(this.tick,this.onClosed),this.warmSamples();const i=e?await hi(e):{sampleRate:0,close(){}};if(t!==this.session)throw i.close(),new DOMException("Cancelled","AbortError");return i}catch(i){throw t===this.session&&this.endListening(),i}}endListening(){this.status==="listening"&&(++this.session,this.status="ready",this.emit())}setSwing(e){this.engine.setSwing(e),this.refresh()}setMix(e){this.mix=e,Et(e),this.emit()}setPatches(e){this.patches=e,this.engine.setPatches(e),this.warmSamples(),this.refresh()}write(){return this.written=this.engine.getPhraseStartCycle()+2*as,ai(this.engine.getScheduledCode())}refresh(e=!1){if(this.canResume){const t=this.session;this.write().catch(i=>{t===this.session&&this.fail(i)})}this.emit(e)}snapshot(){return{...this.engine.snapshot(),elapsed:this.canResume?Math.max(0,qe()-this.startedAt):this.kept.elapsed,status:this.status,playing:this.status==="playing",chordChanged:!1,sectionChanged:!1,fallback:this.fallback,word:this.word}}emit(e=!1){if(!this.listener)return;const t=this.snapshot(),i=`${t.seed}:${t.sectionIndex}`,s=`${i}:${t.phraseIndex}:${t.currentChordDegree}:${t.currentChordQuality}`;t.chordChanged=e||s!==this.prevChord,t.sectionChanged=i!==this.prevSection,this.prevChord=s,this.prevSection=i,this.listener(t)}}function yi(r,e,t){return new Promise((i,s)=>{if(e.aborted)return s(new DOMException("Cancelled","AbortError"));const o=document.createElement("iframe");o.hidden=!0,o.title="Audio renderer",o.src="/thang/render.html";let n=0,a;function l(){clearTimeout(a),a=window.setTimeout(()=>f(new Error("Export stalled. Try a shorter selection.")),18e4)}const c=()=>f(new DOMException("Cancelled","AbortError"));function f(d){clearTimeout(a),window.removeEventListener("message",h),e.removeEventListener("abort",c),o.remove(),d&&s(d)}function h(d){if(d.source!==o.contentWindow||d.origin!==location.origin)return;const m=d.data;m!=null&&m.ready?o.contentWindow.postMessage(r,location.origin):typeof(m==null?void 0:m.progress)=="number"&&m.progress>n?(l(),n=m.progress,t(n)):m!=null&&m.error?f(new Error(m.error)):(m==null?void 0:m.data)instanceof ArrayBuffer&&(f(),i(m))}e.addEventListener("abort",c,{once:!0}),window.addEventListener("message",h),l(),document.body.append(o)})}const bi=.048,xi=.01,ki=72,wi=1100;class Mi{constructor(e){p(this,"factor");p(this,"rate");p(this,"size");p(this,"hop");p(this,"minLag");p(this,"maxLag");p(this,"buffer");p(this,"filled",0);p(this,"consumed",0);p(this,"sum",0);p(this,"count",0);p(this,"slow",0);this.factor=Math.max(1,Math.round(e/16e3)),this.rate=e/this.factor,this.size=Math.round(bi*this.rate),this.hop=Math.round(xi*this.rate),this.minLag=Math.floor(this.rate/wi),this.maxLag=Math.ceil(this.rate/ki),this.buffer=new Float32Array(this.size)}push(e){const t=[];for(const i of e){if(this.sum+=i,++this.count<this.factor)continue;const s=this.sum/this.factor;this.sum=this.count=0,this.slow+=(s-this.slow)*.02,this.buffer[this.filled++]=s-this.slow,!(this.filled<this.size)&&(t.push(this.analyze((this.consumed+this.size/2)/this.rate)),this.buffer.copyWithin(0,this.hop),this.filled-=this.hop,this.consumed+=this.hop)}return t}analyze(e){const{buffer:t,size:i,minLag:s,maxLag:o}=this;let n=0;for(let w=0;w<i;w++)n+=t[w]*t[w];const a=10*Math.log10(n/i+1e-12);if(a<-66)return{time:e,midi:0,clarity:0,level:a};let l=2*n;const c=new Float32Array(o+2);for(let w=1;w<=o+1;w++){if(l-=t[w-1]*t[w-1]+t[i-w]*t[i-w],w<s-1)continue;let g=0;for(let x=0;x<i-w;x++)g+=t[x]*t[x+w];c[w]=l>0?2*g/l:0}let f=0;const h=[];for(let w=s;w<=o;w++)c[w]<=0||c[w]<c[w-1]||c[w]<=c[w+1]||(h.push(w),f=Math.max(f,c[w]));const d=h.find(w=>c[w]>=f*.9);if(!d)return{time:e,midi:0,clarity:0,level:a};const[m,y,v]=[c[d-1],c[d],c[d+1]],b=m-2*y+v,k=b<0?Math.max(-.5,Math.min(.5,.5*(m-v)/b)):0;return{time:e,level:a,clarity:Math.min(1,y),midi:69+12*Math.log2(this.rate/(d+k)/440)}}}const Ti=.01,Si=.018,Ei=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];function zi(r){const e=r.filter(i=>i.clarity>.8).map(i=>i.level).sort((i,s)=>i-s),t=e[Math.floor(e.length*.9)]??-30;return Math.max(-58,t-26)}function Ri(r){let e=0,t=0;return r.forEach((i,s)=>{const o=r[s-3],n=r[s+3];!o||!n||Math.abs(o.midi-n.midi)>.35||i.clarity<.85||(e+=Math.cos(i.midi*2*Math.PI),t+=Math.sin(i.midi*2*Math.PI))}),Math.atan2(t,e)/(2*Math.PI)}function $i(r){const e=zi(r),t=r.map(b=>b.clarity>.72&&b.level>e),i=r.filter((b,k)=>t[k]);if(i.length<8)return[];const s=Ri(i),o=i.map(b=>b.midi).sort((b,k)=>b-k),n=Math.floor(o[Math.floor(o.length*.01)])-1,l=Math.ceil(o[Math.floor(o.length*.99)])+1-n+2,c=l-1,f=9,h=[];let d=new Float64Array(l);r.forEach((b,k)=>{const w=new Uint8Array(l),g=new Float64Array(l);let x=0;for(let S=1;S<l;S++)d[S]<d[x]&&(x=S);for(let S=0;S<l;S++){const A=d[x]+f;w[S]=d[S]<=A?S:x;const $=(b.midi-s-n-S)/.55;g[S]=Math.min(d[S],A)+(S===c?t[k]?3:0:t[k]?Math.min(6,$*$)*b.clarity:1.1)}h.push(w),d=g});let m=d.indexOf(Math.min(...d));const y=new Uint8Array(r.length);for(let b=r.length-1;b>=0;b--)y[b]=m,m=h[b][m];const v=[];for(let b=0;b<y.length;){let k=b+1;for(;k<y.length&&y[k]===y[b];)k++;if(y[b]!==c)for(const[w,g]of Ai(r,b,k))v.push({start:r[w].time,end:r[g-1].time+Ti,midi:n+y[b]});b=k}return Pi(v)}function Ai(r,e,t){const i=a=>(r[Math.max(e,a-1)].level+r[a].level+r[Math.min(t-1,a+1)].level)/3,s=Array.from({length:t-e},(a,l)=>i(e+l)),o=[];for(let a=5;a<s.length-5;a++){const l=s[a];if(l>s[a-1]||l>=s[a+1])continue;const c=Math.max(...s.slice(Math.max(0,a-16),a)),f=Math.max(...s.slice(a+1,a+17));if(Math.min(c,f)-l<4.5)continue;const h=o[o.length-1];h!==void 0&&a-h<8?l<s[h]&&(o[o.length-1]=a):o.push(a)}const n=[0,...o,s.length];return n.slice(1).map((a,l)=>[e+n[l],e+a])}function Pi(r){const e=[];let t;return r.forEach((i,s)=>{const o=e[e.length-1],n=r[s+1],a=i.end-i.start,l=n&&n.start-i.end<.03,c=o&&i.start-o.end<.03,f=l?Math.sign(n.midi-i.midi):0,h=!c||f===Math.sign(i.midi-o.midi),d=l&&h&&n.end-n.start>a&&a<(Math.abs(n.midi-i.midi)===1?.13:.1);if(a<.07||d){l?t??(t=i.start):c&&(o.end=i.end);return}e.push({...i,start:t??i.start}),t=void 0}),e}const Li=r=>r%16===0?1:r%8===0?.7:r%4===0?.5:r%2===0?.2:0;function zs(r){if(!r.length)return[];const e=r[0].start,t=r.map(l=>l.start-e),i=r.map((l,c)=>{var f;return(((f=r[c+1])==null?void 0:f.start)??l.end)-l.start}),s=i.reduce((l,c)=>l+c,0);let o=[],n=1/0,a=.14;for(let l=.065;l<.5;l*=1.01){let c=0;for(let v=0;v<3;v++)c+=t.reduce((b,k)=>b+Math.round(k/l+c)-(k/l+c),0)/t.length;const f=t.map(v=>Math.round(v/l+c)),h=f[0];if(f.some((v,b)=>b&&v<=f[b-1])||f[f.length-1]-h>=j)continue;const m=t.reduce((v,b,k)=>v+Math.min(4,((b/l+c-f[k])*l/Si)**2/2),0)/t.length-Math.log(l/.14),y=Math.log2(l/.14);for(let v=0;v<16;v+=2){const b=f.map(x=>x-h+v);if(b[b.length-1]>=j)break;const k=b.reduce((x,S)=>x+(S%4===0?0:S%2===0?.35:1),0)/b.length,w=b.reduce((x,S,A)=>x+Li(S)*i[A],0)/s,g=m+k+y*y*.9+(v?.3:0)-w*2.4;g<n&&(n=g,o=b,a=l)}}return r.slice(0,o.length).map((l,c)=>{const f=(o[c+1]??j)-o[c],h=Math.max(1,Math.round((l.end-l.start)/a));return{at:o[c],len:f-h<=1?f:Math.min(f,h),midi:l.midi}})}function Ii(r,e,t){const i=rt("C",e).map(ke),s=r.reduce((a,l)=>a+l.len,0);let o=t,n=-1/0;for(const a of Ei){const l=d=>i.indexOf(((d-ke(a))%12+12)%12);let c=ke(a)===ke(t)?.02:0;for(const{midi:d,len:m}of r){const y=l(d);c+=m/s*(y<0?-4:y===0?.16:y===4?.1:y===2?.08:0)}const f=l(r[r.length-1].midi);c+=f===0?.16:f===2||f===4?.06:0;const h=l(r[0].midi);c+=h===0?.14:h===4?.06:h===2?.04:0,c>n&&(n=c,o=a)}return o}function Ci(r,e,t){const i=rt("C",e).map(ke),s=r.map(({midi:l})=>{const c=l-ke(t),f=Math.floor(c/12),h=c-f*12;let d=0,m=1/0;for(let y=0;y<=i.length;y++){const v=y===i.length?12:i[y];Math.abs(v-h)<m&&(m=Math.abs(v-h),d=y)}return f*i.length+d}),o=i.length,n=l=>s.reduce((c,f)=>{const h=f+l*o;return c+20*Math.max(0,ge-h,h-he)+Math.abs(h-3)*.1},0);let a=0;for(let l=-12;l<=2;l++)n(l)<n(a)&&(a=l);return Ge(r.map((l,c)=>{let f=s[c]+a*o;for(;f>he;)f-=o;for(;f<ge;)f+=o;return{at:l.at,len:l.len,step:f}}))}function qi(r,e,t){const i=zs($i(r).slice(0,j));if(i.length<2)return null;const s=Ii(i,e,t);return{hook:Ci(i,e,s),root:s}}const Ni={Play:'<path d="M6 3.2v17.6L21 12z"/>',Pause:'<path d="M4.5 3.5h5.6v17H4.5zM13.9 3.5h5.6v17h-5.6z"/>',Loading:'<path d="M12 4a8 8 0 1 1-8 8" class="line"/>',Previous:'<path d="M4 4h3.4v16H4zM20.5 3.6v16.8L9.4 12z"/>',Next:'<path d="M20 4h-3.4v16H20zM3.5 3.6v16.8L14.6 12z"/>',Loop:'<path d="M4 12v-2a4 4 0 0 1 4-4h6.5M20 12v2a4 4 0 0 1-4 4H9.5" class="line"/><path d="M14 1v10l7.4-5zM10 13v10l-7.4-5z"/>',Dice:'<path d="M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zM7.4 5.4a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM16.6 5.4a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.4 14.600000000000001a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM16.6 14.600000000000001a2 2 0 1 0 0 4 2 2 0 1 0 0-4z"/>',Heart:'<path d="M12 20 4.7 12.7A4.7 4.7 0 0 1 11.3 6l.7.7.7-.7a4.7 4.7 0 0 1 6.6 6.7z" class="line"/>',Loved:'<path d="M12 21.5 3.6 13A6 6 0 0 1 12 4.5 6 6 0 0 1 20.4 13z"/>',Loud:'<path d="M2.5 8.5H7l6-5v17l-6-5H2.5zM15.5 8.5h2.7v7h-2.7zM20 5.5h2.7v13H20z"/>',Quiet:'<path d="M2.5 8.5H7l6-5v17l-6-5H2.5zM15.5 8.5h2.7v7h-2.7z"/>',Silent:'<path d="M2.5 8.5H7l6-5v17l-6-5H2.5z"/><path d="m16.5 9.5 5 5m0-5-5 5" class="line"/>',Grow:'<path d="M3 3h8.2L3 11.2zM21 21h-8.2l8.2-8.2zM21 3v8.2L12.8 3zM3 21v-8.2l8.2 8.2z"/>',Shrink:'<path d="M10.5 10.5H2.3l8.2-8.2zM13.5 13.5h8.2l-8.2 8.2zM13.5 10.5V2.3l8.2 8.2zM10.5 13.5v8.2l-8.2-8.2z"/>',Close:'<path d="m5 5 14 14M19 5 5 19" class="line"/>',Minus:'<path d="M4 12h16" class="line"/>',Plus:'<path d="M4 12h16M12 4v16" class="line"/>',Pencil:'<path d="m2.8 21.2 1.4-6.4L14.5 4.5l5 5L9.2 19.8zM15.9 3.1l1.2-1.2a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8l-1.2 1.2z"/>',Trash:'<path d="M8.5 2h7v2.5h6V8h-19V4.5h6zM4 9.8h16L18.7 22H5.3zM9 12.5V19h1.8v-6.5zM13.2 12.5V19H15v-6.5z"/>',Microphone:'<path d="M12 1.8a4.2 4.2 0 0 1 4.2 4.2v5a4.2 4.2 0 0 1-8.4 0V6A4.2 4.2 0 0 1 12 1.8z"/><path d="M4.5 11.5a7.5 7.5 0 0 0 15 0M12 19v3.5" class="line thin"/>',Record:'<circle cx="12" cy="12" r="7.5"/>',Stop:'<path d="M5 5h14v14H5z"/>',Download:'<path d="M9 2.5h6v7h5.5L12 17.8 3.5 9.5H9zM3.5 19h17v3h-17z"/>',Check:'<path d="m4.5 12.5 5 5L20 6.5" class="line"/>',Link:'<path d="M9.5 14.5a4 4 0 0 0 5.7 0l4-4a4 4 0 0 0-5.7-5.7l-1.2 1.2M14.5 9.5a4 4 0 0 0-5.7 0l-4 4a4 4 0 0 0 5.7 5.7l1.2-1.2" class="line thin"/>',Poster:'<path d="M4 1.5h16v21H4zM9 6.2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM15 6.2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.5 13.2v1.6a4.5 4.5 0 0 0 9 0v-1.6z"/>',Plug:'<path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 1 1 0-19zM6.6 11.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM17.4 11.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM8.2 6.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM15.8 6.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z"/>',Reset:'<path d="M5.5 7.5A8 8 0 1 1 4 12.5" class="line"/><path d="M2.5 2.5v8.3h8.3z"/>'};function W(r,e=18){return`<svg class="icon" width="${e}" height="${e}" viewBox="0 0 24 24" aria-hidden="true">${Ni[r]}</svg>`}function ce(r,e,t,i=20,s=""){return`<button type="button" class="slab ${s}" id="${r}" aria-label="${e}" title="${e}">${W(t,i)}</button>`}function ze(r,e,t,i=20){r.title!==e&&(r.title=e,r.setAttribute("aria-label",e),r.innerHTML=W(t,i))}function M(r){return document.getElementById(r)}function ct(r){const e=Number(r.min),t=100*(r.valueAsNumber-e)/(Number(r.max)-e);r.style.setProperty("--fill",`${t}%`)}function Hi(r){const e=i=>String(Math.floor(i)).padStart(2,"0"),t=Math.floor(r/3600);return`${t?t+":":""}${e(r/60%60)}:${e(r%60)}`}const Rs={KeyZ:-3,KeyX:-2,KeyC:-1,KeyA:0,KeyS:1,KeyD:2,KeyF:3,KeyG:4,KeyH:5,KeyJ:6,KeyK:7,KeyL:8,Semicolon:9,Quote:10},Fi=Object.fromEntries(Object.entries(Rs).map(([r,e])=>[e,r==="Semicolon"?";":r==="Quote"?"'":r.slice(3)]));class _i{constructor(e,t){p(this,"buttons",new Map);p(this,"pointers",new Map);p(this,"down",new Map);p(this,"midi");p(this,"message",({data:e})=>{if(!e)return;const[t,i,s]=e,o=`midi${t&15}-${i}`;(t&240)===144&&s?this.play(o,this.player.stepOf(i),s/127):((t&240)===128||(t&240)===144)&&this.stop(o)});this.player=t;for(let i=he;i>=ge;i--){const s=document.createElement("button");s.type="button",s.dataset.step=String(i),s.tabIndex=-1,s.innerHTML=`<span></span><kbd aria-hidden="true">${Fi[i]}</kbd>`,this.buttons.set(i,s),e.append(s)}e.addEventListener("pointerdown",i=>{var o,n;if(i.button)return;const s=this.under(i);s!==void 0&&((n=(o=i.target).releasePointerCapture)==null||n.call(o,i.pointerId),this.pointers.set(i.pointerId,s),this.play(`pointer${i.pointerId}`,s))}),window.addEventListener("pointermove",i=>{const s=this.pointers.get(i.pointerId);if(s===void 0)return;const o=this.under(i);o===void 0||o===s||(this.pointers.set(i.pointerId,o),this.play(`pointer${i.pointerId}`,o))});for(const i of["pointerup","pointercancel"])window.addEventListener(i,s=>{this.pointers.delete(s.pointerId)&&this.stop(`pointer${s.pointerId}`)});e.addEventListener("click",i=>{var o;const s=(o=i.target.closest("[data-step]"))==null?void 0:o.dataset.step;i.detail||s===void 0||(this.play("click",Number(s)),setTimeout(()=>this.stop("click"),260))}),window.addEventListener("keyup",i=>this.stop(i.code)),window.addEventListener("blur",()=>this.silence())}under(e){var i,s;const t=(s=(i=document.elementFromPoint(e.clientX,e.clientY))==null?void 0:i.closest("[data-step]"))==null?void 0:s.dataset.step;return t===void 0?void 0:Number(t)}play(e,t,i){var s;this.lift(e),this.down.set(e,t),(s=this.buttons.get(t))==null||s.classList.add("down"),this.player.press(e,t,i)}lift(e){var i;const t=this.down.get(e);t!==void 0&&(this.down.delete(e),[...this.down.values()].includes(t)||(i=this.buttons.get(t))==null||i.classList.remove("down"))}stop(e){this.down.has(e)&&(this.lift(e),this.player.release(e))}silence(){this.pointers.clear();for(const e of[...this.down.keys()])this.stop(e)}key(e){const t=Rs[e.code];return t===void 0?!1:(!e.repeat&&!this.down.has(e.code)&&this.play(e.code,t),!0)}label(e,t){for(const[i,s]of this.buttons){const o=e(i),n=s.firstElementChild;n.textContent!==o&&(n.textContent=o),s.classList.toggle("home",i%7===0),s.classList.toggle("chord",t.has(i))}}light(e){for(const[t,i]of this.buttons)i.classList.toggle("lit",t===e)}async connect(e){this.midi??(this.midi=await navigator.requestMIDIAccess());const{midi:t}=this,i=()=>{const s=[...t.inputs.values()].filter(o=>o.state==="connected");for(const o of s)o.onmidimessage=this.message;return s.length};return t.onstatechange=()=>e(i()),i()}}const ls=he-ge+1;class Oi{constructor(e,t){p(this,"canvas",document.createElement("canvas"));p(this,"live",document.createElement("p"));p(this,"ctx",this.canvas.getContext("2d"));p(this,"hook",[]);p(this,"draft");p(this,"drag");p(this,"hover");p(this,"cursor",{at:0,step:4});p(this,"scene",{ink:"#000000",face:"#000000",wall:"#ffffff",chord:new Set});p(this,"frames");p(this,"center",60);p(this,"revealed",-1/0);p(this,"width",0);p(this,"height",0);p(this,"reduced",matchMedia("(prefers-reduced-motion: reduce)"));p(this,"down",e=>{if(e.button||this.frames)return;const{x:t,at:i,step:s}=this.place(e),o=this.noteAt(i,s);this.element.setPointerCapture(e.pointerId),this.drag=o?{mode:this.edge(o,t)?"resize":"move",note:{...o},rest:this.hook.filter(n=>n!==o),grab:i-o.at,moved:!1}:{mode:"create",note:{at:i,len:Math.min(2,j-i),step:s},rest:this.hook,grab:0,moved:!0},this.cursor={at:i,step:s},o||(this.draft=Ge([...this.drag.rest,this.drag.note])),this.actions.preview(s),this.draw()});p(this,"move",e=>{var l;const{x:t,at:i,step:s}=this.place(e),{drag:o}=this;if(!o){const c=this.noteAt(i,s);this.element.style.cursor=this.frames?"default":c?this.edge(c,t)?"ew-resize":"grab":"crosshair",e.pointerType!=="touch"&&(((l=this.hover)==null?void 0:l.at)!==i||this.hover.step!==s)&&(this.hover={at:i,step:s},this.draw());return}const{note:n}=o,a={...n};o.mode==="move"?n.at=Math.max(0,Math.min(j-1,i-o.grab)):(i!==n.at||o.stretched||o.mode==="resize")&&(o.stretched=!0,n.len=Math.max(1,i+1-n.at)),o.mode!=="resize"&&(n.step=s),!(n.at===a.at&&n.len===a.len&&n.step===a.step)&&(o.moved=!0,this.draft=Ge([...o.rest,n]),n.step!==a.step&&this.actions.preview(n.step),this.draw())});p(this,"up",()=>{const{drag:e,draft:t}=this;e&&(this.actions.preview(null),this.drag=this.draft=void 0,this.hook=e.moved?t:e.rest,this.draw(),this.actions.commit(this.hook))});p(this,"key",e=>{if(e.ctrlKey||e.metaKey||e.altKey||this.frames)return;const{cursor:t}=this,i=this.noteAt(t.at,t.step),s=n=>{this.hook=Ge(n),this.actions.commit(this.hook)},o=this.hook.filter(n=>n!==i);switch(e.key){case"ArrowLeft":case"ArrowRight":{const n=e.key==="ArrowRight"?1:-1;e.shiftKey&&i?s([...o,{...i,len:Math.max(1,Math.min(j-i.at,i.len+n))}]):e.shiftKey||(t.at=Math.max(0,Math.min(j-1,t.at+n)));break}case"ArrowUp":case"ArrowDown":{const n=Math.max(ge,Math.min(he,t.step+(e.key==="ArrowUp"?1:-1)));e.shiftKey&&i&&n!==i.step&&(s([...o,{...i,step:n}]),this.tap(n)),(i||!e.shiftKey)&&(t.step=n);break}case"Home":t.at=0;break;case"End":t.at=j-1;break;case"Enter":if(e.repeat)break;i?s(o):(s([...o,{at:t.at,len:Math.min(2,j-t.at),step:t.step}]),this.tap(t.step));break;case"Delete":case"Backspace":i&&s(o);break;default:return}e.preventDefault(),this.live.textContent=this.describe(),this.draw()});this.element=e,this.actions=t,this.canvas.setAttribute("aria-hidden","true"),this.live.className="visually-hidden",this.live.setAttribute("aria-live","polite"),e.append(this.canvas,this.live),new ResizeObserver(()=>this.resize()).observe(e),e.addEventListener("pointerdown",this.down),e.addEventListener("pointermove",this.move),e.addEventListener("pointerup",this.up),e.addEventListener("pointercancel",()=>this.abandon()),e.addEventListener("pointerleave",()=>{this.hover=void 0,this.draw()}),e.addEventListener("keydown",this.key),e.addEventListener("focus",()=>this.draw()),e.addEventListener("blur",()=>{this.actions.preview(null),this.draw()})}set(e,t=!1){this.hook=e??[],this.abandon(),t&&!this.reduced.matches&&(this.revealed=performance.now()),this.draw()}show(e){this.scene=e,this.draw()}trace(e){this.frames=e,this.draw()}get animating(){return performance.now()-this.revealed<1500}resize(){const{clientWidth:e,clientHeight:t}=this.element;if(!e||!t)return;const i=Math.min(3,devicePixelRatio);this.width=e,this.height=t,this.canvas.width=Math.round(e*i),this.canvas.height=Math.round(t*i),this.ctx.setTransform(i,0,0,i,0,0),this.draw()}place(e){const t=this.element.getBoundingClientRect(),i=(e.clientX-t.left-this.element.clientLeft)/this.width*j,s=Math.floor((e.clientY-t.top-this.element.clientTop)/this.height*ls);return{x:i,at:Math.max(0,Math.min(j-1,Math.floor(i))),step:Math.max(ge,Math.min(he,he-s))}}noteAt(e,t){return this.hook.find(i=>i.step===t&&e>=i.at&&e<i.at+i.len)}edge(e,t){const i=Math.min(e.len*.4,9/this.width*j);return t>e.at+e.len-i}abandon(){this.drag&&(this.actions.preview(null),this.drag=this.draft=void 0,this.draw())}tap(e){this.actions.preview(e),setTimeout(()=>{this.drag||this.actions.preview(null)},180)}describe(){const{at:e,step:t}=this.cursor,i=this.noteAt(e,t),s=[""," and a quarter"," and a half"," and three quarters"][e%4];return`Bar ${Math.floor(e/16)+1}, beat ${Math.floor(e%16/4)+1}${s}, ${this.actions.name(t)}`+(i?`, note of ${i.len} sixteenth${i.len===1?"":"s"}`:", empty")}draw(){var y;const{ctx:e,width:t,height:i,scene:s}=this;if(!t)return;const o=t/j,n=i/ls,a=v=>(he-v)*n;e.clearRect(0,0,t,i);for(let v=ge;v<=he;v++)e.globalAlpha=s.chord.has(v)?.2:.09,e.fillStyle=s.ink,e.fillRect(0,a(v)+1,t,n-2);const l=1/Math.max(1,devicePixelRatio);for(let v=1;v<j;v++){const b=v%16===0?5:v%4===0?2:Math.max(.5,l);e.clearRect(Math.round((v*o-b/2)/l)*l,0,b,i)}e.globalAlpha=1;const c=this.draft??this.hook,{tune:f,position:h}=s;if(f&&h!==void 0&&!this.drag&&!this.frames){const v=h<j?0:j;e.strokeStyle=s.ink,e.lineWidth=1.5;for(const[b,k]of[[f.lead,.75],[f.answer,.45]])for(const w of b){const g=Math.max(w.at,v)-v,x=Math.min(w.at+w.len-v,j);x<=g||g>=j||(e.globalAlpha=k*(h>=w.at&&h<w.at+w.len?1:.55),this.pill(g*o+1.5,a(w.step)+2.5,(x-g)*o-3,n-5),e.stroke())}e.globalAlpha=1,e.fillStyle=s.ink,e.fillRect((h-v)*o-1,0,2,i),e.globalAlpha=1}this.hover&&!this.drag&&!this.frames&&!this.noteAt(this.hover.at,this.hover.step)&&(e.globalAlpha=.3,e.fillStyle=s.ink,this.pill(this.hover.at*o+1,a(this.hover.step)+1.5,Math.min(2,j-this.hover.at)*o-2,n-3),e.fill(),e.globalAlpha=1);const d=performance.now()-this.revealed,m=(y=this.drag)==null?void 0:y.note;c.forEach((v,b)=>{const k=Math.min(1,Math.max(0,(d-120-b*38)/240));if(!k)return;const w=1+.35*Math.sin(Math.PI*k)*(d<3e3?1:0),g=m&&v.at===m.at&&v.step===m.step,x=(n-3)*w;e.globalAlpha=k,e.fillStyle=g?s.face:s.ink,this.pill(v.at*o+1,a(v.step)+(n-x)/2,Math.max(3,v.len*o-2),x),e.fill(),v.len*o>16&&(e.fillStyle=s.wall,e.fillRect((v.at+v.len)*o-7,a(v.step)+n*.28,2,n*.44))}),e.globalAlpha=1,this.frames&&this.drawVoice(this.frames,n,1),document.activeElement===this.element&&this.element.matches(":focus-visible")&&(e.strokeStyle=s.ink,e.lineWidth=3,e.strokeRect(this.cursor.at*o+1,a(this.cursor.step)+1,o-2,n-2))}pill(e,t,i,s){this.ctx.beginPath(),this.ctx.roundRect(e,t,Math.max(1,i),Math.max(1,s),Math.min(4,i/2,s/2))}drawVoice(e,t,i){const{ctx:s,width:o,height:n,scene:a}=this,l=e.filter(k=>k.clarity>.8&&k.level>-52);if(!l.length)return;const c=l.map(k=>k.midi).sort((k,w)=>k-w),f=c[c.length>>1];this.center+=(f-this.center)*(Math.abs(f-this.center)>9?1:.08);const h=Math.max(6,e[e.length-1].time+.4),d=Math.max(0,l[0].time-.25),m=k=>(k-d)/(h-d)*o,y=k=>n/2-(k-this.center)*t/1.71;s.save(),s.globalAlpha=i,s.lineCap=s.lineJoin="round";for(const[k,w]of[[13,.2],[5,1]]){s.beginPath();let g;for(const x of l)g&&x.time-g.time<.06&&Math.abs(x.midi-g.midi)<3?s.lineTo(m(x.time),y(x.midi)):s.moveTo(m(x.time),y(x.midi)),g=x;s.globalAlpha=i*w,s.strokeStyle=a.ink,s.lineWidth=k,s.stroke()}const v=e[e.length-1],b=l[l.length-1];v.time-b.time<.12&&(s.globalAlpha=1,s.fillStyle=a.ink,s.beginPath(),s.arc(m(b.time),y(b.midi),8,0,Math.PI*2),s.fill()),s.restore()}}const cs={statement:"Your tune",sequence:"Shifted",mirror:"Mirrored",echo:"Answered",fragments:"In pieces",halftime:"Half speed",hint:"A hint",climb:"Climbing",return:"Return"},hs=1.4,Bi=15,ds=(r,e)=>Math.max(e,Math.min(1,r));function $s(r,e,t=ge-2,i=he+2){const s=r.map((o,n)=>o.map(({at:a,len:l,step:c})=>`<rect x="${a+.15}" y="${i-c}" width="${l-.3}" height="1.5" rx=".5"${n?' opacity=".55"':""}/>`).join("")).join("");return`<svg viewBox="0 0 ${e} ${i-t+1}" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">${s}</svg>`}class Di{constructor(e,t,i,s,o,n){p(this,"roll");p(this,"keys");p(this,"state");p(this,"received",0);p(this,"hook");p(this,"sections");p(this,"active");p(this,"frame");p(this,"past",[]);p(this,"writing",!1);p(this,"microphone");p(this,"frames",[]);p(this,"capture");p(this,"busy");p(this,"turn",0);p(this,"failed",()=>{this.say("Audio could not start. Try again.")});p(this,"chord",new Set);p(this,"loop",()=>{this.frame=void 0;const{state:e}=this;if(!e||this.panel.hidden)return;this.watchCapture();const t=e.playing,i=t?Math.min(.12,(performance.now()-this.received)/1e3)*e.tempo/240:0;this.drawScene(t?Math.min(63.99,(e.phrasePosition+i)*16):void 0),(t||this.busy||this.roll.animating)&&this.wake()});this.panel=e,this.runtime=t,this.changed=i,this.notify=s,this.remember=o,this.sung=n,e.innerHTML=`
      <div class="hook-bar">
        <button id="humBtn" class="key"></button>
        <button id="recordBtn" class="slab">${W("Record",17)}<span>Play it in</span></button>
        <p id="hookStatus" role="status"></p>
        <button id="midiBtn" class="slab" hidden>${W("Plug",16)}<span>Connect MIDI</span></button>
        <button id="clearHook" class="slab">${W("Trash",15)}<span>Clear</span></button>
      </div>
      <div class="hook-body">
        <div class="hook-editor">
          <div class="keys" id="keys" role="group" aria-label="Play notes"></div>
          <div class="roll" id="roll" role="application" tabindex="0" aria-label="Two-bar hook editor" aria-describedby="rollHelp">
            <p class="roll-empty" id="rollEmpty">Draw here, play the keys, or hum</p>
          </div>
          <div class="roll-beats" aria-hidden="true">${[1,2].map(l=>[1,2,3,4].map(c=>`<span>${c===1?`Bar ${l}`:c}</span>`).join("")).join("")}</div>
        </div>
        <div class="hook-map" id="hookMap"></div>
      </div>
      <p class="visually-hidden" id="rollHelp">Arrow keys move the cursor. Enter adds or removes a note.
        Shift with the arrows stretches a note or moves it up and down.</p>`,this.roll=new Oi(M("roll"),{preview:l=>l===null?t.release("roll"):void t.press("roll",l).catch(this.failed),commit:l=>this.write(l),name:l=>this.name(l)}),this.keys=new _i(M("keys"),{press:(l,c,f=.8)=>{this.strike(l,c),t.press(l,c,f).catch(this.failed)},release:l=>{this.lift(l),t.release(l)},stepOf:l=>this.stepOf(l)}),this.label(),M("humBtn").onclick=()=>this.toggleHum(),M("recordBtn").onclick=()=>this.busy==="play"?this.finishPlay():void this.playIn(),M("clearHook").onclick=()=>this.write([],{say:"Hook cleared"});const a=M("midiBtn");a.hidden=!("requestMIDIAccess"in navigator),a.onclick=async()=>{const l=c=>{a.querySelector("span").textContent=c?"MIDI connected":"No MIDI device",a.toggleAttribute("data-on",c>0)};try{l(await this.keys.connect(l))}catch{s("MIDI access is blocked in this browser.")}},M("hookMap").addEventListener("click",l=>{const c=l.target.closest("[data-phrase]");c&&t.seek(Number(c.dataset.part),Number(c.dataset.phrase))})}key(e){return this.panel.hidden?!1:e.key==="Escape"&&this.busy?(this.cancel(),!0):e.key.toLowerCase()==="h"&&this.busy==="hum"?(e.repeat||this.finishHum(),!0):this.keys.key(e)}toggleHum(){this.busy==="hum"?this.finishHum():this.hum()}invent(){this.write(Us(ws()),{cue:!0,say:"Here is an idea. Drag its notes to make it yours"})}name(e){const{root:t,scaleType:i}=this.runtime.snapshot().key,s=(e%7+7)%7;return Ks(rt(t,i)[s],t,s)}stepOf(e){const{root:t,scaleType:i}=this.runtime.snapshot().key;let s=0;for(let o=-14;o<=24;o++){const n=a=>Math.abs(Ms(a,t,i,4)-e);n(o)<n(s)&&(s=o)}return s}write(e,{root:t,cue:i,say:s,reveal:o}={}){const n={hook:this.runtime.hook(),root:t&&this.runtime.snapshot().key.root};if(!e.length&&!n.hook)return;this.past.push(n),this.past.length>60&&this.past.shift(),this.apply(e.length?e:void 0,{root:t,cue:i}),this.hook=this.runtime.hook(),this.roll.set(this.hook,o),this.changed();const a=()=>this.undo(n);s?this.notify(s,a):this.remember(a)}undo(e){var i;const t=this.past.indexOf(e);return t<0?!1:this.busy?this.remember(()=>this.undo(e)):(this.apply(e.hook,{root:(i=this.past.splice(t).find(({root:s})=>s))==null?void 0:i.root}),this.changed(),!0)}apply(e,t){this.writing=!0,this.runtime.setHook(e,t),this.writing=!1}say(e){const t=M("hookStatus");t.textContent!==e&&(t.textContent=e)}tell(e){this.say(e);const{top:t,bottom:i}=M("hookStatus").getBoundingClientRect();(t<0||i>innerHeight-60)&&this.notify(e)}async hum(){this.cancel();const e=++this.turn;this.busy="hum",this.frames=[],this.controls(),this.say("Opening the microphone…");let t;const i=[];try{const s=await this.runtime.listen(o=>{t?this.hear(t,o):i.push(o)});if(e!==this.turn){s.close();return}this.microphone=s,t=new Mi(s.sampleRate);for(const o of i)this.hear(t,o);this.tell("Listening. Hum two bars, then stop."),this.roll.trace(this.frames),this.wake()}catch(s){if(e!==this.turn||(this.end(),s instanceof DOMException&&s.name==="AbortError"))return;const o=s instanceof DOMException?s.name:"";this.tell(o==="NotAllowedError"?"The microphone is blocked. Allow it for this site, or use the keys.":o==="NotFoundError"?"No microphone found. Use the keys, or draw the tune.":"The microphone could not start. Use the keys, or draw the tune.")}}hear(e,t){var l;this.frames.push(...e.push(t));const i=((l=this.frames[this.frames.length-1])==null?void 0:l.time)??0,s=this.frames.filter(c=>c.clarity>.8&&c.level>-52),o=s[s.length-1],n=(o==null?void 0:o.time)??0,a=s.reduce((c,f)=>c+f.midi,0)/s.length;this.sung(o&&i-n<.12?{level:ds((o.level+52)/32,0),pitch:ds((o.midi-a)/6,-1)}:void 0),(s.length>40&&i-n>hs||i>Bi)&&this.finishHum()}finishHum(){const{frames:e}=this,{root:t,scaleType:i}=this.runtime.snapshot().key;this.end();const s=e.length?qi(e,i,t):null;if(!s){this.tell(e.some(o=>o.level>-50)?'I could not make out a tune. Try one clear line, on "da" or "mm".':"I could not hear anything. Move closer to the microphone and try again.");return}this.debut(s.hook,s.root)}debut(e,t){this.write(e,{root:t,cue:!0,reveal:!0,say:"The band has your tune"}),this.runtime.start()}async playIn(){this.cancel();const e=++this.turn;if(this.busy="play",this.controls(),this.runtime.snapshot().playing)this.capture={along:!0,notes:new Map,done:[],clock:()=>yt()*16},this.say("Play along. Two bars are caught from your first note.");else{this.capture={along:!1,notes:new Map,done:[],clock:()=>performance.now()/1e3},this.say("Play two bars at any speed, then stop.");try{await this.runtime.listen()}catch(t){if(e!==this.turn)return;this.end(),t instanceof DOMException&&t.name==="AbortError"||this.failed();return}}this.wake()}strike(e,t,i=0){const{capture:s}=this;if(!s)return;const o=s.clock()-i/1e3*(s.along?this.runtime.snapshot().tempo/15:1);if(s.along&&s.bar===void 0){const n=this.runtime.phraseStart()*16;s.bar=n+Math.floor((o-n+1)/16)*16}this.lift(e,o);for(const n of[...s.notes.keys()])this.lift(n,o);s.notes.set(e,{start:o,end:o,midi:t})}lift(e,t=(i=>(i=this.capture)==null?void 0:i.clock())()??0){var o;const s=(o=this.capture)==null?void 0:o.notes.get(e);s&&(this.capture.notes.delete(e),this.capture.done.push({...s,end:t}))}watchCapture(){const{capture:e}=this;if(!e)return;const t=e.clock();e.bar!==void 0?t>=e.bar+j-.3&&this.finishPlay():!e.notes.size&&e.done.length>1&&t-e.done[e.done.length-1].end>hs&&this.finishPlay(),e.done.length>j*2&&this.finishPlay()}finishPlay(){const{capture:e}=this;if(!e)return this.end();for(const n of[...e.notes.keys()])this.lift(n);const{bar:t}=e,i=e.done.sort((n,a)=>n.start-a.start).filter(({start:n},a,l)=>a===l.length-1||l[a+1].start-n>.03);this.end();const s=t===void 0?zs(i.slice(0,j)):i.map(({start:n,end:a,midi:l})=>{const c=Math.max(0,Math.round(n-t));return{at:c,midi:l,len:Math.max(1,Math.round(a-t)-c)}}),o=Ge(s.map(({at:n,len:a,midi:l})=>{let c=l;for(;c>he;)c-=7;for(;c<ge;)c+=7;return{at:n,len:a,step:c}}));o.length<2?this.say("That was too short for a hook. Play at least two notes."):this.debut(o)}cancel(){this.busy&&this.end()}end(){var e;++this.turn,this.busy=void 0,(e=this.microphone)==null||e.close(),this.microphone=void 0,this.capture=void 0,this.sung(),this.roll.trace(),this.runtime.endListening(),this.controls()}label(){const e=this.busy==="hum",t=M("humBtn"),i=M("humNow");t.innerHTML=e?`${W("Stop",17)}<span>Done</span>`:`${W("Microphone",17)}<span>Hum a tune</span>`,i.innerHTML=e?`${W("Stop",21)}<span>Stop</span>`:`${W("Microphone",21)}<span>Hum</span>`,i.setAttribute("aria-label",e?"Stop":"Hum"),i.title=e?"That was the tune (H)":"Hum a tune and the whole band plays it (H)";for(const s of[t,i])s.classList.toggle("live",e)}controls(){const{busy:e}=this,t=M("recordBtn");if(e==="hum")scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});else if(e)for(const s of[M("roll"),t])s.scrollIntoView({block:"nearest"});this.label(),t.innerHTML=e==="play"?`${W("Stop",17)}<span>Done</span>`:`${W("Record",17)}<span>Play it in</span>`,t.classList.toggle("live",e==="play"),this.panel.classList.toggle("busy",!!e);const i=M("clearHook");i===document.activeElement&&!this.hook&&M("roll").focus({preventScroll:!0}),i.hidden=!this.hook||!!e,M("rollEmpty").hidden=!!this.hook||!!e,e||this.say(this.hook?"The band is built around this. It follows you into every mood.":"Two bars of your own, and the band builds everything around them.")}drawScene(e){var l,c,f,h;const{state:t}=this;if(!t)return;const i=(f=(c=(l=this.sections)==null?void 0:l[t.sectionIndex])==null?void 0:c.phrases[t.phraseIndex])==null?void 0:f.tune,{ink:s,face:o,wall:n}=ne[t.mood];this.roll.show({ink:s,face:o,wall:n,chord:this.chord,tune:i,position:e});const a=i&&e!==void 0?(h=[...i.lead,...i.answer].find(d=>e>=d.at&&e<d.at+d.len))==null?void 0:h.step:void 0;this.keys.light(a)}wake(){this.frame??(this.frame=requestAnimationFrame(this.loop))}render(e){var l,c;const t=this.state;this.state=e,this.received=performance.now();const{status:i}=e;this.busy&&i!==(t==null?void 0:t.status)&&((l=this.capture)!=null&&l.along?i!=="playing":i==="loading"||i==="playing"||this.microphone&&i!=="listening")&&this.end();const s=this.runtime.hook();if(s!==this.hook){const f=(s&&is(s))===(this.hook&&is(this.hook));!this.writing&&!f&&(this.past=[]),this.hook=s,this.roll.set(s)}if(this.panel.hidden)return;const o=this.runtime.sections(),n=e.key.root!==(t==null?void 0:t.key.root)||e.key.scaleType!==(t==null?void 0:t.key.scaleType);if((o!==this.sections||!M("hookMap").firstChild)&&(this.sections=o,this.map(),this.controls()),e.chordChanged||n||!this.chord.size){const f=rt("C",e.key.scaleType).map(ke),h=Gs(e.currentChordDegree,e.currentChordQuality,f).slice(0,3);this.chord=new Set;for(let d=ge;d<=he;d++)h.includes(f[(d%f.length+f.length)%f.length])&&this.chord.add(d);this.keys.label(d=>this.name(d),this.chord)}const a=M("hookMap").querySelector(`[data-part="${e.sectionIndex}"][data-phrase="${e.phraseIndex}"]`);a!==this.active&&((c=this.active)==null||c.setAttribute("aria-pressed","false"),a==null||a.setAttribute("aria-pressed","true"),this.active=a??void 0),a==null||a.style.setProperty("--position",`${e.phrasePosition/4*100}%`),e.playing?this.wake():this.drawScene()}map(){const e=M("hookMap");this.active=void 0;const t=e.contains(document.activeElement)&&document.activeElement.dataset;if(!this.hook){t&&M("roll").focus({preventScroll:!0}),e.innerHTML=`<div class="hook-intro"><h3>Make it about your tune</h3>
        <p>First a hint, then the whole thing at the Peak. After that the band shifts it, answers it, takes it apart and brings it home,
          with chords chosen to fit.</p>
        <p>Change the mood and a different band plays it. Links, saved takes and exports keep it.</p></div>`;return}const i=this.sections.flatMap(n=>n.phrases.flatMap(a=>{var l,c;return[...((l=a.tune)==null?void 0:l.lead)??[],...((c=a.tune)==null?void 0:c.answer)??[]].map(f=>f.step)})),s=Math.max(0,9-Math.max(...i)+Math.min(...i))/2,o=[Math.min(...i)-s,Math.max(...i)+s];e.innerHTML=this.sections.map((n,a)=>{const l=n.type[0].toUpperCase()+n.type.slice(1),c=n.phrases.map(({tune:f},h)=>f?`<button class="slab move" data-part="${a}" data-phrase="${h}" aria-pressed="false"
          aria-label="${l} phrase ${h+1}, ${cs[f.kind].toLowerCase()}">
          ${$s([f.lead,f.answer],64,...o)}<span>${cs[f.kind]}</span></button>`:"").join("");return`<div class="map-row"><h3>${l}</h3><div>${c}</div></div>`}).join(""),t&&(e.querySelector(`[data-part="${t.part}"][data-phrase="${t.phrase}"]`)??M("roll")).focus({preventScroll:!0})}}const nt=r=>r.replace("#","♯").replace("b","♭"),ht={bass:"Bass",chord:"Chords",lead:"Lead",pad:"Pad",pulse:"Drums",arp:"Arpeggio",color:"Details"},Ui={gm_acoustic_bass:"Upright bass",gm_epiano1:"Electric piano",gm_epiano2:"Reed piano",gm_slap_bass_1:"Slap bass",gm_electric_guitar_jazz:"Jazz guitar",gm_clavinet:"Clavinet",gm_string_ensemble_1:"Strings",gm_string_ensemble_2:"String section",gm_voice_oohs:"Choir",gm_alto_sax:"Alto sax",gm_piano:"Grand piano",gm_music_box:"Music box",gm_orchestral_harp:"Harp",gm_fretless_bass:"Fretless bass",gm_brass_section:"Brass",gm_muted_trumpet:"Muted trumpet",gm_drawbar_organ:"Organ",gm_electric_bass_finger:"Electric bass",gm_electric_guitar_clean:"Clean guitar",gm_electric_guitar_muted:"Muted guitar",gm_acoustic_guitar_nylon:"Nylon guitar",gm_choir_aahs:"Choir",gm_synth_strings_1:"Synth strings"};function Ki(r){const e=r.sound;if(e==="supersaw")return r.spread===0?"Reese bass":r.unison===5?"Wide saw":"Warm pad";if(e==="sine")return r.fmIndex?r.fmH===3.5?"FM glass":"FM synth":r.vib?"Soft sine":"Sub bass";if(e==="sawtooth")return r.lpenv===4?"Plucked synth":r.lpq?"Acid synth":"Sawtooth";const t=e.replace(/^gm_/,"").replaceAll("_"," ");return Ui[e]??t[0].toUpperCase()+t.slice(1)}function As(r,e,t){var o,n;if(r==="pulse")return Ts[t.pulse??((n=(o=e.pulse)==null?void 0:o.kick)==null?void 0:n.bank)];const i=t[r],s=e[r];return i?Ss[i].name:s?Ki(s):ht[r]}const Gi=["Soft","Damp","Velvet","Crooked","Sleepy","Electric","Polite","Wobbly","Golden","Hollow","Salty","Loose","Tender","Rusty","Lunar","Quiet","Plastic","Midnight","Lazy","Tiny","Grand","Secret","Humming","Floating","Paper","Cosmic","Borrowed","Honest","Crispy","Gentle","Upside-Down","Part-Time"],ji=["Buttons","Cousins","Radiators","Pebbles","Spoons","Owls","Lanterns","Turnips","Engines","Moths","Dumplings","Planets","Elbows","Biscuits","Weathermen","Knuckles","Pigeons","Teacups","Satellites","Mittens","Potatoes","Ghosts","Magnets","Umbrellas","Walruses","Puddles","Tambourines","Neighbors","Thimbles","Mountains","Snails","Astronauts"],Wi=["Moss","Gus","Dot","Olga","Pip","Bruno","Mabel","Otto","Juno","Clive","Wanda","Ziggy","Bea","Hank","Nina","Lou"],Vi=["Tuesday","Nowhere","Room Nine","the North","Harbor Street","Neptune","the Attic","Next Door"];function Fe(r){const e=(s,o)=>s[Lt(r,o)%s.length],t=e(ji,703),i=Lt(r,700)%10;return i<6?`The ${e(Gi,701)} ${t}`:i<9?`${e(Wi,702)} & the ${t}`:`${t} of ${e(Vi,704)}`}function Ps(r,e){if(!e)return{line:ne[r].name,lines:ne[r].lines};const t=e.length<4?`${e} ${e}`:e;if(e.length<2)return{line:t,lines:[t,t]};const i=e.length/2,s=Array.from(e.matchAll(/[ -]/g),({index:a})=>a+1),o=s.filter(a=>a>2&&e.length-a>1);if(e.length<6||e.length<10&&s.length&&!o.length)return{line:t,lines:[e,e]};const[n=Math.ceil(i)]=o.sort((a,l)=>Math.abs(a-i)-Math.abs(l-i));return{line:t,lines:[e.slice(0,n).trim(),e.slice(n)]}}const Ls=r=>r==="last"||r==="wall"?sessionStorage:localStorage;function bt(r){try{return Ls(r).getItem("thang."+r)}catch{return null}}function je(r,e){try{return Ls(r).setItem("thang."+r,e),!0}catch{return!1}}const Wt="library.v1";function $e(){try{const r=JSON.parse(bt(Wt)??"[]");return Array.isArray(r)?r.filter(e=>e&&typeof e.name=="string"&&Number.isFinite(e.savedAt)&&Xe(e.recipe)):[]}catch{return[]}}function We(r){return je(Wt,JSON.stringify(r))}function Yi(r,e){const t=Fe(r.seed);let i=t;for(let s=2;e.some(o=>o.name===i);s++)i=`${t} ${s}`;return{recipe:lt(r),name:i,savedAt:Date.now()}}const Xi=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];class Zi{constructor(e,t,i,s,o){p(this,"dialog",M("modal"));p(this,"body",M("modalContent"));p(this,"cancel");this.runtime=e,this.changed=t,this.notify=i,this.stage=s,this.open=o,this.dialog.addEventListener("click",n=>{n.target===this.dialog&&this.dialog.close()}),M("closeModal").onclick=()=>this.dialog.close(),this.dialog.addEventListener("close",()=>{var n;(n=this.cancel)==null||n.call(this),this.cancel=void 0,this.body.replaceChildren()})}show(e,t,i=""){M("modalTitle").textContent=e,this.dialog.className=i,this.body.innerHTML=t,this.dialog.open||this.dialog.showModal()}help(){const e=[["Play or pause","Space"],["Previous / next phrase","← →"],["Next section","S"],["Loop section","L"],["Generate new take","N"],["Hum a tune","H"],["Save take","B"],["Mixer / moods","M"],["Score / moods","G"],["Hook / moods","T"],["Vary current phrase","R"],["Undo the last step",/Mac/.test(navigator.platform)?"⌘ Z":"Ctrl Z"],["Toggle immersive view","F"],["Close view","Esc"],["Show shortcuts","?"]],t=matchMedia("(hover: none)").matches;this.show("How to play",`<p>Hum a tune, and the whole band plays it.</p>
      <p>The band is the mixer. ${t?"Tap someone to mute them, double-tap for a solo. Their levels are in the Mixer.":`Click someone to mute them, double-click for a solo, or drag them up and down to set the level.
        With the keyboard, that is Tab and the arrow keys.`}</p>
      <p>The big letters are a keyboard. ${t?"Slide a finger across them while the band plays. ":""}Under Share
        they can say something else, like a name.</p>${t?"":`
      <h3>Keyboard shortcuts</h3>
      <dl class="hotkeys">${e.map(([i,s])=>`<div><dt>${i}</dt><dd><kbd>${s}</kbd></dd></div>`).join("")}</dl>
      <p class="footnote">Use the keys marked on each mood to switch directly. C also skips to the next phrase.
      While Hook is open, A to ' and Z X C play notes instead.</p>`}`,t?"":"wide")}tune(e){const t=this.runtime.take(),{scaleType:i}=this.runtime.snapshot().key;this.show("Tempo & key",`<div class="tune">
      <div class="tune-label"><label for="bpm">Tempo</label>
        <div class="stepper">${ce("slower","One BPM slower","Minus",16)}
        <output id="bpmText"></output>${ce("faster","One BPM faster","Plus",16)}</div>
      </div>
      <input type="range" id="bpm" min="50" max="200" value="${t.tempo}">
      <div class="tune-label"><label for="root">Key</label>
        <select id="root">${Xi.map(f=>`<option value="${f}" ${ke(t.root)===ke(f)?"selected":""}>${nt(f)} ${i}</option>`).join("")}</select>
      </div>
      <div class="tune-label"><label for="swing">Swing</label><output id="swingText"></output></div>
      <input type="range" id="swing" min="0" max="35" value="${Math.round(t.swing*100)}">
      <div class="dialog-actions"><button class="slab" id="tap">Tap tempo</button>
        <button class="key" id="done">Done</button></div></div>`);const s=M("bpm"),o=M("swing"),n=M("root"),a=()=>{ct(s),ct(o),M("bpmText").textContent=s.value+" BPM",M("swingText").textContent=o.value+"%"};a();const l=f=>{s.valueAsNumber=f,this.runtime.setTempo(s.valueAsNumber),this.changed(),a()};M("slower").onclick=()=>l(s.valueAsNumber-1),M("faster").onclick=()=>l(s.valueAsNumber+1),s.oninput=()=>l(s.valueAsNumber),o.oninput=a,o.onchange=()=>{this.runtime.setSwing(o.valueAsNumber/100),this.changed()},n.onchange=()=>{this.runtime.setRoot(n.value),this.changed()};const c=[];M("tap").onclick=()=>{const f=performance.now();f-c[c.length-1]>1600&&(c.length=0),c.push(f),c.length>6&&c.shift(),c.length>1&&f!==c[0]&&l(Math.round(6e4*(c.length-1)/(f-c[0]))),M("tap").textContent=c.length===1?"Tap again":"Tap tempo"},M("done").onclick=()=>this.dialog.close(),(e==="key"?n:s).focus()}library(e){var i;const t=$e();this.show("Saved takes",t.length?'<p class="footnote">Saved in this browser. Open a take to play it or share its link.</p><div id="savedList"></div>':`<div class="empty-state">${W("Heart",44)}<h3>Nobody here yet</h3><p>Press the heart next to a band's name to keep the band, its music and your mix in this browser.</p></div>`,"wide");for(const s of t){const o=Xe(s.recipe),n=document.createElement("div");n.className="saved-row",n.style.cssText=jt(o.mood),n.innerHTML=`<button class="open-take"><i class="photo" aria-hidden="true"></i><span class="plate"><strong></strong>
        <small></small></span>${o.hook?`<i class="saved-hook" title="Built on your hook">${$s([o.hook],j)}</i>`:""}</button>
        ${ce("","Rename take","Pencil",16)}${ce("","Remove take","Trash",16)}`,n.querySelector("strong").textContent=s.name,n.querySelector("small").textContent=[(i=o.word)==null?void 0:i.toUpperCase(),ne[o.mood].name,nt(o.root),`${o.tempo} BPM`].filter(Boolean).join(" · "),this.stage.photograph(o,()=>n.isConnected).then(f=>n.querySelector(".photo").append(f),()=>{});const[a,l,c]=n.querySelectorAll("button");l.removeAttribute("id"),c.removeAttribute("id"),l.setAttribute("aria-label",`Rename take ${s.name}`),c.setAttribute("aria-label",`Remove take ${s.name}`),a.onclick=()=>{this.dialog.close(),this.open(o,s.name)},l.onclick=()=>this.rename(s),c.onclick=()=>{if(!We($e().filter(f=>f.recipe!==s.recipe))){this.dialog.close(),this.notify("Could not change saved takes in this browser.");return}this.changed(),this.dialog.close(),this.notify(`${s.name} left your library`,()=>(We([s,...$e().filter(f=>f.recipe!==s.recipe)]),this.changed(),!0))},M("savedList").append(n),s.recipe===e&&l.focus()}}rename(e){this.show("Rename take",`<form id="rename">
      <label for="name">Name</label>
      <input id="name" required maxlength="60" autocomplete="off">
      <div class="dialog-actions"><button type="button" class="slab" id="back">Cancel</button>
      <button type="submit" class="key">Save</button></div></form>`);const t=M("name");t.value=e.name,t.select(),M("back").onclick=()=>this.library(e.recipe),M("rename").onsubmit=i=>{if(i.preventDefault(),!t.value.trim())return;const s=$e().map(o=>o.recipe===e.recipe?{...o,name:t.value.trim()}:o);We(s)?this.library(e.recipe):(this.dialog.close(),this.notify("Could not rename this take."))}}share(){const e=this.runtime.take(),{word:t}=e,i=this.runtime.snapshot(),s=mi(),o=s?s.length/s.sampleRate:0,n=new Date().toISOString().slice(0,19).replaceAll(":","-");s&&js(s);const a=lt(e),l=this.runtime.sections().reduce((R,N)=>R+N.shape.bars,0),{name:c,wall:f}=ne[e.mood],h=Fe(e.seed),d=this.stage.poster(e),m=matchMedia("(pointer: coarse)").matches&&"share"in navigator;this.show("Share",`<div class="sharing">
      ${d?`<i class="poster" style="background:${f}" aria-hidden="true"></i>`:""}
      <div>
        <p class="${d?"visually-hidden":"footnote"}">${h} playing ${c}, ${nt(e.root)} ${i.key.scaleType}, ${e.tempo} BPM</p>
        <label for="word">Put a name on it</label>
        <input id="word" maxlength="${Ws+1}" placeholder="${c}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-describedby="wordHelp">
        <p class="footnote" id="wordHelp" aria-live="polite"></p>
        <button class="key wide" id="copy">${W("Link")} ${m?"Send the link":"Copy endless playback link"}</button>
        <input id="copyText" hidden readonly aria-label="Playback link">
        ${d?`<button class="slab wide" id="poster" disabled>${W("Poster")} Save their poster</button>`:""}
        <h3>Or download</h3>
        <label for="length">Range</label>
        <select id="length">
          <option value="all">Full arrangement · ${l} bars</option>
          <option value="section">Current section · ${i.sectionType} · ${i.phrasesInSection*4} bars</option>
          <option value="phrase">Current phrase · 4 bars</option>
          ${s?`<option value="recent">Live mix · last ${Number(o.toFixed(o<1?2:1))} s</option>`:""}
        </select>
        <fieldset id="formats"><legend>Format</legend>
          <label><input type="radio" name="format" value="wav" checked>WAV audio</label>
          <label><input type="radio" name="format" value="midi">MIDI tracks</label>
        </fieldset>
        <p class="footnote" id="formatHelp">Stereo, 44.1 kHz, 16-bit. Includes your current mix.</p>
        <button id="download" class="slab wide">${W("Download")} Download WAV</button>
        <div id="renderStatus" role="status"></div>
        <p id="shareStatus" class="visually-hidden" role="status"></p>
      </div></div>`,"share");const y=new AbortController,v=new Map,b=(R,N)=>{v.has(R)||v.set(R,R.innerHTML),R.innerHTML=`${W("Check")} ${N}`,M("shareStatus").textContent=N},k=M("word"),w=M("wordHelp"),g=()=>{const R=k.value.trim()&&!e.word?"The letters come in A to Z, 0 to 9 and ! ? & + ♥.":`The big letters, ${d?"the poster ":""}and the link will say it. <3 makes a heart.`;w.textContent!==R&&(w.textContent=R)};k.value=t??"",g();let x=!1;const S=async R=>{x=!0;try{for(;;){const{word:N}=e,Z=await R;if(!Z||y.signal.aborted)return;const se=this.body.querySelector(".poster");if(se.replaceChildren(Is(Z,se.clientWidth*devicePixelRatio)),M("poster").disabled=!1,N===e.word)return Z;R=this.stage.poster(e)}}catch{}finally{x=!1}};let A=S(d);k.oninput=()=>{const R=Vs(k.value);g(),R!==e.word&&(e.word=R,g(),v.forEach((N,Z)=>{Z.innerHTML=N}),v.clear(),M("shareStatus").textContent="",M("copyText").hidden=!0,this.runtime.setWord(R),this.changed(),d&&!x&&(A=S(this.stage.poster(e))))},k.onkeydown=R=>{R.key!=="Enter"||R.isComposing||(R.preventDefault(),M("copy").focus())},matchMedia("(hover: hover)").matches&&k.focus();const $=M("copy");if($.onclick=async()=>{const R=`${location.origin}${location.pathname}#${lt(e)}`;if(m)try{await navigator.share({title:`${e.word??h} · thang`,url:R});return}catch(N){if(N instanceof DOMException&&N.name==="AbortError")return}try{await navigator.clipboard.writeText(R),b($,"Link copied")}catch{const N=M("copyText");N.value=R,N.hidden=!1,N.select()}},d){const R=M("poster");R.onclick=async()=>{const N=await A;N&&await Ji(N,`thang-${Ft(e.word??"")||Ft(h)}.png`)&&b(R,"Poster saved")}}const L=M("download"),E=M("length"),q=M("formats"),_=M("renderStatus"),I=()=>q.querySelector("input:checked").value,H=q.querySelector("[value=midi]"),T=q.querySelector("[value=wav]"),C=(...R)=>{_.replaceChildren(...R),_.scrollIntoView({block:"nearest"})};let K=!1;const B=()=>{const R=E.value==="recent";R&&!H.disabled?(K=H.checked,T.checked=!0):!R&&H.disabled&&K&&(H.checked=!0),H.disabled=R;const N=I()==="wav";L.innerHTML=W("Download")+(N?" Download WAV":" Download MIDI"),_.replaceChildren(),M("formatHelp").textContent=R&&s?`What played just before you opened Share, including live changes. Stereo, ${s.sampleRate/1e3} kHz, 16-bit.`:N?"Stereo, 44.1 kHz, 16-bit. Includes your current mix.":"Separate MIDI tracks with tempo, dynamics and section markers."};q.onchange=E.onchange=B;let X="";this.cancel=()=>{var R;y.abort(),X&&URL.revokeObjectURL(X),e.word!==t&&this.notify(`${((R=e.word)==null?void 0:R.toUpperCase())??c} has the stage`,()=>(this.runtime.setWord(t),this.changed(),!0))},L.onclick=async()=>{L.disabled=q.disabled=E.disabled=!0,L.innerHTML=W("Loading")+" Rendering…",C(`${this.runtime.snapshot().playing?"Playback continues. ":""}Close this window to cancel.`);const R=I(),N=E.value==="recent"&&s,Z=E.value==="all"?void 0:i.sectionIndex,se=E.value==="phrase"?i.phraseIndex:void 0;try{const re=N?{data:await Ys(N),fallback:!1}:await yi({type:"render",recipe:a,format:R,section:Z,phrase:se},y.signal,Ae=>{L.innerHTML=W("Loading")+` Rendering ${Math.floor(Ae*100)}%`});if(y.signal.aborted)return;X&&URL.revokeObjectURL(X),X=URL.createObjectURL(new Blob([re.data],{type:R==="wav"?"audio/wav":"audio/midi"}));const de=document.createElement("a");de.href=X,de.download=N?`thang-live-${n}Z.wav`:Qi(e,R,Z===void 0?"":i.sectionType,se),de.textContent="Download again",B(),C(re.fallback?"Used synthesized sounds for unavailable samples. ":"File ready. ",de),de.click()}catch(re){y.signal.aborted||(B(),C(re instanceof Error?re.message:"Could not render this take."))}finally{L.disabled=q.disabled=E.disabled=!1,this.dialog.open&&document.activeElement===document.body&&L.focus()}}}}const Ft=r=>r.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");function Is(r,e){if(r.width<=2*e)return r;const t=document.createElement("canvas");return t.width=r.width/2,t.height=r.height/2,t.getContext("2d").drawImage(r,0,0,t.width,t.height),Is(t,e)}async function Ji(r,e){var o;const t=await new Promise(n=>r.toBlob(n)),i=new File([t],e,{type:"image/png"});if(matchMedia("(pointer: coarse)").matches&&((o=navigator.canShare)!=null&&o.call(navigator,{files:[i]})))return navigator.share({files:[i]}).then(()=>!0,()=>!1);const s=document.createElement("a");return s.href=URL.createObjectURL(i),s.download=e,s.click(),setTimeout(()=>URL.revokeObjectURL(s.href),1e4),!0}function Qi(r,e,t,i){const s=(t&&"-"+t)+(i===void 0?"":"-"+(i+1));return`thang-${Ft(ne[r.mood].name)}-${r.tempo}bpm-${r.seed.toString(36)}-${r.generation+1}${s}.${e==="wav"?"wav":"mid"}`}const Cs=["chord","pulse","arp","bass","lead","pad","color"];function dt(r){return Cs.filter(e=>r[e])}function Ve(r){return[1,3,5].map(e=>(parseInt(r.slice(e,e+2),16)/255)**2.2)}function Qe(r){return[1,3,5].map(e=>parseInt(r.slice(e,e+2),16)/255)}const us=0,ps=1,eo=2,to=3;function so(r,e){var i,s,o;if(e==="pulse")return((s=(i=r.pulse)==null?void 0:i.kick)==null?void 0:s.bank)==="RolandTR808"?ps:us;const t=((o=r[e])==null?void 0:o.sound)??"";return/sax|trumpet|brass|celesta|music_box|vibraphone|glockenspiel/.test(t)?eo:/epiano|organ|clavinet|electric|slap|saw/.test(t)?ps:/sine|fm|triangle/.test(t)?to:us}function Ke(r,e,t,i=ne[r].clay){const s=l=>Lt(e,l)/4294967296,o=Math.floor(s(401)*i.length),n=[1,2,3,4,5,6][Math.floor(s(402)*6)],a=new Map;return Cs.forEach((l,c)=>{if(!t[l])return;const f=500+c*20,h=(o+c*n)%i.length,d=s(f+1),m=s(f+3);a.set(l,{skin:Ve(i[h]),trim:Ve(i[(h+1+Math.floor(s(f+2)*3))%i.length]),form:[s(f+5),s(f+6),s(f+7),s(f+8)],eyes:d<.24?1:d<.9?2:3,topper:Math.floor(s(f+4)*6),pattern:m<.46?0:1+Math.floor((m-.46)/.54*3),finish:so(t,l)})}),a}const{max:ae,min:Ne,sin:Rt,exp:_t,abs:$t,sqrt:Le,floor:io,random:pe,PI:fs}=Math,ie=(r,e,t)=>ae(e,Ne(t,r)),ye=(r,e)=>1-_t(-r/e);class xe{constructor(e,t,i){p(this,"velocity",0);this.value=e,this.stiffness=t,this.damping=i}to(e,t){for(let i=t;i>1e-4;i-=1/120){const s=Ne(i,.008333333333333333);this.velocity+=((e-this.value)*this.stiffness-this.velocity*this.damping)*s,this.value+=this.velocity*s}return this.value}}const me={chord:{room:2.2,brow:1.05,nap:.78,height:2.1,tall:1.95,ring:.2,crouch:.5,release:2.6,hop:0,weight:.35,lid:.16},pulse:{room:2.25,brow:1.2,nap:1,height:2.3,tall:2.3,ring:.085,crouch:.16,release:2.2,hop:0,weight:.5,lid:.12},arp:{room:1.45,brow:1.65,nap:.75,height:2.35,tall:2.35,ring:.13,crouch:.08,release:.8,hop:0,weight:.12,lid:.1},bass:{room:2.05,brow:.86,nap:.76,height:1.75,tall:2.15,ring:.18,crouch:.55,release:6.2,hop:.02,weight:.8,lid:.26},lead:{room:1.6,brow:1.42,nap:.75,height:2.6,tall:2.25,ring:.2,crouch:.42,release:4.4,hop:0,weight:.3,lid:.12},pad:{room:2.35,brow:.5,nap:.42,height:1.95,tall:2,ring:.6,crouch:.12,release:1.2,hop:0,weight:.12,lid:.48,float:.28},color:{room:1.75,brow:.78,nap:.28,height:1.9,tall:1.5,ring:.34,crouch:.7,release:5,hop:.55,weight:.3,lid:.08}},oo=[[/^bd/,0],[/^(sd|cp|rim|sn)/,1],[/^(hh|oh|ch|cr|rd)/,2]],Se=26;class no{constructor(){p(this,"hit",0);p(this,"hold",0);p(this,"pitch",0);p(this,"onset",-9);p(this,"note");p(this,"next",1/0)}}class Ot{constructor(e,t){p(this,"x",0);p(this,"y",0);p(this,"unit",100);p(this,"row",0);p(this,"slot",0);p(this,"sink",0);p(this,"placed",!1);p(this,"give",0);p(this,"floor",0);p(this,"manner");p(this,"voices");p(this,"pose",new Float32Array(4));p(this,"mind",new Float32Array(4));p(this,"notes",new Float32Array(24));p(this,"yaw",0);p(this,"lift",0);p(this,"front",!0);p(this,"scale",1);p(this,"dim",0);p(this,"shade",0);p(this,"clock",pe()*60);p(this,"tile");p(this,"thud",0);p(this,"muted",!1);p(this,"level",1);p(this,"active",!0);p(this,"silenced",!1);p(this,"leaving",!1);p(this,"gone",!1);p(this,"posed",!1);p(this,"queue",[]);p(this,"squash",new xe(0,270,17));p(this,"lean",new xe(0,60,9));p(this,"turn",new xe(0,70,13));p(this,"size",new xe(1,180,15));p(this,"pitch",new xe(0,210,21));p(this,"sleep",1);p(this,"open",0);p(this,"center");p(this,"recent",[]);p(this,"bead",0);p(this,"gaze",{x:0,y:0,toX:0,toY:0,until:0});p(this,"blink",1+pe()*4);p(this,"speed",0);p(this,"called",0);p(this,"drowsy",0);p(this,"airborne",!1);p(this,"arriving",!1);p(this,"due",!1);p(this,"bow",0);p(this,"wait",0);this.role=e,this.look=t,this.manner=me[e],this.voices=Array.from({length:{chord:4,pulse:4,arp:6}[e]??1},()=>new no)}enter(e){this.lift=-this.manner.height-.7,this.front=!1,this.wait=e,this.arriving=!0,this.bow=1.5,this.sleep=0}greet(){this.front&&!this.airborne&&(this.bow=.5+pe()*.5)}leave(e){this.arriving&&!this.airborne&&(this.gone=!0),this.posed=!1,this.leaving=!0,this.wait=e}hear(e){let t=this.queue.length;for(;t>0&&this.queue[t-1].time>e.time;)t--;this.queue.splice(t,0,e),this.queue.length>200&&this.queue.shift()}forget(e=-1/0){this.queue=this.queue.filter(t=>t.time<=e)}get slumber(){return this.arriving||this.leaving?0:this.sleep}get sounding(){return this.voices.some(e=>e.hold>.4)}get air(){return ae(0,this.lift)+(this.manner.float??0)*ie((this.pose[2]-.4)/.6,0,1)}get station(){const{brow:e,nap:t,height:i}=this.manner;return this.leaving?-i-.7:this.active||this.muted||this.due||this.called||this.bow?0:.06-e-(t-e)*this.sleep}voiceFor(e){var a;const{voices:t}=this;if(t.length===1)return t[0];if(this.role==="pulse")return t[((a=oo.find(([l])=>l.test(e.sound)))==null?void 0:a[1])??3];const{recent:i}=this;if(this.role==="chord"){const l=[e,...this.queue.filter(h=>$t(h.time-e.time)<.03)].map(h=>h.midi).sort((h,d)=>h-d),c=t.filter(h=>$t(h.onset-e.time)<.03).length,f=l.length+c;if(f>1)return t[Ne(3,Math.round(c*3/(f-1)))]}const s=Ne(e.midi,...i),o=ae(e.midi,...i),n=t.length-1;return this.role==="arp"&&o-s<5?t[this.bead=(this.bead+1)%t.length]:t[ie(Math.round((e.midi-s)/ae(1,o-s)*n),0,n)]}strike(e){var o;const{manner:t}=this,i=this.voiceFor(e),{midi:s}=e;(e.live||((o=i.note)==null?void 0:o.duration)!==1/0)&&(i.onset=e.time,i.note=e),!(this.silenced&&!e.live)&&(this.role!=="pulse"&&(this.center=this.center===void 0?s:this.center+(s-this.center)*.06,this.recent.push(s),this.recent.length>14&&this.recent.shift(),i.pitch=ie((s-this.center)/8.5,-1,1)),i.hit=1,e.live&&(this.called=2),this.squash.velocity-=t.release*(this.role==="pulse"&&i!==this.voices[0]?.3:1),this.thud+=t.weight*(this.role!=="pulse"?1:[2,1,.25,.4][this.voices.indexOf(i)]),t.hop&&!this.speed&&this.front&&(this.speed=Le(2*Se*t.hop*(.75+.35*i.pitch))))}update(e,t){const{manner:i,voices:s,queue:o,gaze:n}=this,{now:a}=e;this.clock+=t,this.sounding||(this.called=ae(0,this.called-t)),this.arriving||(this.bow=ae(0,this.bow-t)),this.drowsy=e.asleep?this.drowsy-t:pe()*.7;const l=!e.asleep||this.leaving||this.arriving||this.called>0||this.drowsy>0;for(this.sleep+=((l?0:e.stirred?.72:1)-this.sleep)*ye(t,l?.09:e.stirred?.12:.7);o.length&&o[0].time<=a;){const T=o.shift(),C=a-T.time;C>.25&&C>T.duration*.9||(T.live||T.duration&&!e.asleep)&&this.strike(T)}let c=0,f=0;const h=e.silent||e.asleep||this.silenced;for(const T of s)T.next=1/0;if(this.role==="pulse")for(const T of o){const C=this.voiceFor(T);C.next=Ne(C.next,T.time)}else o.length&&(s[0].next=o[0].time);s.forEach((T,C)=>{var Z,se;T.hit*=_t(-t/i.ring);const B=!e.silent&&(!this.silenced||((Z=T.note)==null?void 0:Z.live))&&a>=T.onset&&a<T.onset+ae(.07,(((se=T.note)==null?void 0:se.duration)??0)*.92),X=this.role==="pad";T.hold+=((B?1:0)-T.hold)*ye(t,X?B?.5:.8:B?.025:.09),c=ae(c,T.hold),f=ae(f,T.hit);const R=a-T.onset,N=h?0:ie(1-(T.next-a)/.13,0,1);this.notes[C*4]=T.hit,this.notes[C*4+1]=this.role==="pulse"?N*N*(3-2*N):T.hold,this.notes[C*4+2]=T.pitch,this.notes[C*4+3]=ie(R,0,9)});const d=s[0].next-a,m=ie((s[0].next-s[0].onset-.1)/.3,.15,1),y=h?0:this.role==="pulse"?this.notes[1]:ie(1-d/.14,0,1),v=e.beat===void 0?0:_t(-5*(e.beat-io(e.beat)));let b=this.sleep*(.17+.05*Rt(this.clock*1.75))+(1-this.sleep)*.014*Rt(this.clock*1.25)+i.crouch*y*y*m-c*.06+v*(c>.3?.03:.1)+this.leap(e.next)*.4;const k=e.listening?e.voice:void 0;k&&(b-=(this.role==="lead"?.1:.26)*k.level),this.move(t),(this.wait>0||this.airborne)&&(b+=this.airborne?-.18:0),this.squash.velocity=ie(this.squash.velocity,-9,9);const w=ie(this.squash.to(b,t),-.4,.95),g=k&&this.role==="lead"?k.pitch:s[0].pitch,x=this.pitch.to(s.length===1?g*(1-this.sleep)-this.sleep*.8:0,t);this.open+=((this.role==="arp"?f:c)-this.open)*ye(t,.02);const S=e.beat===void 0?0:Rt(e.beat*fs/2)*.22,A=this.lean.to(S*(this.role==="lead"||this.role==="arp"?1:.4)+this.sleep*.12,t);this.blink-=t,this.blink<-.15&&(this.blink=1.4+pe()*4.5);const $=this.y-this.unit*(this.lift+i.brow),L=e.pointer??(e.star&&e.star!==this?{x:e.star.x,y:e.star.y-e.star.unit*e.star.manner.height*.8}:void 0);if(e.listening)n.toX=0,n.toY=.05;else if(L){const T=this.unit*3.2;n.toX=ie((L.x-this.x)/T,-.95,.95),n.toY=ie(($-L.y)/T,-.6,.7)}else if(this.clock>n.until){n.until=this.clock+.7+pe()*2.6;const T=pe()<.45;n.toX=T?0:pe()*1.3-.65,n.toY=T?0:pe()*.5-.2}n.x+=(n.toX-n.x)*ye(t,.06),n.y+=(n.toY-n.y)*ye(t,.06);const E=!this.active&&!this.leaving?.2:0,q=e.listening?0:ae(this.blink<0?1:0,i.lid+E-(this.airborne?.2:0)),_=this.muted&&!e.listening;this.yaw=this.turn.to(_?fs:n.x*.4*(1-this.sleep),t),this.scale=this.size.to(this.level<=1?.5+.5*this.level:1+.4*(this.level-1),t),this.dim+=((_?.45:0)-this.dim)*ye(t,.15),this.pose[0]=w,this.pose[1]=ie(x,-1.15,1.15),this.pose[2]=ie(this.open,0,1),this.pose[3]=ie(A,-1,1),this.mind[0]=n.x,this.mind[1]=n.y;const I=this.sleep<.5?0:e.stirred?.34+.36*this.look.form[3]:1;this.mind[2]+=(ae(I,q)-this.mind[2])*ye(t,.03);const H=e.listening?1:(.25+.25*f)*(1-this.sleep);this.mind[3]+=(H-this.mind[3])*ye(t,.1)}leap(e){if(e||(this.due=!1),!(e!=null&&e.roles.has(this.role))||this.airborne||this.arriving||this.leaving||(this.front?this.muted||!e.peak:this.active))return 0;const t=this.front?.7:.5,i=t-this.lift,s=e.in-Le(2*i/Se)-Le(2*t/Se);return s>0?ie(1-s/.16,0,1):(s<-.08||(this.due=this.airborne=!0,this.speed=Le(2*Se*i)),0)}move(e){const{station:t}=this;if(!this.airborne&&!this.arriving&&!this.leaving&&!this.front&&t<0){this.lift+=(t-this.lift)*ye(e,.2);return}if(!this.airborne&&$t(t-this.lift)>.02&&this.speed===0){if(this.wait-=e,this.wait>0)return;this.airborne=!0,this.speed=Le(2*Se*(ae(t,this.lift)-this.lift+(t<0?.3:.5)))}if(this.speed===0&&!this.airborne)return;this.airborne&&this.speed<0&&!this.front&&t>=0&&(this.speed=Le(2*Se*(ae(0,-this.lift)+.5)));const i=this.speed>0;this.speed-=Se*e,this.lift+=this.speed*e,this.airborne&&i&&this.speed<=0&&(this.front=t>=0);const s=this.front?ae(0,t):t;if(this.speed<0&&this.lift<=s){const o=Ne(10,-this.speed);this.lift=s,this.speed=0,this.leaving&&!this.front&&(this.gone=!0),this.airborne?(this.arriving&&(this.drowsy=.9+pe()*1.5),this.airborne=this.arriving=!1,this.wait=0,this.squash.velocity+=o*.9,this.front&&(this.thud+=1.4)):this.squash.velocity+=o*.35}}settle(e){this.posed=!0,this.bow=0,this.lift=this.station,this.front=this.lift>=0,this.leaving&&(this.gone=!0),this.wait=this.speed=0,this.airborne=this.arriving=!1,this.drowsy=0,this.sleep=e.asleep?1:0,this.blink=9;for(let t=0;t<40;t++)this.update({...e,beat:void 0,pointer:void 0},.05);!e.asleep&&this.active&&!this.silenced&&(this.pose[2]=.6)}}class ao{constructor(e,t,i){p(this,"current","");this.panel=e,this.runtime=t,this.changed=i,e.addEventListener("input",s=>{const o=s.target;o instanceof HTMLInputElement&&this.level(o.dataset.level,o.valueAsNumber)}),e.addEventListener("change",s=>{const o=s.target;if(!(o instanceof HTMLSelectElement))return;const n=o.dataset.patch,a={...t.take().patches};o.value?n==="pulse"?a.pulse=o.value:a[n]=o.value:delete a[n],t.setPatches(a),this.changed()}),e.addEventListener("click",s=>{const o=s.target.closest("button");if(!o)return;const n=o.dataset.track;o.dataset.action==="solo"?this.solo(n):o.dataset.action==="mute"?this.mute(n):o.dataset.action==="reset"&&(t.setMix(Gt()),t.setPatches({}),this.changed())})}level(e,t){const{mix:i}=this.runtime.take();this.runtime.setMix({...i,levels:{...i.levels,[e]:t}}),this.changed()}toggle(e){const{mix:t}=this.runtime.take();if(He(t,e))return this.mute(e);const i={...t.levels};i[e]||delete i[e],this.runtime.setMix({levels:i,muted:t.muted.filter(s=>s!==e)}),this.changed()}mute(e){const{mix:t}=this.runtime.take(),i=t.muted.includes(e)?t.muted.filter(s=>s!==e):[...t.muted,e];this.runtime.setMix({...t,muted:i,solo:t.solo===e?void 0:t.solo}),this.changed()}solo(e){const{mix:t}=this.runtime.take(),i=t.solo===e?void 0:e;this.runtime.setMix({...t,solo:i,muted:t.muted.filter(s=>s!==i)}),this.changed()}showCue(e,t,i){const s=this.runtime.sections(),o=i.filter(y=>He(t,y)>0),n=y=>o.some(v=>s[y].shape.activeRoles.has(v)),a=M("mixCue"),l=n(e.sectionIndex);if(l&&a.contains(document.activeElement)&&M("playBtn").focus({preventScroll:!0}),a.hidden=l,l)return;const c=s.map((y,v)=>(e.sectionIndex+1+v)%s.length).find(n),f=a.querySelector("button"),h=t.solo?ht[t.solo]:"your mix",d=y=>s[y].type[0].toUpperCase()+s[y].type.slice(1),m=(y,v)=>{y.textContent!==v&&(y.textContent=v)};m(a.querySelector("span"),c===void 0?"All parts are silent.":`${d(e.sectionIndex)} is silent in this mix.`),f.hidden=c===void 0&&!this.panel.hidden,m(f,c===void 0?"Open mixer":`Hear ${h} in ${d(c)}`),f.onclick=()=>{c!==void 0?this.runtime.seek(c):(M("mixTab").click(),M("mixTab").focus())}}render(e,t=!1){var f,h;if(!t&&!e.sectionChanged)return;const i=this.runtime.originalVoicing(),{mix:s,patches:o}=this.runtime.take();if(this.showCue(e,s,Xs(i)),this.panel.hidden)return;const n=dt(i),a=this.runtime.sections()[e.sectionIndex].shape.activeRoles,l=e.status==="ready"&&!e.sectionIndex&&!e.phraseIndex,c=`${e.mood}:${e.seed}`;if(c!==this.current){this.current=c;const d=this.panel.contains(document.activeElement)&&document.activeElement.getAttribute("aria-label");this.panel.style.setProperty("--strips",n.map(m=>`minmax(118px, ${me[m].room}fr)`).join(" ")),this.panel.innerHTML=n.map(m=>{var k,w;const y=ht[m],v=(w=(k=i.pulse)==null?void 0:k.kick)==null?void 0:w.bank,b=m==="pulse"?Object.entries(Ts):Object.entries(Ss).map(([g,x])=>[g,x.name]);return`<div class="track" data-role="${m}">
          <h3>${y}</h3>
          <p><span></span><output aria-live="off"></output></p>
          <select data-patch="${m}" aria-label="${y} instrument">
            <optgroup label="${ne[e.mood].name}"><option value="">${As(m,i,{})}</option></optgroup>
            <optgroup label="${m==="pulse"?"Drum machines":"Instruments"}">
              ${b.filter(([g])=>m!=="pulse"||g!==v).map(([g,x])=>`<option value="${g}">${x}</option>`).join("")}
            </optgroup>
          </select>
          <input type="range" aria-label="${y} level" min="0" max="150" data-level="${m}">
          <div class="switches">
            <button class="slab" data-action="mute" data-track="${m}" aria-label="Mute ${y}">Mute</button>
            <button class="slab" data-action="solo" data-track="${m}" aria-label="Solo ${y}">Solo</button>
          </div>
        </div>`}).join("")+`<div class="panel-foot">
        <p>You can also ${matchMedia("(hover: none)").matches?"tap someone on stage to mute them, or double-tap for a solo.":"click someone on stage to mute them, or drag them up and down to set the level."}</p>
        <button class="slab" data-action="reset" aria-label="Reset mix">${W("Reset",15)}<span>Reset mix</span></button></div>`,d&&(this.panel.querySelector(`[aria-label="${d}"]`)??this.panel.querySelector("select")).focus({preventScroll:!0})}for(const d of n){const m=this.panel.querySelector(`[data-role="${d}"]`),y=m.querySelector("input"),v=s.levels[d]??100;y.valueAsNumber!==v&&(y.valueAsNumber=v),ct(y),y.setAttribute("aria-valuetext",v+"%"),m.querySelector("output").textContent=v+"%",m.querySelector('[data-action="mute"]').setAttribute("aria-pressed",String(s.muted.includes(d))),m.querySelector('[data-action="solo"]').setAttribute("aria-pressed",String(s.solo===d));const b=He(s,d)>0;m.classList.toggle("silent",!b),m.querySelector("span").textContent=s.solo===d?"Solo":s.muted.includes(d)?"Muted":b?a.has(d)||l?"On stage":"Waiting":"Silent";const k=o[d];m.querySelector("select").value=d==="pulse"&&k===((h=(f=i.pulse)==null?void 0:f.kick)==null?void 0:h.bank)?"":k??""}}}class ro{constructor(e,t){p(this,"sections");p(this,"root","");p(this,"active");p(this,"bar",-1);this.panel=e,this.runtime=t,e.addEventListener("click",i=>{const s=i.target.closest("[data-phrase]");s&&t.seek(Number(s.dataset.part),Number(s.dataset.phrase))})}render(e){var o,n,a,l,c,f,h;const t=this.runtime.sections();if(this.sections!==t||this.root!==e.key.root){const d=this.panel.contains(document.activeElement)?document.activeElement.id:"",{edits:m}=this.runtime.take();this.root=e.key.root,this.sections=t,this.active=void 0;let y=1;const v=t.map((b,k)=>{const w=b.type[0].toUpperCase()+b.type.slice(1),g=b.phrases.map((x,S)=>{const A=Zs(x,e.key),$=m[`${k}${S}`]!==void 0,L=y;y+=x.bars;const E=A.map((q,_)=>`<span>${q===A[_-1]?"–":q}</span>`).join("");return`<button class="slab phrase${$?" edited":""}" id="phrase-${k}-${S}" data-part="${k}" data-phrase="${S}"
            aria-label="${w} phrase ${S+1}, bars ${L} to ${y-1}, ${A.join(", ")}${$?", varied":""}"
            aria-pressed="false">
            <small>${L}</small>${E}
          </button>`}).join("");return`<div class="score-part" style="--bars:${b.shape.bars}"><h3>${w}</h3><div>${g}</div></div>`}).join("");this.panel.innerHTML=`<div class="score-sheet">${v}</div><div class="panel-foot score-footer">
        <p>Pass ${e.generation+1}, ${y-1} bars. Select four bars to cue them. Variations last for this pass.</p></div>`,d&&((o=document.getElementById(d))==null||o.focus({preventScroll:!0}))}const i=`phrase-${e.sectionIndex}-${e.phraseIndex}`;((n=this.active)==null?void 0:n.id)!==i&&((a=this.active)==null||a.setAttribute("aria-pressed","false"),(c=(l=this.active)==null?void 0:l.querySelector("[aria-current]"))==null||c.removeAttribute("aria-current"),this.active=document.getElementById(i),this.active.setAttribute("aria-pressed","true"),this.bar=-1);const s=Math.floor(e.phrasePosition);this.bar!==s&&((f=this.active.querySelector("[aria-current]"))==null||f.removeAttribute("aria-current"),(h=this.active.querySelectorAll("span")[s])==null||h.setAttribute("aria-current","true"),this.bar=s)}}const oe=r=>String(Math.round(r*100)/100);function P(r){const e=r.length;let t="";return r.forEach(([i,s,o=0],n)=>{const[a,l]=r[(n+e-1)%e],[c,f]=r[(n+1)%e],h=Math.hypot(a-i,l-s),d=Math.hypot(c-i,f-s),m=Math.min(o,h/2,d/2);if(m<.5){t+=`${n?"L":"M"}${oe(i)} ${oe(s)}`;return}const y=[i+(a-i)/h*m,s+(l-s)/h*m],v=[i+(c-i)/d*m,s+(f-s)/d*m],b=.5523,k=[y[0]+(i-y[0])*b,y[1]+(s-y[1])*b],w=[v[0]+(i-v[0])*b,v[1]+(s-v[1])*b];t+=`${n?"L":"M"}${oe(y[0])} ${oe(y[1])}C${oe(k[0])} ${oe(k[1])} ${oe(w[0])} ${oe(w[1])} ${oe(v[0])} ${oe(v[1])}`}),t+"Z"}const et={I:.5,"-":.62," ":.3,M:1.24,W:1.24,L:.9,T:.96,E:.9,F:.88,0:.96,1:.68,"!":.46,".":.36,"'":.34,"+":.8,"♥":1.16};function lo(r,e,t,i,s){const o=Math.min(e*.5,t*.42),n=e/2,a=i/2,l=(d,m,y)=>P([[d-a,m],[d-a,y],[d+a,y],[d+a,m]]),c=(d,m,y)=>P([[m,d-a],[m,d+a],[y,d+a],[y,d-a]]),f=[{x:e,y:0}],h=(d,m=f)=>({path:d,ledge:m});switch(r){case"A":return h(P([[0,0,o],[e,0,o],[e,t,s],[n+a,t],[n+a,t*.7],[n-a,t*.7],[n-a,t],[0,t,s]])+l(n,t*.28,t*.48));case"B":return h(P([[0,0,s],[e*.94,0,o*.86],[e*.94,t*.5,o*.5],[e*.8,t*.5],[e,t*.5,o*.5],[e,t,o*.92],[0,t,s]])+c(t*.29,e*.36,e*.6)+c(t*.73,e*.36,e*.63));case"C":return h(P([[0,0,o],[e,0,o],[e,t*.5-a],[e*.42,t*.5-a],[e*.42,t*.5+a],[e,t*.5+a],[e,t,o],[0,t,o]]));case"D":return h(P([[0,0,s],[e,0,o*1.05],[e,t,o*1.05],[0,t,s]])+l(n,t*.27,t*.73));case"E":return h(P([[0,0,s],[e,0,s],[e,t*.335-a],[e*.4,t*.335-a],[e*.4,t*.335+a],[e,t*.335+a],[e,t*.665-a],[e*.4,t*.665-a],[e*.4,t*.665+a],[e,t*.665+a],[e,t,s],[0,t,s]]));case"F":{const d=Math.min(e*.44,t*.8),m=Math.min(e*.52,t*.95);return h(P([[0,0,s],[e,0,s],[e,t*.335-a],[d,t*.335-a],[d,t*.335+a],[e*.92,t*.335+a],[e*.92,t*.66,s],[m,t*.66],[m,t,s],[0,t,s]]))}case"G":return h(P([[0,0,o],[e,0,o],[e,t*.4-a],[e*.42,t*.4-a],[e*.42,t*.66],[e*.42+i,t*.66],[e*.42+i,t*.4+a],[e,t*.4+a],[e,t,o],[0,t,o]]));case"H":return h(P([[0,0,s],[n-a,0],[n-a,t*.39],[n+a,t*.39],[n+a,0],[e,0,s],[e,t,s],[n+a,t],[n+a,t*.61],[n-a,t*.61],[n-a,t],[0,t,s]]));case"I":{const d=e>t*1.3?(e-t*.7)/2:0;return h(P(d?[[0,0,s],[e,0,s],[e,t*.3,s],[e-d,t*.3],[e-d,t*.7],[e,t*.7,s],[e,t,s],[0,t,s],[0,t*.7,s],[d,t*.7],[d,t*.3],[0,t*.3,s]]:[[0,0,s],[e,0,s],[e,t,s],[0,t,s]]))}case"J":return h(P([[0,0,s],[e,0,s],[e,t,o],[0,t,o],[0,t*.58,s],[e*.42-i,t*.58,s],[e*.42-i,t*.76],[e*.42,t*.76],[e*.42,t*.3],[0,t*.3,s]]));case"K":return h(P([[0,0,s],[e*.52,0],[e*.44,t*.38],[e*.44+i,t*.38],[e*.52+i*1.15,0],[e,0,s],[e*.76,t*.5],[e,t,s],[e*.52+i*1.15,t],[e*.44+i,t*.62],[e*.44,t*.62],[e*.52,t],[0,t,s]]));case"L":return h(P([[0,0,s],[e*.56,0,s],[e*.56,t*.6],[e,t*.6,s],[e,t,s],[0,t,s]]),[{x:e*.56,y:0},{x:e,y:t*.6}]);case"M":return h(P([[0,0,s],[e*.36,0],[n,t*.17],[e*.64,0],[e,0,s],[e,t,s],[e*.67+a,t],[e*.67+a,t*.42],[e*.67-a,t*.42],[e*.67-a,t],[e*.33+a,t],[e*.33+a,t*.42],[e*.33-a,t*.42],[e*.33-a,t],[0,t,s]]));case"N":return h(P([[0,0,s],[e*.65-a,0],[e*.65-a,t*.62],[e*.65+a,t*.62],[e*.65+a,0],[e,0,s],[e,t,s],[e*.35+a,t],[e*.35+a,t*.38],[e*.35-a,t*.38],[e*.35-a,t],[0,t,s]]));case"O":return h(P([[0,0,o],[e,0,o],[e,t,o],[0,t,o]])+l(n,t*.29,t*.71));case"P":return h(P([[0,0,s],[e,0,o],[e,t*.7,o],[e*.54,t*.7],[e*.54,t,s],[0,t,s]])+c(t*.35,e*.4,e*.64));case"Q":return h(P([[0,0,o],[e,0,o],[e,t,s],[e*.76+a,t],[e*.62+a,t*.76],[e*.62-a,t*.76],[e*.76-a,t],[0,t,o]])+l(n*.94,t*.29,t*.62));case"R":return h(P([[0,0,s],[e,0,o*.9],[e,t*.56,o*.5],[e*.86,t*.56],[e,t*.56+e*.12,o*.3],[e,t,s],[n+a,t],[n+a,t*.7],[n-a,t*.7],[n-a,t],[0,t,s]])+c(t*.3,e*.38,e*.63));case"S":return h(P([[0,0,o],[e,0,o],[e,t*.335-a],[e*.4,t*.335-a],[e*.4,t*.335+a],[e,t*.335+a,o*.7],[e,t,o],[0,t,o],[0,t*.665+a],[e*.6,t*.665+a],[e*.6,t*.665-a],[0,t*.665-a,o*.7]]));case"T":return h(P([[0,0,s],[e,0,s],[e,t*.38,s],[e*.76,t*.38],[e*.76,t,s],[e*.24,t,s],[e*.24,t*.38],[0,t*.38,s]]));case"U":return h(P([[0,0,s],[n-a,0],[n-a,t*.66],[n+a,t*.66],[n+a,0],[e,0,s],[e,t,o],[0,t,o]]));case"V":return h(P([[0,0,s],[e*.5-a,0],[n,t*.62],[e*.5+a,0],[e,0,s],[e*.74,t,s],[e*.26,t,s]]));case"W":return h(P([[0,0,s],[e*.33-a,0],[e*.33-a,t*.58],[e*.33+a,t*.58],[e*.33+a,0],[e*.67-a,0],[e*.67-a,t*.58],[e*.67+a,t*.58],[e*.67+a,0],[e,0,s],[e,t,s],[e*.64,t],[n,t*.83],[e*.36,t],[0,t,s]]));case"X":return h(P([[0,0,s],[e*.38,0],[n,t*.3],[e*.62,0],[e,0,s],[e*.76,t*.5],[e,t,s],[e*.62,t],[n,t*.7],[e*.38,t],[0,t,s],[e*.24,t*.5]]));case"Y":return h(P([[0,0,s],[n-a,0],[n-a,t*.36],[n+a,t*.36],[n+a,0],[e,0,s],[e,t*.62,o*.7],[e*.76,t*.62],[e*.76,t,s],[e*.24,t,s],[e*.24,t*.62],[0,t*.62,o*.7]]));case"Z":return h(P([[0,0,s],[e,0,s],[e,t*.42],[e*.52,t*.665-a],[e,t*.665-a],[e,t,s],[0,t,s],[0,t*.58],[e*.48,t*.335+a],[0,t*.335+a]]));case"&":return h(P([[e*.08,0,o*.8],[e*.82,0,o*.8],[e*.82,t*.44,o*.5],[e*.7,t*.5],[e*.84,t*.6],[e,t*.5],[e,t*.74],[e*.92,t*.8],[e,t,s],[e*.74,t],[e*.68,t*.94],[e*.55,t,o*.4],[0,t,o],[0,t*.5,o*.6],[e*.14,t*.46],[e*.08,t*.42]])+c(t*.27,e*.32,e*.56)+c(t*.72,e*.28,e*.52));case"0":return h(P([[0,0,o],[e,0,o],[e,t,o],[0,t,o]])+l(n,t*.4,t*.6));case"1":return h(P([[0,0,s],[e*.74,0,s],[e*.74,t*.72],[e,t*.72,s],[e,t,s],[0,t,s],[0,t*.72,s],[e*.24,t*.72],[e*.24,t*.3],[0,t*.3,s]]),[{x:e*.74,y:0},{x:e,y:t*.72}]);case"2":return h(P([[0,0,o],[e,0,o],[e,t*.665-a,o*.7],[e*.4,t*.665-a],[e*.4,t*.665+a],[e,t*.665+a,s],[e,t,s],[0,t,s],[0,t*.335+a,o*.7],[e*.6,t*.335+a],[e*.6,t*.335-a],[0,t*.335-a]]));case"3":return h(P([[0,0,s],[e*.96,0,o*.9],[e*.96,t*.5,o*.4],[e*.86,t*.5],[e,t*.5,o*.4],[e,t,o],[0,t,s],[0,t*.665+a],[e*.6,t*.665+a],[e*.6,t*.665-a],[e*.14,t*.665-a],[e*.14,t*.335+a],[e*.6,t*.335+a],[e*.6,t*.335-a],[0,t*.335-a]]));case"4":return h(P([[0,0,s],[n-a,0],[n-a,t*.44],[n+a,t*.44],[n+a,0],[e,0,s],[e,t,s],[e*.48,t,s],[e*.48,t*.74],[0,t*.74,s]]));case"5":return h(P([[0,0,s],[e,0,s],[e,t*.335-a],[e*.4,t*.335-a],[e*.4,t*.335+a],[e,t*.335+a,o*.7],[e,t,o],[0,t,o],[0,t*.665+a],[e*.6,t*.665+a],[e*.6,t*.665-a],[0,t*.665-a]]));case"6":return h(P([[0,0,o],[e,0,o],[e,t*.335-a],[e*.4,t*.335-a],[e*.4,t*.335+a],[e,t*.335+a,o*.7],[e,t,o],[0,t,o]])+c(t*.68,e*.36,e*.64));case"7":return h(P([[0,0,s],[e,0,s],[e,t*.4],[e*.7,t,s],[e*.16,t,s],[e*.45,t*.4],[0,t*.4,s]]));case"8":return h(P([[e*.05,0,o*.86],[e*.95,0,o*.86],[e*.95,t*.5,o*.45],[e*.84,t*.5],[e,t*.5,o*.45],[e,t,o*.95],[0,t,o*.95],[0,t*.5,o*.45],[e*.16,t*.5],[e*.05,t*.5,o*.45]])+c(t*.29,e*.38,e*.62)+c(t*.73,e*.36,e*.64));case"9":return h(P([[0,0,o],[e,0,o],[e,t,o],[0,t,o],[0,t*.665+a],[e*.6,t*.665+a],[e*.6,t*.665-a],[0,t*.665-a,o*.7]])+c(t*.32,e*.36,e*.64));case"!":return h(P([[0,0,s],[e,0,s],[e*.84,t*.7-a],[e*.16,t*.7-a]])+P([[e*.1,t*.7+a],[e*.9,t*.7+a],[e*.9,t,s],[e*.1,t,s]]));case"?":return h(P([[0,0,o*.7],[e,0,o],[e,t*.54,o*.8],[e*.74,t*.6],[e*.74,t*.7-a],[e*.26,t*.7-a],[e*.26,t*.4+a],[e*.6,t*.4+a],[e*.6,t*.4-a],[0,t*.4-a]])+P([[e*.26,t*.7+a],[e*.74,t*.7+a],[e*.74,t,s],[e*.26,t,s]]));case".":return h(P([[0,t*.7,s],[e,t*.7,s],[e,t,s],[0,t,s]]),[{x:e,y:t*.7}]);case"'":return{...h(P([[0,0,s],[e,0,s],[e*.8,t*.4,s],[e*.2,t*.4,s]])),hem:t*.4};case"+":return{path:P([[e*.3,t*.2,s],[e*.7,t*.2,s],[e*.7,t*.4],[e,t*.4,s],[e,t*.68,s],[e*.7,t*.68],[e*.7,t*.88,s],[e*.3,t*.88,s],[e*.3,t*.68],[0,t*.68,s],[0,t*.4,s],[e*.3,t*.4]]),ledge:[{x:e*.3,y:t*.4},{x:e*.7,y:t*.2},{x:e,y:t*.4}],hem:t*.88};case"♥":{const d=Math.min(e*.14,t*.22);return h(P([[0,0,o],[n-d,0,o],[n,t*.34],[n+d,0,o],[e,0,o],[e,t*.5,o*.7],[n,t],[0,t*.5,o*.7]]))}case"-":return{path:P([[0,t*.42,s],[e,t*.42,s],[e,t*.7,s],[0,t*.7,s]]),ledge:[{x:e,y:t*.42}],hem:t*.7};default:return h("",[{x:e,y:t}])}}function ut(r,e,t,i=Math.max(2,t*.034)){const s=Array.from(r.toUpperCase()),o=s.filter(h=>h===" ").length,n=e-i*(s.length-1),a=s.reduce((h,d)=>h+(et[d]??1),0),l=Math.min(n/a*et[" "],t*.38),c=(n-o*l)/(a-o*et[" "]);let f=0;return s.map(h=>{const d=h===" "?l:(et[h]??1)*c,m={char:h,x:f,width:d,...lo(h,d,t,i,Math.min(4,t*.02))};return f+=d+i,m}).filter(h=>h.path)}function pt(r,e,t){var s;const i=r.find(o=>e>=o.x-2&&e<=o.x+o.width+2);return i?((s=i.ledge.find(o=>e-i.x<=o.x))==null?void 0:s.y)??0:t}function Vt(r,e,t,i){const s=r.map(({path:n,x:a})=>`<path transform="translate(${oe(a)})" d="${n}"/>`).join(""),o=Array.from({length:i},(n,a)=>`<g transform="translate(0 ${a})">${s}</g>`).join("");return`<svg class="sign" width="${oe(e)}" height="${oe(t+i)}" viewBox="0 0 ${oe(e)} ${oe(t+i)}" fill-rule="evenodd" aria-hidden="true"><g class="sign-top">${o}</g><g class="sign-face" transform="translate(0 ${i})">${s}</g></svg>`}function co(r,e,t,i){return Vt(ut(r,i,e,Math.max(1.5,e*.06)),i,e,t)}const ho=40,uo=900,po=22,ms=.8,fo=96;class mo{constructor(){p(this,"share",1);p(this,"frames",0);p(this,"time",0);p(this,"gap",!1);p(this,"least");p(this,"settled",!1);p(this,"calm",0);p(this,"patience",12);p(this,"capped",!1)}tick(e){const t=e>250&&!this.gap;if(this.gap=e>250,t||(this.time+=e,++this.frames<ho&&this.time<uo))return;const i=this.time/this.frames;this.frames=this.time=0;const{least:s}=this;if(this.least=void 0,i<=po){if(this.capped=!1,this.share>=1||++this.calm<this.patience)return;this.share=Math.min(1,this.share/ms),this.settled=!1,this.calm=0,this.patience=Math.min(fo,this.patience*2);return}this.calm=0,!(this.capped||this.settled)&&(s?i<s.mean*1.08?this.capped=!0:(this.share=s.share,this.settled=!0):this.share>.5?this.share*=ms:(this.least={share:this.share,mean:i},this.share=1))}}const{max:we,min:Ye,abs:go,ceil:vo,floor:yo}=Math,At=(r,e,t)=>we(e,Ye(t,r)),ft=r=>r.reduce((e,t)=>e+me[t].room,0),gs=r=>we(...r.map(e=>me[e].height));function mt(r,e,t,i){const s=xo(r,e),o=At(i*.36,34,t/3.2),n=Ye(230,...s.map((l,c)=>Ye(t/ft(l),(i-o+(c?o*.35:0))/(gs(l)+.2)))),a=At(i-n*(we(...s.map(gs))+.6),o,Ye(i*.52,t/2.4));return{groups:s,tall:a,unit:n,depth:At(n*.2,7,44)}}function bo(r,e,t,i=1){const s=i>1?.95:1.08;return e<900&&mt(r,2,e,t/2).unit>mt(r,1,e,t).unit*s?2:1}function xo(r,e){return e<2?[r]:r.map((i,s)=>[r.slice(0,s),r.slice(s)]).slice(1).reduce((i,s)=>we(...s.map(ft))<we(...i.map(ft))?s:i)}const vs=300;function qs(r,e,t,i){const s=ft(r),o=we(1,e.width)/vs,n=yo(i/o);let a=Array.from({length:vs+2*n+1},()=>({trouble:0,stands:[]})),l=0,c=0;for(const h of r){const{room:d}=me[h],m=d*t/2,y=(l+d/2)/s*e.width;let v={trouble:1/0,stands:[]};a=a.map((b,k)=>{const w=(k-n)*o;if(w+m*.9>e.width+i)return v;const g=go(w-y)/t+ko(e,w,d*t);for(const[x,S]of[[.9,0],[.76,3]]){const A=a[k-vo((c+m)*x/o)],$=A?A.trouble+g+S:1/0;$<v.trouble&&(v={trouble:$,stands:[...A.stands,w]})}return v}),l+=d,c=m}const{stands:f}=a[a.length-1];return new Map(r.map((h,d)=>[h,f[d]??0]))}const ys=[.08,.135,.19,.245,.3];function ko({letters:r,height:e},t,i){const s=c=>pt(r,c,e),o=s(t),n=c=>(ys.filter(f=>s(t+c*f*i)!==o).length/ys.length)**2,a=i*.42;let l=0;return r.slice(1).forEach(({x:c},f)=>{const h=r[f].x+r[f].width;c-h>e*.06&&(l+=we(0,Ye(c,t+a)-we(h,t-a)))}),l/a*4+(o<e?7*(n(-1)+n(1)):20)}const wo=`#version 300 es
in vec2 corner;
uniform vec4 uWindow;
out vec2 vPos;
void main() {
  vPos = mix(uWindow.xy, uWindow.zw, corner);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`,Mo=`#version 300 es
precision highp float;
precision highp int;
in vec2 vPos;
out vec4 outColor;

uniform float uPx;      // world units per pixel
uniform float uTime;
uniform vec4 uPose;     // squash, pitch (-1..1), open, lean
uniform vec4 uMind;     // gaze x, gaze y, lid (0 open, 1 shut), alert
uniform vec4 uForm;     // proportions that belong to this individual, 0..1
uniform ivec4 uKit;     // eyes, topper, pattern, finish
uniform vec4 uVoice[6]; // hit, hold, pitch, seconds since the onset
uniform vec3 uSkin, uTrim, uGum, uWall, uFloor;
uniform float uYaw;     // the whole body turns, a muted one shows its back
uniform vec2 uDim;      // faded into the wall, out of the light
uniform int uFrom;      // always 0. Compilers unroll a loop when they know that

const float SKIN = 1., TRIM = 2., GUM = 3., TONGUE = 4., EYE = 5., INK = 6., TOOTH = 7.;
const float TILT = 0.2; // how far the camera looks down

vec3 gEye;   // where on the closest eyeball we are, as a direction
vec3 gRest;  // position before the body was bent, for marks on the skin

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
void put(inout vec2 res, float d, float m) { if (d < res.x) res = vec2(d, m); }

float ball(vec3 p, float r) { return length(p) - r; }
float egg(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.) / length(p / (r * r)); }
float pill(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r;
}
/** A pill with a different radius at each end. */
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
/** A soft box that stands on y = 0. */
float slab(vec3 p, vec3 half_, float r) {
  vec3 q = abs(p - vec3(0., half_.y, 0.)) - half_ + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
/** An upright can, rounded at the rims. */
float can(vec3 p, float radius, float half_, float r) {
  vec2 d = vec2(length(p.xz) - radius, abs(p.y) - half_) + r;
  return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r;
}

/** An eyeball with a lid that rolls over it from behind. */
void eye(inout vec2 res, vec3 p, float r) {
  float d = length(p) - r;
  if (d < res.x) { res = vec2(d, EYE); gEye = p / max(length(p), 1e-4); }
  float roll = mix(.55, 2.72, uMind.z);
  float lid = smax(length(p) - r * 1.09, -dot(p, vec3(0., sin(roll), -cos(roll))), .02);
  put(res, lid, SKIN);
}
/** One, two or three eyes, spread around a point. */
void eyes(inout vec2 res, vec3 p, float spread, float r) {
  bool one = uKit.x == 1, three = uKit.x == 3;
  // Not abs(p.x): a mirrored eye would look the other way.
  float side = p.x < 0. ? -spread : spread;
  vec3 q = one ? p - vec3(0., .02, .03) : vec3(p.x - side, p.yz);
  if (three) {
    q += vec3(-side * .18, r * .25, 0.);
    vec3 top = p - vec3(0., r * .7, .05);
    if (dot(top, top) < dot(q, q)) q = top;
  }
  eye(res, q, one ? r * 1.42 : three ? r * .84 : r);
}
/** Two stubby feet on the ground. */
void feet(inout vec2 res, vec3 p, float spread, float s) {
  put(res, egg(vec3(abs(p.x) - spread, p.y - .07 * s, p.z - .3 * s), vec3(.25, .15, .34) * s), TRIM);
}
/** Carve a round mouth into a body. The size is its half width and height. */
void mouth(inout vec2 body, vec3 p, vec2 size) {
  size = max(size, .012);
  float hole = egg(p, vec3(size, max(size.x, size.y) * 1.5));
  if (-hole > body.x - .03) body.y = GUM;
  body.x = smax(body.x, -hole, .03);
}
/** What it wears on its head. */
void topper(inout vec2 res, vec3 p, float s) {
  p /= s;
  if (dot(p, p) > 4.) return;
  vec2 own = vec2(1e3, TRIM);
  vec3 m = vec3(abs(p.x), p.yz);
  float bob = sin(uTime * 2.3) * .04 - uPose.x * .22;
  if (uKit.y == 1) own.x = cone(m, vec3(.2, -.06, 0.), vec3(.36, .26 - bob, .0), .1, .025);
  else if (uKit.y == 2) own.x = egg(vec3(m.x - .3, m.y - .12, m.z), vec3(.13, .24 - bob * .5, .08));
  else if (uKit.y == 3) {
    vec3 tip = vec3(bob * 1.4, .46, 0.);
    own.x = min(pill(p, vec3(0., -.1, 0.), tip, .022), ball(p - tip, .085));
  } else if (uKit.y == 4) {
    vec3 l = m; l.xy = turn(.75 + bob) * l.xy;
    own.x = min(egg(l - vec3(.0, .2, 0.), vec3(.075, .2, .035)), pill(p, vec3(0., -.1, 0.), vec3(0., .04, 0.), .025));
  } else if (uKit.y == 5) own.x = cone(p, vec3(0., -.02, 0.), vec3(bob * .5, .42, 0.), .2, .02);
  else return;
  put(res, own.x * s, TRIM);
}
`,To=`
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

vec3 SUN = vec3(-.50, .68, .54); // turns with the body

/** The room: the wall, the floor and one large soft light. */
vec3 room(vec3 r) {
  vec3 c = mix(uFloor * .55, mix(uWall, vec3(1.), .22), smoothstep(-.4, .5, r.y));
  vec3 u = normalize(cross(vec3(0., 1., 0.), SUN)), v = cross(SUN, u);
  float front = dot(r, SUN);
  vec2 q = vec2(dot(r, u), dot(r, v)) / max(front, .01);
  float box = step(0., front) * smoothstep(.52, .4, abs(q.x)) * smoothstep(.4, .28, abs(q.y));
  return c + box * 1.9;
}

vec3 marks(vec3 q) {
  if (uKit.z == 1) return mix(uTrim, uSkin, smoothstep(.0, .012, q.y - .36 - .05 * sin(atan(q.x, q.z) * 5.)));
  if (uKit.z == 2) return mix(uTrim, uSkin, smoothstep(-.02, .02, abs(fract(q.y * 2.6 + .1) - .5) - .19));
  if (uKit.z == 3) {
    vec2 g = vec2(atan(q.x, q.z) * 2.2, q.y * 2.9);
    g.x += .5 * mod(floor(g.y), 2.);
    vec2 f = fract(g) - .5;
    return mix(uTrim, uSkin, smoothstep(.2, .225, length(f)));
  }
  return uSkin;
}

void main() {
  vec3 rd = vec3(0., -sin(TILT), -cos(TILT));
  vec3 ro = vec3(vPos.x, 0., 0.) + vec3(0., cos(TILT), -sin(TILT)) * vPos.y - rd * 3.;
  mat2 facing = turn(uYaw);
  ro.xz = facing * ro.xz;
  rd.xz = facing * rd.xz;
  SUN.xz = facing * SUN.xz;
  // There are just two places that ask for the body, both inside a loop.
  // It is a lot of code, and drivers take seconds to compile many copies.
  float t = 1., near = 1e3, at = 0.;
  vec2 hit = vec2(0.);
  bool solid = false, last = false;
  for (int i = uFrom; i < 74; i++) {
    hit = map(ro + rd * t);
    if (last) break;
    if (hit.x < near) { near = hit.x; at = t; }
    solid = hit.x < uPx * .35;
    if (solid) break;
    t += hit.x * .82;
    if (t > 5.4 || i > 70) {
      if (near > uPx * 1.15) { outColor = vec4(0.); return; }
      // Back to where it came closest.
      t = at;
      last = true;
    }
  }
  // A ray that just misses covers part of the pixel. That is all the
  // antialiasing the outline needs.
  float cover = solid ? 1. : clamp(1.15 - near / uPx, 0., 1.);
  vec3 p = ro + rd * t;
  float m = hit.y;
  vec3 look = gEye, rest = gRest;

  // Feel around: four steps for the slope, four out of the crevices, and the
  // others toward the light.
  vec3 n = vec3(0.);
  float ao = 0., weight = 1., clear = 1., far = .03;
  for (int i = uFrom; i < 22; i++) {
    vec3 corner = 2. * vec3((i + 3) >> 1 & 1, i >> 1 & 1, i & 1) - 1.;
    float out_ = .055 * float(i - 3);
    float d = map(i < 4 ? p + corner * max(uPx * .8, .0012) : i < 8 ? p + n * out_ : p + n * .02 + SUN * far).x;
    if (i < 4) {
      n += corner * d;
      if (i == 3) n = normalize(n);
    } else if (i < 8) {
      ao += (out_ - d) * weight;
      weight *= .72;
    } else {
      clear = min(clear, .5 + 5.5 * d / far);
      far += clamp(d, .035, .22);
      if (clear < 0. || far > 1.7) break;
    }
  }
  ao = clamp(1. - 2.3 * ao, 0., 1.);
  clear = smoothstep(0., 1., clear);

  vec3 base = m == SKIN ? marks(rest) : m == TRIM ? uTrim : m == GUM ? uGum : m == TONGUE ? mix(uGum, vec3(1., .42, .4), .62)
    : m == INK ? vec3(.012, .01, .014) : m == TOOTH ? vec3(.93, .88, .76) : vec3(.95, .93, .88);
  bool body = m == SKIN || m == TRIM;
  int finish = body ? uKit.w : m == EYE || m == TOOTH ? 1 : 0;
  if (body && finish == 0) {
    // Thumb marks and grain. Clay is never quite smooth.
    float e = .012;
    float a = noise(rest * 8.5), b = noise(rest * 31.);
    vec3 g = vec3(noise(rest * 8.5 + vec3(e * 8.5, 0., 0.)) - a, noise(rest * 8.5 + vec3(0., e * 8.5, 0.)) - a, 0.) / e * .017
      + vec3(noise(rest * 31. + vec3(e * 31., 0., 0.)) - b, noise(rest * 31. + vec3(0., e * 31., 0.)) - b, 0.) / e * .0032;
    n = normalize(n - g);
    base *= .965 + .07 * a;
  }

  float sun = dot(n, SUN);
  float wrap = clamp((sun + .3) / 1.3, 0., 1.);
  float light = wrap * wrap * (3. - 2. * wrap) * mix(.34, 1., clear);
  vec3 r = reflect(rd, n);
  float rim = pow(clamp(1. + dot(rd, n), 0., 1.), 3.);
  // The colored wall and floor light the side the lamp cannot reach.
  vec3 fill = mix(uFloor * .8, mix(uWall, vec3(1.), .38), smoothstep(-.75, .7, n.y)) * mix(.35, 1., ao);
  vec3 c = base * (light * vec3(1.16, 1.1, 1.02) + fill * .52);
  c += base * base * vec3(.5, .2, .14) * exp(-sun * sun * 14.) * ao;
  vec3 mirror = finish > 0 ? room(r) : vec3(0.);
  if (finish == 1) c = mix(c, mirror, (.045 + .5 * rim) * mix(.4, 1., ao));
  else if (finish == 2) {
    // Candy foil: colored through and through, with the room on top.
    vec3 lit = base * (.34 + .62 * light) + mirror * mix(base, vec3(1.), .3) * .55;
    c = lit * mix(.4, 1.04, ao);
  } else if (finish == 3) {
    // Fruit jelly: deep in the middle, and it glows where the light comes out again.
    float thin = 1. - clamp(dot(n, -rd), 0., 1.);
    vec3 glow = base * (1.2 + .7 * clamp(.2 - sun, 0., 1.)) + .04;
    c = mix(base * mix(base, vec3(1.), .5) * (.42 + .75 * light) * mix(.6, 1., ao), glow, thin * .72);
    c = mix(c, mirror, .05 + .5 * rim);
  } else if (body) c += mix(uWall, vec3(1.), .4) * rim * .2 * ao;

  if (m == EYE) {
    vec3 gaze = normalize(vec3(uMind.xy, 1.));
    float a = acos(clamp(dot(look, gaze), -1., 1.));
    float soft = uPx * 4.;
    float size = mix(.46, .6, uMind.w);
    c = mix(c, vec3(.012, .01, .016), smoothstep(size + soft, size - soft, a));
    float glint = acos(clamp(dot(look, normalize(gaze + vec3(-.42, .5, .3))), -1., 1.));
    c = mix(c, vec3(1.2), smoothstep(.17 + soft, .17 - soft, glint));
  }
  if (m == GUM || m == TONGUE) c *= mix(.5, 1., ao);
  c = mix(c * (1. - uDim.y), uWall, uDim.x);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  c += (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 128.;
  outColor = vec4(c, 1.) * cover;
}`,So=`
vec4 bead[6]; // center x and y, radius, half height
vec2 up[6];   // which way its axis points
vec4 neck;    // middle of the spring, which way it points
float len;    // half its length
float sleep;
bool stacked = false;

/** Climb the spine once per pixel and put every bead in its place. */
void stack() {
  stacked = true;
  // Shut lids alone are only a blink.
  sleep = smoothstep(.5, 1., uMind.z) * (1. - smoothstep(0., .2, uMind.w)) * (1. - smoothstep(.3, .6, uPose.x));
  float wide = mix(.61, .49, uForm.x), fat = mix(.122, .15, uForm.x), top = mix(.84, .52, uForm.y);
  float curve = uForm.z * 2. - 1., flop = curve < 0. ? -1. : 1.;
  float press = (1. - uPose.x * (uPose.x > 0. ? .4 : .25)) * (1. - .45 * sleep);
  float kick = 0., thump = 0.;
  vec2 at = vec2(0., .1), slip = vec2(0.);
  for (int i = 0; i < 6; i++) {
    bool head = i == 5;
    float f = float(i), side = i % 2 == 0 ? 1. : -1.;
    vec4 v = uVoice[i];
    float e = v.x * (1.6 - .6 * v.x) + .3 * v.y * (1. - v.x), ring = v.x * sin(v.w * 20.);

    float a = uPose.w * (.1 + .07 * f) + sin(uTime * 1.7 - f * .5) * .008 * f * (1. - sleep) - kick * (head ? 2. : 1.);
    a += mix(curve * .2 * cos(f * .628), flop * max(0., .13 * f - .15), sleep);
    vec2 u = vec2(sin(a), cos(a));

    float r = head ? mix(.37, .44, uForm.w) : wide * mix(1., top, f * .25);
    float h = head ? r * .8 : fat * (1. - .055 * f);
    float sy = press * (1. + .05 * sleep * sin(uTime * 1.3 - f * .5));
    if (head) sy = mix(sy, 1., .55);
    r *= inversesqrt(sy) * (1. + (head ? .08 : .16) * e);
    h *= sy * (1. + (head ? .1 : .24) * e);

    if (head) {
      float reach = (.07 - .045 * thump) * (1. - sleep) * (1. - uPose.x) + .2 * e;
      reach = clamp(reach, 0., max(0., 2.43 - at.y - 2. * h));
      // The spring stands on the bead below, which drags the head along.
      vec2 foot = at + slip * .8 - u * .08;
      at += slip * .4 + u * reach;
      vec2 axis = at + u * .06 - foot;
      len = length(axis) * .5;
      neck = vec4(foot + axis * .5, axis / len * .5);
      e *= .4;
    }
    slip = vec2(u.y, -u.x) * side * e * .3;
    bead[i] = vec4(at + u * h + slip, r, h);
    // Only the bead itself jumps. The rest of the stack swings after it.
    a -= side * ring * .2;
    up[i] = vec2(sin(a), cos(a));
    at += u * h * 1.86 + vec2(flop * sleep * (.055 * f - .09), 0.);
    kick += side * ring * .08;
    thump += v.x * cos(v.w * 20.);
  }
}
/** A point as seen from a part of the stack. */
vec3 seen(vec3 p, vec2 center, vec2 u) {
  p.xy -= center;
  return vec3(p.x * u.y - p.y * u.x, dot(p.xy, u), p.z);
}

vec2 map(vec3 p) {
  if (!stacked) stack();
  vec2 res = vec2(1e3, 0.);
  gRest = p;
  feet(res, p - vec3(0., 0., .13), .3, .9);

  for (int i = 0; i < 5; i++) {
    vec3 q = seen(p, bead[i].xy, up[i]);
    float h = bead[i].w, d = can(q, bead[i].z, h, h * .98);
    // The crease goes to the lower bead, or it glitters.
    if (d < res.x - .012) {
      res.y = i % 2 == 0 ? SKIN : TRIM;
      gRest = vec3(q.x, q.y * .2 / h + (uKit.z == 1 ? .36 : .163), q.z);
      gRest.xz = turn(float(i) * .25) * gRest.xz;
    }
    res.x = smin(res.x, d, .03);
  }

  vec3 s = seen(p, neck.xy, neck.zw);
  float ring = length(s.xz) - .14, end = abs(s.y) - len + .12 * sleep;
  if (max(ring - .032, end) < res.x) {
    float coil = fract(s.y / len * 2. - atan(s.x, s.z) / 6.2832) - .5;
    put(res, max(length(vec2(ring, coil * len * .5)) - .032, end), TOOTH);
  }

  vec3 q = seen(p, bead[5].xy, up[5]);
  if (length(q - vec3(0., .2, 0.)) - .75 > res.x) return res;
  q.yz = turn(.14 * uPose.y - .12 * sleep) * q.yz;
  // One big eye leaves less room, so it sits higher, and the hat with it.
  float r = bead[5].z, h = bead[5].w, lift = uKit.x == 1 ? .025 : 0.;
  vec2 head = vec2(egg(q, vec3(r, h, r)), SKIN);
  mouth(head, q - vec3(0., -h * .5, r + .01), mix(vec2(.15, .085), vec2(.31, .33), uPose.z) * r);
  eyes(head, q - vec3(0., h * .6 + lift, r * .55 - .12 * sleep), .2, .18);
  topper(head, q - vec3(0., h * .9 + lift * 2., 0.), .7);
  if (head.x < res.x) {
    res = head;
    gRest = vec3(q.x, min(q.y * 1.5, .21) + (uKit.z == 1 ? .57 : .163), q.z);
  }
  return res;
}`,Eo=`
float drop(vec3 q, float w, float h) { return slab(q, vec3(w, h * .5, w * .82), min(w * .8, h * .48)); }

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  float h = mix(1.16, 1.5, uForm.y) * (1. + .15 * uPose.y);
  float w = mix(.74, .9, uForm.x) * (1. - .08 * uPose.y);
  feet(res, p, w * .5, 1.);

  p.y -= .08;
  p.x -= uPose.w * p.y * .35;
  float sy = 1. - .3 * uPose.x, sx = 1. / sqrt(max(sy, .3));
  vec3 q = p / vec3(sx, sy, sx);
  gRest = q;
  float scale = min(sx, sy);
  float cut = h * mix(.36, .46, uForm.z);
  float swing = uPose.z * .9;

  float low = drop(q, w, h);
  float floor_ = q.y - cut + .008;
  float below = smax(low, floor_, .035);
  put(res, below * scale, floor_ > low - .045 ? GUM : SKIN);

  vec3 hinge = vec3(0., cut, -w * .5);
  vec3 u = q - hinge;
  u.yz = turn(swing) * u.yz;
  u += hinge;
  float high = drop(u, w, h);
  float roof = cut + .008 - u.y;
  float above = smax(high, roof, .035);
  if (above * scale < res.x) { res = vec2(above * scale, roof > high - .045 ? GUM : SKIN); gRest = u; }

  put(res, egg(q - vec3(0., cut - .035, w * .2), vec3(w * .52, .075 + .05 * uPose.z, w * .5)) * scale, TONGUE);
  if (uForm.w > .55) put(res, slab(vec3(abs(u.x) - .1, cut + .03 - u.y, u.z - w * .66), vec3(.085, .11, .04), .03) * scale, TOOTH);

  vec2 face = vec2(1e3, 0.);
  eyes(face, u - vec3(0., h * .8, w * .62), .25, .19);
  topper(face, u - vec3(0., h * .985, 0.), 1.);
  put(res, face.x * scale, face.y);
  return res;
}`,zo=`
// The four heads lie side by side in each vec4, from the lowest note to the highest, and are worked on together.
const vec4 HOME = vec4(-.77, -.25, .28, .77), ROW = vec4(.12, -.1, .12, -.1), TAPER = vec4(1.13, 1.045, .96, .875);
vec4 gX, gY, gZ, gRollC, gRollS, gNodC, gNodS, gSize, gNeck, gTall, gSing, gHat;
vec3 gLump;
float gFlat, gDoze;

float least(vec4 v) { return min(min(v.x, v.y), min(v.z, v.w)); }
/** Where everything is. It only reads uniforms, so the compiler lifts it out of the march. */
void pose() {
  mat4 voice = transpose(mat4(uVoice[0], uVoice[1], uVoice[2], uVoice[3]));
  // In the band a crouch is seldom deeper than .15, and that has to show.
  float low = max(uPose.x, 0.), crouch = low * low / (low * low + .016), lean = uPose.w * (1.8 - .8 * abs(uPose.w));
  // Shut eyes alone are a blink. A sleeper sits low as well, and breathes.
  gDoze = smoothstep(.55, 1., uMind.z) * smoothstep(.08, .13, low) * (1. - smoothstep(.22, .3, low)) * clamp(1. - uMind.w * 6., 0., 1.);
  gFlat = mix(1. - .24 * crouch + .1 * uPose.z, .9 - 1.5 * low, gDoze);
  gLump = vec3(mix(.86, .68, uForm.y), mix(.3, .38, uForm.z), .48) * vec3(1.3 - .3 * gFlat, gFlat, 1.4 - .4 * gFlat);
  gSize = mix(.215, .285, uForm.x) * TAPER * (1. + .07 * voice[0]);
  gHat = vec4(equal(ivec4(uForm.w * 3.99), ivec4(0, 1, 2, 3)));

  // Three skylines, so that neighbours are hardly ever level.
  gTall = mix(vec4(.8, .35, .1, .85), vec4(0., .75, .25, 1.), smoothstep(.15, .25, uForm.w));
  gTall = mix(gTall, vec4(.85, .2, .7, 0.), smoothstep(.7, .8, uForm.w)) * .36 + mix(.86, 1.12, uForm.y);
  // A long note keeps stretching, and starts to tremble.
  vec4 tremble = sin(uTime * 34. + vec4(0., 1.7, 3.1, 4.6)) * smoothstep(.3, 1., voice[3]) * voice[1];
  gSing = clamp(voice[1] + voice[0] * .5 + tremble * .05, 0., 1.);
  vec4 y = 1.2 + .34 * voice[2] + .22 * uForm.y + .08 * smoothstep(0., 1.5, voice[3]);
  y = mix(gTall, max(gTall - .06, y), gSing) + .12 * voice[0] + .01 * tremble;
  y = mix(y, .72 + .16 * (y - .9), crouch);
  // In a still picture nobody holds a note. There they all sing.
  gSing = max(gSing, .8 * smoothstep(.2, .6, uPose.z + least(-voice[1])));
  gNeck = mix(.1, .19, uForm.z) * TAPER * clamp(sqrt(gTall / y), .8, 1.15);

  // Asleep, each one leans on the shoulder of the next.
  gX = mix(HOME * (1. - .18 * abs(lean) - .08 * crouch) + lean * .085 * y, vec4(-.62, -.17, .25, .63), gDoze);
  gY = mix(y, vec4(1., .91, .82, .73) - 1.2 * low, gDoze);
  gZ = mix(mix(ROW, vec4(.12, .08, .12, .08), crouch), vec4(.16, .11, .06, .01), gDoze);
  vec4 roll = mix(HOME * .16 + lean * .25, vec4(.42, .5, .55, .7), gDoze);
  // Head down before the note, thrown back on it.
  vec4 nod = mix(.26 * gSing - .25 * crouch, vec4(.06), gDoze);
  gRollC = cos(roll); gRollS = sin(roll); gNodC = cos(nod); gNodS = sin(nod);
}

/** 1 for the smallest of the four, 0 for the others. */
vec4 pick(vec4 v) {
  float m = least(v);
  return v.x == m ? vec4(1., 0., 0., 0.) : v.y == m ? vec4(0., 1., 0., 0.) : v.z == m ? vec4(0., 0., 1., 0.) : vec4(0., 0., 0., 1.);
}
/** From the space of the body into that of one head. */
vec3 enter(vec3 q, vec4 one) {
  vec3 u = q - vec3(dot(gX, one), dot(gY, one), dot(gZ, one));
  vec2 roll = vec2(dot(gRollC, one), dot(gRollS, one)), nod = vec2(dot(gNodC, one), dot(gNodS, one));
  u.xy = vec2(roll.x * u.x - roll.y * u.y, roll.y * u.x + roll.x * u.y);
  u.yz = vec2(nod.x * u.y - nod.y * u.z, nod.y * u.y + nod.x * u.z);
  return u;
}
/** An eye, with a line across the lid once it is shut. */
void peep(inout vec2 res, vec3 p, float r) {
  eye(res, p, r);
  if (uMind.z > .7) {
    float line = max(abs(length(p) - r * 1.09 + .007), abs(dot(p, vec3(0., .86, .51))) - .003);
    put(res, line - (.007 + uPx * .5) * smoothstep(.7, .95, uMind.z), INK);
  }
}

// No early return in map: it looks like a saving, but ran 1.6 times slower on an Apple A18 Pro.
vec2 map(vec3 p) {
  pose();
  vec2 res = vec2(1e3, 0.);
  feet(res, p, gLump.x * .47, mix(.85, 1.1, uForm.z));

  float sy = 1. - (uPose.x > 0. ? .11 : .2) * uPose.x, sx = 1. / sqrt(sy), scale = min(sx, sy);
  vec3 q = vec3(p.x / sx, (p.y - .04) / sy, p.z / sx);

  // The lump and the necks.
  float lump = egg(q - vec3(0., gLump.y, 0.), gLump), body = lump, py = q.y - gLump.y * 1.1;
  vec4 px = q.x - HOME * .6, bx = gX - HOME * .6, by = gY - gSize * .5 - gLump.y * 1.1;
  vec4 h = clamp((px * bx + py * by + q.z * gZ) / (bx * bx + by * by + gZ * gZ), 0., 1.);
  vec4 nx = px - bx * h, ny = py - by * h, nz = q.z - gZ * h;
  vec4 neck = sqrt(nx * nx + ny * ny + nz * nz) - gNeck * (1.25 - .25 * h), soft = clamp(.3 - .4 * h, .03, .24);
  for (int i = 0; i < 4; i++) body = smin(body, neck[i], soft[i]);

  // The heads. The jaw drops as they sing.
  vec4 ux = q.x - gX, uy = q.y - gY, uz = q.z - gZ, upx = gRollS * gNodC, upy = gRollC * gNodC;
  vec4 jaw = clamp(uz * gNodS - ux * upx - uy * upy, vec4(0.), gSize * .5 * gSing);
  ux += upx * jaw; uy += upy * jaw; uz -= gNodS * jaw;
  vec4 head = sqrt(ux * ux + uy * uy + uz * uz) - gSize * (1. - .05 * gSing);
  float near = least(head);
  vec2 skin = vec2(smin(body, near, .1), SKIN), face = vec2(1e3, 0.);

  // Marks sag with the lump, ride on the heads and stretch along the necks.
  float base = gLump.y * 1.9;
  vec4 slide = clamp((q.y - base) / max(gY - gSize * .5 - base, .1), 0., 1.), own = pick(min(neck, head));
  float ride = max(dot(slide, own) * clamp((lump - dot(neck, own)) * 8., 0., 1.), clamp(.5 + (body - near) * 5., 0., 1.));
  vec3 rest = vec3(q.x, q.y / gFlat, q.z), faceRest = rest;
  rest = mix(rest, vec3(dot(HOME, own), dot(gTall, own), 0.) + enter(q, own), ride);

  // The faces, from the closest on, until none that is left can be closer.
  if (uKit.x == 3) peep(face, q - vec3(0., gLump.y * 1.15, gLump.z * .84), .2);
  vec4 edge = head - gSize * .5;
  float hole = 1e3, lick = 1.;
  for (int n = 0; n < 4; n++) {
    float close = least(edge);
    if (close > min(skin.x, face.x)) break;
    if (close > .3) { face.x = close; break; }
    vec4 one = pick(edge);
    edge += one * 1e3;
    float R = dot(gSize, one), sing = dot(gSing, one), was = face.x;
    vec3 u = enter(q, one);
    if (uKit.x == 2) peep(face, u - R * vec3(u.x < 0. ? -.44 : .44, .5, .74), R * .43);
    else peep(face, u - R * vec3(0., .52, .66), R * .59);
    if (face.x < was) faceRest = vec3(dot(HOME, one), dot(gTall, one), 0.) + u;
    u -= R * vec3(0., -.5 - .18 * sing, .86);
    vec2 o = R * mix(vec2(.17, .12) * (1. + .4 * gDoze), vec2(.48, .56), sing);
    float cave = (length(u / vec3(o, max(o.x, o.y) * 1.5)) - 1.) * min(o.x, o.y);
    // The tongue is painted on the floor of the mouth.
    if (cave < hole) { hole = cave; lick = max(length(u.xy + vec2(0., o.y * 1.2)) - o.x * (.6 + .3 * sing), u.z + R * .1); }
  }
  if (-hole > skin.x - .03) skin.y = lick < 0. ? TONGUE : GUM;
  skin.x = smax(skin.x, -hole, .03);

  if (uKit.y > 0 && dot(head, gHat) - .5 < min(skin.x, face.x))
    topper(face, enter(q, gHat) - vec3(0., dot(gSize, gHat) * (uKit.y == 2 ? .5 : .92), 0.), .72);

  rest = face.x < skin.x ? faceRest : rest;
  // The marks run around an upright axis. This lays them flat across the front instead, so that dots stay round.
  gRest = vec3(rest.xy, (.78 - .5 * rest.x * rest.x) * (1. + .5 * rest.z));
  put(res, skin.x * scale, skin.y);
  put(res, face.x * scale, face.y);
  return res;
}`,Ro=`
/** A spike on a ball of radius R, rooted in a smaller ball just under the skin. We are p across and along it. */
float spike(vec2 p, float R, float len, float wide, float tip) {
  p.y -= R - wide;
  float h = len + wide - tip, b = (wide - tip) / h, a = sqrt(1. - b * b), k = dot(p, vec2(-b, a));
  return k < 0. ? length(p) - wide : k > a * h ? length(p - vec2(0., h)) - tip : dot(p, vec2(a, b)) - wide;
}
/** Across and along an axis that stands at an angle from the top and leans forward. */
vec2 axis(vec2 polar, float z, float angle, vec2 lean) {
  float y = polar.y * cos(polar.x - angle);
  return vec2(length(vec2(polar.y * sin(polar.x - angle), z * lean.x - y * lean.y)), y * lean.x + z * lean.y);
}

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  vec4 v = uVoice[0];
  // It is always a little alert while it is up. Shut lids alone are only a blink.
  float low = max(uPose.x, 0.), doze = (1. - smoothstep(.02, .2, uMind.w)) * (1. - smoothstep(.25, .45, low));
  // In the band a crouch is seldom deeper than .2, and that has to show.
  float crouch = low * low / (low * low + .016) * (1. - doze), up = clamp(-6. * uPose.x, 0., 1.);
  // Out at once, back slowly, and not all the way for as long as the note lasts.
  float burst = mix(v.x * (2. - v.x), 1., .25 * v.y), ping = v.x * v.x * sin(v.w * 45.);

  // A small ball on stilts, a large one on stubs, or anything between.
  float R = mix(.31, .405, uForm.x), tall = mix(.94, 1.04, uForm.y), leg = tall - 1.8 * R;
  float sy = tall * (1. + .14 * up - .28 * crouch - 1.2 * low * doze), sx = 1. / sqrt(sy), scale = min(sx, sy);
  float mid = mix(.07 + leg * (1. - .8 * crouch + .15 * up) + .8 * R * sy, R * sy - .02, doze);

  // Knees bend outwards. In the air the legs are the two lowest points of the star, in its sleep they flop to the sides.
  float jump = smoothstep(.5, .85, burst) * (1. - crouch);
  vec3 l = vec3(abs(p.x), p.yz);
  vec3 hip = vec3(mix(.14, .2, doze), mid - mix(.8, .5, doze) * R * sy, .1 * doze);
  vec3 foot = mix(vec3(mix(.14, .2, crouch) + .16 * jump, .065 + .06 * jump, 0.), vec3(.52, .07, .26), doze);
  vec3 knee = mix(hip, foot, .5);
  knee += vec3(.8, .1, .6) * sqrt(max(leg * leg * .26 - dot(hip - knee, hip - knee), 0.)) * (1. - doze);
  put(res, min(min(pill(l, hip, knee, .03), pill(l, knee, foot, .03)), ball(l - knee, .045)), TRIM);
  l -= foot;
  l.xy = turn(-.5 * doze) * l.xy;
  l.xz = turn(mix(1.2 * jump - .3, .4, doze)) * l.xz;
  l.yz = turn(mix(-.5 * jump, 1.2, doze)) * l.yz;
  put(res, egg(l - vec3(0., 0., .07), vec3(.1, .065, .155)), TRIM);
  gRest = l;

  p.x -= uPose.w * p.y * .3;
  vec3 q = p - vec3(0., mid, 0.);
  q.xy = turn(.2 * doze) * q.xy;
  q /= vec3(sx, sy, sx);
  float far = length(q);

  // One ring of spikes faces the camera, a smaller one stands in front of it and one behind. They hang a little in its sleep.
  float m = 2. + floor(uForm.z * 2.99), gap = (m < 2.5 ? .85 : 2.13 / m) * (1. - .24 * doze);
  float wide = R * sin(gap * .5) * mix(1., .78, uForm.w) * mix(1., .9, burst), tip = mix(.028, .006, burst);
  float reach = mix(mix(mix(.13, .18, uForm.w), .06, crouch), (mix(.86, 1.02, uPose.y * .5 + .5) / sx - R) * (1. + .1 * ping), burst);
  float twist = .16 * (uForm.w - .5) + burst * (.05 * uPose.y + .1 * ping);
  vec3 u = q + vec3(0., .5 * doze * max(far - R * .95, 0.), 0.);
  u.xy = turn(twist) * u.xy;
  vec2 polar = vec2(atan(abs(u.x), u.y), length(u.xy));
  // A hat takes the place of the highest spike. The floor stops those that point down.
  bool hat = uKit.y > 0;
  float k = clamp(floor(polar.x / gap + .5), hat ? uKit.y < 3 ? max(1., m - 2.) : 1. : 0., m);
  float len = reach * (1. + .1 * sin(k * 2.6 + uTime * 1.3));
  len = min(len, max((mid / sy - .05) / max(-cos(k * gap + twist * sign(u.x)), .01) - R, .05));
  float d = spike(axis(polar, u.z, k * gap, vec2(1., 0.)), R, len, wide, tip), along = (far - R) / len;
  // The others lean back at the sides, clear of the eyes.
  k = clamp(floor(polar.x / gap), 0., m < 2.5 ? 2. : m - 1.);
  len = reach * mix(.9, hat && k < 1. ? .2 : .5, burst) * (1. + .1 * sin(k * 2.6 + 2. + uTime * 1.3));
  float side = sin(polar.x);
  float d1 = spike(axis(polar, abs(u.z), (k + .5) * gap, normalize(vec2(1., .7 - .35 * side * side))), R, len, wide * mix(.9, .78, burst), tip);
  if (d1 < d) along = (far - R) / len;
  if (u.z < 0.) d = min(d, spike(vec2(polar.y, -u.z), R, reach * .9, wide, tip));

  // The clay for the spikes comes out of the ball.
  float body = smin(smin(far - R * (1. - .12 * burst), d, .07 + .04 * burst), d1, .05);
  vec2 skin = vec2(body, along > .42 ? TRIM : SKIN);
  mouth(skin, q - R * vec3(0., -.64, .8), vec2(R * (.05 + .17 * uPose.z + .5 * low * doze)));

  bool one = uKit.x == 1;
  vec2 face = vec2(1e3, 0.);
  vec3 e = q - R * vec3(0., (one ? .24 : .17) - .1 * doze, .7);
  float r = (.115 + .15 * R) * (one ? .86 + .08 * v.x : 1. + .18 * v.x), spread = (.06 + .3 * R) * (1. + .08 * v.x);
  eyes(face, e, spread, r);
  topper(face, q - vec3(0., R * .95, 0.), .7 * (1. + .25 * burst));

  // The closest eye once more, where eyes() put it: it gets a socket, and a line when it is shut.
  vec3 o = one ? e - vec3(0., .02, .03) : vec3(abs(e.x) - spread, e.yz);
  if (one) r *= 1.42;
  if (uKit.x == 3) {
    o += vec3(-spread * .18, r * .25, 0.);
    vec3 top = e - vec3(0., r * .7, .05);
    if (dot(top, top) < dot(o, o)) o = top;
    r *= .84;
  }
  float socket = ball(o + vec3(0., 0., r * .32), r * 1.1);
  if (socket < skin.x) skin.y = SKIN;
  skin.x = smin(skin.x, socket, .04);
  if (uMind.z > .9) put(face, max(max(abs(length(o) - r * 1.09), abs(o.y + r * .3)), abs(o.x) - r * .78) - .012 * smoothstep(.9, 1., uMind.z), INK);

  if (skin.x * scale < res.x) {
    res = vec2(skin.x * scale, skin.y);
    // Marks belong to the clay, so they stretch with the spikes.
    gRest = q * min(1., (R + max(far - R, 0.) * .17 / reach) / far) + vec3(0., R, 0.);
    if (uKit.z == 3) gRest = vec3(gRest.x, gRest.y * 1.52, .5);
  }
  put(res, face.x * scale, face.y);
  return res;
}`,$o=`
struct Arc { vec2 c, mid, edge; float r, turn; };
const float REACH = 1.1; // rays step short of what map() says, and ours is exact enough to say more
// The pose is worked out once per pixel, not at every step of the ray.
bool gPosed = false;
Arc gLow, gTop, gBell;
vec3 gHead, gThroat, gBack;
vec4 gAround;
vec2 gRim;
float gUp, gShake, gPuff, gOpen, gHip, gTall, gBase, gLong, gShare;
mat2 gPlane, gBow, gRoll, gYaw, gNod;

vec2 beside(float a) { return vec2(cos(a), -sin(a)); }
/** Continue a line that heads one way until it heads another. */
Arc bend(inout vec2 at, float from, float to, float len) {
  float turn_ = to - from;
  if (abs(turn_) < .02) turn_ = .02;
  float r = len / turn_, half_ = abs(turn_) * .5;
  vec2 c = at + beside(from) * r;
  at = c - beside(from + turn_) * r;
  return Arc(c, -sign(r) * beside(from + turn_ * .5), vec2(sin(half_), cos(half_)), r, abs(turn_));
}
/** Distance to an arc, and how far we are to its left. */
vec2 bow(vec2 p, Arc a) {
  p -= a.c;
  float r = abs(a.r), off = length(p) - r;
  vec2 q = vec2(abs(p.x * a.mid.y - p.y * a.mid.x), dot(p, a.mid));
  return vec2(a.edge.y * q.x > a.edge.x * q.y ? length(q - a.edge * r) : abs(off), off * sign(a.r));
}
/** How far along an arc we are, 0 to 1. */
float along(vec2 p, Arc a) {
  p -= a.c;
  return clamp(.5 + atan((p.x * a.mid.y - p.y * a.mid.x) * sign(a.r), dot(p, a.mid)) / a.turn, 0., 1.);
}
/** A cone whose sides run smoothly into its round ends. */
float taper(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float l = length(ba), y = dot(pa, ba) / l, s = (r1 - r2) / l;
  float h = clamp((y - sqrt(max(dot(pa, pa) - y * y, 0.)) * s / sqrt(1. - s * s)) / l, 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}

void pose() {
  gPosed = true;
  vec4 v = uVoice[0];
  // A lid closes ever slower, so the gap that is left tells how long it has been
  // shut, and a blink never gets that far. On its way in and out of sleep the
  // body hangs far below its last note.
  float shut = smoothstep(7., 15., -log(max(1. - uMind.z, 1e-7)));
  float sunk = smoothstep(0., .05, uPose.x) * smoothstep(.1, .8, v.z - uPose.y) * clamp(1. - 4. * v.x, 0., 1.);
  // Notes from the letters are sung even in its sleep. After a pause a note may
  // be held forever, but by then its stroke has died away.
  float doze = max(shut * (1. - v.y * min(4. * v.x, 1.)), sunk);
  float breath = mix(sin(uTime * 1.1), sin(uTime * 1.7), doze);
  gShake = v.y * (1. - doze) * smoothstep(.3, .6, v.w) * sin(uTime * 38.);
  gOpen = clamp(mix(uPose.z + .1 * v.x, .1 + .07 * breath, doze), 0., 1.1);
  gPuff = max(uPose.x, 0.) * (1. - doze);
  gUp = smin(smax(.5 + .5 * uPose.y - .5 * uPose.x, 0., .2), 1., .2);

  gTall = 1. - .3 * uPose.x - .14 * (1. - gUp) - (.1 - .025 * breath) * doze;
  gHip = mix(mix(.08, mix(.34, .22, uForm.x), gUp), .02, doze);
  gBase = gHip + .43 * gTall;

  // The bends of the neck give its style, then its length is whatever
  // brings the head to the height of the note.
  vec3 a = mix(vec3(.1, -.12, .14), vec3(1.3, -1.4, 2.6), sqrt(max(1. - gUp, 0.)));
  a += uPose.w * .2 + breath * .015 + gShake * vec3(0., -.06, .14);
  a = mix(a, vec3(-.2, -.45, 3.1), doze);
  vec2 at = vec2(0.);
  gShare = mix(.38, .2, doze);
  gLow = bend(at, a.x, a.y, gShare);
  gTop = bend(at, a.y, a.z, 1. - gShare);
  gLong = mix((mix(1.1, mix(1.97, 2.13, uForm.y), gUp) - gBase) / max(at.y, .3), .95, doze);

  float side = mix(.5, .75, doze);
  gPlane = turn(-side);
  gHead = vec3(0., gBase, 0.) + vec3(cos(side) * at.x, at.y, sin(side) * at.x) * gLong;
  gBow = turn(uPose.w * .22);
  gRoll = turn(.1 * a.z + uPose.w * .15 + gShake * .07);
  gYaw = turn(.6);
  gNod = turn(mix(mix(-.15, .08, gUp), -.4, doze));

  gThroat = vec3(.1 * gOpen, -.06 - .3 * gOpen, .04 + .06 * gOpen);
  // The face reaches into the horn and closes it, or rays would skim its walls.
  vec2 ahead = vec2(0., .1 - .1 * gPuff) * gYaw;
  gBack = gThroat + vec3(ahead.x, 0., ahead.y);
  gAround = vec4(.1 + .05 * gOpen, .27 - .32 * gOpen, .1, .52 + .31 * gOpen + .1 * gPuff);
  at = vec2(.08, 0.);
  gBell = bend(at, mix(.5, .05, gOpen), mix(-.5, 1.4, gOpen) + gShake * .05, mix(.3, mix(.38, .53, uForm.z), gOpen));
  gRim = at;
}

vec2 map(vec3 p) {
  if (!gPosed) pose();
  vec2 res = vec2(1e3, 0.);
  p.x += .1;

  vec3 n = p - vec3(0., gBase, 0.);
  n.xz = gPlane * n.xz;
  n /= gLong;
  vec2 low = bow(n.xy, gLow), top = bow(n.xy, gTop);
  float neck = length(vec2(min(low.x, top.x), n.z)) * gLong - mix(.12, .068, uForm.y) / sqrt(gLong);
  float skin = neck;
  gRest = low.x < top.x ? vec3(low.y, gShare * along(n.xy, gLow), .4) : vec3(top.y, mix(gShare, 1., along(n.xy, gTop)), .4);
  gRest.y = .6 + 1.3 * gRest.y;

  // Far from the feet and body, or from the head, a ball around them will do.
  float far = length(p - vec3(-.06, .36, .06)) - .78;
  if (far > .25) res.x = far;
  else {
    feet(res, p, .19, .7);
    put(res, pill(vec3(abs(p.x) - .11, p.yz), vec3(.06, .08, .08), vec3(0., gHip + .1, 0.), .032), TRIM);
    float wide = 1. / sqrt(gTall), w = mix(.24, .4, uForm.x);
    vec3 q = (p - vec3(0., gHip + .24 * gTall, 0.)) / vec3(wide, gTall, wide);
    q.xy = gBow * q.xy;
    float body = egg(q, vec3(w, .245, w * .95));
    vec3 tail = vec3(-w - mix(.04, .16, uForm.w), mix(.08, .24, gUp) + .1 * uVoice[0].x, -.1);
    body = smin(body, taper(q, vec3(-w * .5, 0., -.05), tail, .15, .04), .12) * min(wide, gTall);
    gRest = mix(vec3(q.x, q.y + .4, abs(q.z) + .25), gRest, smoothstep(-.06, .06, body - neck));
    skin = smin(body, neck, .14);
  }

  vec3 h = p - gHead;
  h.xy = gRoll * h.xy;
  put(res, skin, SKIN);
  far = length(h - gAround.xyz) - gAround.w;
  if (far > .25) return vec2(min(res.x * REACH, far), res.y);
  vec3 jaw = gBack - vec3(0., .02, 0.), from = h - vec3(0., .02, 0.);
  float t = clamp(dot(from, jaw) / dot(jaw, jaw), 0., 1.);
  float face = length(from - jaw * t) - mix(.17 - .04 * gOpen + .05 * gPuff, .12 + .13 * gPuff, t) - .14 * gOpen * t * (1. - t);

  // The horn is an arc spun around its axis, with five petals pressed in.
  vec3 u = h - gThroat;
  u.xz = gYaw * u.xz;
  u.yz = gNod * u.yz;
  vec2 b = vec2(length(u.xy), u.z);
  float c = u.x / max(b.x, 1e-3), c2 = c * c;
  b.x /= 1. + .1 * uForm.w * c * (5. + c2 * (16. * c2 - 20.)) * smoothstep(0., .4, b.x);
  vec2 bell = bow(b, gBell);
  bool inside = b.y > 0. && b.x < gRim.x + .04 && bell.y > 0.;
  float petal = gRim.x * (1.3 - .7 * min(gOpen * 2.5, 1.)), tight = 1. - .1 * uForm.w;

  float brow = .2 + .06 * gOpen;
  vec2 head = vec2((length(b - gRim) - .042) * tight, TRIM);
  put(head, egg(u - vec3(0., -.045 - .04 * gOpen + .02 * gShake, .14 + .08 * gOpen), vec3(.085, .042, .065) * (.5 + gOpen)), TONGUE);
  eyes(head, h - vec3(0., brow, .1), .18, .175);
  // From behind there is skin around the eyeballs, and all around when they are shut.
  if (head.y == EYE && gEye.z < 1.2 * smoothstep(.6, 1., uMind.z) - .15) head.y = SKIN;
  gRest = mix(gRest, h + vec3(0., 1.9, .5), smoothstep(-.05, .05, res.x - min(head.x, min(face, bell.x - .028))));

  put(res, smin(smin(skin, face, .1), bell.x - .028, .06) * tight, inside ? b.x > petal ? TRIM : GUM : SKIN);
  put(res, head.x, head.y);
  res.x *= REACH;
  topper(res, h - vec3(0., brow + .1, -.06), .64);
  return res;
}`,Ao=`
vec4 bump[5]; // center x and y, half width, half height
vec3 loaf;    // half length, half height, height of the middle
vec3 face;    // between the eyes
vec3 crown;   // where the hat sits, and a height nothing reaches
vec3 hip;     // height, how far forward, length of the leg
vec2 lips;    // how far they stick out, how wide they open
float base, tall; // bottom of the body, and from there to the top
float lane, gap;  // from bump to bump, from foot to foot
float melt, doze, up, drag, tip;
mat2 sway, roll, tilt;
int count;
bool posed = false;

/** How high its back is at one place. */
float ridge(float x) {
  float y = 0.;
  for (int i = 0; i < 5; i++) {
    float u = (x - bump[i].x) / bump[i].z;
    if (i < count) y = max(y, bump[i].y + bump[i].w * sqrt(max(1. - u * u, 0.)));
  }
  return y;
}

/** Work the pose out once per pixel, not at every step of the ray. */
void pose() {
  posed = true;
  vec4 v = uVoice[0];
  // Shut lids alone are only a blink.
  doze = smoothstep(.5, 1., uMind.z) * smoothstep(.05, .12, uPose.x) * (1. - smoothstep(0., .2, uMind.w + v.y));
  float air = uPose.z;
  up = smoothstep(.4, 1., air);
  float rise = .16 * smoothstep(.05, .5, air) + up * (.25 + .03 * sin(uTime * 1.6));
  float sole = smax(rise - .13, 0., .04);
  base = mix(.085, -.2, doze) + rise;
  sway = turn(up * (.04 * sin(uTime * .8) + .2 * uPose.w));

  float sy = 1. - .34 * max(uPose.x, 0.) - .2 * min(uPose.x, 0.) - .1 * doze;
  float wide = min(mix(.85, 1.07, uForm.x) * mix(1.04, .98, air) / sqrt(sy) + .1 * doze, mix(1.1, 1.06, doze));
  float half_ = mix(.37, .31, uForm.x) * mix(1., 1.25, air) * sy;
  loaf = vec3(wide * mix(1., .88, air), half_, base + half_);

  count = 3 + int(uForm.y * 2.99);
  float last = float(count - 1), taper = mix(.6, 1., uForm.z);
  vec2 r = (count == 3 ? vec2(.46) : count == 4 ? vec2(.38, .42) : vec2(.32, .37)) * mix(.9, 1.06, air);
  lane = 2. * (wide - r.x * taper) / last;
  melt = mix(mix(.16, .07, air), .3, doze);
  for (int i = 0; i < 5; i++) {
    if (i >= count) { bump[i] = vec4(0., 9., 1., 1.); continue; }
    float t = float(i) / last * 2. - 1., far = t - uPose.y * .8;
    vec2 size = r * mix(1., taper, t * t);
    // The air gathers where the note is, and a new chord sends a wave out from the middle.
    float out_ = mix(.22, .4, air) * sy + .2 * air * exp(-far * far * 5.) + .13 * v.x * sin(11. * max(v.w - abs(t) * .1, 0.));
    out_ += .1 * t * (uForm.w - .5) * (1. + air) - mix(mix(.05, .2, air), .25, doze) * t * t;
    // Two rhythms. One that changed its pace would race through every breath so far.
    out_ += .05 * uMind.w + mix(.025 * sin(uTime * 1.4 - t), .05 * sin(uTime * 1.75 - t), doze);
    bump[i] = vec4(t * last * .5 * lane, loaf.z + half_ - size.y + out_, size);
  }
  tall = 2. * half_ + mix(.2, .53, air) * sy;

  // The hat sits on the middle bump, and tips when the one beside it swells.
  float x = bump[count / 2].x, left = ridge(x - .24), right = ridge(x + .24);
  crown = vec3(x, max(ridge(x) - .03, (left + right) * .5), ridge(x) + .5);
  tilt = turn(clamp((left - right) * 1.6, -.5, .5));

  face = vec3((.5 - uForm.w) * .16, base + half_ * mix(1.42, uKit.x == 2 ? 2.1 : 2.5, doze), mix(.34, .37, doze));
  lips = v.y * vec2(.04, .02) * (1. + .3 * sin(uTime * 14.)) + v.x * vec2(0., .035);
  roll = turn((1. - uMind.z) * (.43 - 1.75 * uMind.z));

  gap = loaf.x * .29;
  drag = up * .16 * sin(uTime * 1.9);
  hip = mix(vec3(base + .1, .2, base + .045 - sole - .07 * up), vec3(.15, .53, .06), doze);
  // Toes hang in the air and point up in its sleep.
  tip = 1.35 * doze - 1.1 * smoothstep(0., .15, sole);
}

vec2 map(vec3 p) {
  if (!posed) pose();
  p.xy = sway * (p.xy - vec2(0., 1.)) + vec2(0., 1.);
  p.x -= uPose.w * p.y * .12 * (1. - up);
  vec3 box = abs(p - vec3(0., crown.z * .5, 0.)) - vec3(1.15, crown.z * .5, .7);
  float away = max(box.x, max(box.y, box.z));
  if (away > .3) return vec2(away, SKIN);

  float s = loaf.y / .44;
  float d = pill(vec3(p.x, (p.y - loaf.z) / s, p.z), vec3(-loaf.x + .44, 0., 0.), vec3(loaf.x - .44, 0., 0.), .44) * min(s, 1.);
  for (int i = 0; i < 5; i++) d = smin(d, egg(p - vec3(bump[i].xy, -.04), vec3(bump[i].zw, .44)), melt);
  d = smax(d, -p.y, .06);

  // Marks belong to the dough: they stretch as it rises, and keep to the bumps.
  float high = (p.y - base) / tall, nth = p.x / lane + (count == 4 ? .5 : 0.);
  gRest = p - vec3(0., base, 0.);
  if (uKit.z == 1) {
    // Icing on top, thick enough to have an edge.
    float edge = high - .71 + .13 * abs(cos(nth * 3.1416));
    d -= .02 * smoothstep(-.03, .03, edge);
    // Undo the wave that marks() adds. Away from the edge the grain wants plain height.
    float wave = .05 * sin(atan(p.x, p.z) * 5.);
    gRest.y = mix(.36 + wave - edge, 1. - .06 * sign(edge) - high, smoothstep(.03, .13, abs(edge)));
  } else if (uKit.z == 2) gRest = vec3(high, (nth + .4) / 2.6, p.z);
  else if (uKit.z == 3) { float a = p.x / loaf.x * 1.1; gRest = vec3(sin(a), high * 1.25, cos(a)); }
  vec2 res = vec2(d, SKIN);

  vec3 q = p - face;
  if (max(abs(q.x) - .58, max(abs(q.y + .05) - .33, abs(q.z) - .3)) < res.x) {
    vec3 m = q - vec3(0., uKit.x == 2 ? -.12 : -.26, .13);
    res.x = smin(res.x, egg(m, vec3(.1, .085, .07 + lips.x)), .07);
    mouth(res, m - vec3(0., 0., .08 + lips.x * .8), vec2(.035 + lips.y));

    // Heavy lids: the eyes roll forward, and the pupils back.
    q.yz = q.yz * roll;
    vec2 look = vec2(1e3, 0.);
    eyes(look, q, .36, .135);
    vec4 near = vec4(sign(q.x) * .36, 0., 0., .142); // the closest eye
    if (uKit.x == 1) near = vec4(0., .02, .03, .202);
    else if (uKit.x == 3) near = abs(q.x) < .2 ? vec4(0., .0945, .05, .119) : vec4(sign(q.x) * .425, -.034, 0., .119);
    q -= near.xyz;
    gEye = normalize(vec3(q.x, roll * q.yz));
    // The line of a shut eye.
    if (uMind.z > .8) put(look, max(abs(length(q) - near.w), abs(dot(q, vec3(0., .95, .31)))) - .009 * smoothstep(.8, 1., uMind.z), INK);
    if (look.x < res.x) { res = look; if (uKit.z == 1) gRest.y += 1.; }
  }
  if (crown.y - .28 - p.y < res.x) topper(res, vec3(tilt * (p.xy - crown.xy), p.z), .8);

  if (p.y - max(hip.x + .04, .33 * doze) < res.x) {
    // The legs hang from the hip and spread a little. A new chord makes them paddle.
    vec3 f = vec3(p.x, p.y - hip.x, p.z - hip.y);
    f.x = (f.x - drag * f.y) / (1. - .5 * up * min(f.y, 0.));
    f.x = sign(f.x) * max(abs(f.x) - .07 * doze, 0.);
    float j = clamp(floor(f.x / gap + 3.), 0., 5.);
    f.x -= (j - 2.5) * gap;
    float kick = uVoice[0].x * max(sin(max(uVoice[0].w * 12. - j * .9, 0.)), 0.), leg = hip.z - .05 * kick;
    put(res, pill(f, vec3(0.), vec3(0., -leg, 0.), .036), SKIN);
    f.y += leg;
    f.xy = turn(.07 * (j - 2.5) * doze) * f.xy;
    f.yz = turn(tip + .9 * kick) * f.yz;
    put(res, egg(f - vec3(0., 0., .06), vec3(.1, .06, .145)), TRIM);
  }
  return res;
}`,Po=`
/** A hit holds its pose for a moment and then lets go. */
float hit(int i) { return smoothstep(0., .85, uVoice[i].x); }

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  float kick = hit(0), snare = hit(1), hat = hit(2), perc = hit(3);
  vec4 wind = vec4(uVoice[0].y, uVoice[1].y, uVoice[2].y, uVoice[3].y);
  // Lids shut and sunk down is sleep. Lids shut alone is only a blink.
  float doze = smoothstep(.5, 1., uMind.z) * smoothstep(.04, .11, uPose.x) * (1. - smoothstep(0., .1, uMind.w));
  float boom = kick + doze * (.1 - .08 * sin(uTime * 1.75));

  float r = mix(.45, .61, uForm.x), deep = .38;
  float stand = mix(.04, .22, uForm.y) * (1. - .4 * uForm.x) * (1. - .6 * doze);
  float sy = 1. - (uPose.x > 0. ? .3 : .15) * uPose.x - .16 * snare, sx = 1. / sqrt(max(sy, .3));
  float mid = stand + r * sy, top = mid + r * sy;
  float sway = .2 * uPose.w - .12 * wind.x + .05 * kick;
  vec3 b = p;
  b.y -= .08 * kick;
  b.xy = turn(sway) * b.xy;

  bool pair = uKit.x == 2;
  float wide = mix(.68, 1.02, uForm.z), tall = mix(.36, .18, uForm.z);
  float gap = (pair ? .31 : .36) - .5 * tall + .28 * hat - .07 * wind.z + .06 * kick - .1 * uPose.x - .07 * doze;
  // The hat stays inside the frame, however high it jumps or far it leans.
  vec3 pin = vec3(0., min(top + gap, (uKit.y == 3 ? 2.2 : 2.3) - tall), -.14);
  pin.x = clamp(sway * pin.y, wide - 1.12, 1.12 - wide) - sway * pin.y;

  // From afar, a box around him is all there is to know.
  float reach = top + .33 + .14 * kick + .67 * wind.y;
  float roof = max(reach, pin.y + tall + (uKit.y == 0 ? .15 : .58) + .25 * hat) + .08 * kick + 1.2 * abs(sway);
  float far = max(max(abs(p.x) - 1.2, p.y - roof), max(p.z - max(1.15, sx * (.6 + .62 * boom)), -1.25 - p.z));
  if (far > .25) return vec2(far, 0.);

  // The drum. A kick blows the front skin up like a bubble.
  vec3 q = (b - vec3(0., mid, 0.)) / vec3(sx, sy, sx);
  float scale = min(sx, sy);
  float ring = length(q.xy), hoop = r - .05 + .08 * boom, pane = r - .11 + .16 * boom;
  vec2 drum = vec2(can(q.xzy, hoop + .02, deep + .035, .06), SKIN);
  if (ring - pane < drum.x) drum.x = min(drum.x, egg(q - vec3(0., 0., deep + .03 + .16 * boom), vec3(vec2(pane), .04 + .46 * boom)));
  float gape = 1.05 * perc + .24 * wind.w - .05;
  if (gape > 0.) {
    vec3 l = q - vec3(0., 0., deep + .07 + .62 * boom);
    // The mouth is a lens between two arcs: first a line, then lips, then a shout.
    vec2 lip = pane * vec2(min(.24 + 1.6 * gape, .72), max(.52 * gape, .01));
    float arc = dot(lip, lip) / (2. * lip.y);
    float hole = max(length(vec2(l.x, abs(l.y) + arc - lip.y)) - arc, -l.z - .3) + .03;
    if (-hole > drum.x - .03) drum.y = GUM;
    drum.x = smax(drum.x, -hole, .03);
    l.xy = turn(.3) * l.xy;
    l += vec3(0., .19 * perc, .4 - .43 * perc);
    l.yz = turn(-.35) * l.yz;
    float crease = .013 * (1. - smoothstep(0., .06, abs(l.x))) * smoothstep(-.19, -.05, l.y);
    put(drum, egg(l, vec3(.16, .23, .085) * (.2 + .8 * perc)) + crease, TONGUE);
  }
  if (drum.x * scale < res.x) {
    res = vec2(drum.x * scale, drum.y);
    // Marks are painted by height. Measured from the middle they become rings and a flower.
    float s = min(ring / pane, 1.);
    vec2 slack = q.xy * (r - .11) / pane;
    gRest = uKit.z == 1 || uKit.z == 2 ? vec3(slack.x * 1.4, uKit.z == 1 ? .48 * s : .1 + .72 * s, slack.y * 1.4)
      : vec3(slack.x, slack.y + .6, deep + max(deep - q.z, .07));
  }
  put(res, (length(vec2(ring - hoop, abs(q.z) - deep)) - .075) * scale, TRIM);

  // Left and right are never quite mirror images, so each side is measured on its own.
  for (float side = -1.; side < 2.; side += 2.) {
    vec3 l = vec3(side * p.x, p.yz), a = vec3(side * b.x, b.yz);
    if (max(l.y - .5 - .1 * wind.x, .03 - l.x) < res.x) {
      float lift = side > 0. ? .24 * wind.x : 0.;
      vec3 f = l - vec3(.33, .07 + lift, .3 + lift);
      f.xz = turn(.35 * doze) * f.xz;
      f.yz = turn(2.5 * lift) * f.yz;
      float foot = egg(f, vec3(.26 + .04 * kick, .15, .35));
      if (foot < res.x) { res = vec2(foot, TRIM); gRest = f; }
      float leg = pill(l, vec3(.31, .12 + lift, .12 + lift), vec3(.27, stand + .22, .02), .1);
      if (leg < res.x) { res = vec2(leg, SKIN); gRest = p + vec3(0., .5 - lift, .5); }
    }
    if (max(.26 - .8 * abs(sway) - a.x, a.y - reach) < res.x) {
      float head = mix(.14, .25, uForm.w);
      vec3 from = vec3(r * sx * .94, mid + .14, .02);
      vec3 hand = mix(vec3(.91, mid + r * .5 - .08 * side, .42), vec3(.92, head + .92 * side * sway, .3), doze);
      hand = mix(hand, vec3(.9, top + .75, .8), wind.y) + vec3(0., .14 * kick, wind.y * (1. - wind.y));
      hand = mix(hand, vec3(r * sx * .8 + head * .8, top - .06 + head * .3, .34), snare);
      hand.x = min(hand.x, 1.15 - head - side * sway * hand.y);
      float arm = cone(a, from, hand, .11, .07);
      if (arm < res.x) {
        vec3 bone = hand - from;
        float along = dot(a - from, bone) / dot(bone, bone);
        res = vec2(arm, SKIN); gRest = a - from - bone * along + vec3(0., .4 + .65 * along, .8 * side);
      }
      float mallet = egg(a - hand, vec3(head * (1. + .15 * snare), head * (1. - .2 * snare), head));
      if (mallet < res.x) { res = vec2(mallet, TRIM); gRest = a - hand + side; }
    }
  }

  // A hat that comes down squeezes the eyes out over the rim.
  float stare = .02 * max(hat, perc), sit = top + (pair ? .07 : .04) - .06 * doze;
  float duck = max(sit - pin.y + mix(.26, .18, uForm.z) - (pair ? .11 : 0.) + 1.5 * stare, 0.);
  vec3 e = b - vec3(0., sit - duck, .33 - .2 * doze + 1.4 * duck * (1. - doze));
  if (length(e) - .52 < res.x) {
    vec2 face = vec2(1e3, 0.);
    eyes(face, e, .21 + stare, .2 + stare);
    if (face.x < res.x) { res = face; gRest = e + vec3(0., .75, .35); }
  }

  if (top - .18 - b.y < res.x) {
    vec3 c = b - pin;
    c.xy = turn(.32 * hat * cos(uVoice[2].w * 22.) + .2 * doze) * c.xy;
    c.yz = turn(.1 + mix(.34, .27, uForm.z) * hat) * c.yz;
    vec2 u = vec2(length(c.xz), c.y - tall), run = vec2(wide, .14 * wide * wide - tall);
    u.y += .14 * min(u.x, wide) * min(u.x, wide);
    // Turned grooves, but only in front: on the far side they would fray the outline.
    float plate = length(u - run * clamp(dot(u, run) / dot(run, run), 0., 1.)) - .03 - .0045 * sin(u.x * 38.) * smoothstep(-.05, .4, c.z) * (1. - hat);
    plate = min(plate, length(u - run) - .05);
    plate = smin(plate, egg(c - vec3(0., tall - .03, 0.), vec3(.24, .15, .24)), .1);
    if (plate < res.x) { res = vec2(plate, TRIM); gRest = c; }
    put(res, pill(b, vec3(0., top - .05, -.14), pin + vec3(0., tall, 0.), .035), TRIM);
    topper(res, c - vec3(0., tall + .1, 0.), .85);
  }
  return res;
}`,Lo={chord:zo,pulse:Po,arp:So,bass:Eo,lead:$o,pad:Ao,color:Ro},ee={left:-1.5,right:1.5,bottom:-.2,top:3.1},tt=ee.right-ee.left,st=ee.top-ee.bottom,De=2,Bt=2.5,gt={x:.42,y:.34},bs=`#version 300 es
in vec2 corner;
uniform vec4 uRect; // x, y, width, height in CSS pixels, y down
uniform vec4 uPart; // the same in the texture
uniform vec2 uSize;
out vec2 vUv;
out vec2 vAt;
void main() {
  vAt = uRect.xy + corner * uRect.zw;
  vUv = uPart.xy + corner * uPart.zw;
  vec2 p = vAt / uSize * 2. - 1.;
  gl_Position = vec4(p.x, -p.y, 0., 1.);
}`,Io=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uMap;
uniform vec4 uTint; // a color, and how much of it
out vec4 outColor;
float light(vec4 c) { return dot(c.rgb, vec3(.3, .59, .11)); }
void main() {
  vec4 c = texture(uMap, vUv);
  if (uTint.a == 0.) {
    vec2 px = 1. / vec2(textureSize(uMap, 0));
    vec4 nw = texture(uMap, vUv - px), ne = texture(uMap, vUv + px * vec2(1, -1)),
      sw = texture(uMap, vUv + px * vec2(-1, 1)), se = texture(uMap, vUv + px);
    vec4 l = vec4(light(nw), light(ne), light(sw), light(se));
    float m = light(c), low = min(m, min(min(l.x, l.y), min(l.z, l.w))), high = max(m, max(max(l.x, l.y), max(l.z, l.w)));
    if (high - low > .06 && min(min(nw.a, ne.a), min(sw.a, se.a)) > .99) {
      vec2 way = vec2(l.z + l.w - l.x - l.y, l.x + l.z - l.y - l.w);
      way = clamp(way / (min(abs(way.x), abs(way.y)) + .02), -6., 6.) * px;
      vec4 near = (texture(uMap, vUv - way / 6.) + texture(uMap, vUv + way / 6.)) / 2.;
      vec4 far = near / 2. + (texture(uMap, vUv - way / 2.) + texture(uMap, vUv + way / 2.)) / 4.;
      c = light(far) < low || light(far) > high ? near : far;
    }
  }
  outColor = mix(c, vec4(uTint.rgb, 1.) * c.a, uTint.a);
}`,Co=`#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vAt;
uniform sampler2D uMask;
uniform vec3 uFace, uDone, uTop;
uniform float uPlayed;
uniform vec4 uFeet[8]; // x, half width, how firmly they touch
out vec4 outColor;
void main() {
  vec3 m = texture(uMask, vUv).rgb;
  if (m.g < .004) discard;
  float front = clamp(m.r / m.g, 0., 1.), back = m.b / m.g;
  vec3 top = uTop * mix(1., .95, back);
  float dark = 0.;
  for (int i = 0; i < 8; i++) {
    float x = (vAt.x - uFeet[i].x) / max(uFeet[i].y, 1.), z = (back - .42) / .5;
    dark = max(dark, uFeet[i].z * exp(-x * x * x * x - z * z * 1.4));
  }
  top *= mix(vec3(1.), uFace * .75 + .12, dark * .8);
  vec3 face = mix(uDone, uFace, smoothstep(uPlayed - .6, uPlayed + .6, vAt.x));
  outColor = vec4(mix(top, face, front), 1.) * m.g;
}`;class qo{constructor(e,t){p(this,"gl");p(this,"bodies",new Map);p(this,"letter");p(this,"sprite");p(this,"atlas");p(this,"lines",[]);p(this,"parallel",null);p(this,"detail",1);p(this,"width",0);p(this,"height",0);p(this,"dpr",1);this.canvas=e;const i=e.getContext("webgl2",{antialias:!1,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0}),s=i==null?void 0:i.getExtension("WEBGL_debug_renderer_info");if(!i||s&&/swiftshader|llvmpipe|basic render/i.test(i.getParameter(s.UNMASKED_RENDERER_WEBGL)))throw new Error("No fast WebGL 2");this.gl=i,e.addEventListener("webglcontextlost",o=>o.preventDefault()),e.addEventListener("webglcontextrestored",()=>{this.setup(),t()}),this.setup()}setup(){const{gl:e}=this;this.lines=[],this.parallel=e.getExtension("KHR_parallel_shader_compile"),this.bodies=new Map(Object.entries(Lo).map(([t,i])=>[t,this.compile(wo,Mo+i+To)])),this.letter=this.compile(bs,Co),this.sprite=this.compile(bs,Io),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),this.atlas={texture:this.blank(),frame:e.createFramebuffer(),width:0,height:0}}compile(e,t){const{gl:i}=this,s=i.createProgram();for(const[n,a]of[[i.VERTEX_SHADER,e],[i.FRAGMENT_SHADER,t]]){const l=i.createShader(n);i.shaderSource(l,a),i.compileShader(l),i.attachShader(s,l)}i.bindAttribLocation(s,0,"corner"),i.linkProgram(s);const o=new Map;return{program:s,ready:!1,warm:!1,at:n=>(o.has(n)||o.set(n,i.getUniformLocation(s,n)),o.get(n))}}usable(e){var i;const{gl:t}=this;if(e.ready)return!0;if(this.parallel&&!t.getProgramParameter(e.program,this.parallel.COMPLETION_STATUS_KHR))return!1;if(!t.getProgramParameter(e.program,t.LINK_STATUS)){if(t.isContextLost())return!1;const s=(i=t.getAttachedShaders(e.program))==null?void 0:i.map(o=>t.getShaderInfoLog(o));throw new Error(`Stage shader: ${t.getProgramInfoLog(e.program)} ${s}`)}return e.ready=!0}can(e){return this.bodies.get(e).warm}get lost(){return this.gl.isContextLost()}get complete(){return!this.lost&&[...this.bodies.values()].every(e=>e.warm)}get legible(){return this.usable(this.letter)&&this.usable(this.sprite)}prepare(){const{gl:e}=this,t=[...this.bodies.values()].find(i=>!i.warm&&this.usable(i));t&&(this.reserve(1,1),e.bindFramebuffer(e.FRAMEBUFFER,this.atlas.frame),e.viewport(0,0,1,1),e.disable(e.BLEND),e.useProgram(t.program),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.enable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,null),t.warm=!0)}blank(){const{gl:e}=this,t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),t}resize(e,t){this.dpr=Math.min(Bt,devicePixelRatio),this.width=e,this.height=t,this.canvas.width=Math.round(e*this.dpr),this.canvas.height=Math.round(t*this.dpr),this.canvas.style.width=e+"px",this.canvas.style.height=t+"px"}bake(e,t,i,s,o){var d;const{gl:n,dpr:a}=this,l=document.createElement("canvas");l.width=Math.ceil((i+2*De)*a),l.height=Math.ceil((s+o)*a);const c=l.getContext("2d");c.fillRect(0,0,l.width,l.height);const f=Math.ceil(o*Math.min(a,1.5));for(const m of t){const y=new Path2D(m.path);for(let v=f;v>=0;v--)c.setTransform(a,0,0,a,(m.x+De)*a,(o-o*v/f)*a),c.fillStyle=v?`rgb(0 255 ${Math.round(255*v/f)})`:"rgb(255 255 0)",c.fill(y,"evenodd")}const h=((d=this.lines[e])==null?void 0:d.texture)??this.blank();n.bindTexture(n.TEXTURE_2D,h),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,l),this.lines[e]={texture:h,width:l.width/a,height:l.height/a}}pose(e,t,i){const{gl:s}=this,{program:o,at:n}=this.bodies.get(e.role),{look:a}=e;s.useProgram(o),s.uniform4f(n("uWindow"),ee.left,ee.bottom,ee.right,ee.top),s.uniform1f(n("uPx"),1/i),s.uniform1f(n("uTime"),e.clock),s.uniform1f(n("uYaw"),e.yaw),s.uniform2f(n("uDim"),e.dim,e.shade),s.uniform4fv(n("uPose"),e.pose),s.uniform4fv(n("uMind"),e.mind),s.uniform4fv(n("uForm"),a.form),s.uniform4i(n("uKit"),a.eyes,a.topper,a.pattern,a.finish),s.uniform4fv(n("uVoice[0]"),e.notes),s.uniform3fv(n("uSkin"),a.skin),s.uniform3fv(n("uTrim"),a.trim),s.uniform3fv(n("uGum"),t.gum),s.uniform3fv(n("uWall"),t.wall),s.uniform3fv(n("uFloor"),t.floor),s.drawArrays(s.TRIANGLE_STRIP,0,4)}reserve(e,t){const{gl:i,atlas:s}=this;s.width>=e&&s.height>=t||(s.width=Math.max(s.width,e),s.height=Math.max(s.height,t),i.bindTexture(i.TEXTURE_2D,s.texture),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,s.width,s.height,0,i.RGBA,i.UNSIGNED_BYTE,null),i.bindFramebuffer(i.FRAMEBUFFER,s.frame),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,s.texture,0))}model(e,t){const{gl:i,atlas:s}=this;if(!e.length)return;const o=Math.max(1,...e.map(c=>c.unit*Math.max(1,c.scale)))*this.detail,n=Math.ceil(o*tt)+De,a=Math.ceil(o*st)+De,l=Math.min(e.length,Math.max(1,Math.floor(4096/n)));this.reserve(l*n,Math.ceil(e.length/l)*a),i.bindFramebuffer(i.FRAMEBUFFER,s.frame),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),i.disable(i.BLEND),e.forEach((c,f)=>{if(!this.can(c.role))return;const h=Math.min(o,c.unit*c.scale*this.detail),d={x:f%l*n,y:Math.floor(f/l)*a,w:h*tt,h:h*st};i.viewport(d.x,d.y,Math.ceil(d.w),Math.ceil(d.h)),this.pose(c,t,h),c.tile=d}),i.enable(i.BLEND),i.bindFramebuffer(i.FRAMEBUFFER,null)}begin(){const{gl:e}=this;e.viewport(0,0,this.canvas.width,this.canvas.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)}shadows(e,t){this.players(e,t.shadow)}players(e,t){const{gl:i,sprite:s,atlas:o}=this;if(!(!e.length||!this.usable(s))){i.useProgram(s.program),i.uniform2f(s.at("uSize"),this.width,this.height),i.uniform4f(s.at("uTint"),...t??[0,0,0],t?1:0),i.bindTexture(i.TEXTURE_2D,o.texture);for(const{tile:n,x:a,y:l,unit:c,scale:f,lift:h,give:d,role:m,front:y,floor:v}of e){if(!n||!this.can(m))continue;y?i.disable(i.SCISSOR_TEST):(i.enable(i.SCISSOR_TEST),i.scissor(0,Math.round((this.height-v)*this.dpr),this.canvas.width,this.canvas.height));const b=c*f,k=t?c*(y?1:.6):0;i.uniform4f(s.at("uRect"),a+ee.left*b+gt.x*k,l+d-h*c-ee.top*b+gt.y*k,tt*b,st*b),i.uniform4f(s.at("uPart"),n.x/o.width,(n.y+n.h)/o.height,n.w/o.width,-n.h/o.height),i.drawArrays(i.TRIANGLE_STRIP,0,4)}i.disable(i.SCISSOR_TEST)}}row(e,t,i,s){const{gl:o,letter:n,dpr:a}=this,l=this.lines[e];if(!l||!this.usable(n))return;o.useProgram(n.program),o.bindTexture(o.TEXTURE_2D,l.texture),o.uniform2f(n.at("uSize"),this.width,this.height),o.uniform3fv(n.at("uFace"),s.face),o.uniform3fv(n.at("uDone"),s.done),o.uniform3fv(n.at("uTop"),s.top),o.uniform1f(n.at("uPlayed"),t.played);const c=new Float32Array(32);i.slice(0,8).forEach((d,m)=>{c.set([d.x,d.manner.room*.36*d.unit*d.scale,Math.max(0,1-d.air*1.6),0],m*4)}),o.uniform4fv(n.at("uFeet[0]"),c),o.enable(o.SCISSOR_TEST),o.scissor(0,Math.round((this.height-t.baseline)*a),this.canvas.width,this.canvas.height);const f=t.tall/t.height,h=t.baseline-(t.height+t.depth)*f;t.letters.forEach((d,m)=>{o.uniform4f(n.at("uRect"),t.left+d.x-1,h+t.drop[m],d.width+2,l.height*f),o.uniform4f(n.at("uPart"),(d.x+De-1)/l.width,0,(d.width+2)/l.width,1),o.drawArrays(o.TRIANGLE_STRIP,0,4)}),o.disable(o.SCISSOR_TEST)}portrait(e,t,i){const{gl:s}=this,o=Math.round(i*tt),n=Math.round(i*st),a=this.blank(),l=s.createFramebuffer();s.texImage2D(s.TEXTURE_2D,0,s.RGBA,o,n,0,s.RGBA,s.UNSIGNED_BYTE,null),s.bindFramebuffer(s.FRAMEBUFFER,l),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,a,0),s.viewport(0,0,o,n),s.disable(s.BLEND),this.pose(e,t,i),s.enable(s.BLEND);const c=new Uint8Array(o*n*4);s.readPixels(0,0,o,n,s.RGBA,s.UNSIGNED_BYTE,c),s.bindFramebuffer(s.FRAMEBUFFER,null),s.deleteFramebuffer(l),s.deleteTexture(a);const f=new ImageData(o,n);for(let d=0;d<n;d++)for(let m=0;m<o;m++){const y=((n-1-d)*o+m)*4,v=(d*o+m)*4,b=c[y+3];for(let k=0;k<3;k++)f.data[v+k]=b?c[y+k]*255/b:0;f.data[v+3]=b}const h=document.createElement("canvas");return h.width=o,h.height=n,h.getContext("2d").putImageData(f,0,0),h}}const it=1200,Ue=1500,le=60,te=1.5,No={chord:.17,pulse:-.02,arp:.05,bass:.13,lead:.3,pad:1.2,color:.05},Dt=r=>`rgb(${r.map(e=>Math.round(e*255)).join(" ")})`;function Ut(r,e){const t=document.createElement("canvas");return t.width=r,t.height=e,t.getContext("2d")}function Ho(r,e){const{role:t}=r,i={now:0,asleep:!1,stirred:!1,listening:!1};r.settle(i);const s=t==="chord"?[[60,1],[64,1],[67,1],[71,1]]:t==="arp"?[[60,.3],[62,.84],[65,.92],[68,1]]:[[60,.3],[68,1]];for(const[n,a]of s)r.hear({role:t,sound:"sd",midi:n,time:a,duration:2,live:!1});const o={x:e*r.unit,y:-me[t].brow*r.unit};for(let n=.1;n<1+No[t];n+=1/60)r.update({...i,now:n,pointer:o},1/60)}function Fo({letters:r,width:e,height:t},i,s,o){const n=Ut(e*te,(t+i)*te),a=r.map(h=>new Path2D(h.path)),l=(h,d)=>{n.fillStyle=Dt(h),a.forEach((m,y)=>{n.setTransform(te,0,0,te,r[y].x*te,(i-d)*te),n.fill(m,"evenodd")})};for(let h=i;h>0;h-=1/te)l(s.top,h);n.globalCompositeOperation="source-atop";const c=s.top.map((h,d)=>h*(s.face[d]*.75+.12)),f=n.createRadialGradient(0,0,0,0,0,1);[.8,.72,0].forEach((h,d)=>f.addColorStop([0,.55,1][d],Dt(c).replace(")",` / ${h})`)));for(const h of o)n.setTransform(h.reach*te,0,0,i*.62*te,h.x*te,(i+h.y)*te),n.fillStyle=f,n.fillRect(-1,-1,2,2);return n.globalCompositeOperation="source-over",l(s.face,0),n.canvas}async function _o(r,e){const{moodName:t,voicing:i,key:s,tempo:o}=at(r).getPiece(),n=ne[t],a=Kt(t),{word:l}=r,{lines:c}=Ps(t,l),f=Ke(t,r.seed,i),h=Ut(it*te,Ue*te),d=it-2*le;h.scale(te,te),h.fillStyle=n.wall,h.fillRect(0,0,it,Ue);const m=I=>h.font=`700 ${I}px 'Familjen Grotesk', sans-serif`,y=Fe(r.seed);h.fillStyle=n.ink,m(100),m(Math.min(112,100*d/h.measureText(y).width)),h.fillText(y,le-5,le+78),m(36),h.textAlign="right";const[v,b]=s.root,k=v+(b==="#"?" sharp":b?" flat":"");h.fillText(`${l?`Endless ${n.name}`:"Live and endless"} in ${k} ${s.scaleType}, ${o} BPM`,it-le,Ue-le-4);const w=(I,H,T,C=[])=>h.drawImage(Fo(I,T,a,C),le,H-T,I.width,I.height+T);w({letters:ut("thang",168,40),width:168,height:40},Ue-le-40,9);const g=le+110,x=(Ue-le-96-g)/2,{groups:S,tall:A,unit:$,depth:L}=mt(dt(i),2,d,x),E=[(ee.right-ee.left)*$,(ee.top-ee.bottom)*$],q=[];for(const[I,H]of S.entries()){const T={letters:ut(c[I],d,A),width:d,height:A},C=g+(I+1)*x-A,K={ground:T,face:C,band:[]};for(const[B,X]of qs(H,T,$,le/2)){const R=new Ot(B,f.get(B));R.clock=X,Ho(R,(d/2-X)/d),R.x=le+X,R.y=C-L*.42+pt(T.letters,X,A),K.band.push({player:R,picture:await e(R,a,$*te)})}q.push(K)}const _=(I,{x:H,y:T,lift:C},K=0)=>h.drawImage(I,H+(ee.left+gt.x*K)*$,T-(ee.top+C-gt.y*K)*$,...E);for(const{player:I,picture:H}of q.flatMap(T=>T.band)){const T=Ut(H.width,H.height);T.drawImage(H,0,0),T.globalCompositeOperation="source-in",T.fillStyle=Dt(a.shadow),T.fillRect(0,0,H.width,H.height),_(T.canvas,I,1)}for(const{ground:I,face:H,band:T}of q){w(I,H,L,T.filter(({player:C})=>C.air<.3).map(({player:{x:C,y:K,manner:B}})=>({x:C-le,y:K-H,reach:B.room*.42*$})));for(const{player:C,picture:K}of T)_(K,C)}return h.canvas}const{max:Re,min:be,abs:Ee,exp:xs,round:fe}=Math,Ie=(r,e,t)=>Re(e,be(t,r)),ks=110,Pt=8,Oo=18e4,Bo=6e4,Do=Vt([{path:"M0 0H15V5L7.5 11H15V16H0V11L7.5 5H0z",x:0}],15,16,4).repeat(2);function Kt(r){const{wall:e,face:t,top:i,gum:s,done:o}=ne[r],n=Qe(e).map(a=>a*(.7+.2*a));return{wall:Ve(e),floor:Ve(i),gum:Ve(s),face:Qe(t),done:Qe(o),top:Qe(i),shadow:n}}class Uo{constructor(e,t){p(this,"renderer");p(this,"players",[]);p(this,"shelves",[]);p(this,"buttons",new Map);p(this,"paint");p(this,"scene");p(this,"unit",new xe(0,130,22));p(this,"calm",matchMedia("(prefers-reduced-motion: reduce)"));p(this,"pointer");p(this,"star");p(this,"stirred",!1);p(this,"stirredAt",0);p(this,"hovered",-1);p(this,"fingers",new Map);p(this,"frame",0);p(this,"last",0);p(this,"heard",0);p(this,"hush",0);p(this,"pace",new mo);p(this,"detail",1);p(this,"width",0);p(this,"height",0);p(this,"cast");p(this,"target",100);p(this,"groups",[]);p(this,"risen",!1);p(this,"open",!1);p(this,"since",0);p(this,"resized",!1);p(this,"seen",!0);p(this,"busy",!1);p(this,"nod");p(this,"restful",!1);p(this,"lit",!1);p(this,"voice");p(this,"snoring",!1);p(this,"darkroom",Promise.resolve());p(this,"canvas",document.createElement("canvas"));p(this,"draw",e=>{this.frame=0;try{this.show(e)}catch(t){console.error(t),this.simplify()}});this.host=e,this.direction=t;const{canvas:i}=this;i.setAttribute("aria-hidden","true"),this.cast=document.createElement("div"),this.cast.className="cast",this.cast.setAttribute("role","group"),this.cast.setAttribute("aria-label","The band"),e.prepend(i,this.cast);try{this.renderer=new qo(i,()=>this.layout(!0))}catch{this.simplify()}new ResizeObserver(()=>{if(!this.renderer)return this.layout();this.resized||(this.resized=e.clientWidth!==this.width||e.clientHeight!==this.height),this.invalidate()}).observe(e),new IntersectionObserver(n=>{this.seen=n[n.length-1].isIntersecting,this.invalidate()}).observe(e);let s;const o=()=>{clearTimeout(s),s=setTimeout(()=>{var n;(n=this.renderer)!=null&&n.lost&&!document.hidden&&this.simplify()},5e3)};i.addEventListener("webglcontextlost",o),document.addEventListener("visibilitychange",o),this.calm.addEventListener("change",()=>this.pose()),li(n=>this.hear(n)),this.listen()}simplify(){this.renderer=void 0,this.canvas.remove(),this.host.classList.add("plain"),this.layout(!0)}get still(){return this.calm.matches}get asleep(){return!["loading","playing","listening"].includes(this.scene.status)}up(e){const{part:t,status:i,progress:s}=this.scene;return t.roles.has(e)||i==="listening"||!s&&this.asleep}light(e){e!==this.lit&&this.host.classList.toggle("lit",this.lit=e)}update(e){const t=this.scene;this.scene=e,this.stirredAt=performance.now(),this.restful=!1;const i=(t==null?void 0:t.mood)!==e.mood;i&&(this.paint=Kt(e.mood),this.players=[]),i||t.seed!==e.seed?this.recast(i,!!t):t.voicing!==e.voicing&&this.dress(),i?this.layout(!0):t.word!==e.word&&this.layout(!1,!0);const s=(t==null?void 0:t.status)!==e.status;if(s&&(e.status==="ready"||e.status==="listening"))for(const o of this.players)o.forget();for(const o of this.players){if(o.leaving)continue;const{role:n,active:a,muted:l,silenced:c,level:f}=o,{solo:h}=e.mix;s&&e.status==="loading"&&o.greet(),o.active=this.up(n),o.muted=e.mix.muted.includes(n)&&h!==n,o.silenced=!He(e.mix,n),o.level=(e.mix.levels[n]??100)/100,(s||a!==o.active||l!==o.muted||c!==o.silenced||f!==o.level)&&(o.posed=!1);const d=this.buttons.get(n),m=String(He(e.mix,n)>0);d.getAttribute("aria-pressed")!==m&&d.setAttribute("aria-pressed",m),d.classList.toggle("up",o.active)}this.still&&(i||t.seed!==e.seed||t.status!==e.status||t.mix!==e.mix||t.voicing!==e.voicing||t.part.roles!==e.part.roles||Ee(t.progress-e.progress)>.004)?this.invalidate():!this.still&&!this.frame&&this.invalidate(),this.still&&Ee(((t==null?void 0:t.progress)??0)-e.progress)<=.004&&t&&(e.progress=t.progress),(this.still||!this.renderer)&&this.light(e.status==="playing"&&e.part.peak)}stir(e){clearTimeout(this.nod),e&&(this.nod=setTimeout(()=>this.stir(!1),5e3)),this.stirred=e,this.restful=!1,this.host.classList.toggle("stirred",e),this.pose()}pose(){for(const e of this.players)e.posed=!1;this.invalidate()}recast(e,t){const{scene:i}=this;if(!i)return;const s=Ke(i.mood,i.seed,i.voicing);this.renderer||(this.players=[]),this.players.forEach((a,l)=>{a.leaving||a.leave(l*.035)});const o=dt(i.voicing);o.forEach((a,l)=>{const c=new Ot(a,s.get(a));c.active=this.up(a),c.enter((t?e?.55:.3:.05)+l*.07),this.players.push(c)}),this.star=void 0;const n=this.cast.contains(document.activeElement)?document.activeElement.dataset.role:void 0;this.cast.replaceChildren(...o.map((a,l)=>{const c=document.createElement("button");c.className="thang",c.dataset.role=a;const{name:f}=this.direction.title(a);return c.setAttribute("aria-label",f),c.innerHTML=`<span>${f}</span><i style="--turn:${l}">${Do}</i>`,this.buttons.set(a,c),c})),n&&(this.cast.querySelector(`[data-role=${n}]`)??this.cast.querySelector("button")).focus({preventScroll:!0}),this.place(!t||e)}dress(){const{scene:e}=this;if(!e)return;const t=Ke(e.mood,e.seed,e.voicing);for(const i of this.players)i.leaving||(i.look=t.get(i.role)??i.look)}hear(e){var t;(t=this.players.find(i=>i.role===e.role&&!i.leaving))==null||t.hear(e)}layout(e=!1,t=!1){const{scene:i,renderer:s,host:o}=this;if(!i||!o.clientWidth)return;const n=getComputedStyle(o),a=o.clientWidth,l=o.clientHeight,c=parseFloat(n.paddingLeft),f=parseFloat(n.paddingTop),h=a-c-parseFloat(n.paddingRight),d=e||a!==this.width||!this.shelves.length;this.width=a,this.height=l,this.stirredAt=performance.now(),s==null||s.resize(a,Re(l,innerHeight));const m=dt(i.voicing),y=bo(m,h,l-f+(parseFloat(n.getPropertyValue("--notice"))||0),d?1:this.shelves.length),v=(l-f)/y,{groups:b,unit:k,depth:w,...g}=mt(m,y,h,v),x=s?g.tall:v-50,{line:S,lines:A}=Ps(i.mood,i.word),$=b.length>1?A:[S];d&&(this.unit.value=k),this.target=k,this.detail=be(2,devicePixelRatio,Math.sqrt(Oo/Re(1,m.length))/k);let L=0;const E=this.shelves;this.shelves=$.map((q,_)=>{const I=ut(q,h,x),H=l-(b.length-1-_)*v,T=E.length===$.length?E[_]:void 0,C={letters:I,first:L,left:c,width:h,height:x,depth:w,keys:I.map((K,B)=>T!=null&&T.keys[B]&&!e?T.keys[B]:new xe(e?x+w:0,420,21)),delay:I.map((K,B)=>e?(E.length?.16:0)+.045*(L+B):(T==null?void 0:T.delay[B])??0),tall:new xe(d||!T?x:T.tall.value,150,21),baseline:new xe(d||!T?H:T.baseline.value,150,21),to:{tall:x,baseline:H}};return L+=I.length,t&&C.keys.forEach((K,B)=>{K.velocity+=k*5,C.delay[B]=.035*(C.first+B)}),s==null||s.bake(_,I,h,x,w),C}),s||(o.querySelectorAll(".sign").forEach(q=>q.remove()),this.shelves.forEach(({letters:q,to:_})=>{o.insertAdjacentHTML("beforeend",Vt(q,h,x,fe(w))),o.lastElementChild.style.cssText=`left:${c}px;top:${_.baseline-x-fe(w)}px`})),this.groups=b,this.place(d),this.invalidate()}place(e){const{shelves:t,target:i}=this;t.length&&this.groups.forEach((s,o)=>{const n=t[o];for(const[a,l]of qs(s,n,i,n.left)){const{room:c,height:f,nap:h}=me[a],d=pt(n.letters,l,n.height);for(const b of this.players)b.role===a&&(b.row=o,b.slot=l,(e||!b.placed)&&(b.x=n.left+l,b.sink=d/n.height),b.placed=!0);const m=this.buttons.get(a);if(!m)continue;const y=be(c*i,n.width/s.length),v=this.renderer?f*i:44;m.style.cssText=`width:${fe(y)}px;height:${fe(v)}px;transform:translate(${fe(n.left+l-y/2)}px,${fe(n.to.baseline-n.height-n.depth*.4+d-v)}px);--mouth:${fe((h+.42)*i)}px;--size:${Ie(i/100,.45,1.3).toFixed(2)}`}})}invalidate(){!this.frame&&this.renderer&&(this.seen||!this.renderer.complete)&&(this.frame=requestAnimationFrame(this.draw))}show(e){const{renderer:t,scene:i}=this;if(!t||t.lost||!i)return;const{asleep:s}=this,{status:o,part:n,next:a,bar:l}=i,c=e-this.last,f=this.resized||t.dpr!==be(Bt,devicePixelRatio);if(!f&&this.restful&&e-this.stirredAt>Bo)return;const h=!t.complete;if((!this.still||h)&&this.invalidate(),!t.legible||!this.still&&this.open&&c<(this.restful?47:9.5))return;f&&(this.resized=!1,this.layout()),this.last=e,this.since||(this.since=e),!this.still&&!s&&!h&&!this.busy&&this.pace.tick(c),this.busy=!1,t.detail=this.detail*(this.still?1:this.pace.share);const d=be(.05,c/1e3),m=pi();this.hush=m===this.heard?this.hush+d:0,this.heard=m;const y=o==="playing",v=yt()-(qe()-m)/l,b=v<n.at?n:a;this.still||this.light(y&&(n.peak&&v>=n.at||!!(a!=null&&a.peak)&&v>=a.at));const k={now:m,silent:this.hush>.1,beat:y?v*4:void 0,next:y&&b?{...b,in:(b.at-v)*l}:void 0,asleep:s,stirred:this.stirred,listening:o==="listening",voice:this.voice,pointer:this.pointer&&e-this.pointer.at<3500?this.pointer:void 0,star:this.soloist(e)};this.unit.to(this.target,d),this.still&&(this.unit.value=this.target);for(const E of this.players){if(E.unit=this.unit.value,!this.open||!t.can(E.role))continue;const q=i.mix.solo,_=q&&q!==E.role&&!E.leaving?.5:0;this.still?(E.posed||E.settle(k),E.shade=_):(E.update(k,d),E.shade+=(_-E.shade)*(1-xs(-d/.15)))}this.players=this.players.filter(E=>!E.gone);let w=!1;const g=Ie(i.progress,0,1)*this.shelves.length,x=new Set([...this.fingers.values()].map(E=>E.key)),S=this.shelves.map((E,q)=>{var Ae;const{letters:_,keys:I,delay:H,height:T,depth:C,first:K,left:B}=E,X=this.players.filter(V=>V.row===q);for(const V of X){if(V.thud&&!this.still){const J=_.findIndex(ue=>V.x-B<=ue.x+ue.width+2);J>=0&&(I[J].velocity+=V.thud*this.unit.value*1.35)}V.thud=0}const R=_.map((V,J)=>{const ue=K+J;if(this.still)return 0;H[J]-=d;const ve=x.has(ue)?this.unit.value*.13:this.hovered===ue?-this.unit.value*.035:0;return(H[J]>0||Ee(I[J].value-ve)>1||Ee(I[J].velocity)>5)&&(w=!0),H[J]>0?I[J].value:I[J].value>T?I[J].to(ve,d):Ie(I[J].to(ve,d),-C*1.5,Re(C*1.6,I[J].value-1))}),N=this.still?1:d,Z=this.still?E.to.tall:E.tall.to(E.to.tall,N),se=this.still?E.to.baseline:E.baseline.to(E.to.baseline,N),re=Z/T,de=this.still?1:1-xs(-d/.12);for(const V of X){V.x+=(B+V.slot-V.x)*de,V.sink+=(pt(_,V.slot,T)/T-V.sink)*de;const J=V.x-B,ue=_.findIndex(ve=>J<=ve.x+ve.width+2);V.give=R[ue]??0,V.floor=se-(T-(((Ae=_[ue])==null?void 0:Ae.hem)??T))*re,V.y=se-(T+C)*re+(V.sink*T+C*.58)*re}return{shelf:E,crew:X,row:{letters:_,height:T,depth:C,left:B,baseline:se,tall:Z,drop:R,played:B+E.width*Ie(g-q,0,1)}}}),A=this.open?this.players.filter(E=>t.can(E.role)):[];t.model(A,this.paint),t.begin(),t.shadows(A,this.paint),S.forEach(({crew:E,row:q},_)=>{const I=E.filter(H=>H.front);t.players(E.filter(H=>!H.front)),t.row(_,q,I,this.paint),t.players(I)}),this.risen||(this.risen=!w||e-this.since>1200),h&&(this.still||this.risen)&&t.prepare(),!this.open&&(!h||e-this.since>4e3)&&(this.open=!0,this.invalidate());const $=this.open?be(1,...this.players.map(E=>E.slumber)):0;this.restful=s&&!this.still&&!h&&!w&&!this.stirred&&$>.97;const L=s&&(this.still?!h:$>.6);L!==this.snoring&&this.host.classList.toggle("snoring",this.snoring=L),L&&this.cast.style.setProperty("--night",`${(e/1e3).toFixed(2)}s`)}develop(e,t=()=>!0){const i=this.darkroom.then(async()=>{var s;do{if(!this.renderer||!t())throw new Error("Nobody is looking any more");await new Promise(requestAnimationFrame)}while(!((s=this.renderer)!=null&&s.complete));return this.busy=!0,e()});return this.darkroom=i.catch(()=>{}),i}sketch(e){const[t,i]=ne[e].star,s=[...Ke(e,i,{[t]:{sound:"",gain:1}})];return Promise.all([!1,!0].map(o=>this.develop(()=>this.picture(e,s,104,84,o))))}photograph(e,t){return this.develop(()=>{const{moodName:i,voicing:s}=at(e).getPiece();return this.picture(i,[...Ke(i,e.seed,s)],512,100,!0)},t)}poster(e){return this.renderer&&_o(e,(t,i,s)=>this.develop(()=>this.renderer.portrait(t,i,s)))}picture(e,t,i,s,o){const a=document.createElement("canvas");a.width=i*2,a.height=s*2;const l=a.getContext("2d"),c=t.reduce((d,[m])=>d+me[m].room,0),f=be((i-4)/c,s/(Re(...t.map(([d])=>me[d].tall))+.25));let h=(i-c*f)/2;return t.forEach(([d,m],y)=>{const v=new Ot(d,m);v.clock=y*7,v.settle({now:0,asleep:!o,stirred:!1,listening:!1});const b=this.renderer.portrait(v,Kt(e),f*2),k=me[d].room*f;l.drawImage(b,fe((h+k/2+ee.left*f)*2),a.height-b.height),h+=k}),a}soloist(e){const{players:t,scene:i,star:s}=this,o=i==null?void 0:i.mix.solo;if(o)return t.find(a=>a.role===o);if(s&&t.includes(s.player)&&e-s.since<1600)return s.player;const n=["lead","color","arp","chord"].map(a=>t.find(l=>l.role===a&&l.active&&l.sounding&&!l.muted)).find(Boolean);return this.star=n&&{player:n,since:e},n}keyAt(e,t){for(const{letters:i,left:s,first:o,height:n,depth:a,to:l}of this.shelves){if(t>l.baseline||t<l.baseline-n-a)continue;const c=e-s,f=1+n*.02,h=i.findIndex(d=>c>=d.x-f&&c<=d.x+d.width+f);if(h>=0)return o+h}return-1}listen(){const{host:e,cast:t,direction:i}=this,s=g=>{const x=e.getBoundingClientRect();return{x:g.clientX-x.left,y:g.clientY-x.top}};for(const g of["pointermove","pointerdown","keydown","focus"])addEventListener(g,()=>{var x;this.stirredAt=performance.now(),(!this.still||((x=this.renderer)==null?void 0:x.dpr)!==be(Bt,devicePixelRatio))&&this.invalidate()},{passive:!0});addEventListener("pointermove",g=>{const{x,y:S}=s(g);this.pointer=S<this.height+300?{x,y:S,at:performance.now()}:void 0},{passive:!0});const{fingers:o}=this,n=g=>{clearTimeout(g.doubt);const x=g.doubt?performance.now()-g.at:0;g.doubt=void 0,g.key>=0&&i.press(g.key,x)},a=g=>{clearTimeout(g.doubt),g.doubt=setTimeout(n,ks,g)},l=g=>{g>=0&&![...o.values()].some(x=>x.key===g&&!x.doubt)&&i.release(g)},c=(g,x)=>{const S=o.get(g);S&&(o.delete(g),S.doubt&&x&&n(S),clearTimeout(S.doubt),S.doubt||l(S.key))},f=(g,x)=>{if(!g||g.key===x)return;const S=g.key;g.key=x,!g.doubt&&(l(S),n(g))},h=g=>{const{x,y:S}=s(g),A=g.target.closest("button, a, input")?-1:this.keyAt(x,S);this.hovered=g.pointerType==="mouse"?A:-1,e.classList.toggle("playable",A>=0);const $=o.get(g.pointerId);if($!=null&&$.doubt){const L=Ee(S-$.y),E=Ee(x-$.x);if(L>Re(Pt,E))return c(g.pointerId,!1);E>Pt?n($):L>Pt/2&&performance.now()-$.at<ks*2&&a($)}if(g.type==="pointerdown"){if(A<0||g.button)return;const L={key:A,x,y:S,at:performance.now()};o.set(g.pointerId,L),g.pointerType==="touch"?a(L):n(L)}else f($,A)};e.addEventListener("pointerdown",h),e.addEventListener("pointermove",h),e.addEventListener("pointerleave",g=>{this.hovered=-1,f(o.get(g.pointerId),-1)}),addEventListener("pointerup",g=>c(g.pointerId,!0)),addEventListener("pointercancel",g=>c(g.pointerId,!1));const d=()=>{for(const g of[...o.keys()])c(g,!1)};addEventListener("blur",d),e.addEventListener("contextmenu",g=>{g.pointerType==="touch"?g.preventDefault():d()});let m;const y=g=>{const x=g.dataset.role,{name:S,sound:A}=i.title(x),{mix:$}=this.scene,L=g.firstElementChild;L.textContent=m!=null&&m.moved?`${S} ${$.levels[x]??100}%`:`${S} · ${$.solo===x?"solo":He($,x)?A:$.solo?"silent":"muted"}`,L.style.marginLeft="";const{left:E,right:q}=L.getBoundingClientRect();L.style.marginLeft=`${fe(Re(6-E,0)+be(e.clientWidth-6-q,0))}px`},v=g=>g.target.closest(".thang");for(const g of["pointerover","focusin"])t.addEventListener(g,x=>{const S=v(x);S&&y(S)});for(const g of["pointerout","focusout"])t.addEventListener(g,x=>{const S=v(x);if(!S||S.matches(":hover, :focus"))return;const A=S.firstElementChild;A.textContent=i.title(S.dataset.role).name,A.style.marginLeft=""});t.addEventListener("pointerdown",g=>{var A;const x=v(g);if(!x||g.button||g.pointerType==="touch")return;const S=x.dataset.role;m={role:S,y:g.clientY,level:((A=this.scene)==null?void 0:A.mix.levels[S])??100,moved:!1,button:x},x.setPointerCapture(g.pointerId)}),t.addEventListener("pointermove",g=>{if(!m)return;if(!g.buttons)return k();const x=m.y-g.clientY;Ee(x)>5&&(m.moved=!0),m.moved&&(i.level(m.role,fe(Ie(m.level+x/this.target*70,0,150))),y(m.button))});let b=!1;const k=()=>{b=!!(m!=null&&m.moved);const g=m==null?void 0:m.button;m=void 0,g&&y(g)};t.addEventListener("pointerup",k),t.addEventListener("pointercancel",k);let w;t.addEventListener("click",g=>{var S;const x=v(g);g.detail<2&&(w=(S=this.scene)==null?void 0:S.mix.solo),x&&!b&&i.toggle(x.dataset.role),x&&y(x),b=!1}),t.addEventListener("dblclick",g=>{const x=v(g);if(!x)return;const S=x.dataset.role;S!==w&&i.solo(S),y(x)}),t.addEventListener("keydown",g=>{var $,L;const x=v(g);if(!x||g.key!=="ArrowUp"&&g.key!=="ArrowDown")return;g.preventDefault();const S=x.dataset.role;i.level(S,Ie(((($=this.scene)==null?void 0:$.mix.levels[S])??100)+(g.key==="ArrowUp"?5:-5),0,150));const A=`${i.title(S).name} ${((L=this.scene)==null?void 0:L.mix.levels[S])??100}%`;x.firstElementChild.textContent=A,i.say(A)})}}const Ko=matchMedia("(prefers-reduced-motion: reduce)");let vt;const Go=r=>{if(!vt||!r.isTrusted||r.target!==document.documentElement)return;vt.skipTransition();const e=document.elementFromPoint(r.clientX,r.clientY);r.type==="pointerdown"&&r.pointerType==="touch"&&(e==null||e.setPointerCapture(r.pointerId)),e==null||e.dispatchEvent(new PointerEvent(r.type,r))};for(const r of["pointerdown","click"])addEventListener(r,Go,!0);function jo(r,e){if(!document.startViewTransition||Ko.matches||document.hidden)return e(),!1;const t=r==null?void 0:r.getBoundingClientRect(),i=(t==null?void 0:t.width)&&t.bottom>0&&t.top<innerHeight,s=i?t.left+t.width/2:innerWidth/2,o=i?t.top+t.height/2:innerHeight/2,n=Math.hypot(Math.max(s,innerWidth-s),Math.max(o,innerHeight-o));return vt=document.startViewTransition(e),vt.ready.then(()=>{document.documentElement.animate({clipPath:[`circle(0 at ${s}px ${o}px)`,`circle(${n}px at ${s}px ${o}px)`]},{duration:620,easing:"cubic-bezier(.65, 0, .25, 1)",pseudoElement:"::view-transition-new(root)"})}).catch(()=>{}),!0}const Wo=Js.map(r=>r[0].toUpperCase()+r.slice(1)),D=r=>M(r),Vo={ready:"are asleep",loading:"are waking up",playing:"",paused:"are taking a nap",listening:"are all ears",error:"lost the power"};function Yo(){return`<header class="topbar">
    <h1 aria-label="thang">${co("thang",25,5,118)}</h1>
    <nav aria-label="Player tools">
      <button class="slab" id="helpBtn" aria-label="How to play (?)" title="How to play (?)">?</button>
      <button class="slab" id="libraryBtn">Library</button>
      <button class="slab" id="exportBtn" title="Send a link, save the poster or download the music">Share</button>
      ${ce("expandBtn","Immersive view (F)","Grow",16)}
    </nav>
  </header>
  <main>
    <section class="stage" id="stage" aria-label="Stage">
      <h2 id="moodName"></h2>
      <div class="bill">${ce("saveBtn","Save take (B)","Heart",22,"plain")}
        <p><strong id="bandName"></strong> <span id="bandMood"></span></p></div>
    </section>
    <div class="desk">
    <section class="console" aria-label="Music player">
      <div class="timeline" role="group" aria-label="Jump to a section">
        ${Wo.map((r,e)=>`<button data-section="${e}" class="slab segment" aria-label="Jump to ${r}">
          <span>${r}</span><small></small></button>`).join("")}
      </div>
      <div class="transport" role="group" aria-label="Transport">
        ${ce("playBtn","Play (Space)","Play",30,"key")}
        ${ce("prevBtn","Previous phrase (←)","Previous",21)}
        ${ce("nextBtn","Next phrase (→)","Next",21)}
        ${ce("loopBtn","Loop section (L)","Loop",22)}
        <button id="newBtn" class="slab" title="Another take, another band (N)">${W("Dice",21)}<span>New take</span></button>
        <button id="humNow" class="slab"></button>
      </div>
      <div class="readout">
        <p class="status"><span id="mode">Endless</span><span id="elapsedDisplay">00:00</span></p>
        <button class="slab" id="tempoBtn" title="Set tempo and swing"><span id="tempoDisplay"></span></button>
        <button class="slab" id="keyBtn" title="Change key"><span id="keyDisplay"></span></button>
        <button class="slab" id="chordBtn" title="Show score (G)"><span id="chordDisplay"></span></button>
        <div class="slab volume">
          ${ce("muteBtn","Mute","Loud",20,"plain")}
          <input id="volume" min="0" max="100" type="range" aria-label="Master volume">
        </div>
      </div>
    </section>
    <div class="notices" role="status">
      <p id="playbackIssue" hidden></p>
      <div id="mixCue" hidden><span></span><button class="link"></button></div>
    </div>
    <section class="deck" aria-label="Sound controls">
      <div role="tablist" aria-label="Control panel">
        <button class="slab" role="tab" id="moodTab" aria-controls="moodSelector" aria-selected="true">Moods</button>
        <button class="slab" role="tab" id="mixTab" aria-controls="mixPanel" aria-selected="false" tabindex="-1">Mixer</button>
        <button class="slab" role="tab" id="scoreTab" aria-controls="scorePanel" aria-selected="false" tabindex="-1">Score</button>
        <button class="slab" role="tab" id="hookTab" aria-controls="hookPanel" aria-selected="false" tabindex="-1">Hook</button>
      </div>
      <button id="shuffleBtn" class="slab action" aria-label="Random mood">${W("Dice",17)}<span>Random mood</span></button>
      <button id="tuneBtn" class="slab action" aria-label="Tempo and swing" hidden>Tempo &amp; swing</button>
      <button id="varyBtn" class="slab action" aria-label="Vary phrase" title="Recompose the current four bars (R)" hidden>${W("Dice",17)}<span>Vary phrase</span></button>
      <button id="inventBtn" class="slab action" aria-label="Suggest a hook" title="Start from a tune the app makes up" hidden>${W("Dice",17)}<span>Suggest a hook</span></button>
      <div class="mood-selector" id="moodSelector" role="tabpanel" aria-labelledby="moodTab">
        ${It.map(r=>`<button class="mood-btn" data-mood="${r}" style="${jt(r)}"
            aria-keyshortcuts="${Tt(r)}" title="${ne[r].name} (${Tt(r)})">
          <kbd aria-hidden="true">${Tt(r)}</kbd><i aria-hidden="true"></i><span>${ne[r].name}</span>
        </button>`).join("")}
      </div>
      <div id="mixPanel" role="tabpanel" aria-labelledby="mixTab" hidden></div>
      <div id="scorePanel" role="tabpanel" aria-labelledby="scoreTab" hidden></div>
      <div id="hookPanel" role="tabpanel" aria-labelledby="hookTab" hidden></div>
    </section>
    </div>
    <p id="news" class="visually-hidden" role="status"></p>
    <div id="toast" hidden><span></span><button class="link">Undo</button></div>
  </main>
  <dialog id="modal" aria-labelledby="modalTitle">
    <div class="dialog-shell">
      <div class="dialog-heading"><h2 id="modalTitle"></h2>${ce("closeModal","Close","Close",18)}</div>
      <div id="modalContent"></div>
    </div>
  </dialog>`}function Xo(){const r=M("volume");let e=80;const t=s=>{const o=Math.min(100,Math.max(0,s));o>0&&(e=o),ri(o/100),r.valueAsNumber=o,r.setAttribute("aria-valuetext",o+"%"),ct(r),ze(D("muteBtn"),o?"Mute":"Unmute",o?o<50?"Quiet":"Loud":"Silent",20),je("volume",String(o))},i=Number(bt("volume")??80);t(Number.isFinite(i)?i:80),r.oninput=()=>t(r.valueAsNumber),D("muteBtn").onclick=()=>t(r.valueAsNumber?0:e)}function Zo(r,e){r.innerHTML=Yo();const t=Array.from(r.querySelectorAll("[data-section]")),i=Array.from(r.querySelectorAll(".mood-btn")),s=D("playBtn"),o=M("toast"),n=r.querySelector(".desk");let a=0,l,c="",f=!1;const h=u=>{const z=M("news");z.textContent=z.textContent===u?u+" ":u};let d=[];const m=u=>{d.push({seed:e.take().seed,undo:u})};function y(u){for(o.hidden=!0;d.length;){const z=u??d[d.length-1];d=d.filter(U=>U!==z);const F=z.seed===e.take().seed&&z.undo();if(F&&h("Taken back"),F!==!1)return!0;if(u)break}return!1}const v=()=>{o.matches(":focus-within")?a=window.setTimeout(v,1e3):o.hidden=!0},b=()=>{if(o.hidden)return;const u=n.offsetTop-(f?0:scrollY);o.style.setProperty("--foot",u>200?`${innerHeight-u+12}px`:"")};for(const u of["scroll","resize"])addEventListener(u,b,{passive:!0});let k;const w=(u,z)=>{o.querySelector("span").textContent=u;const F=matchMedia("(hover: none)").matches?"The last button on the page takes it back.":`${/Mac|iP/.test(navigator.platform)?"Command":"Control"} Z takes it back.`;h(z?`${u}. ${F}`:u);const U=o.querySelector("button");document.activeElement!==U&&(k=document.activeElement),U.hidden=!z,z&&m(z);const Q=d[d.length-1];U.onclick=()=>{y(Q),U.blur(),k!=null&&k.isConnected&&k.focus({preventScroll:!0})},o.hidden=!1,b(),clearTimeout(a),a=window.setTimeout(v,z?6500:Math.max(2600,u.length*90))};let g=!!bt("met");function x(){g||je("met","1"),g=!0}function S(){const u=o.hidden&&!document.hidden&&!M("modal").open;g||!u||!e.snapshot().playing||(x(),w(`${matchMedia("(hover: none)").matches?"Tap":"Click"} someone to mute them. The big letters are keys.`))}function A(){const u=$e().some(F=>F.recipe===c),z=D("saveBtn");z.setAttribute("aria-pressed",String(u)),ze(z,u?"Remove saved take (B)":"Save take (B)",u?"Loved":"Heart",22)}function $(){c=lt(e.take()),location.hash&&location.hash.slice(1)!==c&&history.replaceState(null,"",location.pathname+location.search),je("last",c),A(),L.render(e.snapshot(),!0)}const L=new ao(M("mixPanel"),e,$),E=new Uo(M("stage"),{toggle:u=>{x(),L.toggle(u)},solo:u=>L.solo(u),level:(u,z)=>L.level(u,z),press:(u,z)=>{I.strike(`letter${u}`,u,z),e.press(`letter${u}`,u).catch(()=>w("Audio could not start. Try again."))},release:u=>{I.lift(`letter${u}`),e.release(`letter${u}`)},title:u=>({name:ht[u],sound:As(u,e.originalVoicing(),e.take().patches)}),say:h}),q=new Zi(e,$,w,E,(u,z)=>Z(()=>e.load(u),`Welcome back, ${z}`)),_=new ro(M("scorePanel"),e),I=new Di(M("hookPanel"),e,$,w,m,u=>{E.voice=u});Xo();for(const u of i){const z=u.dataset.mood;E.sketch(z).then(F=>u.querySelector("i").append(...F),()=>{})}function H(){const u=$e(),z=u.find(U=>U.recipe===c),F=z?u.filter(U=>U!==z):[Yi(e.take(),u),...u];if(!We(F)){w("Storage unavailable. Use Share to copy a link.");return}A(),z?w("Removed from library",()=>(We([z,...$e().filter(U=>U.recipe!==z.recipe)]),A(),!0)):w(`${F[0].name} joined your library`)}const T=["moodTab","mixTab","scoreTab","hookTab"],C={moodTab:"shuffleBtn",mixTab:"tuneBtn",scoreTab:"varyBtn",hookTab:"inventBtn"};function K(u,z){f&&R();for(const F of T){const U=D(F),Q=F===u;U.setAttribute("aria-selected",String(Q)),U.tabIndex=Q?0:-1,M(U.getAttribute("aria-controls")).hidden=!Q,M(C[F]).hidden=!Q}L.render(e.snapshot(),!0),u==="scoreTab"&&_.render(e.snapshot()),u==="hookTab"?I.render(e.snapshot()):I.cancel(),r.querySelector(".deck").scrollIntoView({block:matchMedia("(max-width: 560px)").matches?"start":"nearest",behavior:z??(matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth")}),b()}function B(){M("hookPanel").hidden&&K("hookTab"),I.toggleHum()}function X(){const u=e.varyPhrase();$(),w("New variation for these four bars",()=>{const z=u();return $(),z})}function R(){f=!f,document.body.classList.toggle("immersive",f);const u=D("expandBtn");ze(u,f?"Exit immersive view (Esc)":"Immersive view (F)",f?"Shrink":"Grow",16),u.focus({preventScroll:!0}),b()}let N;function Z(u,z){const F=e.take();u(),Ze||$();const{mood:U,seed:Q}=e.take();N=()=>Z(()=>e.load(F),`Welcome back, ${Fe(F.seed)}`),w(z??`Please welcome ${Fe(Q)}${U===F.mood?"":`, playing ${ne[U].name}`}`,N)}const se=()=>Z(()=>e.regenerate());function re(u){u!==e.take().mood&&Z(()=>e.setMood(u))}s.onclick=()=>e.toggle();for(const u of["pointerenter","focus"])s.addEventListener(u,()=>E.stir(!0));for(const u of["pointerleave","blur"])s.addEventListener(u,()=>E.stir(!1));D("newBtn").onclick=se,D("humNow").onclick=B,D("prevBtn").onclick=()=>e.previousPhrase(),D("nextBtn").onclick=()=>e.skipPhrase(),D("loopBtn").onclick=()=>e.toggleLoop(),D("expandBtn").onclick=R,D("helpBtn").onclick=()=>q.help(),D("tempoBtn").onclick=D("tuneBtn").onclick=()=>q.tune("tempo"),D("keyBtn").onclick=()=>q.tune("key"),D("saveBtn").onclick=H,D("libraryBtn").onclick=()=>q.library(),D("exportBtn").onclick=()=>q.share();for(const u of T)D(u).onclick=()=>K(u);D("chordBtn").onclick=()=>{var u;K("scoreTab","auto"),D("scoreTab").focus({preventScroll:!0}),(u=M("scorePanel").querySelector("[aria-pressed=true]"))==null||u.scrollIntoView({block:"nearest"})},M("mixCue").addEventListener("focusin",u=>{getComputedStyle(r.querySelector(".notices")).position==="sticky"&&u.target.matches(":focus-visible")&&r.querySelector(".desk").scrollIntoView()}),D("varyBtn").onclick=X,D("inventBtn").onclick=()=>I.invent(),D("shuffleBtn").onclick=()=>{const u=e.snapshot().mood,z=It.filter(F=>F!==u);re(z[Math.floor(Math.random()*z.length)])};for(const u of i)u.onclick=()=>re(u.dataset.mood);t.forEach((u,z)=>{u.onclick=()=>e.seek(z)}),window.addEventListener("storage",u=>{(u.key==="thang."+Wt||!u.key)&&A()}),window.addEventListener("hashchange",()=>{const u=Xe(location.hash);u&&Z(()=>e.load(u))});let de=0;const Ae=u=>{const z=u.target;(u.type==="focusin"?!z.matches(":focus-visible"):u.pointerType==="touch"&&z.closest(u.type==="pointermove"?".stage, #toast":".thang, .stage.playable, #toast"))||(document.body.classList.remove("resting"),clearTimeout(de),de=window.setTimeout(()=>document.body.classList.add("resting"),3200))};for(const u of["pointermove","pointerdown","keydown","focusin"])document.addEventListener(u,Ae,{passive:!0});let V=!1;document.addEventListener("pointerdown",()=>{V=!1}),document.addEventListener("keydown",u=>{var Q;const z=u.target;if(u.key==="Tab"&&(V=!0),u.defaultPrevented||M("modal").open||((u.ctrlKey||u.metaKey)&&!u.shiftKey&&!u.altKey&&u.key.toLowerCase()==="z"&&(u.repeat&&N&&((Q=d[d.length-1])==null?void 0:Q.undo)===N||y())&&u.preventDefault(),u.ctrlKey||u.altKey||u.metaKey))return;if(u.key==="Escape"&&f){R();return}if(z.matches("textarea, select, input:not([type=range])")||z.isContentEditable||z.matches("input")&&/^(Arrow|Page|Home|End)/.test(u.key)||u.key===" "&&V&&z.closest("button")&&z!==s)return;if(I.key(u)){u.preventDefault();return}if(u.repeat){u.key===" "&&u.preventDefault();return}if(z.getAttribute("role")==="tab"&&["ArrowRight","ArrowLeft","Home","End"].includes(u.key)){u.preventDefault();const Me=T.indexOf(z.id),Te=u.key==="ArrowRight"?1:-1,_e=u.key==="Home"?0:u.key==="End"?T.length-1:(Me+Te+T.length)%T.length;K(T[_e]),D(T[_e]).focus();return}const F=u.key.toLowerCase(),U=F.length===1?Qs.indexOf(F):-1;if(U>=0)re(It[U]);else switch(F){case" ":e.toggle();break;case"c":case"arrowright":e.skipPhrase();break;case"arrowleft":e.previousPhrase();break;case"s":e.skipSection();break;case"n":se();break;case"l":e.toggleLoop();break;case"h":B();break;case"b":H();break;case"m":K(M("mixPanel").hidden?"mixTab":"moodTab");break;case"g":K(M("scorePanel").hidden?"scoreTab":"moodTab");break;case"r":X();break;case"t":K(M("hookPanel").hidden?"hookTab":"moodTab");break;case"f":R();break;case"?":q.help();break;default:return}u.preventDefault()});function J(u){const z=e.sections();((l==null?void 0:l.sectionIndex)!==u.sectionIndex||(l==null?void 0:l.mood)!==u.mood||(l==null?void 0:l.phraseIndex)!==u.phraseIndex||(l==null?void 0:l.generation)!==u.generation||(l==null?void 0:l.seed)!==u.seed)&&t.forEach((Q,Me)=>{const Te=Me===u.sectionIndex;Q.setAttribute("aria-pressed",String(Te)),Q.style.setProperty("--bars",String(z[Me].shape.bars)),Q.style.setProperty("--position","0%"),Q.querySelector("small").textContent=Te?`${u.phraseIndex+1}/${u.phrasesInSection}`:""});const F=Math.min(1,(u.phraseIndex+u.phrasePosition/4)/u.phrasesInSection),U=t[u.sectionIndex];return U.style.setProperty("--position",`${F*100}%`),(U.offsetLeft-t[0].offsetLeft+F*U.offsetWidth)/U.parentElement.offsetWidth}let ue=e.originalVoicing(),ve="";const Xt=({shape:u,type:z},F)=>({at:F,roles:u.activeRoles,peak:z==="peak"});function Zt(u){var Qt;const F=(l==null?void 0:l.mood)!==u.mood||(l==null?void 0:l.seed)!==u.seed||(l==null?void 0:l.generation)!==u.generation;if(F||u.word!==(l==null?void 0:l.word)){const{name:Oe,wall:es}=ne[u.mood],ts=u.word??Oe;document.body.dataset.mood=u.mood,document.documentElement.style.cssText=jt(u.mood),je("wall",es),(Qt=document.querySelector("meta[name=theme-color]"))==null||Qt.setAttribute("content",es),M("moodName").textContent=ts,M("bandName").textContent=Fe(u.seed),document.title=`${ts} · thang`,i.forEach(ss=>ss.setAttribute("aria-pressed",String(ss.dataset.mood===u.mood))),$()}if(u.status!==(l==null?void 0:l.status)&&(document.body.dataset.status=u.status,M("bandMood").textContent=Vo[u.status],u.status==="paused"&&E.stir(!1),u.playing&&setTimeout(S,5e3),u.playing?ze(s,"Pause (Space)","Pause",30):u.status==="loading"?ze(s,"Cancel loading","Loading",30):ze(s,"Play (Space)","Play",30)),u.status!==(l==null?void 0:l.status)||u.fallback!==(l==null?void 0:l.fallback)){const Oe=M("playbackIssue");Oe.hidden=!u.fallback&&u.status!=="error",Oe.textContent=u.status==="error"?"Audio could not start. Press Play to retry.":u.fallback?"Samples missing. Synths are filling in.":"",u.status==="error"&&Oe.scrollIntoView({block:"nearest"})}(F||u.loopSection!==(l==null?void 0:l.loopSection)||u.sectionIndex!==(l==null?void 0:l.sectionIndex))&&(D("loopBtn").setAttribute("aria-pressed",String(u.loopSection)),ze(D("loopBtn"),u.loopSection?"Return to endless play (L)":"Loop section (L)","Loop",22),M("mode").textContent=u.loopSection?`Looping ${u.sectionType}`:u.generation?`Endless, pass ${u.generation+1}`:"Endless"),(F||(l==null?void 0:l.key.root)!==u.key.root)&&(M("keyDisplay").textContent=`${nt(u.key.root)} ${u.key.scaleType}`),u.tempo!==(l==null?void 0:l.tempo)&&(M("tempoDisplay").textContent=`${u.tempo} BPM`),(u.chordChanged||F)&&(M("chordDisplay").textContent=u.chords[Math.floor(u.phrasePosition)],D("chordBtn").title=`${u.chords.join("  →  ")} · Show score (G)`,D("chordBtn").setAttribute("aria-label",`${M("chordDisplay").textContent}, show score`)),(!l||Math.floor(u.elapsed)!==Math.floor(l.elapsed))&&(M("elapsedDisplay").textContent=Hi(u.elapsed));const U=J(u);L.render(u,u.status!==(l==null?void 0:l.status)),M("scorePanel").hidden||_.render(u),I.render(u);const{mix:Q,patches:Me}=e.take(),Te=JSON.stringify([u.mood,u.seed,Me]);Te!==ve&&(ve=Te,ue=ei(e.originalVoicing(),Me));const _e=e.phraseStart(),Jt=e.sections()[u.sectionIndex],xt=e.nextSection();E.update({mood:u.mood,seed:u.seed,word:u.word,voicing:ue,mix:Q,status:u.status,progress:U,bar:240/u.tempo,part:Xt(Jt,_e-4*u.phraseIndex),next:xt&&xt!==Jt?Xt(xt,_e+4):void 0}),l=u}let Pe,Ze=!1;e.onState(u=>{if(Pe&&(Pe.mood!==u.mood||Pe.seed!==u.seed||Pe.generation!==u.generation)&&(o.hidden=!0),Pe=u,!Ze){if(!l||l.mood===u.mood)return Zt(u);Ze=jo(i.find(z=>z.dataset.mood===u.mood),()=>{Ze=!1,Zt(Pe)})}})}const Yt=new vi(Xe(location.hash)??Xe(bt("last")??""));Zo(document.getElementById("app"),Yt);window.addEventListener("online",()=>Yt.recover());document.addEventListener("visibilitychange",()=>{document.hidden||Yt.recover()});
