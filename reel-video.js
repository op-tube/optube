/* OpTube Reel exports: native WebCodecs plus the original OpTube Studio MP4/WebM muxer. Loaded only on download. */
window.OpTubeReelVideo=(()=>{
"use strict";
const FastMux=(()=>{
"use strict";
const enc=new TextEncoder(),bytes=(...a)=>Uint8Array.from(a),ascii=s=>enc.encode(s);
function join(...parts){let list=parts.flat(),length=list.reduce((n,p)=>n+p.length,0),b=new Uint8Array(length),i=0;for(let p of list){b.set(p,i);i+=p.length}return b}
const z=n=>new Uint8Array(n);
function u16(n){return bytes(n>>>8,n)}
function u24(n){return bytes(n>>>16,n>>>8,n)}
function u32(n){return bytes(n>>>24,n>>>16,n>>>8,n)}
function u64(n){let b=new Uint8Array(8);new DataView(b.buffer).setBigUint64(0,BigInt(Math.round(n)));return b}
function f64(n){let b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,n);return b}
function box(type,...data){let n=8+data.reduce((a,b)=>a+b.length,0);if(n>0xffffffff)throw Error('MP4 metadata exceeds the format limit.');return join(u32(n),ascii(type),...data)}
function full(type,version,flags,...data){return box(type,bytes(version),u24(flags),...data)}
function arr32(values){let a=new Uint8Array(values.length*4),d=new DataView(a.buffer);values.forEach((n,i)=>d.setUint32(i*4,n));return a}
function arr64(values){let a=new Uint8Array(values.length*8),d=new DataView(a.buffer);values.forEach((n,i)=>d.setBigUint64(i*8,BigInt(n)));return a}
const matrix=arr32([0x10000,0,0,0,0x10000,0,0,0,0x40000000]);
function descriptor(tag,b){let n=b.length,parts=[n&127];while((n>>=7)>0)parts.unshift((n&127)|128);return join(bytes(tag,...parts),b)}
function esds(asc,bitrate){const dec=descriptor(4,join(bytes(0x40,0x15),u24(0),u32(bitrate),u32(bitrate),descriptor(5,asc)));return full('esds',0,0,descriptor(3,join(u16(2),bytes(0),dec,descriptor(6,bytes(2)))))}
function visualEntry(v){let label=ascii('OpTube'),name=new Uint8Array(32);name[0]=label.length;name.set(label,1);return box('avc1',z(6),u16(1),z(16),u16(v.width),u16(v.height),u32(0x00480000),u32(0x00480000),u32(0),u16(1),name,u16(24),u16(0xffff),box('avcC',v.config))}
function audioEntry(a){return box('mp4a',z(6),u16(1),z(8),u16(a.channels),u16(16),u16(0),u16(0),u32(a.sampleRate*65536),esds(a.config,a.bitrate))}
function sampleTable(track){
 const s=track.samples,runs=[];for(let item of s){let n=item.duration;if(n<=0)throw Error('Invalid sample duration.');if(runs.length&&runs.at(-1)[1]===n)runs.at(-1)[0]++;else runs.push([1,n])}
 const entries=arr32(runs.flat()),stts=full('stts',0,0,u32(runs.length),entries),stsc=full('stsc',0,0,u32(1),u32(1),u32(1),u32(1)),stsz=full('stsz',0,0,u32(0),u32(s.length),arr32(s.map(p=>p.size))),co64=full('co64',0,0,u32(s.length),arr64(s.map(p=>p.offset))),stsd=full('stsd',0,0,u32(1),track.video?visualEntry(track):audioEntry(track));
 const keys=track.video?s.flatMap((p,i)=>p.key?[i+1]:[]):[];
 return box('stbl',stsd,stts,stsc,stsz,co64,...(track.video?[full('stss',0,0,u32(keys.length),arr32(keys))]:[]))
}
function trak(track){
 const duration=track.samples.reduce((a,p)=>a+p.duration,0),ms=Math.ceil(duration*1000/track.scale);
 const tkhd=full('tkhd',1,7,u64(0),u64(0),u32(track.id),u32(0),u64(ms),z(8),u16(0),u16(0),u16(track.video?0:0x100),u16(0),matrix,u32(track.video?track.width*65536:0),u32(track.video?track.height*65536:0));
 const mdhd=full('mdhd',1,0,u64(0),u64(0),u32(track.scale),u64(duration),u16(0x55c4),u16(0));
 const hdlr=full('hdlr',0,0,u32(0),ascii(track.video?'vide':'soun'),z(12),ascii(track.video?'OpTube Video\0':'OpTube Audio\0'));
 const dinf=box('dinf',full('dref',0,0,u32(1),full('url ',0,1)));
 const header=track.video?full('vmhd',0,1,z(8)):full('smhd',0,0,z(4));
 return box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',header,dinf,sampleTable(track))))
}
function moov(tracks){
 let ms=Math.max(...tracks.map(t=>Math.ceil(t.samples.reduce((s,p)=>s+p.duration,0)*1000/t.scale)));
 const mvhd=full('mvhd',1,0,u64(0),u64(0),u32(1000),u64(ms),u32(0x10000),u16(0x100),u16(0),z(8),matrix,z(24),u32(tracks.length+1));
 return box('moov',mvhd,...tracks.map(trak))
}
class Sink{
 constructor(writable=null,maxBytes=768*1024*1024){this.writable=writable;this.maxBytes=maxBytes;this.parts=[];this.pos=0;this.closed=false}
 async write(data){if(!data.length)return;const at=this.pos;if(!this.writable&&at+data.length>this.maxBytes)throw Error('In-memory export is too large. Choose Save directly to disk, lower the resolution/bitrate, or render shorter sections.');if(this.writable)await this.writable.write(data);else this.parts.push({at,data});this.pos+=data.length}
 async patch(at,data){if(this.writable){await this.writable.write({type:'write',position:at,data});await this.writable.seek(this.pos)}else{let p=this.parts.find(p=>p.at===at&&p.data.length===data.length);if(!p)throw Error('Could not finalize file header.');p.data=data}}
 async finish(type){if(this.writable){await this.writable.close();this.closed=true;return null}this.closed=true;return new Blob(this.parts.map(p=>p.data),{type})}
 async abort(){this.parts=[];if(this.writable&&!this.closed){try{await this.writable.abort()}catch{}}this.closed=true}
}
function copyPacket(chunk,meta){
 let data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
 let config=meta?.decoderConfig?.description;
 if(config)config=ArrayBuffer.isView(config)?new Uint8Array(config.buffer,config.byteOffset,config.byteLength).slice():new Uint8Array(config).slice();
 return {data,timestamp:chunk.timestamp,duration:chunk.duration,key:chunk.type==='key',config}
}
class MP4{
 constructor(sink,opts){this.sink=sink;this.opts=opts;this.video={video:true,id:1,scale:90000,width:opts.width,height:opts.height,config:null,samples:[]};this.audio=opts.audio?{video:false,id:2,scale:opts.sampleRate,sampleRate:opts.sampleRate,channels:opts.channels,bitrate:opts.audioBitrate,config:null,samples:[]}:null;this.tracks=[this.video,...(this.audio?[this.audio]:[])]}
 async init(){
  let {sink,opts}=this;await sink.write(box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41')));
  this.reserve=Math.ceil((65536+24*(opts.frames+(opts.audio?Math.ceil(opts.total*opts.sampleRate/1024)+60:0)))/4096)*4096;
  this.reserveAt=sink.pos;const padding=new Uint8Array(this.reserve);padding.set(join(u32(this.reserve),ascii('free')));await sink.write(padding);
  this.mdatAt=sink.pos;await sink.write(join(u32(1),ascii('mdat'),u64(0)));
 }
 async add(packets){
  let data=[],at=this.sink.pos;
  for(let p of packets){
   let t=p.track==='video'?this.video:this.audio;if(!t)continue;
   if(p.config){if(t.config&&String(t.config)!==String(p.config))throw Error('Codec configuration changed during export.');t.config=p.config}
   if(!Number.isFinite(p.timestamp)||p.data.length===0)throw Error('Invalid encoded packet.');
   // Realtime baseline AVC has no B frames. Reject reordering instead of silently
   // constructing an incorrect decode timeline if a browser violates that mode.
   let last=t.samples.at(-1);
   if(last&&p.timestamp<=last.timestamp)throw Error('Encoder returned out-of-order timestamps. Choose another format or encoder.');
   if(last)last.duration=Math.max(1,Math.round((p.timestamp-t.first)*t.scale/1e6)-last.tick);
   if(!t.samples.length)t.first=p.timestamp;
   let tick=Math.round((p.timestamp-t.first)*t.scale/1e6);
   t.samples.push({timestamp:p.timestamp,tick,size:p.data.length,offset:at,duration:Math.max(1,Math.round((p.duration|| (t.video?1e6/this.opts.fps:1024*1e6/t.scale))*t.scale/1e6)),key:p.key});
   data.push(p.data);at+=p.data.length;
  }
  if(data.length)await this.sink.write(join(...data));
 }
 async finish(){
  for(let t of this.tracks){if(!t.samples.length)throw Error('The encoder returned no '+(t.video?'video':'audio')+' packets.');if(!t.config&&!t.video&&t.sampleRate===48000)t.config=bytes(0x11,0x80|(t.channels<<3));if(!t.config?.length)throw Error('The encoder did not provide MP4 configuration data.')}
  if(!this.video.samples[0].key)throw Error('The first encoded frame was not a keyframe.');
  const end=this.sink.pos;await this.sink.patch(this.mdatAt,join(u32(1),ascii('mdat'),u64(end-this.mdatAt)));
  const m=moov(this.tracks),remaining=this.reserve-m.length;
  if(remaining>=8){let b=new Uint8Array(this.reserve);b.set(m);b.set(join(u32(remaining),ascii('free')),m.length);await this.sink.patch(this.reserveAt,b)}
  else await this.sink.write(m);
  return this.sink.finish('video/mp4')
 }
}
// EBML integer/size helpers: sizes have VINT prefixes, IDs are raw bytes.
function eId(n){let a=[];do{a.unshift(n&255);n=Math.floor(n/256)}while(n);return bytes(...a)}
function vint(n){let b=BigInt(n);for(let k=1;k<=8;k++){let max=(1n<<BigInt(7*k))-1n;if(b<max){let v=b|(1n<<BigInt(7*k)),a=z(k);for(let i=k-1;i>=0;i--){a[i]=Number(v&255n);v>>=8n}return a}}throw Error('WebM element too large.')}
function uint(n){let k=1;while(n>=256**k&&k<8)k++;let a=z(k),v=BigInt(Math.round(n));for(let i=k-1;i>=0;i--){a[i]=Number(v&255n);v>>=8n}return a}
function ebml(id,...children){const b=join(...children);return join(eId(id),vint(b.length),b)}
const eu=(id,n)=>ebml(id,uint(n)),es=(id,s)=>ebml(id,ascii(s)),ef=(id,n)=>ebml(id,f64(n));
function voidBytes(length){for(let w=1;w<=8;w++){let n=length-1-w;if(n>=0&&vint(n).length===w)return join(bytes(0xec),vint(n),z(n))}throw Error('Could not reserve WebM header.')}
function opusHead(channels){let a=join(ascii('OpusHead'),bytes(1,channels,0x38,0x01,0x80,0xbb,0,0,0,0,0));return a}
function block(p,base,track){
 const dt=Math.round(p.timestamp/1000)-base;
 if(dt<-32768||dt>32767)throw Error('WebM cluster timestamp is out of bounds.');
 const head=join(bytes(0x80|track),u16(dt&65535),bytes(p.key||track===2?0x80:0));
 return ebml(0xa3,head,p.data)
}
class WebM{
 constructor(sink,opts){this.sink=sink;this.opts=opts;this.cues=[];this.initialized=false;this.audioFirst=null;this.last={audio:-Infinity,video:-Infinity};this.videoCount=0;this.audioCount=0}
 async init(){}
 async header(packets){
  let {sink,opts}=this;
  const head=ebml(0x1a45dfa3,eu(0x4286,1),eu(0x42f7,1),eu(0x42f2,4),eu(0x42f3,8),es(0x4282,'webm'),eu(0x4287,4),eu(0x4285,2));
  await sink.write(head);await sink.write(join(eId(0x18538067),bytes(0x01,255,255,255,255,255,255,255)));this.segAt=sink.pos;
  this.seekAt=sink.pos;this.seekReserve=256;await sink.write(voidBytes(this.seekReserve));
  this.infoAt=sink.pos-this.segAt;
  await sink.write(ebml(0x1549a966,eu(0x2ad7b1,1000000),ef(0x4489,opts.total*1000),es(0x4d80,'OpTube Studio'),es(0x5741,'OpTube Studio')));
  this.tracksAt=sink.pos-this.segAt;
  const video=ebml(0xae,eu(0xd7,1),eu(0x73c5,1),eu(0x83,1),eu(0x9c,0),es(0x86,opts.videoCodec.startsWith('vp8')?'V_VP8':'V_VP9'),eu(0x23e383,Math.round(1e9/opts.fps)),ebml(0xe0,eu(0xb0,opts.width),eu(0xba,opts.height)));
  let tracks=[video];
  if(opts.audio){
   let config=packets.find(p=>p.track==='audio'&&p.config)?.config;
   if(!config||new TextDecoder().decode(config.slice(0,8))!=='OpusHead')config=opusHead(opts.channels);
   this.opusConfig=config;
   let pre=new DataView(config.buffer,config.byteOffset,config.byteLength).getUint16(10,true);
   tracks.push(ebml(0xae,eu(0xd7,2),eu(0x73c5,2),eu(0x83,2),eu(0x9c,0),es(0x86,'A_OPUS'),ebml(0x63a2,config),eu(0x56aa,Math.round(pre*1e9/48000)),eu(0x56bb,80000000),ebml(0xe1,ef(0xb5,opts.sampleRate),eu(0x9f,opts.channels),eu(0x6264,16))));
  }
  await sink.write(ebml(0x1654ae6b,...tracks));this.initialized=true
 }
 async add(packets){
  if(!packets.length)return;
  if(!this.initialized)await this.header(packets);
  for(let p of packets){
   if(p.track==='audio'){
    if(this.audioFirst===null)this.audioFirst=Math.min(0,p.timestamp);
    p={...p,timestamp:p.timestamp-this.audioFirst};this.audioCount++;
   }else this.videoCount++;
   if(p.timestamp<=this.last[p.track])throw Error('Encoder returned out-of-order WebM timestamps.');
   this.last[p.track]=p.timestamp;
  }
  let ps=packets.map(p=>p.track==='audio'?{...p,timestamp:p.timestamp-(this.audioFirst||0)}:p).sort((a,b)=>a.timestamp-b.timestamp);
  let base=Math.max(0,Math.floor(ps[0].timestamp/1000)),clusterAt=this.sink.pos-this.segAt;
  // Each batch begins with a forced video keyframe. Audio and video packets
  // are interleaved in timestamp order; index seek points at keyframes.
  let children=[eu(0xe7,base)];
  for(let p of ps){children.push(block(p,base,p.track==='video'?1:2));if(p.track==='video'&&p.key)this.cues.push({time:Math.round(p.timestamp/1000),pos:clusterAt})}
  await this.sink.write(ebml(0x1f43b675,...children))
 }
 async finish(){
  if(!this.initialized||!this.videoCount||!this.cues.length||(this.opts.audio&&!this.audioCount))throw Error('Encoder did not produce all required WebM tracks.');
  const cueAt=this.sink.pos-this.segAt;await this.sink.write(ebml(0x1c53bb6b,...this.cues.map(c=>ebml(0xbb,eu(0xb3,c.time),ebml(0xb7,eu(0xf7,1),eu(0xf1,c.pos))))));
  const seek=(id,pos)=>ebml(0x4dbb,ebml(0x53ab,eId(id)),eu(0x53ac,pos));
  const head=ebml(0x114d9b74,seek(0x1549a966,this.infoAt),seek(0x1654ae6b,this.tracksAt),seek(0x1c53bb6b,cueAt));
  await this.sink.patch(this.seekAt,join(head,voidBytes(this.seekReserve-head.length)));
  return this.sink.finish('video/webm')
 }
}
return {Sink,MP4,WebM,copyPacket,join,box,ebml};
})();
const M=FastMux,SR=48000,CHANNELS=2,AB=128000;
async function probe(format,{width=1280,height=720,fps=30,bitrate=4000000,audio=true}={},api=window){
 if(!api.isSecureContext||!api.VideoEncoder||!api.VideoFrame)throw Error('Fast export needs WebCodecs in a secure page. Try current Chrome or Edge over HTTPS.');
 let mobile=/Android/i.test(api.navigator?.userAgent||''),small=Math.min(width,height)<=720&&Math.max(width,height)<=1280&&fps<=30;
 let codecList=format==='mp4'?[...(mobile&&small?['avc1.42E01F','avc1.42001F']:[]),'avc1.420028','avc1.42E028','avc1.42002A','avc1.42E02A',...(small&&!mobile?['avc1.42001F','avc1.42E01F']:[])]:mobile?['vp8','vp09.00.40.08','vp09.00.41.08']:['vp09.00.41.08','vp09.00.40.08','vp8'];
 let videoConfig=null;
 for(let codec of codecList){
  let config={codec,width,height,framerate:fps,bitrate,latencyMode:'realtime',hardwareAcceleration:'no-preference',...(format==='mp4'?{avc:{format:'avc'}}:{})};
  try{if((await api.VideoEncoder.isConfigSupported(config)).supported){videoConfig=config;break}}catch{}
 }
 if(!videoConfig)throw Error(format==='mp4'?'H.264 encoding is unavailable at these settings. Try 720p/30 fps, Fast WebM or compatibility export.':'VP9/VP8 encoding is unavailable at these settings. Try a lower resolution or compatibility export.');
 let audioConfig=null;
 if(audio){
  if(!api.AudioEncoder||!api.AudioData)throw Error('This browser lacks native audio encoding. Try Chrome/Edge with audio WebCodecs support.');
  audioConfig={codec:format==='mp4'?'mp4a.40.2':'opus',sampleRate:SR,numberOfChannels:CHANNELS,bitrate:AB,...(format==='mp4'?{aac:{format:'aac'}}:{opus:{frameDuration:20000}})};
  try{if(!(await api.AudioEncoder.isConfigSupported(audioConfig)).supported)throw Error('unsupported')}catch{throw Error(format==='mp4'?'AAC encoding is unavailable in this browser. Fast WebM can keep the entire soundtrack using Opus.':'Opus encoding is unavailable in this browser. Choose compatibility export.')}
 }
 return {videoConfig,audioConfig};
}
const abortError=()=>new DOMException('Export cancelled.','AbortError');
const check=signal=>{if(signal?.aborted)throw abortError()};
const wait=()=>new Promise(r=>setTimeout(r,0));
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function fit(ctx,source,w=ctx.canvas.width,h=ctx.canvas.height){
 const sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;
 if(!(sw>0&&sh>0))throw Error('The source has no video frame.');
 const k=Math.min(w/sw,h/sh),dw=sw*k,dh=sh*k;ctx.fillStyle='#090b10';ctx.fillRect(0,0,w,h);ctx.drawImage(source,(w-dw)/2,(h-dh)/2,dw,dh);
}
function svgImage(svg,signal){
 check(signal);return new Promise((resolve,reject)=>{const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),img=new Image();let done=false;
  const finish=(error)=>{if(done)return;done=true;signal?.removeEventListener('abort',cancel);img.onload=img.onerror=null;URL.revokeObjectURL(url);error?reject(error):resolve(img)},cancel=()=>finish(abortError());
  signal?.addEventListener('abort',cancel,{once:true});img.onload=()=>finish();img.onerror=()=>finish(Error('Could not render SVG frame.'));img.src=url;
 });
}
function audioBlock(buffer,first,count,{loopStart=0,loopEnd=0,offset=0}={}){
 const out=new Float32Array(count*CHANNELS);if(!buffer)return out;const channels=buffer.numberOfChannels,rate=buffer.sampleRate,l=buffer.getChannelData(0),r=channels>1?buffer.getChannelData(1):l,loop=loopEnd>loopStart;
 for(let i=0;i<count;i++){let t=(first+i)/SR+offset;if(loop&&t>=loopEnd)t=loopStart+(t-loopStart)%(loopEnd-loopStart);let at=t*rate,p=Math.floor(at),f=at-p;if(p<0||p>=buffer.length)continue;out[i*2]=(l[p]||0)*(1-f)+(l[Math.min(p+1,l.length-1)]||0)*f;out[i*2+1]=(r[p]||0)*(1-f)+(r[Math.min(p+1,r.length-1)]||0)*f}
 return out;
}
async function fast(format,options){
 const {draw,seconds,buffer,signal,onProgress=()=>{},width=720,height=1280,fps=30,bitrate=3000000}=options;
 check(signal);const frames=Math.ceil(seconds*fps),total=frames/fps,audio=!!buffer;
 if(!(frames>0&&total<=1200))throw Error('Invalid or oversized Reel duration.');
 const cfg=await probe(format,{width,height,fps,bitrate,audio},window);check(signal);
 const sink=new M.Sink(null),mux=format==='mp4'?new M.MP4(sink,{width,height,fps,frames,total,videoCodec:cfg.videoConfig.codec,audio,sampleRate:SR,channels:CHANNELS,audioBitrate:AB}):new M.WebM(sink,{width,height,fps,frames,total,videoCodec:cfg.videoConfig.codec,audio,sampleRate:SR,channels:CHANNELS,audioBitrate:AB});
 let ve,ae,err,packets=[],sample=0;const out=canvas(width,height),ctx=out.getContext('2d',{alpha:false}),started=performance.now();
 const assert=()=>{check(signal);if(err)throw err};const collect=track=>(chunk,meta)=>{try{packets.push({...M.copyPacket(chunk,meta),track})}catch(e){err=e}};
 try{
  await mux.init();ve=new VideoEncoder({output:collect('video'),error:e=>err=e});ve.configure(cfg.videoConfig);
  if(audio){ae=new AudioEncoder({output:collect('audio'),error:e=>err=e});ae.configure(cfg.audioConfig)}
  const audioFrame=format==='mp4'?1024:960;
  for(let first=0;first<frames;first+=fps*2){
   const end=Math.min(frames,first+fps*2);
   for(let i=first;i<end;i++){
    assert();while(ve.encodeQueueSize>6){await wait();assert()}
    await draw(ctx,i/fps);assert();const timestamp=Math.round(i*1e6/fps),duration=Math.round((i+1)*1e6/fps)-timestamp,frame=new VideoFrame(out,{timestamp,duration});
    try{ve.encode(frame,{keyFrame:i===first})}finally{frame.close()}
    if(i%12===0){onProgress({format,progress:i/frames,rate:(i/fps)/Math.max(.01,(performance.now()-started)/1000),fast:true});await wait()}
   }
   if(ae){
    const target=end===frames?Math.ceil(Math.round(total*SR)/audioFrame)*audioFrame:Math.floor(end/fps*SR/audioFrame)*audioFrame,pcm=audioBlock(buffer,sample,target-sample,options);
    for(let at=sample;at<target;at+=audioFrame){assert();while(ae.encodeQueueSize>12){await wait();assert()}const a=new AudioData({format:'f32',sampleRate:SR,numberOfFrames:audioFrame,numberOfChannels:CHANNELS,timestamp:Math.round(at*1e6/SR),data:pcm.subarray((at-sample)*2,(at-sample+audioFrame)*2)});try{ae.encode(a)}finally{a.close()}}
    sample=target;
   }
   await ve.flush();if(ae)await ae.flush();assert();
   await mux.add(packets.splice(0).sort((a,b)=>a.timestamp-b.timestamp||(a.track==='video'?-1:1)));
   onProgress({format,progress:end/frames,rate:(end/fps)/Math.max(.01,(performance.now()-started)/1000),fast:true});
  }
  assert();return {blob:await mux.finish(),ext:format,fast:true};
 }catch(e){await sink.abort();throw e}finally{try{ve?.close()}catch{}try{ae?.close()}catch{}}
}
let outputLoading=null;
function outputTools(api=window){
 if(api.OpTubeVideoOutput)return Promise.resolve(api.OpTubeVideoOutput);
 if(!outputLoading)outputLoading=new Promise((resolve,reject)=>{const s=api.document.createElement('script');s.src=api.location?.protocol==='file:'?'https://optu.be/video-output.js':'/video-output.js';s.onload=()=>api.OpTubeVideoOutput?resolve(api.OpTubeVideoOutput):reject(Error('Video finalizer unavailable.'));s.onerror=()=>reject(Error('Could not load video finalizer.'));api.document.head.append(s)}).catch(e=>{outputLoading=null;throw e});return outputLoading;
}
function recordFormats(audio){
 if(window.OpTubeVideoOutput)return window.OpTubeVideoOutput.formats(window,audio);
 if(!window.MediaRecorder||typeof MediaRecorder.isTypeSupported!=='function'||!HTMLCanvasElement.prototype.captureStream)return [];
 return [{ext:'mp4',types:['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1.420028,mp4a.40.2','video/mp4']},{ext:'webm',types:['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm']}].flatMap(o=>{const mime=o.types.find(t=>MediaRecorder.isTypeSupported(t));return mime?[{ext:o.ext,mime}]:[]});
}
async function record(options,format){
 const {draw,seconds,buffer,signal,onProgress=()=>{},width=720,height=1280,fps=30,bitrate=3000000,audioContext,onStart=()=>{},onStop=()=>{}}=options;
 check(signal);if(!(seconds>0&&seconds<=1200))throw Error('Invalid Reel duration.');
 const out=canvas(width,height),ctx=out.getContext('2d',{alpha:false});let stream,rec,src,dest,raf=0,complete=false,settled=false,abort,finished;
 const audio=buffer?audioContext:null;if(buffer&&!audio)throw Error('Audio recording needs an unlocked audio context. Try again.');
 try{
  if(audio){let timer;try{await Promise.race([audio.resume(),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Audio recording is blocked. Try again.')),2500))])}finally{clearTimeout(timer)}if(audio.state!=='running')throw Error('Audio recording is blocked.');dest=audio.createMediaStreamDestination()}
  await draw(ctx,0);check(signal);stream=out.captureStream(fps);
  if(dest){for(let track of dest.stream.getAudioTracks())stream.addTrack(track);if(!stream.getAudioTracks().length)throw Error('No soundtrack audio track.')}
  const chunks=[];try{rec=new MediaRecorder(stream,{mimeType:format.mime,videoBitsPerSecond:bitrate})}catch{rec=new MediaRecorder(stream,{mimeType:format.mime})}
  finished=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};rec.onerror=e=>reject(e.error||Error('Video recorder failed.'));rec.onstop=()=>{settled=true;const blob=new Blob(chunks,{type:rec.mimeType||format.mime});if(!complete||!blob.size)reject(Error('Recording ended early.'));else resolve(blob)}});finished.catch(()=>{});
  rec.start(250);if(audio){src=audio.createBufferSource();src.buffer=buffer;if(options.loopEnd>options.loopStart){src.loop=true;src.loopStart=options.loopStart;src.loopEnd=options.loopEnd}src.connect(dest);src.start(audio.currentTime+.015,options.offset||0)}onStart();
  const start=performance.now(),rendering=new Promise((resolve,reject)=>{
   abort=()=>reject(abortError());signal?.addEventListener('abort',abort,{once:true});
   const tick=async now=>{if(settled||signal?.aborted){reject(signal?.aborted?abortError():Error('Recording ended early.'));return}const t=Math.min(seconds,Math.max(0,(now-start)/1000));try{await draw(ctx,t);check(signal);onProgress({format:format.ext,progress:t/seconds,rate:1,fast:false});if(t>=seconds)resolve();else raf=requestAnimationFrame(tick)}catch(e){reject(e)}};raf=requestAnimationFrame(tick);
  });
  await Promise.race([rendering,finished.then(()=>{throw Error('Recording ended early.')})]);check(signal);complete=true;if(rec.state!=='inactive')rec.stop();return {blob:await finished,ext:format.ext,fast:false};
 }finally{cancelAnimationFrame(raf);signal?.removeEventListener('abort',abort);try{onStop()}catch{}try{src?.stop();src?.disconnect()}catch{}try{if(rec&&rec.state!=='inactive')rec.stop()}catch{}stream?.getTracks().forEach(t=>t.stop());}
}
async function exportVideo(options){
 const {signal,onProgress=()=>{},live=false}=options,errors=[];
 const output=await outputTools();check(signal);
 const verify=async r=>{onProgress({format:r.ext,progress:1,rate:0,fast:r.fast,verifying:true});return {...r,...await output.finalize(r.blob,{signal,expected:options.seconds,requireAudio:!!options.buffer,format:r.ext})}};
 if(!live)for(let format of ['mp4','webm']){check(signal);try{return await verify(await fast(format,options))}catch(e){check(signal);errors.push(format+': '+String(e?.message||e))}}
 let attempt=0;
 for(let format of recordFormats(!!options.buffer)){check(signal);try{if(attempt++&&live){if(!options.onRetry)break;await options.onRetry()}return await verify(await record(options,format))}catch(e){check(signal);errors.push(format.ext+': '+String(e?.message||e))}}
 throw Error(errors.join('; ')||'This browser has no compatible video encoder with sound.');
}
return {exportVideo,outputTools,fit,svgImage,audioBlock,probe,fast,recordFormats};
})();
