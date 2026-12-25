// Taps on [about] while the page is still gliding, in Safari's engine, with the browser's click held back as an iPhone
// does: each opens its page and plays its note, once (2026-12-25: they opened in silence, 0 notes of 6).
// The audio is a stand-in that counts notes: Playwright's WebKit has none on Windows.
// node scripts/checks/glide.mjs [url]
import { webkit } from 'playwright'
const U = process.argv[2] ?? 'http://localhost:4190'
const b=await webkit.launch(),p=await(await b.newContext({viewport:{width:393,height:760},deviceScaleFactor:3,isMobile:true,hasTouch:true})).newPage();p.on('pageerror',e=>console.log('ERR',e.message))
await p.addInitScript(()=>{addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault()},true);window.__osc=0
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}})
const node=()=>new Proxy({connect(){},disconnect(){},start(){},stop(){}},{get:(t,k)=>k in t?t[k]:(t[k]=param()),set:(t,k,v)=>(t[k]=v,true)})
window.AudioContext=window.webkitAudioContext=class{constructor(){this.state='running';this.sampleRate=48000;this.destination=node()}get currentTime(){return performance.now()/1000}resume(){return Promise.resolve()}suspend(){return Promise.resolve()}close(){return Promise.resolve()}createBuffer(){return{getChannelData:()=>new Float32Array(9e4),duration:1}}
createOscillator(){window.__osc++;return node()}}
for(const k of['createGain','createBiquadFilter','createDynamicsCompressor','createConvolver','createBufferSource'])window.AudioContext.prototype[k]=node
window.AudioBuffer=class{getChannelData(){return new Float32Array(9e4)}}
addEventListener('scroll',()=>{window.__m=performance.now()},true);addEventListener('pointerdown',e=>{window.__late=e.timeStamp-window.__m},true);window.__go=x=>{history.pushState(null,'',x);dispatchEvent(new PopStateEvent('popstate'))}})
await p.goto(U+'/work');await p.waitForTimeout(3500)
const at=n=>p.evaluate(n=>{const r=document.querySelector('.navbar .sec.'+n).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},n)
const out=[];let tries=0
while(out.length<6&&tries++<30){await p.evaluate(()=>window.__go('/work/emi'));await p.waitForTimeout(500)
await p.evaluate(()=>scrollTo(0,1500));await p.waitForTimeout(150);
// a steady glide up the page, as a finger's flick leaves it, going on through the tap
await p.evaluate(()=>{window.__stop=false;const f=()=>{if(window.__stop||location.pathname!=='/work/emi')return;scrollBy(0,-4);requestAnimationFrame(f)};f()});await p.waitForTimeout(700)
const xy=await at('about');await p.evaluate(()=>{window.__hit=null;window.__o=window.__osc;addEventListener('pointerdown',e=>{window.__hit={on:!!e.target.closest?.('.sec.about'),ago:Math.round(e.timeStamp-window.__m)}},{capture:true,once:true})})
await p.touchscreen.tap(...xy);await p.waitForTimeout(400)
const r=await p.evaluate(()=>{window.__stop=true;return{...window.__hit,n:(window.__osc-window.__o)/4,note:window.__osc>window.__o,path:location.pathname}});if(r.on&&r.ago<300)out.push(r);}
const ok=out.length>=6&&out.every(r=>r.path==='/about'&&r.n===1)
console.log(ok?'PASS':'FAIL','glide taps:',out.length,'| opened:',out.filter(r=>r.path==='/about').length,'| notes per tap:',out.map(r=>r.n).join(' '));await b.close();process.exit(ok?0:1)
