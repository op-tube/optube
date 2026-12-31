/* OpTube 180° viewer. Normal playback and Cardboard use SVG/Canvas2D.
   WebGL is initialized ONLY after an explicit immersive WebXR request. */
window.OpTubeVR=(()=>{
"use strict";
const PI=Math.PI,HALF=PI*9/32,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const css=`
.optube-vr{position:fixed;inset:0;z-index:2147483646;background:#050609;color:white;font:14px/1.4 system-ui;display:flex;flex-direction:column;overflow:hidden;touch-action:none;isolation:isolate}
.optube-vr canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.optube-vr-top,.optube-vr-controls{position:absolute;z-index:2;left:0;right:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px max(12px,env(safe-area-inset-left));background:#10131bde;backdrop-filter:blur(7px)}
.optube-vr-top{top:0;justify-content:space-between}.optube-vr-top strong{font-size:17px}.optube-vr-controls{bottom:0;justify-content:center;padding-bottom:max(12px,env(safe-area-inset-bottom))}
.optube-vr button{font:650 13px system-ui;padding:9px 12px;border:1px solid #ffffff32;color:#fff;background:#252a38;border-radius:8px;cursor:pointer}
.optube-vr button:disabled{opacity:.45;cursor:default}.optube-vr button[aria-pressed=true]{background:#b7274d}.optube-vr button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.optube-vr-size{display:flex;align-items:center;gap:7px;white-space:nowrap;font-size:12px;touch-action:auto}.optube-vr-size[hidden]{display:none!important}.optube-vr-size input{width:94px;accent-color:#b7274d;touch-action:auto}.optube-vr-tech{font-size:12px;color:#c1c8d4;text-align:center;flex:1 1 100%}.optube-vr[data-hide=true] .optube-vr-controls,.optube-vr[data-hide=true] .optube-vr-top{visibility:hidden}
@media(max-width:650px){.optube-vr button{padding:8px;font-size:12px}.optube-vr-top,.optube-vr-controls{gap:5px;padding:8px}.optube-vr-top strong{font-size:15px}}`;
function make(tag,cls,text){let e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function makeButton(text,action){const b=make('button','',text);b.type='button';b.onclick=action;return b}
function direction(e){if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return null;let a=e.alpha*PI/180,b=e.beta*PI/180,g=e.gamma*PI/180;
 let x=-Math.sin(g),y=Math.sin(b)*Math.cos(g),z=-Math.cos(b)*Math.cos(g),wx=Math.cos(a)*x-Math.sin(a)*y,wy=Math.sin(a)*x+Math.cos(a)*y;
 return {yaw:Math.atan2(wx,wy),pitch:Math.asin(clamp(z,-1,1))};
}
function mesh(cols=64,rows=28){
 let a=[],idx=[];for(let j=0;j<=rows;j++){let v=j/rows,p=(v*2-1)*HALF;
  for(let i=0;i<=cols;i++){let u=i/cols,t=(u-.5)*PI;a.push(8*Math.sin(t)*Math.cos(p),8*Math.sin(p),-8*Math.cos(t)*Math.cos(p),u,v)}
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let k=j*(cols+1)+i;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
 return {vertices:new Float32Array(a),indices:new Uint16Array(idx)};
}
function glRenderer(gl){
 const shader=(type,src)=>{const x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x)||'VR shader failed');return x};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 uv;uniform mat4 projection,view;varying vec2 tex;void main(){tex=uv;gl_Position=projection*view*vec4(p,1.0);}'),fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 tex;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,tex);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'VR shader link failed');gl.useProgram(program);
 let m=mesh(),v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'p'),uv=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
 const image=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.uniform1i(gl.getUniformLocation(program,'image'),0);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
 const pu=gl.getUniformLocation(program,'projection'),vu=gl.getUniformLocation(program,'view');let revision=-1,viewMatrix=new Float32Array(16);
 function render(frame,ref,layer,source,rev){
  const pose=frame.getViewerPose(ref);gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clearColor(.018,.021,.03,1);gl.clear(gl.COLOR_BUFFER_BIT);if(!pose)return;
  if(revision!==rev){gl.bindTexture(gl.TEXTURE_2D,image);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);revision=rev}
  for(const eye of pose.views){const vp=layer.getViewport(eye);if(!vp)continue;gl.viewport(vp.x,vp.y,vp.width,vp.height);viewMatrix.set(eye.transform.inverse.matrix);viewMatrix[12]=viewMatrix[13]=viewMatrix[14]=0;gl.uniformMatrix4fv(pu,false,eye.projectionMatrix);gl.uniformMatrix4fv(vu,false,viewMatrix);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0)}
 }
 return {render,dispose(){gl.deleteTexture(image);gl.deleteBuffer(i);gl.deleteBuffer(v);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}};
}
// CPU projection: sample a spherical longitude per column, accounting for
// perspective. Two equal monoscopic views are displayed in Cardboard mode.
function project(ctx,source,x0,w,h,yaw,pitch){
 const f=w/2,cy=h/2,step=Math.max(2,Math.ceil(w/180)),sw=source.width,sh=source.height;
 ctx.save();ctx.beginPath();ctx.rect(x0,0,w,h);ctx.clip();ctx.fillStyle='#050609';ctx.fillRect(x0,0,w,h);
 for(let x=0;x<w;x+=step){let dx=Math.min(step,w-x),q=(x+dx*.5-w*.5)/f,theta=Math.atan(q),angle=wrap(yaw+theta);if(angle<-PI/2||angle>PI/2)continue;
  let sx=(angle/PI+.5)*sw,delta=Math.max(1,sw/PI*Math.abs(Math.atan(q+dx/f)-theta)),focal=f*Math.sqrt(1+q*q),top=cy-focal*Math.tan(clamp(HALF-pitch,-1.54,1.54)),bottom=cy-focal*Math.tan(clamp(-HALF-pitch,-1.54,1.54));if(bottom>top+1)ctx.drawImage(source,clamp(sx-delta/2,0,sw-1),0,Math.min(delta,sw-clamp(sx-delta/2,0,sw-1)),sh,x0+x,top,dx+.5,bottom-top)
 }
 ctx.restore();
}
// Center a smaller aperture around each optical axis. On extra-wide phones
// use the shorter of eye width and screen height, avoiding an oversized view.
function projectCardboard(ctx,source,w,h,yaw,pitch,fill=.65){
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 const half=Math.floor(w/2);
 for(const [start,eyeWidth] of [[0,half],[half,w-half]]){
  if(eyeWidth<1)continue;
  const aperture=Math.max(1,Math.floor(Math.min(eyeWidth,h)*clamp(fill,.45,.9)));
  project(ctx,source,start+Math.floor((eyeWidth-aperture)/2),aperture,h,yaw,pitch);
 }
}
let active=null;
function open(options){
 if(active)return active;
 const {stage,toggle,playing,seek,clock,onClose=()=>{}}=options;if(!stage)throw Error('Movie stage unavailable.');
 const style=make('style');style.textContent=css;document.head.append(style);
 const root=make('section','optube-vr');root.setAttribute('role','dialog');root.setAttribute('aria-label','OpTube 180° VR player');
 const view=make('canvas');view.setAttribute('aria-label','180 degree movie view');const ctx=view.getContext('2d',{alpha:false}),source=make('canvas');source.width=960;source.height=540;const sc=source.getContext('2d',{alpha:false});sc.fillStyle='#050609';sc.fillRect(0,0,960,540);
 const top=make('header','optube-vr-top'),heading=make('strong','','OpTube · 180°'),controls=make('div','optube-vr-controls'),status=make('div','optube-vr-tech','Drag to look around. Choose Motion or Cardboard on a phone.');status.setAttribute('role','status');
 let session=null,renderer=null,gl=null,dead=false,dirty=true,loading=false,url=null,revision=0,frameId=0,cardboard=false,motion=false,lastMotion=null,home=null,yaw=0,pitch=0,drag=null,hideTimer=0,entering=false,lastSnapshot=-Infinity,lastArt='',lastProjection='',cardboardFill=.65;
 try{const saved=localStorage.getItem('optube-cardboard-width-v1');if(saved!==null&&Number.isFinite(+saved))cardboardFill=clamp(+saved,.45,.9)}catch{}
 function show(){root.dataset.hide='false';clearTimeout(hideTimer);if(cardboard)hideTimer=setTimeout(()=>root.dataset.hide='true',5000)}
 const play=makeButton(playing()?'Pause':'Play',()=>{toggle();sync();show()}),back=makeButton('−10s',()=>{seek(-10);show()}),next=makeButton('+10s',()=>{seek(10);show()}),center=makeButton('Recenter',()=>{yaw=pitch=0;if(lastMotion)home={...lastMotion};show()}),motionBtn=makeButton('Motion',()=>enableMotion()),card=makeButton('Cardboard',()=>switchCardboard()),xr=makeButton('Enter immersive VR',()=>enterXR()),exit=makeButton('Exit VR',()=>close());xr.disabled=true;xr.title='Checking headset support';
 const sizeLabel=make('label','optube-vr-size'),sizeInput=make('input'),sizeText=make('span');sizeLabel.hidden=true;sizeInput.type='range';sizeInput.min='45';sizeInput.max='90';sizeInput.step='5';sizeInput.value=String(Math.round(cardboardFill*100));sizeInput.setAttribute('aria-label','Cardboard image width');sizeText.textContent='Size '+sizeInput.value+'%';sizeInput.oninput=()=>{cardboardFill=Number(sizeInput.value)/100;sizeText.textContent='Size '+sizeInput.value+'%';try{localStorage.setItem('optube-cardboard-width-v1',String(cardboardFill))}catch{}show()};sizeLabel.append(sizeText,sizeInput);
 top.append(heading,exit);controls.append(back,play,next,center,motionBtn,card,sizeLabel,xr,status);root.append(view,top,controls);document.body.append(root);
 function sync(){play.textContent=playing()?'Pause':'Play'}
 function setStatus(s){status.textContent=s;show()}
 const observer=new MutationObserver(()=>{dirty=true});observer.observe(stage,{childList:true,subtree:true,attributes:true});
 function snapshot(){
  if(dead||loading||!dirty||performance.now()-lastSnapshot<32)return;dirty=false;lastSnapshot=performance.now();const art=stage.innerHTML;if(art===lastArt)return;lastArt=art;loading=true;
  let image=new Image(),blob=new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">'+art+'</svg>'],{type:'image/svg+xml'});url=URL.createObjectURL(blob);let own=url;
  const done=()=>{URL.revokeObjectURL(own);if(url===own)url=null;loading=false};
  image.onload=()=>{if(!dead){sc.fillStyle='#050609';sc.fillRect(0,0,960,540);sc.drawImage(image,0,0,960,540);revision++}done()};image.onerror=()=>{lastArt='';done()};image.src=own;
 }
 function draw(){
  if(dead||session)return;snapshot();let box=view.getBoundingClientRect(),scale=Math.min(1,1280/Math.max(1,box.width),1024/Math.max(1,box.height)),w=Math.max(2,Math.round(box.width*scale)),h=Math.max(2,Math.round(box.height*scale));if(view.width!==w||view.height!==h){view.width=w;view.height=h}
  const signature=[w,h,revision,yaw,pitch,cardboard,cardboard?cardboardFill:1].join(':');if(signature!==lastProjection){lastProjection=signature;if(cardboard)projectCardboard(ctx,source,w,h,yaw,pitch,cardboardFill);else project(ctx,source,0,w,h,yaw,pitch);}
  sync();frameId=requestAnimationFrame(draw)
 }
 function orientation(e){let d=direction(e);if(!d)return;lastMotion=d;if(!motion)return;if(!home)home={...d};yaw=wrap(d.yaw-home.yaw);pitch=clamp(d.pitch-home.pitch,-PI*.47,PI*.47)}
 window.addEventListener('deviceorientation',orientation,true);
 async function enableMotion(){
  if(motion){motion=false;motionBtn.setAttribute('aria-pressed','false');setStatus('Motion off. Drag to look around.');return}
  try{if(typeof DeviceOrientationEvent==='undefined')throw Error('Motion sensors are unavailable. Drag to look around.');
   if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('Motion access was denied. Drag to look around.');
   motion=true;home=lastMotion?{...lastMotion}:null;yaw=pitch=0;motionBtn.setAttribute('aria-pressed',String(motion));setStatus(motion?'Motion enabled. Rotate the device to look; Recenter resets your direction.':'Motion off. Drag to look around.');
  }catch(e){setStatus(String(e?.message||e))}
 }
 function switchCardboard(){
  cardboard=!cardboard;sizeLabel.hidden=!cardboard;card.setAttribute('aria-pressed',String(cardboard));show();
  if(cardboard){if(!motion)enableMotion();try{root.requestFullscreen?.()?.then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}catch{}setStatus('Place your phone in Cardboard in landscape. Use Size to adjust the black side borders; tap to show controls.')}
  else{if(document.fullscreenElement===root)document.exitFullscreen?.().catch(()=>{});setStatus('Drag to look around. Choose Motion on a phone.')}
 }
 view.addEventListener('pointerdown',e=>{show();drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};view.setPointerCapture?.(e.pointerId)});
 view.addEventListener('pointermove',e=>{if(!drag)return;yaw=wrap(yaw-(e.clientX-drag.x)*.005);pitch=clamp(pitch+(e.clientY-drag.y)*.005,-PI*.47,PI*.47);drag.x=e.clientX;drag.y=e.clientY});
 view.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<8){show()}drag=null});view.addEventListener('pointercancel',()=>drag=null);
 function key(e){if(dead||e.target?.isContentEditable||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;if(e.key==='Escape'){e.preventDefault();close()}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw=wrap(yaw-.12);if(e.key==='ArrowRight')yaw=wrap(yaw+.12);if(e.key==='ArrowUp')pitch=clamp(pitch+.12,-1.47,1.47);if(e.key==='ArrowDown')pitch=clamp(pitch-.12,-1.47,1.47);show()}else if((e.key==='k'||e.key===' ')&&e.target?.tagName!=='BUTTON'){e.preventDefault();toggle();sync();show()}}
 root.addEventListener('keydown',key);root.tabIndex=0;root.focus();
 if(navigator.xr?.isSessionSupported&&window.XRWebGLLayer){navigator.xr.isSessionSupported('immersive-vr').then(ok=>{if(dead)return;xr.disabled=!ok;xr.title=ok?'Enter immersive headset mode':'Immersive WebXR is unavailable here; use 180° or Cardboard.'}).catch(()=>{})}
 async function enterXR(){
  if(dead||session||entering)return;entering=true;xr.disabled=true;
  try{
   if(!playing())toggle();sync();
   const nextSession=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});if(dead){await nextSession.end();return}session=nextSession;
   // Only this action creates a WebGL context. Animation itself remains SVG.
   const glCanvas=make('canvas');gl=glCanvas.getContext('webgl',{xrCompatible:true,alpha:false,antialias:true});if(!gl)throw Error('Immersive presentation could not create WebGL.');
   if(gl.makeXRCompatible)await gl.makeXRCompatible();
   const layer=new XRWebGLLayer(session,gl);session.updateRenderState({baseLayer:layer});let ref=await session.requestReferenceSpace('local');renderer=glRenderer(gl);cancelAnimationFrame(frameId);clock?.use(session);
   const own=session;own.addEventListener('select',()=>{toggle();sync()});
   own.addEventListener('end',()=>{if(session!==own)return;session=null;clock?.use(null);try{renderer?.dispose()}catch{}renderer=null;gl=null;xr.disabled=false;if(!dead){setStatus('Immersive VR ended.');draw()}},{once:true});
   function xrFrame(now,frame){if(dead||session!==own)return;snapshot();try{renderer.render(frame,ref,layer,source,revision)}catch(e){setStatus('VR frame failed: '+e.message);own.end().catch(()=>{});return}own.requestAnimationFrame(xrFrame)}
   own.requestAnimationFrame(xrFrame);setStatus('Headset: use the controller trigger to play/pause; system menu exits VR.');
  }catch(e){const failed=session;session=null;clock?.use(null);try{if(failed)await failed.end()}catch{}try{renderer?.dispose()}catch{}renderer=null;gl=null;if(!dead){xr.disabled=false;setStatus('Immersive VR unavailable: '+String(e?.message||e));cancelAnimationFrame(frameId);draw()}}
  finally{entering=false}
 }
 function close(){
  if(dead)return;dead=true;active=null;observer.disconnect();clearTimeout(hideTimer);cancelAnimationFrame(frameId);window.removeEventListener('deviceorientation',orientation,true);if(url)URL.revokeObjectURL(url);clock?.use(null);const old=session;session=null;try{if(old)old.end().catch(()=>{})}catch{}try{renderer?.dispose()}catch{}if(document.fullscreenElement===root)document.exitFullscreen?.().catch(()=>{});root.remove();style.remove();onClose();
 }
 active={close,get immersive(){return !!session}};draw();show();return active;
}
return {open,mesh,direction,project,projectCardboard};
})();
