/* OpTube video container finalization. Native browser codecs; no WASM/WebGL. */
window.OpTubeVideoOutput=(()=>{
'use strict';
const android=api=>/Android/i.test(api.navigator?.userAgent||'');
const webm={ext:'webm',name:'WebM',mimes:['video/webm;codecs=vp8,opus','video/webm;codecs=vp8','video/webm;codecs=vp9,opus','video/webm;codecs=vp9','video/webm']};
const mp4={ext:'mp4',name:'MP4',mimes:['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1.420028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1.42E01F','video/mp4']};
function formats(api=window,audio=false){
 const R=api.MediaRecorder;if(!R?.isTypeSupported||!api.HTMLCanvasElement?.prototype?.captureStream)return [];
 // Try known codec combinations before generic browser defaults.
 return [mp4,webm].flatMap(g=>{
  const found=g.mimes.filter(m=>{if(audio&&m.includes('codecs=')&&!m.includes(','))return false;try{return R.isTypeSupported(m)}catch{return false}});
  return found.length?[{ext:g.ext,name:g.name,mime:found[0]}]:[];
 });
}
const check=signal=>{if(signal?.aborted)throw new DOMException('Export cancelled.','AbortError')};
const bytes=(...a)=>Uint8Array.from(a);
function uint(n,min=1){if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid container offset.');let a=[];do{a.unshift(n%256);n=Math.floor(n/256)}while(n);while(a.length<min)a.unshift(0);return bytes(...a)}
function size(n){for(let k=1;k<=8;k++)if(n<2**(7*k)-1){const a=uint(n,k);a[0]|=1<<(8-k);return a}throw Error('Video exceeds the WebM container limit.')}
function elem(id,...parts){let len=parts.reduce((n,p)=>n+(p.size??p.byteLength),0);return new Blob([uint(id),size(len),...parts])}
function num(id,n,min=1){return elem(id,uint(n,min))}
function f64(n){const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,n);return a}
const ID={ebml:0x1a45dfa3,seg:0x18538067,info:0x1549a966,tracks:0x1654ae6b,cluster:0x1f43b675,cues:0x1c53bb6b,seek:0x114d9b74};
class Reader{
 constructor(blob,signal){this.blob=blob;this.signal=signal;this.base=-1;this.cache=new Uint8Array()}
 async read(at,n){check(this.signal);if(at<0||at+n>this.blob.size)throw Error('Truncated video container.');if(at<this.base||at+n>this.base+this.cache.length){this.base=at;this.cache=new Uint8Array(await this.blob.slice(at,Math.min(this.blob.size,at+Math.max(n,131072))).arrayBuffer())}return this.cache.subarray(at-this.base,at-this.base+n)}
 async head(at,end){if(at>=end)throw Error('Missing element.');let a=await this.read(at,Math.min(12,end-at));const vint=(at,keep)=>{const b=a[at];let k=1,m=128;while(m&&!(b&m)){m>>=1;k++}if(!m||at+k>a.length||keep&&k>4)throw Error('Invalid EBML header.');let v=keep?b:b&(m-1),unknown=!keep&&v===m-1;for(let i=1;i<k;i++){v=v*256+a[at+i];unknown=unknown&&a[at+i]===255}return [unknown?null:v,k]};let [id,k]=vint(0,true),[len,j]=vint(k,false),start=at+k+j,stop=len===null?end:start+len;if(!Number.isSafeInteger(stop)||stop>end||stop<start)throw Error('Truncated EBML element.');return {id,at,start,stop,unknown:len===null}}
 async value(e){if(e.stop-e.start>8)throw Error('Invalid EBML number.');let a=await this.read(e.start,e.stop-e.start);return a.reduce((n,b)=>n*256+b,0)}
 async children(start,end){let a=[];for(let p=start;p<end;){let e=await this.head(p,end);if(e.unknown)throw Error('Unexpected streaming element.');a.push(e);p=e.stop}return a}
 slice(e){return this.blob.slice(e.at,e.stop)}
}
async function webmFinalize(blob,{expected=0,requireAudio=false,signal}={}){
 const r=new Reader(blob,signal),header=await r.head(0,blob.size);if(header.id!==ID.ebml||header.unknown)throw Error('Not a WebM file.');
 const seg=await r.head(header.stop,blob.size);if(seg.id!==ID.seg)throw Error('WebM Segment missing.');
 const top=new Set([...Object.values(ID),0x1254c367,0x1043a770,0x1941a469]);
 let info,tracks,scale=1000000,videoTrack,audioTrack,videoCodec='',audioCodec='',defaultDuration=0,clusters=[],lastVideo=-Infinity,firstVideo=Infinity,lastAudio=-Infinity,vcount=0,acount=0,keys=0;
 async function packet(e,tc,key){
  let a=await r.read(e.start,Math.min(12,e.stop-e.start)),n=1,m=128;
  while(m&&!(a[0]&m)){n++;m>>=1}if(!m||a.length<n+3)throw Error('Invalid WebM block.');
  let track=a[0]&(m-1);for(let i=1;i<n;i++)track=track*256+a[i];
  let rel=(a[n]<<8)|a[n+1];if(rel&32768)rel-=65536;
  const t=tc+rel;
  if(track===videoTrack){vcount++;firstVideo=Math.min(firstVideo,t);lastVideo=Math.max(lastVideo,t);if(key??!!(a[n+2]&128)){keys++;return Math.max(0,t)}}
  if(track===audioTrack){acount++;lastAudio=Math.max(lastAudio,t)}
  return null;
 }
 for(let p=seg.start;p<seg.stop;){
  check(signal);const e=await r.head(p,seg.stop);
  if(e.id===ID.info){if(e.unknown)throw Error('Invalid WebM Info.');info=[];for(let c of await r.children(e.start,e.stop)){if(c.id===0x2ad7b1)scale=await r.value(c);if(c.id!==0x4489&&c.id!==0xbf)info.push(r.slice(c))}}
  else if(e.id===ID.tracks){
   if(e.unknown)throw Error('Invalid WebM Tracks.');tracks=r.slice(e);
   for(let c of await r.children(e.start,e.stop))if(c.id===0xae){let n,t,d=0,codec='';for(let x of await r.children(c.start,c.stop)){if(x.id===0xd7)n=await r.value(x);if(x.id===0x83)t=await r.value(x);if(x.id===0x23e383)d=await r.value(x);if(x.id===0x86)codec=new TextDecoder().decode(await r.read(x.start,x.stop-x.start))}
    if(t===1){videoTrack=n;defaultDuration=d;videoCodec=codec}if(t===2){audioTrack=n;audioCodec=codec}
   }
  }else if(e.id===ID.cluster){
   if(!videoTrack)throw Error('WebM has no video track.');let tc=0,keyAt=null,parts=[],q=e.start;
   for(;q<e.stop;){const b=await r.head(q,e.stop);if(e.unknown&&top.has(b.id))break;if(b.unknown)throw Error('Invalid WebM cluster.');
    if(b.id===0xe7)tc=await r.value(b);
    if(b.id===0xa3){let key=await packet(b,tc,null);if(keyAt===null&&key!==null)keyAt=key}
    if(b.id===0xa0){let group=await r.children(b.start,b.stop),block=group.find(x=>x.id===0xa1);if(block){let key=await packet(block,tc,!group.some(x=>x.id===0xfb));if(keyAt===null&&key!==null)keyAt=key}}
    if(![0xbf,0xa7,0xab].includes(b.id))parts.push(r.slice(b));q=b.stop;
   }
   clusters.push({blob:elem(ID.cluster,...parts),keyAt});p=q;continue;
  }else if(e.unknown)throw Error('Unrecognized streaming WebM element.');
  p=e.stop;
 }
 if(!info||!tracks||!scale||!vcount||!keys||!/^V_(VP8|VP9|AV1)$/.test(videoCodec))throw Error('WebM contains no complete decodable video track.');
 if(requireAudio&&(!acount||!/^A_(OPUS|VORBIS)$/.test(audioCodec)))throw Error('The WebM soundtrack was not recorded.');
 const observed=(lastVideo-firstVideo)*scale/1e9;
 if(expected>1.5&&(vcount<2||observed<expected-Math.max(1.5,expected*.2)))throw Error('Recording contains less video than requested.');
 const interval=defaultDuration>0?defaultDuration/scale:vcount>1?(lastVideo-firstVideo)/(vcount-1):33.333*1e6/scale;
 const duration=Math.max(lastVideo+interval,acount?lastAudio+20*1e6/scale:0);
 if(!(duration>0&&Number.isFinite(duration)))throw Error('Invalid WebM duration.');
 const information=elem(ID.info,...info,elem(0x4489,f64(duration)));
 const seek=(id,offset)=>elem(0x4dbb,elem(0x53ab,uint(id)),num(0x53ac,offset,8));
 const head=(a,b,c)=>elem(ID.seek,seek(ID.info,a),seek(ID.tracks,b),seek(ID.cues,c));
 const first=head(0,0,0).size,trackAt=first+information.size;
 let pos=trackAt+tracks.size,points=[];
 for(let c of clusters){if(c.keyAt!==null)points.push(elem(0xbb,num(0xb3,c.keyAt),elem(0xb7,num(0xf7,videoTrack),num(0xf1,pos))));pos+=c.blob.size}
 const cues=elem(ID.cues,...points),seekHead=head(first,trackAt,pos);
 return new Blob([r.slice(header),elem(ID.seg,seekHead,information,tracks,...clusters.map(c=>c.blob),cues)],{type:'video/webm'});
}
async function mp4Check(blob,{requireAudio=false,signal}={}){
 const r=new Reader(blob,signal);let ftyp=false,moov=false,mdat=false,video=false,audio=false;
 async function scan(start,end,level=0){for(let p=start;p<end;){const b=await r.read(p,Math.min(16,end-p));if(b.length<8)throw Error('Invalid MP4 box.');const view=new DataView(b.buffer,b.byteOffset,b.byteLength);let n=view.getUint32(0),type=String.fromCharCode(...b.subarray(4,8)),h=8;
  if(n===1){if(b.length<16)throw Error('Invalid MP4 size.');n=view.getUint32(8)*4294967296+view.getUint32(12);h=16}else if(n===0)n=end-p;
  if(n<h||!Number.isSafeInteger(n)||p+n>end)throw Error('Truncated MP4 box.');
  if(level===0){if(type==='ftyp')ftyp=true;if(type==='moov')moov=true;if(type==='mdat'&&n>h)mdat=true}
  if(['moov','trak','mdia','minf','stbl'].includes(type))await scan(p+h,p+n,level+1);
  if(type==='hdlr'&&n>=h+12){const x=await r.read(p+h+8,4),t=String.fromCharCode(...x);if(t==='vide')video=true;if(t==='soun')audio=true}
  p+=n;
 }}
 await scan(0,blob.size);if(!ftyp||!moov||!mdat||!video||requireAudio&&!audio)throw Error('MP4 is incomplete or missing a required track.');
 return blob.slice(0,blob.size,'video/mp4');
}
async function verifyPlayback(blob,{api=window,signal,expected=0}={}){
 if(!api.document?.createElement||!api.URL?.createObjectURL)return;
 check(signal);const v=api.document.createElement('video');if(!('readyState' in v)||typeof v.load!=='function')return;
 const url=api.URL.createObjectURL(blob);
 try{await new Promise((resolve,reject)=>{
  let timer,done=false;const finish=err=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);v.onloadeddata=v.oncanplay=v.onerror=null;err?reject(err):resolve()};
  const abort=()=>finish(new DOMException('Export cancelled.','AbortError'));
  const ready=()=>{if(v.readyState<2)return;if(!v.videoWidth)return finish(Error('Video has no decoded picture.'));if(!Number.isFinite(v.duration)||v.duration<=0)return finish(Error('Video has no valid duration.'));if(expected>1.5&&v.duration<expected-Math.max(1.5,expected*.2))return finish(Error('Video ended before the requested duration.'));finish()};
  v.muted=true;v.playsInline=true;v.preload='auto';v.onloadeddata=v.oncanplay=ready;v.onerror=()=>finish(Error('This browser cannot decode the exported video.'));signal?.addEventListener('abort',abort,{once:true});
  timer=setTimeout(()=>finish(Error('The exported video could not be verified in this browser.')),12000);v.src=url;v.load();ready();
 })}finally{v.removeAttribute('src');v.load();api.URL.revokeObjectURL(url)}
}
async function finalize(blob,options={}){
 check(options.signal);if(!blob||blob.size<16)throw Error('No complete video data was produced.');
 const b=new Uint8Array(await blob.slice(0,12).arrayBuffer());let result,ext;
 if(b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3){ext='webm';result=await webmFinalize(blob,options)}
 else if(String.fromCharCode(...b.subarray(4,8))==='ftyp'){ext='mp4';result=await mp4Check(blob,options)}
 else throw Error('The recorder did not return a recognized video container.');
 if(options.format&&options.format!==ext)throw Error('The encoder returned a different video format.');
 if(options.playback!==false)await verifyPlayback(result,options);
 return {blob:result,ext};
}
function save(blob,filename,api=window){
 const doc=api.document,u=api.URL.createObjectURL(blob);
 const download=()=>{const a=doc.createElement('a');a.href=u;a.download=filename;doc.body.append(a);a.click();a.remove()};
 if(!android(api)||!blob.type.startsWith('video/')){download();setTimeout(()=>api.URL.revokeObjectURL(u),120000);return 'Download requested.'}
 // A fresh user gesture helps Android WebView hand off the Blob to its download manager.
 // Preview the actual encoded video, not the animation stage.
 let dialog=doc.createElement('dialog');
 if(typeof dialog.showModal!=='function'){download();setTimeout(()=>api.URL.revokeObjectURL(u),120000);return 'Download requested.'}
 dialog.setAttribute('aria-label','Save exported video');dialog.style.cssText='max-width:min(90vw,480px);max-height:90dvh;overflow:auto;padding:18px;border:1px solid #555;border-radius:14px;background:#17191d;color:#fff;font:15px system-ui;z-index:2147483647';
 const title=doc.createElement('h2');title.textContent='Video ready';title.style.cssText='font-size:20px;margin:0 0 10px';
 const note=doc.createElement('p');note.textContent='Check playback, then save the video.';note.style.margin='0 0 10px';
 const v=doc.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=u;v.style.cssText='display:block;max-width:100%;width:100%;max-height:55dvh;background:#000';
 const actions=doc.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin-top:12px';
 const button=(label,fn)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:12px;border-radius:8px;border:1px solid #888;background:#30343b;color:#fff;font:600 14px system-ui';b.onclick=fn;actions.append(b);return b};
 button('Save video',()=>{download();note.textContent='Download requested. If your gallery cannot play this file, try sharing it or opening it in the browser.'});
 try{const file=new api.File([blob],filename,{type:blob.type});if(api.navigator?.canShare?.({files:[file]}))button('Share video',async()=>{try{await api.navigator.share({files:[file]});note.textContent='Video shared.'}catch(e){if(e.name!=='AbortError')note.textContent='Sharing unavailable. Try Save video.'}})}catch{}
 button('Close',()=>dialog.close());dialog.append(title,note,v,actions);doc.body.append(dialog);
 dialog.addEventListener('close',()=>{v.pause();v.removeAttribute('src');v.load();dialog.remove();setTimeout(()=>api.URL.revokeObjectURL(u),120000)},{once:true});
 try{dialog.showModal();return 'Video ready. Preview and save the file.'}catch{dialog.remove();download();setTimeout(()=>api.URL.revokeObjectURL(u),120000);return 'Download requested.'}
}
return {android,formats,finalize,verifyPlayback,save};
})();
