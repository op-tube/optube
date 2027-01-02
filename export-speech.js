/* Export-only local speech. No import or worker is started during ordinary
 * playback. Each export job gets a disposable eSpeak NG WASM worker.
 * GPL dependency source: https://github.com/Spelling-Creator/spellophone/tree/v0.2.1
 */
window.OpTubeExportSpeech=(()=>{
'use strict';
const base=new URL('.',document.currentScript?.src||location.href);
const abortError=()=>new DOMException('Export cancelled.','AbortError');
const check=s=>{if(s?.aborted)throw abortError()};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const isSpeech=tr=>String(tr.animation||'').split('+').some(n=>['talk','sing','talk-to'].includes(n));
function requests(movie,E,language,api){
 const slots=new Map(),entries=[],unique=new Map(),refs=new Map();
 for(let f of movie.frames||[])for(let tr of f.transitions||[]){
  if(!isSpeech(tr)||(!String(tr.text||'').trim()&&!E.translations(tr).length))continue;
  if(!slots.has(tr.object1))slots.set(tr.object1,slots.size);
  const line=E.resolveDialogue(tr,language,api),speaker=f.objects.find(o=>o.id===tr.object1)?.name||String(tr.object1||'Speaker');
  const spec={text:line.text,language:line.lang,voice:String(tr.voice||''),exportVoice:String(tr.exportVoice||''),slot:Math.max(0,Math.floor(E.num(tr.voiceSlot,slots.get(tr.object1)))),rate:E.clamp(E.num(tr.rate,1),.1,10),pitch:E.clamp(E.num(tr.pitch,1),0,2),speaker};
  const key=JSON.stringify([spec.text,spec.language,spec.voice,spec.exportVoice,spec.slot,spec.rate,spec.pitch]);
  if(!unique.has(key)){let entry={...spec,key};unique.set(key,entry);entries.push(entry)}
  refs.set(tr,unique.get(key));
 }
 return {entries,refs};
}
function clipFromSamples(r,text){
 const samples=r.samples,rate=r.sampleRate;if(!(samples instanceof Int16Array)||!samples.length||!Number.isFinite(rate)||rate<8000||rate>96000)throw Error('Invalid synthesized PCM.');
 const win=Math.max(1,Math.round(rate*.02)),period=win/rate,duration=samples.length/rate,env=new Float32Array(Math.ceil(samples.length/win));
 let peak=0;for(let i=0,p=0;i<samples.length;i+=win,p++){
  let end=Math.min(samples.length,i+win),sum=0;for(let j=i;j<end;j++){let v=samples[j]/32768;sum+=v*v}
  env[p]=Math.sqrt(sum/(end-i));peak=Math.max(peak,env[p]);
 }
 const words=(r.words||[]).filter(w=>Array.isArray(w)&&Number.isFinite(w[0])&&Number.isFinite(w[1])).sort((a,b)=>a[0]-b[0]);
 let chars=Array.from(String(text||'')),charOffsets=[0];for(let c of chars)charOffsets.push(charOffsets.at(-1)+c.length);
 // Blob gives the fast encoder a lightweight, seekable PCM source. No
 // AudioBuffer is retained across the entire movie.
 let file=new Blob([samples],{type:'application/octet-stream'});
 return {file,offset:0,size:file.size,rate,channels:1,align:2,count:samples.length,duration,env,period,peak,voice:r.voice,
  mouthAt(t){if(t<0||t>=duration)return 0;let amp=env[Math.min(env.length-1,Math.floor(t/period))]||0;return amp<Math.max(.005,peak*.025)?0:clamp(Math.sqrt(amp/Math.max(.03,peak))*1.1)},
  charAt(t){if(!words.length)return Math.floor(clamp(t/duration)*String(text||'').length);let lo=0,hi=words.length;while(lo<hi){let m=(lo+hi)>>1;if(words[m][0]<=t)lo=m+1;else hi=m}return charOffsets[Math.min(chars.length,Math.max(0,Math.floor(words[Math.max(0,lo-1)][1])))]||0;}
 };
}
async function prepare(movie,E,{language='auto',api=window,signal,onProgress=()=>{}}={}){
 check(signal);const req=requests(movie,E,language,api),out=new Map();if(!req.entries.length)return out;
 if(typeof api.Worker!=='function'||!api.WebAssembly)throw Error('This browser does not support the eSpeak NG WebAssembly worker. Try a different browser or explicitly choose captions-only.');
 let worker;
 try{worker=new api.Worker(new URL('export-speech-worker.js',base),{type:'module',name:'OpTube export speech'})}
 catch(e){throw Error('Cannot start the eSpeak NG worker. Use OpTube over HTTPS. '+String(e.message||e))}
 let pending=null,serial=0,clips=new Map();
 const rejectPending=err=>{if(pending){let p=pending;pending=null;clearTimeout(p.timer);p.reject(err)}};
 const cancel=()=>{rejectPending(abortError());worker.terminate()};
 signal?.addEventListener('abort',cancel,{once:true});
 worker.onerror=e=>rejectPending(Error('eSpeak NG worker error: '+(e.message||'Check your network and browser support.')));
 worker.onmessageerror=()=>rejectPending(Error('eSpeak NG returned an unreadable audio clip.'));
 worker.onmessage=e=>{let r=e.data;if(!pending||r.id!==pending.id)return;let p=pending;pending=null;clearTimeout(p.timer);if(r.error)p.reject(Error(r.error));else p.resolve(r)};
 const request=spec=>new Promise((resolve,reject)=>{let id=++serial;let timer=setTimeout(()=>rejectPending(Error('eSpeak NG timed out while loading or synthesizing a voice.')),120000);pending={id,resolve,reject,timer};try{worker.postMessage({id,spec})}catch(e){rejectPending(e)}});
 try{
  onProgress(0,req.entries.length);
  for(let [i,spec] of req.entries.entries()){
   check(signal);let r;try{r=await request(spec)}catch(e){if(signal?.aborted)throw abortError();throw Error('Could not synthesize '+spec.speaker+' ('+spec.language+'): '+String(e?.message||e))}
   check(signal);clips.set(spec.key,clipFromSamples(r,spec.text));onProgress(i+1,req.entries.length);
  }
  for(let [tr,spec] of req.refs)out.set(tr,clips.get(spec.key));return out;
 }finally{signal?.removeEventListener('abort',cancel);rejectPending(abortError());worker.terminate()}
}
const speechCues=plan=>plan.frames.flatMap(f=>f.cues.filter(c=>c.voiceClip).map(c=>({clip:c.voiceClip,start:f.start+c.start,end:f.start+c.start+c.voiceClip.duration}))).sort((a,b)=>a.start-b.start);
async function audioBuffer(ctx,clip,signal){
 check(signal);const data=new DataView(await clip.file.slice(clip.offset,clip.offset+clip.size).arrayBuffer());check(signal);
 let b=ctx.createBuffer(clip.channels,clip.count,clip.rate);
 for(let ch=0;ch<clip.channels;ch++){let channel=b.getChannelData(ch);for(let i=0;i<clip.count;i++)channel[i]=data.getInt16(i*clip.align+ch*2,true)/32768}
 return b;
}
function connectClip(ctx,buffer,destination,when){let node=ctx.createBufferSource();node.buffer=buffer;node.connect(destination);node.start(when);return node}
function duckMusic(gain,cues,origin){
 if(!gain)return;let p=gain.gain;p.setValueAtTime(1,origin);let last=0;
 for(let c of cues){let a=origin+c.start,b=origin+c.end;if(c.start>last+.15){p.setValueAtTime(1,Math.max(origin,a-.10));p.linearRampToValueAtTime(.60,a)}else p.setValueAtTime(.60,a);
  p.setValueAtTime(.60,Math.max(a,b-.04));p.linearRampToValueAtTime(1,b);last=c.end;
 }
}
// Schedule speech without allocating an hour of decoded AudioBuffers. First
// cues are primed before recording, subsequent cues are decoded ~8s ahead.
async function realtime(ctx,plan,destination,{signal,musicGain=null}={}){
 const cues=speechCues(plan),sources=new Set(),buffers=new Map();let cursor=0,primed=0,timer,origin=0,stopped=false,busy=false,fail;
 const failed=new Promise((_,reject)=>fail=reject);failed.catch(()=>{});
 async function prime(until){
  while(primed<cues.length&&cues[primed].start<=until){let c=cues[primed++];if(!buffers.has(c.clip))buffers.set(c.clip,await audioBuffer(ctx,c.clip,signal))}
 }
 function stop(){stopped=true;clearInterval(timer);for(let n of sources)try{n.stop();n.disconnect()}catch{}sources.clear();buffers.clear()}
 function schedule(){
  while(cursor<primed){let c=cues[cursor++],b=buffers.get(c.clip);if(!b)throw Error('A dialogue buffer was not ready.');
   const at=origin+c.start;if(at<ctx.currentTime-.05)throw Error('Dialogue recording fell behind the audio clock. Retry with a faster export or keep the tab visible.');
   let source=connectClip(ctx,b,destination,Math.max(ctx.currentTime,at));sources.add(source);source.onended=()=>{sources.delete(source);try{source.disconnect()}catch{}};
   if(!cues.slice(cursor,primed).some(x=>x.clip===c.clip))buffers.delete(c.clip);
  }
 }
 async function pump(){if(busy||stopped)return;busy=true;try{check(signal);await prime(Math.max(0,ctx.currentTime-origin)+8);if(!stopped)schedule();if(cursor===cues.length)clearInterval(timer)}catch(e){if(!stopped)fail(e);stop()}finally{busy=false}}
 try{await prime(8)}catch(e){stop();throw e}
 return {failed,start(at){origin=at;duckMusic(musicGain,cues,origin);schedule();if(cursor<cues.length)timer=setInterval(pump,250)},stop};
}
async function offline(ctx,plan,destination,{signal,origin=.05,musicGain=null}={}){
 const cues=speechCues(plan),buffers=new Map();duckMusic(musicGain,cues,origin);
 for(let c of cues){check(signal);let b=buffers.get(c.clip);if(!b){b=await audioBuffer(ctx,c.clip,signal);buffers.set(c.clip,b)}connectClip(ctx,b,destination,origin+c.start)}
}
return {prepare,requests,clipFromSamples,audioBuffer,realtime,offline,speechCues};
})();
