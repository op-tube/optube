/* OpTube procedural Reels: original music, choreography, texting fiction and illustrated facts. */
window.ReelExtras=(()=>{
'use strict';
const rng=seed=>{let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let x=n;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296}};
const pick=(r,a)=>a[Math.floor(r()*a.length)],randSeed=()=>Math.floor(Math.random()*2147483647)+1;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Each story is a self-contained JSON string. No server, requests or chat logs.
const STORIES_JSON=String.raw`[
{"title":"The wrong umbrella","category":"Love","people":["Mina","Alex"],"messages":[[0,"I think I accidentally took your umbrella at the station."],[1,"Is it blue with a tiny cloud on the handle?"],[0,"Yes! I left yours with the receptionist. Sorry!"],[1,"No problem. Mine gets lonely when it isn't raining."],[0,"That is the strangest way anyone has asked me about the weather."],[1,"Then let me be less strange. Coffee tomorrow?"],[0,"Only if we bring the correct umbrellas."],[1,"Deal. See you at two."]]},
{"title":"The last library book","category":"Love","people":["Jae","Sora"],"messages":[[0,"I found your note in the library book."],[1,"Oh no. Which note?"],[0,"The one that says the ending is terrible but the person who reads this might be wonderful."],[1,"I was having a dramatic afternoon."],[0,"I read it anyway. You were right about the ending."],[1,"Want to complain about it over lunch?"],[0,"Yes. I think that would be a much better ending."],[1,"Tomorrow then."]]},
{"title":"A train worth missing","category":"Love","people":["Noah","Ellie"],"messages":[[0,"I missed the train."],[1,"Again?"],[0,"I stayed to help you find your lost glove."],[1,"I found it in my other pocket. I owe you an apology."],[0,"Actually I owe you a question."],[1,"Ask it."],[0,"Could we take the next train together? Not because of the glove."],[1,"I was hoping you'd say that."]]},
{"title":"Two seats","category":"Love","people":["Yuna","Min"],"messages":[[0,"There are two tickets for the local theatre in my bag."],[1,"Who is the other one for?"],[0,"Someone who laughs at my terrible jokes."],[1,"That's a surprisingly narrow audience."],[0,"Would you like to be that audience?"],[1,"Yes. But I reserve the right to laugh at the actors too."],[0,"That's fair."],[1,"See you Saturday."]]},
{"title":"A small act of courage","category":"Love","people":["Sam","Ren"],"messages":[[0,"I have something to tell you, but I keep deleting the message."],[1,"You don't have to make it perfect."],[0,"I've liked spending time with you more than I expected."],[1,"I feel the same."],[0,"Really?"],[1,"Really. We can take it slowly."],[0,"That makes me ridiculously happy."],[1,"Let's talk in person after work."]]},
{"title":"The recipe","category":"Love","people":["Hana","Leo"],"messages":[[0,"Your bread recipe has one problem."],[1,"What is it?"],[0,"It says serve with someone you love. I only have the bread."],[1,"I happen to be free tonight."],[0,"Are you volunteering for the bread or the other part?"],[1,"Both, if that's okay with you."],[0,"More than okay."],[1,"I'll bring the soup."]]},
{"title":"Forty notifications","category":"Quitting phones","people":["Izzy","Zara"],"messages":[[0,"I turned my phone off for an hour and came back to forty notifications."],[1,"How many actually needed you?"],[0,"Two. One was a delivery and one was you."],[1,"Then the other thirty-eight can wait."],[0,"I keep checking as if something is happening without me."],[1,"Something is happening with you. Want to go for a walk?"],[0,"Yes. I'm leaving the phone at home."],[1,"I'll meet you by the gate."]]},
{"title":"The missing evening","category":"Quitting phones","people":["Jiho","Dae"],"messages":[[0,"How is it already midnight? I only opened my phone for five minutes."],[1,"That happened to me yesterday."],[0,"I'm tired of losing the evening."],[1,"I moved my apps off the home screen. It gives me a second to choose."],[0,"I'm trying ChillSpace instead of my endless feed."],[1,"Let's do an offline evening tomorrow."],[0,"Tea and the board game?"],[1,"Exactly. No streaks required."]]},
{"title":"A photo just for us","category":"Quitting phones","people":["Kira","Ben"],"messages":[[0,"Do you want me to post the photo from the beach?"],[1,"Could we keep this one just for us?"],[0,"Sure. I actually like that."],[1,"I used to think a day didn't count if I hadn't shared it."],[0,"It counts when we remember how it felt."],[1,"Can you print a copy?"],[0,"Already ordered two."],[1,"That's better than a hundred likes."]]},
{"title":"The pocket alarm","category":"Quitting phones","people":["Lily","Owen"],"messages":[[0,"I reached for my phone in the middle of breakfast."],[1,"Was it important?"],[0,"No. Just muscle memory."],[1,"I keep mine in a drawer when I cook."],[0,"I'll try that tomorrow."],[1,"Want an actual alarm clock? I have a spare."],[0,"Yes please. One less reason to take it to bed."],[1,"I'll drop it round."]]},
{"title":"No goodbye post","category":"Quitting phones","people":["Marin","June"],"messages":[[0,"I'm deleting the app tonight. Should I tell everyone first?"],[1,"Tell the friends you actually want to stay in touch with."],[0,"I was drafting a whole speech."],[1,"You don't owe the feed an announcement."],[0,"I sent my number to two friends."],[1,"Lovely. What are you doing with the extra time?"],[0,"Starting the book you gave me."],[1,"Then I've got nothing more to say. Enjoy it."]]},
{"title":"A Sunday without screens","category":"Quitting phones","people":["Nina","Ari"],"messages":[[0,"I want to try a screen-free Sunday."],[1,"I join you, but I still need my phone for directions."],[0,"That's fine. Let's use it when we need it."],[1,"No scrolling while we wait for the bus?"],[0,"No scrolling. We can talk instead."],[1,"I'll pack snacks."],[0,"And a paper map."],[1,"This is going to be an excellent adventure."]]}
]`;
const stories=JSON.parse(STORIES_JSON);
const facts=[
 {title:'Why the Moon shines',art:'moon',text:'The Moon does not produce visible light of its own. We see it because sunlight reflects from its surface. The lit part we see changes as the Moon moves around Earth.'},
 {title:'Why we have day and night',art:'earth',text:'Earth spins around its axis. When your location faces the Sun it experiences daylight, and when it faces away, night arrives. One rotation takes about a day.'},
 {title:'Where rain comes from',art:'rain',text:'Water evaporates from oceans, lakes and soil. Water vapour can cool and condense into tiny droplets in clouds. When droplets grow heavy enough, they can fall as rain.'},
 {title:'How a rainbow forms',art:'rainbow',text:'Sunlight contains many colours. Water droplets bend and reflect the light, separating the colours so a rainbow becomes visible when the geometry is right.'},
 {title:'Plants make their own food',art:'plant',text:'Green plants use light energy, water and carbon dioxide to make sugars through photosynthesis. Oxygen is released in the process.'},
 {title:'Sound is vibration',art:'sound',text:'Sound travels as vibrations through matter such as air, water and solid objects. It cannot travel through a perfect vacuum, because there is nothing to carry the vibration.'},
 {title:'How magnets work',art:'magnet',text:'Magnets have north and south poles. Opposite poles attract, while matching poles repel. A magnetic field extends beyond the material of the magnet.'},
 {title:'Bees and flowers',art:'bee',text:'When many bees visit flowers to collect nectar and pollen, pollen can stick to their bodies. Carrying it to another flower helps pollinate plants.'},
 {title:'Why boats float',art:'boat',text:'Water pushes upward on a boat with a force equal to the weight of the water it displaces. A well-designed boat displaces enough water to support its own weight.'},
 {title:'Stars and distance',art:'stars',text:'Light travels extremely quickly, but the distances between stars are enormous. Looking at distant stars means seeing light that left them in the past.'},
 {title:'Ice is less dense than water',art:'ice',text:'Unlike most liquids, water expands when it freezes. Ice has a lower density than liquid water, which is why ordinary ice cubes float.'},
 {title:'The orbit of Earth',art:'orbit',text:'Earth moves around the Sun in an orbit. Gravity continually changes the direction of its motion, and one trip around the Sun takes about a year.'},
 {title:'The changing seasons',art:'seasons',text:'Earth is tilted on its axis. As Earth orbits the Sun, different hemispheres receive more direct sunlight and longer or shorter days, producing the seasons.'},
 {title:'A seed becomes a plant',art:'seed',text:'Most seeds need suitable moisture, temperature and oxygen to germinate. The young plant first draws on the food stored in the seed before growing leaves.'},
 {title:'The shadow of an object',art:'shadow',text:'Light travels in straight lines through a uniform medium. An opaque object blocks some light, leaving a darker area behind it called a shadow.'},
 {title:'How waves move',art:'wave',text:'Waves on water carry energy. The water itself generally moves back and forth or in small circles rather than travelling all the way with the wave.'}
];
const palettes=[['#101a3b','#ec6688','#a8e7d7','#f9ca68'],['#281936','#bb82f0','#57e2be','#ffac78'],['#132d35','#79d7c5','#e67e60','#f7df99'],['#22172e','#ffd166','#8faaff','#ec82ca'],['#12263a','#74b6ff','#f58969','#c1f0d6'],['#33192d','#f8a7bf','#e6ce89','#aab8f4']];
const genres=[
 {name:'Neon pop',bpm:[115,128],scale:[0,2,4,5,7,9,11],progressions:[[0,4,5,3],[5,3,0,4]],bass:'triangle',lead:'triangle',swing:.02,drums:0},
 {name:'Arcade electro',bpm:[126,145],scale:[0,2,3,5,7,8,10],progressions:[[0,5,3,6],[0,3,5,4]],bass:'sawtooth',lead:'square',swing:0,drums:1},
 {name:'Disco shimmer',bpm:[108,124],scale:[0,2,4,5,7,9,11],progressions:[[1,4,0,5],[0,5,1,4]],bass:'triangle',lead:'sine',swing:.05,drums:2},
 {name:'Dreamy synth',bpm:[86,104],scale:[0,2,3,5,7,8,10],progressions:[[0,3,5,6],[5,6,0,3]],bass:'sine',lead:'triangle',swing:.12,drums:3},
 {name:'Funky groove',bpm:[100,118],scale:[0,2,3,5,7,9,10],progressions:[[0,3,0,4],[0,6,3,4]],bass:'triangle',lead:'square',swing:.18,drums:4},
 {name:'Sunny house',bpm:[120,132],scale:[0,2,4,5,7,9,11],progressions:[[0,2,5,4],[0,3,1,4]],bass:'triangle',lead:'sawtooth',swing:.04,drums:0},
 {name:'Soft lo-fi',bpm:[72,92],scale:[0,2,3,5,7,9,10],progressions:[[0,5,3,4],[1,4,0,6]],bass:'sine',lead:'sine',swing:.19,drums:3},
 {name:'Moonlit ballad',bpm:[65,83],scale:[0,2,4,5,7,9,11],progressions:[[0,5,3,4],[0,2,3,5]],bass:'sine',lead:'triangle',swing:.03,drums:5}
];
function score(seed,quiet=false){
 const r=rng(seed),style=quiet?pick(r,genres.slice(6)):pick(r,genres.slice(0,6)),bpm=style.bpm[0]+Math.floor(r()*(style.bpm[1]-style.bpm[0]+1)),root=pick(r,[45,46,48,50,51,53]),progression=pick(r,style.progressions),motif=Array.from({length:8},()=>Math.floor(r()*7)),pitches=(degree,oct=0)=>root+style.scale[(degree+70)%7]+12*(Math.floor(degree/7)+oct);
 // Eight bars, then a deterministic variation. Original scale-degree melody,
 // voice-leading, bass syncopation and distinct genre-dependent drum patterns.
 const beats=32,notes=[],add=(t,d,m,w,v,k='tone')=>notes.push({t,d,m,w,v,k});
 for(let bar=0;bar<8;bar++){
  let deg=progression[bar%progression.length],base=bar*4,quietGain=quiet?.47:1;
  const chord=[deg,deg+2,deg+4,deg+6];
  for(let j=0;j<4;j++){
   const t=base+j;
   if(!quiet&&(style.drums===0||style.drums===2||j%2===0||style.drums===1&&j===3))add(t,.23,40,'sine',.68,'kick');
   if(!quiet&&j%2===1)add(t,.14,62,'triangle',.25,'snare');
   if(!quiet){add(t+.5+style.swing,.05,96,'triangle',.17,'hat');if(style.drums===1||style.drums===4)add(t+.75,.035,96,'triangle',.075,'hat')}
   if(j===0||j===2||style.drums===0||style.drums===2)add(t+(style.drums===2?.5:0),.34,pitches(deg,0),style.bass,.24*quietGain);
   else if(style.drums===4)add(t+.25,.24,pitches(deg+4,0),style.bass,.2);
   if(j===0||(!quiet&&j===2)){for(let k=0;k<3;k++)add(t+(style.drums===2?.12*k:0),quiet?1.7:.66,pitches(chord[k],2),quiet?'sine':'triangle',.055*quietGain)}
   if(!quiet||j%2===0){let d=motif[(bar*2+j)%8],mel=(bar%4===3&&j===3)?deg:(d+deg)%7;add(t+.5+style.swing,.31,pitches(mel,3),style.lead,.105*quietGain);if(!quiet&&r()>.58)add(t+.75,.12,pitches((mel+2)%7,3),style.lead,.07)}
  }
 }
 return {name:style.name,bpm,beats,notes:notes.sort((a,b)=>a.t-b.t)};
}
function scheduleScoreNote(ctx,bus,noise,p,at,d,track){
  const g=ctx.createGain(),amp=p.v*(p.w==='square'||p.w==='sawtooth'?.48:1);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),at+Math.min(.01,d/3));g.gain.exponentialRampToValueAtTime(.0001,at+d);g.connect(bus);
  let n;if(p.k==='snare'||p.k==='hat'){n=ctx.createBufferSource();n.buffer=noise;n.loop=true;let f=ctx.createBiquadFilter();f.type=p.k==='hat'?'highpass':'bandpass';f.frequency.value=p.k==='hat'?7500:1700;n.connect(f).connect(g)}
  else{n=ctx.createOscillator();n.type=p.w;n.frequency.setValueAtTime(p.k==='kick'?145:440*Math.pow(2,(p.m-69)/12),at);if(p.k==='kick')n.frequency.exponentialRampToValueAtTime(42,at+d);n.connect(g)}
  track?.(n,g);n.start(at);n.stop(at+d+.02);
 }
function scoreNoise(ctx,seed){let b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate),x=b.getChannelData(0),r=rng((seed^0x91a7b53)>>>0);for(let i=0;i<x.length;i++)x[i]=r()*2-1;return b}
async function renderScore(seed,seconds,signal){
 const p=score(seed),step=60/p.bpm,cycle=p.beats*step,total=Math.max(.1,Math.min(600,seconds??cycle)),Ctor=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!Ctor)throw Error('Offline audio rendering is not available in this browser.');
 if(signal?.aborted)throw new DOMException('Download cancelled.','AbortError');
 const sr=44100,ctx=new Ctor(1,Math.ceil(total*sr),sr),bus=ctx.createGain(),noise=scoreNoise(ctx,seed);
 bus.gain.value=.18;bus.connect(ctx.destination);
 for(let offset=0;offset<total;offset+=cycle)for(let n of p.notes){let at=offset+n.t*step;if(at>=total)continue;scheduleScoreNote(ctx,bus,noise,n,at,Math.max(.025,Math.min(n.d*step,total-at)))}
 let buffer=await ctx.startRendering();if(signal?.aborted)throw new DOMException('Download cancelled.','AbortError');return {buffer,name:p.name+'-'+p.bpm+'BPM'};
}
const Audio=(()=>{
 let ctx,bus,noise,nodes=new Set(),timer=0,gen=0,playing=false,pausedBeat=0,startTime=0,pattern=null,muted=false,vol=1;
 function arm(){try{let A=window.AudioContext||window.webkitAudioContext;if(!A)return false;if(!ctx){ctx=new A();bus=ctx.createGain();bus.gain.value=.18;bus.connect(ctx.destination);noise=scoreNoise(ctx,0)}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return true}catch{return false}}
 function beat(){return playing&&ctx&&pattern?pausedBeat+Math.max(0,ctx.currentTime-startTime)*pattern.bpm/60:pausedBeat}
 function stopNodes(){gen++;clearTimeout(timer);for(let n of nodes)try{n.stop()}catch{}nodes.clear()}
 function pause(){pausedBeat=beat();playing=false;stopNodes()}
 function stop(){pause();pausedBeat=0;pattern=null}
 function track(n,g){nodes.add(n);n.onended=()=>{nodes.delete(n);try{n.disconnect();g.disconnect()}catch{}}}
 function note(p,at,d){if(!ctx||!bus||muted||ctx.state!=='running')return;scheduleScoreNote(ctx,bus,noise,p,at,d,track)}
 function resume(){
  if(!pattern||playing)return;arm();if(!ctx)return;playing=true;startTime=ctx.currentTime+.06;let startBeat=pausedBeat,time=0,next=0,cycle=Math.floor(startBeat/pattern.beats),notes=pattern.notes,generation=++gen;
  while(next<notes.length&&cycle*pattern.beats+notes[next].t<startBeat-1e-5)next++;if(next===notes.length){cycle++;next=0}
  function tick(){
   if(!playing||generation!==gen)return;
   if(ctx.state!=='running'){timer=setTimeout(tick,100);return}
   let now=ctx.currentTime;while(true){let p=notes[next],abs=cycle*pattern.beats+p.t,at=startTime+(abs-startBeat)*60/pattern.bpm;if(at>now+.16)break;
    if(at>=now-.04)note(p,Math.max(now+.002,at),Math.max(.025,p.d*60/pattern.bpm));next++;if(next===notes.length){next=0;cycle++}}
   timer=setTimeout(tick,55);
  }tick();
 }
 function start(seed,quiet=false){stop();pattern=score(seed,quiet);arm();if(ctx)noise=scoreNoise(ctx,seed);resume();return pattern}
 function setMuted(m){muted=!!m;if(bus&&ctx)bus.gain.setTargetAtTime(muted?0:.18*vol,ctx.currentTime,.025)}
 function duck(d){vol=d?.3:1;if(bus&&ctx)bus.gain.setTargetAtTime(muted?0:.18*vol,ctx.currentTime,.04)}
 return {arm,start,stop,pause,resume,beat,setMuted,duck,score};
})();
const danceNames=['Side step','Shoulder roll','Arm wave','Kick ball change','Clap','Cross step','Body roll','Hand flick','Turn','Knee lift','Slide','Double bounce'];
function dance(seed){const r=rng(seed);return {seed,colors:pick(r,palettes),moves:Array.from({length:16},()=>Math.floor(r()*danceNames.length)),dancers:2+Math.floor(r()*2),title:pick(r,['Electric Night','Colour Steps','Rhythm Lab','Dance Floor','Beat Bloom','Skyline Groove'])}}
function dancer(x,y,k,c,beat,move,i){
 const ph=beat*Math.PI*2,step=Math.sin(ph/2),bounce=Math.abs(Math.sin(ph))*7,side=[0,5,7,7,2,8,4,5,0,6,24,3][move]*step,hip=[4,7,3,5,2,5,11,4,2,3,7,9][move]*step;
 let armA=[35,20,82,33,66,42,44,95,44,39,35,64][move]*Math.sin(ph/2),armB=-armA+(move===4?65:0),leg=[22,7,10,48,5,36,9,10,20,42,35,10][move]*step,twist=move===8?Math.cos(ph/2):1;
 let skin=['#e7b697','#a9674f','#f3c9aa'][i%3],hair=['#332338','#112a35','#544052'][i%3],shirt=c[(i+1)%3+1]||c[1];
 const limb=(xx,yy,a,l1,l2,color,w)=>`<g transform="translate(${xx} ${yy}) rotate(${a})"><path d="M0 0 L0 ${l1} Q4 ${l1+6} 0 ${l1+l2}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><circle cy="${l1+l2}" r="${w*.54}" fill="${color}"/></g>`;
 return `<ellipse cx="${x+side}" cy="${y+3}" rx="29" ry="7" fill="#0c132b66"/><g transform="translate(${x+side} ${y-bounce}) scale(${k*(Math.abs(twist)*.55+.45)} ${k})"><g transform="scale(${twist<0?-1:1} 1) rotate(${hip*.15} 0 -58)">${limb(-11,-61,leg,28,31,'#202a49',13)}${limb(11,-61,-leg,28,31,'#384762',13)}<path d="M-25 -120 Q0 -132 25 -120 L17 -61 Q0 -53 -17 -61Z" fill="${shirt}"/>${limb(-22,-111,armA+12,26,24,skin,12)}${limb(22,-111,armB-12,26,24,skin,12)}<rect x="-7" y="-139" width="14" height="17" rx="6" fill="${skin}"/><ellipse cy="-157" rx="24" ry="29" fill="${skin}"/><path d="M-24 -158 Q-27 -190 1 -188 Q27 -186 24 -155 L15 -169 L-12 -172Z" fill="${hair}"/>${twist>0?'<circle cx="-8" cy="-157" r="2.5" fill="#222"/><circle cx="8" cy="-157" r="2.5" fill="#222"/><path d="M-5 -145Q0 -141 5 -145" fill="none" stroke="#723b44" stroke-width="2"/>':''}</g></g>`
}
function danceArt(item,beat){
 const d=item.dance,c=d.colors,move=d.moves[Math.floor(beat/4)%d.moves.length],b=beat%4,lights=Array.from({length:5},(_,i)=>`<path d="M${30+i*87} 0L${80+i*68+Math.sin(beat*.6+i)*90} 515 L${125+i*70} 515Z" fill="${c[1+i%3]}" opacity="${.07+.04*Math.abs(Math.sin(beat+i))}"/>`).join('');
 return `<svg viewBox="0 0 420 720" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="d-bg" x2=".8" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="#0b1120"/></linearGradient><linearGradient id="d-floor" x2="0" y2="1"><stop stop-color="#23314b"/><stop offset="1" stop-color="#111a2a"/></linearGradient></defs><rect width="420" height="720" fill="url(#d-bg)"/>${lights}<circle cx="210" cy="266" r="${81+Math.sin(beat*Math.PI*2)*5}" fill="none" stroke="${c[2]}" stroke-width="7" opacity=".55"/><circle cx="210" cy="266" r="105" fill="none" stroke="${c[1]}" stroke-width="2" opacity=".55"/><path d="M0 475H420V720H0Z" fill="url(#d-floor)"/>${Array.from({length:7},(_,i)=>`<path d="M${210+(i-3)*25} 475L${(i-3)*180+210} 720" stroke="${c[2]}33" fill="none"/>`).join('')}${[480,515,560,620,700].map(y=>`<path d="M0 ${y}H420" stroke="${c[2]}33"/>`).join('')}${Array.from({length:d.dancers},(_,i)=>dancer(210+(i-(d.dancers-1)/2)*113,535+(i%2)*15,1.13,c,beat+i*.12,move,i)).join('')}<g fill="white" font-family="system-ui" text-anchor="middle"><text x="210" y="97" font-size="30" font-weight="750">${esc(d.title)}</text><text x="210" y="128" font-size="15" fill="${c[2]}">${esc(danceNames[move])} · ${Math.floor(beat)%4+1} / 4</text></g></svg>`
}
function factArt(f,t){
 const c=['#142842','#98c9e5','#ffd36f','#83d5ae'];const cx=210,cy=290,angle=t*.65;const circle=(x,y,r,color,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;let art='';
 const globe=(x,y,r)=>circle(x,y,r,'#4196cc')+`<path d="M${x-r*.83} ${y-r*.38}Q${x-r*.4} ${y-r*.9} ${x+r*.1} ${y-r*.45}T${x+r*.75} ${y-r*.2}L${x+r*.43} ${y+r*.46}L${x-r*.18} ${y+r*.27}Z" fill="#83cb93"/>`;
 switch(f.art){
 case'moon':case'earth':case'orbit':case'seasons':case'stars':{
  const sunX=f.art==='earth'?62:210,sunY=f.art==='earth'?292:310;
  if(f.art==='stars'){art=Array.from({length:30},(_,i)=>circle(16+i*47%390,80+i*71%465,1+(i%3),`rgba(255,255,255,${.4+.5*Math.abs(Math.sin(t+i))})`)).join('')+circle(100,230,31,'#ffe7a1')+`<path d="M130 230L325 400" stroke="#ffe7a1" stroke-width="3" stroke-dasharray="7 9"/>`+globe(324,407,52);break}
  if(f.art==='earth'||f.art==='moon'){
   art=circle(55,240,37,c[2])+globe(220,315,73)+`<path d="M220 242 A73 73 0 0 1 220 388Z" fill="#11192d88"/>`;
   if(f.art==='moon'){art+=circle(220+128*Math.cos(angle),315+95*Math.sin(angle),26,'#b8c4d3')+`<path d="M55 240L${220+128*Math.cos(angle)} ${315+95*Math.sin(angle)}" stroke="#ffe39465" stroke-width="2" stroke-dasharray="8 10"/>`}
   else art+=`<path d="M105 220H145M105 260H145M105 300H145" stroke="#ffda83" stroke-width="4"/>`+circle(220+52*Math.cos(angle),315+52*Math.sin(angle),5,'#fff');
  }else art=circle(sunX,sunY,47,c[2])+`<ellipse cx="210" cy="310" rx="152" ry="113" fill="none" stroke="#7e9ab1" stroke-dasharray="5 7"/>`+globe(210+152*Math.cos(angle),310+113*Math.sin(angle),41)+(f.art==='seasons'?'<path d="M182 190L238 430" stroke="#d9e6fc44" stroke-dasharray="7 7"/>':'');break;
 }
 case'rain': art='<rect y="420" width="420" height="250" fill="#225b8d"/><path d="M0 420Q65 400 135 420T280 420T420 420" fill="none" stroke="#a4def7" stroke-width="4"/>'+circle(91,170,38,'#cfdfed')+circle(150,143,55,'#cfdfed')+circle(215,169,39,'#cfdfed')+'<rect x="80" y="164" width="160" height="44" rx="20" fill="#cfdfed"/>'+Array.from({length:13},(_,i)=>`<path d="M${90+i*12} ${225+(t*115+i*37)%180}l-7 17" stroke="#8ad9fa" stroke-width="4" stroke-linecap="round"/>`).join('');break;
 case'rainbow': art='<path d="M28 420 A183 183 0 0 1 392 420" stroke="#e9878a" fill="none" stroke-width="16"/>'+['#ffb46c','#ffe17b','#8cd699','#8ab5ee','#a888d8'].map((x,i)=>`<path d="M${45+i*16} 420 A${166-i*16} ${166-i*16} 0 0 1 ${375-i*16} 420" stroke="${x}" fill="none" stroke-width="14"/>`).join('')+circle(61,163,32,c[2]);break;
 case'plant':case'seed': {let h=f.art==='seed'?Math.min(1,t/6):1;art='<path d="M0 490H420V720H0Z" fill="#695043"/>'+circle(73,170,38,c[2])+`<path d="M210 490 Q${190+Math.sin(t)*5} ${380-90*h} 210 ${470-215*h}" stroke="#6dd7a0" fill="none" stroke-width="12" stroke-linecap="round"/>`+Array.from({length:3},(_,i)=>`<ellipse cx="${210+(i%2?-35:35)*h}" cy="${470-(65+i*52)*h}" rx="${35*h}" ry="${16*h}" transform="rotate(${i%2?32:-32} ${210+(i%2?-35:35)*h} ${470-(65+i*52)*h})" fill="#91dda8"/>`).join('');break}
 case'sound': art='<rect x="42" y="255" width="90" height="128" rx="15" fill="#7796b5"/><circle cx="87" cy="316" r="35" fill="#1b3248"/><circle cx="87" cy="316" r="14" fill="#b9e0f6"/>'+Array.from({length:5},(_,i)=>`<path d="M${145+i*47} ${270-15*Math.sin(t+i)}Q${192+i*47} 316 ${145+i*47} ${362+15*Math.sin(t+i)}" stroke="#8be3be" stroke-width="4" fill="none" opacity="${.9-i*.13}"/>`).join('');break;
 case'magnet': {let x=135+Math.sin(t)*18;art=`<rect x="${x-86}" y="260" width="86" height="90" rx="12" fill="#ec7984"/><rect x="${x}" y="260" width="86" height="90" rx="12" fill="#5799ef"/><rect x="${285-x+86}" y="260" width="86" height="90" rx="12" fill="#ec7984"/><rect x="${285-x+172}" y="260" width="25" height="90" rx="8" fill="#5799ef"/><text x="${x-42}" y="315" text-anchor="middle" fill="white" font-size="25">N</text><text x="${x+42}" y="315" text-anchor="middle" fill="white" font-size="25">S</text>`+Array.from({length:4},(_,i)=>`<path d="M70 255Q210 ${130-i*20} 360 255M70 355Q210 ${480+i*18} 360 355" fill="none" stroke="#b4dce488" stroke-width="2"/>`).join('');break}
 case'bee': art='<path d="M0 432Q100 380 210 438T420 420V720H0Z" fill="#2c805f"/>'+[95,280].map((x,i)=>`<path d="M${x} 478V300" stroke="#a6d99b" stroke-width="9"/>`+Array.from({length:6},(_,k)=>circle(x+29*Math.cos(k*Math.PI/3),300+29*Math.sin(k*Math.PI/3),21,i?'#d7aafa':'#ffb5a6')).join('')+circle(x,300,18,c[2])).join('')+`<g transform="translate(${190+90*Math.sin(t)} ${245+12*Math.cos(t*3)})"><ellipse cy="-10" rx="15" ry="7" fill="#d4effa" opacity=".85"/><ellipse rx="19" ry="12" fill="#f5c660"/><path d="M-6 -10v20M6 -10v20" stroke="#333" stroke-width="5"/></g>`;break;
 case'boat':case'ice':case'wave': {let w=12*Math.sin(t*2);art='<rect y="340" width="420" height="380" fill="#296698"/>'+Array.from({length:5},(_,i)=>`<path d="M-50 ${340+i*50}Q${30+t*7%30} ${320+i*50} 110 ${340+i*50}T270 ${340+i*50}T430 ${340+i*50}" stroke="#81c9e3" fill="none" stroke-width="3"/>`).join('');if(f.art==='boat')art+=`<g transform="translate(210 ${330+w})"><path d="M-95 0H95L62 49H-68Z" fill="#e4a676"/><path d="M0 0V-139L-68 -13H68Z" fill="#f4e7c8"/><rect x="-3" y="-150" width="6" height="150" fill="#8d6357"/></g>`;else if(f.art==='ice')art+=`<g transform="translate(210 ${322+w})"><path d="M-78 3L-45 -65L9 -81L82 -9L59 64L-57 59Z" fill="#b5e7f4bb" stroke="#d7faff" stroke-width="3"/><path d="M-78 3H82" stroke="#fff" stroke-dasharray="5 5"/></g>`;break}
 case'shadow': art=circle(70,155,36,c[2])+`<path d="M70 155L160 420L${330+Math.sin(t)*45} 420Z" fill="#f5d77720"/><path d="M160 420L${330+Math.sin(t)*45} 420L${350+Math.sin(t)*45} 464L190 464Z" fill="#080d20"/><rect x="145" y="310" width="65" height="110" rx="5" fill="#9ab3d0"/>`;break;
 }
 return `<svg viewBox="0 0 420 720" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="factbg" x2="0" y2="1"><stop stop-color="#152b47"/><stop offset="1" stop-color="#0d1529"/></linearGradient></defs><rect width="420" height="720" fill="url(#factbg)"/><text x="210" y="68" text-anchor="middle" font-family="system-ui" font-size="16" fill="#91c6db" font-weight="700" letter-spacing="2">RANDOM FACT</text>${art}</svg>`;
}
function items(){let r=rng(randSeed()),s=pick(r,stories),f=pick(r,facts),d=dance(randSeed());return [{id:'generated-dance',kind:'Dance',title:d.title,generated:true,dance:d,seed:d.seed},{id:'text-love',kind:'Text story',title:pick(r,stories.filter(s=>s.category==='Love')).title,generated:true,seed:randSeed(),story:null},{id:'text-quit',kind:'Text story',title:pick(r,stories.filter(s=>s.category==='Quitting phones')).title,generated:true,seed:randSeed(),story:null},{id:'random-fact',kind:'Random facts',title:f.title,generated:true,seed:randSeed(),fact:f}].map(x=>x.kind==='Text story'?{...x,story:stories.find(s=>s.title===x.title)}:x)}
function shelfItems(){return [{id:'generated-dance',title:'Procedural Dance',kind:'Dance',generated:true},{id:'text-love',title:'Love texting stories',kind:'Text story',generated:true},{id:'text-quit',title:'Quitting phone stories',kind:'Text story',generated:true},{id:'random-fact',title:'Random Facts',kind:'Random facts',generated:true}]}
function poster(item){const el=document.createElement('div');el.className='extra-poster';const art=item.kind==='Dance'?'♪':item.kind==='Text story'?'•••':'✦';const label=item.id==='text-quit'?'Offline stories':item.id==='text-love'?'Love stories':item.kind==='Dance'?'Dance':'Facts';el.style.background=item.kind==='Dance'?'linear-gradient(145deg,#242147,#ab588a)':item.kind==='Text story'?'linear-gradient(145deg,#183842,#507c91)':'linear-gradient(145deg,#243558,#527cb1)';let icon=document.createElement('span'),tx=document.createElement('strong');icon.textContent=art;tx.textContent=label;el.append(icon,tx);return el}
function mount(item,host,{muted=false,onState=()=>{}}={}){
 let paused=false,dead=false,raf=0,timer=0,started=performance.now(),elapsed=0,utterance=null,step=0,serial=0,chat=null,bubbleList=null,caption=null,hasVoice=false;
 const panel=document.createElement('div');panel.className='extra-stage';host.append(panel);
 const isDance=item.kind==='Dance',isStory=item.kind==='Text story',isFact=item.kind==='Random facts';
 let p=Audio.start(item.seed,!isDance);Audio.setMuted(muted);Audio.duck(!isDance);
 function time(){return elapsed+(paused?0:(performance.now()-started)/1000)}
 function paint(){
  if(dead||paused)return;const t=time();
  if(isDance){let beat=Audio.beat();if(!Number.isFinite(beat)||beat<=0)beat=t*p.bpm/60;panel.innerHTML=danceArt(item,beat)}
  if(isFact){let av=panel.querySelector('.extra-fact-art');if(av)av.innerHTML=factArt(item.fact,t)}
  raf=requestAnimationFrame(paint)
 }
 // Narration advances only after the previous utterance completes. If speech
 // is unavailable or blocked, the visible text remains long enough to read.
 function say(line,speaker,done){
  const id=++serial;let settled=false;const finish=()=>{if(dead||id!==serial||settled)return;settled=true;utterance=null;hasVoice=false;clearTimeout(timer);timer=setTimeout(()=>{if(!paused&&!dead&&id===serial)done();else if(!dead&&id===serial)pending=done},500)};
  let S=window.speechSynthesis,U=window.SpeechSynthesisUtterance;const reading=Math.max(2300,line.length*58);
  if(!S||!U){timer=setTimeout(finish,reading);return}
  try{
   const u=new U(line);utterance=u;u.lang='en-GB';const voices=S.getVoices().filter(v=>/^en/i.test(v.lang));if(voices.length)u.voice=voices[(speaker+((item.seed>>>3)%voices.length))%voices.length];u.pitch=speaker%2?1.13:.88;u.rate=.95+speaker%2*.08;
   u.onstart=()=>{if(id===serial){hasVoice=true;clearTimeout(timer)}};u.onend=finish;u.onerror=()=>{if(!settled&&id===serial){clearTimeout(timer);timer=setTimeout(finish,reading)}};
   S.speak(u);timer=setTimeout(()=>{if(!hasVoice&&id===serial){if(S.speaking&&S.pending){timer=setTimeout(()=>{if(!hasVoice){try{S.cancel()}catch{}finish()}},12000)}else finish()}},Math.max(7000,reading));
  }catch{timer=setTimeout(finish,reading)}
 }
 let pending=null;
 function nextStory(){if(dead||paused)return;const st=item.story;if(step>=st.messages.length){timer=setTimeout(()=>{if(!paused&&!dead){step=0;bubbleList.replaceChildren();nextStory()}else pending=nextStory},2600);return}
  let [who,line]=st.messages[step++],row=document.createElement('div'),name=document.createElement('small'),bubble=document.createElement('div');row.className='extra-msg '+(who?'right':'left');name.textContent=st.people[who];bubble.textContent=line;row.append(name,bubble);bubbleList.append(row);bubbleList.scrollTop=bubbleList.scrollHeight;say(line,who,nextStory)
 }
 function nextFact(){if(dead||paused)return;if(step){timer=setTimeout(()=>{if(!paused&&!dead){step=0;nextFact()}else pending=nextFact},2800);return}step=1;say(item.fact.text,0,nextFact)}
 if(isStory){chat=document.createElement('div');chat.className='extra-phone';const head=document.createElement('header');head.textContent=item.story.people.join('  ·  ');bubbleList=document.createElement('div');bubbleList.className='extra-msgs';chat.append(head,bubbleList);panel.append(chat);nextStory()}
 if(isFact){const art=document.createElement('div');art.className='extra-fact-art';caption=document.createElement('div');caption.className='extra-fact-caption';let h=document.createElement('strong'),s=document.createElement('p');h.textContent=item.fact.title;s.textContent=item.fact.text;caption.append(h,s);panel.append(art,caption);nextFact()}
 paint();onState('playing');
 function pause(){if(paused||dead)return;elapsed=time();paused=true;cancelAnimationFrame(raf);Audio.pause();if(utterance&&hasVoice)try{speechSynthesis.pause()}catch{}onState('paused')}
 function resume(){if(!paused||dead)return;paused=false;started=performance.now();Audio.resume();if(utterance&&hasVoice)try{speechSynthesis.resume()}catch{}let f=pending;pending=null;f?.();paint();onState('playing')}
 function stop(){if(dead)return;dead=true;serial++;clearTimeout(timer);cancelAnimationFrame(raf);if(utterance)try{speechSynthesis.cancel();speechSynthesis.resume()}catch{}Audio.stop();Audio.duck(false);panel.remove()}
 return {pause,resume,stop,muted:Audio.setMuted,get paused(){return paused},music:p.name+' · '+p.bpm+' BPM'};
}
return {Audio,items,shelfItems,poster,mount,score,renderScore,stories,facts,dance,danceArt,factArt};
})();
