/* On-demand download utilities. No media, synthesis or assets are fetched until used. */
window.OpTubeReelFiles=(()=>{
"use strict";
function wav(buffer){
 const channels=Math.min(2,buffer.numberOfChannels),length=buffer.length,rate=buffer.sampleRate;
 if(!channels||!length||length*channels*2>0xffffffff-44)throw Error('Audio file is too large.');
 const bytes=new ArrayBuffer(44+length*channels*2),v=new DataView(bytes);let label=(p,x)=>{for(let i=0;i<x.length;i++)v.setUint8(p+i,x.charCodeAt(i))};
 label(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);label(8,'WAVE');label(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);label(36,'data');v.setUint32(40,length*channels*2,true);
 const data=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));let p=44;
 for(let i=0;i<length;i++)for(let c=0;c<channels;c++){const x=Math.min(1,Math.max(-1,data[c][i]||0));v.setInt16(p,Math.round(x<0?x*32768:x*32767),true);p+=2}
 return new Blob([bytes],{type:'audio/wav'});
}
return {wav};
})();
