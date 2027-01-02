/* OpTube export-only eSpeak NG worker (AGPL-3.0).
 * Spellophone 0.2.1 / eSpeak NG 1.52.0: GPL-3.0-or-later.
 * Corresponding source: https://github.com/Spelling-Creator/spellophone/tree/v0.2.1
 * The version-pinned assets are downloaded only during a video export.
 */
const CDN='https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1';
const variants=['m1','f3','m3','f2','m4','f4','m2','f1','m5','f5','m6'];
const languageId=v=>String(v||'en').toLowerCase().replace(/_/g,'-').split('+')[0];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function languageCandidates(value){
 const lang=languageId(value),primary=lang.split('-')[0];
 if(primary==='zh'){if(/(?:^|-)yue(?:-|$)|-hk|-mo/.test(lang))return [lang,'yue','cmn','zh'];return [lang,'cmn','zh']}
 const aliases={iw:'he',in:'id',ji:'yi',no:'nb',fil:'tl'};
 return [...new Set([lang,primary,aliases[primary]].filter(Boolean))];
}
export function voiceFor(engine,spec){
 const candidates=languageCandidates(spec.language),all=engine.listVoices();
 let choices=[];
 for(let v of all)for(let l of v.languages||[]){const name=languageId(l.name);
  let rank=candidates.indexOf(name);if(rank<0){let i=candidates.findIndex(c=>name.startsWith(c+'-'));if(i>=0)rank=i+2}if(rank>=0)choices.push({v,name,rank,priority:Number(l.priority)||0});
 }
 if(!choices.length)throw Error('eSpeak NG has no voice for '+spec.language+'.');
 choices.sort((a,b)=>a.rank-b.rank||a.priority-b.priority||a.name.localeCompare(b.name));
 // Match compatible explicit eSpeak names or language tags; native/browser
 // voice names are not available to a portable offline renderer.
 let explicit=String(spec.exportVoice||spec.voice||'').trim(),[named,variant]=explicit.split('+'),base=choices.find(c=>c.v.name.toLowerCase()===named.toLowerCase()||c.name===named.toLowerCase()||c.v.identifier===named);
 if(base)choices.unshift(base);
 let selected=choices[0],slot=Math.max(0,Math.floor(Number(spec.slot)||0));
 let chosenVariant=variant&&base&&/^[a-z0-9_-]{1,32}$/i.test(variant)?variant:variants[slot%variants.length];
 return {tag:selected.name,selector:selected.name+'+'+chosenVariant,slot};
}
let previousVoice=new WeakMap();
export async function synthesizeClip(engine,spec){
 const voice=voiceFor(engine,spec);
 // Load the language dictionary lazily. Use a known variant for stable
 // character voices across scenes; a missing variant can use its base voice.
 if(previousVoice.get(engine)!==voice.selector){
  try{await engine.loadVoice(voice.selector);previousVoice.set(engine,voice.selector)}
  catch(err){try{await engine.loadVoice(voice.tag);previousVoice.set(engine,voice.tag)}catch{throw Error('Could not load the eSpeak NG voice for '+spec.language+': '+String(err?.message||err))}}
 }
 const rate=clamp(Math.round(175*(Number.isFinite(+spec.rate)?+spec.rate:1)),80,450);
 const pitch=clamp(Math.round(50*(Number.isFinite(+spec.pitch)?+spec.pitch:1)),0,99);
 // Never interpret the text as commands/SSML; it is ordinary movie dialogue.
 const text=String(spec.text||'').replace(/\0/g,'');
 if(!text.trim())throw Error('Empty dialogue line.');
 const r=engine.synthesize(text,{rate,pitch,volume:100,ssml:false,phonemes:false,endPause:true});
 if(!(r.samples instanceof Int16Array)||!r.samples.length||!Number.isFinite(r.sampleRate)||r.sampleRate<8000||r.sampleRate>96000||r.samples.length/r.sampleRate>3600)throw Error('eSpeak NG did not produce a valid speech clip.');
 // The WASM module owns its own buffers. Transfer a fresh, exact-sized copy.
 return {samples:new Int16Array(r.samples),sampleRate:r.sampleRate,words:(r.events||[]).filter(e=>e.type==='word').map(e=>[Math.max(0,e.audioPosition/1000),Math.max(0,e.textPosition-1)]),voice:previousVoice.get(engine)};
}
let enginePromise;
function engine(){
 if(!enginePromise)enginePromise=import(CDN+'/dist/browser.js').then(m=>m.createEspeak({dataUrl:CDN+'/espeak-ng-data/',wasmUrl:CDN+'/wasm/espeak-ng.wasm'}));
 return enginePromise;
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function'&&typeof document==='undefined'){
 let queue=Promise.resolve();
 self.onmessage=event=>{
  const {id,spec}=event.data||{};
  queue=queue.then(async()=>{try{const clip=await synthesizeClip(await engine(),spec);self.postMessage({id,...clip},[clip.samples.buffer])}catch(error){self.postMessage({id,error:String(error?.message||error)})}});
 };
}
