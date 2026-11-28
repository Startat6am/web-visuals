import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Activity, AudioLines, Camera, CircleHelp, CircleStop, Expand, Mic, MicOff, Pause, Play, RotateCcw, SlidersHorizontal, Sparkles, Upload, Video, Volume2, Waves } from 'lucide-react';

type Mode = 'singularity' | 'ripple' | 'vortex' | 'particles';
const vertexShader = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
const fragmentShader = [
"precision highp float;",
"varying vec2 vUv;",
"uniform float uTime,uBass,uMid,uHigh,uScale,uWarp,uDensity,uMode,uK,uN,uMorph,uBeat,uVariant;",
"uniform vec2 uResolution;",
"uniform vec3 uColorA,uColorB;",
"float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
"float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}",
"float factorial(float n){float f=1.;for(int i=1;i<=8;i++){if(float(i)<=n)f*=float(i);}return f;}",
"// A broadcasts scalar k*rhat.z to xyz; B projects it along rhat.",
"vec3 formulaField(vec3 r,float t){",
" vec3 rhat=r/max(length(r),0.0001);",
" vec3 b=cos(r*t+vec3(t,-1.0,-1.0));",
" float nextFactorial=factorial(uN+1.0);",
" vec3 projection=(dot(rhat,b)/max(dot(b,b),0.0001))*b;",
" vec3 correction=2.0*sqrt(nextFactorial)*projection-sqrt(nextFactorial)*rhat;",
" vec3 firstTerm=mix(vec3(uK*rhat.z),uK*rhat.z*rhat,step(0.5,uVariant));",\n" return firstTerm-(t/max(factorial(uN),0.0001))*correction;",
"}",
"void main(){",
" vec2 uv=(vUv-.5)*vec2(uResolution.x/uResolution.y,1.0);",
" vec2 p=uv*uScale;",
" float t=uTime*.35;",
" float radius=length(p);",
" vec3 r=vec3(p,0.18*sin(radius*2.0+t*.25));",
" vec3 delta=formulaField(r,t);",
" vec3 boundedDelta=delta/(1.0+length(delta)*.18);",
" float displacement=dot(delta,normalize(r+vec3(.0001)));",
" float fieldEnergy=length(delta);",
" float pulse=.035*sin(t*2.1)+uBass*.24+uBeat*.12;",
" float audioMorph=uMorph;\n",
" float breathing=sin(t*1.7+radius*3.0+atan(p.y,p.x)*2.0)*(.025+uMid*.11+uMorph*.10);\n",
" p+=boundedDelta.xy*(.42+uWarp*.28+uBass*.72+uMorph*.55);\n",
" p+=normalize(p+vec2(.0001))*(breathing+uBeat*.28);",
" float rr=length(p),a=atan(p.y,p.x);",
" float singularity=exp(-rr*rr*(1.5+uWarp*.35))* (0.65+0.35*sin(t*.31+radius*2.0));",
" float twist=(.65+uWarp*1.25+uMorph*1.4+uBeat*.9)*sin(a*(2.0+uHigh*3.0)-t*(.8+uBass*2.0)+displacement*.55+uMid*2.0+noise(p*1.7+t*.13)*2.4)*exp(-rr*(.72-uBass*.2));",
" if(uMode<.5){p=vec2(cos(a+twist),sin(a+twist))*rr;p*=1.0+pulse*exp(-rr*2.);}",
" else if(uMode<1.5){p+=.09*sin(p.yx*2.7+vec2(t+rr*2.0))*(1.0+uMid);}",
" else{float swirl=(.8+uWarp)*exp(-rr*1.1);p=vec2(cos(a+swirl+displacement*.2),sin(a+swirl+displacement*.2))*rr;}",
" rr=length(p);a=atan(p.y,p.x);",
" float formulaContour=sin(fieldEnergy*(5.0+uBass*8.0)+displacement*(3.0+uMid*5.0)+t*(1.4+uHigh*3.0)+uBeat*4.0);",
" float rings=sin((rr*(13.0+uBass*12.0+uMorph*5.0)+sin(a*(3.0+uMid*5.0)+t)*(.36+uHigh*.3)+singularity*(.9+uBeat*1.8)+formulaContour*(.13+uMorph*.12))*uDensity-t*(1.8+uHigh*2.8)+uBass*5.0+uBeat*3.0);",
" float organicA=noise(p*2.1+vec2(t*.19,-t*.13));",
" vec2 flowWarp=vec2(noise(p*1.35+vec2(t*.17,-t*.11)),noise(p*1.55+vec2(-t*.12,t*.16)))-.5;",
" float organicB=noise((p+flowWarp*(.8+uMorph*1.8+uBass))*3.8-vec2(t*.23,t*.17));",
" float field=abs(sin((organicA*.9+organicB*.65+formulaContour*.22+twist*.18)*(7.0+uDensity*5.0)+t*.7));",
" float lines=smoothstep(.72-uBass*.22-uBeat*.18,.97-uHigh*.12,field);",
" float fine=pow(max(0.0,1.0-abs(sin((organicB*8.0+organicA*4.0+twist*2.0+fieldEnergy*(.3+uBass*.5))*uDensity+uBeat*4.0))),8.0);",
" float hole=smoothstep(.20+pulse,.16+pulse,rr+singularity*.035+abs(displacement)*.025);",
" float glow=exp(-abs(rings)*7.0)*(.12+uHigh*.6);",
" float formulaGlow=exp(-abs(formulaContour)*5.0)*(.08+fieldEnergy*.035);",
" vec3 col=mix(uColorA,uColorB,clamp(.48+.42*sin(rr*3.0-t*.7)+uMid*.18,0.0,1.0));",
" col*=.24+lines*(1.55+uBass*.9+uBeat*.8)+fine*(.55+uHigh*.9)+glow*(1.4+uMid*.8)+formulaGlow;",
" col+=vec3(1.0,.62,.27)*(glow*.8+fine*.45+lines*.15+formulaGlow*.7);",
" col=mix(col,vec3(.008,.006,.035),hole*.94);",
" col+=(noise(vUv*uResolution*.55)-.5)*.045;",
" float vignette=1.0-smoothstep(.42,.88,length(uv));col*=.55+.45*vignette;",
" gl_FragColor=vec4(col,1.0);",
"}"
].join('\n');

const particleVertexShader = [
"precision highp float;","uniform float uTime,uBass,uMid,uHigh,uMorph,uBeat,uWarp,uK,uN,uVariant;","attribute float aSeed;","varying float vAlpha;","varying float vEnergy;",
"float factorial(float n){float f=1.;for(int i=1;i<=8;i++){if(float(i)<=n)f*=float(i);}return f;}",
"vec3 field(vec3 r,float t){vec3 rh=r/max(length(r),.0001);vec3 b=cos(r*t+vec3(t,-1.,-1.));float nf=factorial(uN+1.);vec3 proj=(dot(rh,b)/max(dot(b,b),.0001))*b;vec3 first=mix(vec3(uK*rh.z),uK*rh.z*rh,step(.5,uVariant));return first-(t/max(factorial(uN),.0001))*(2.*sqrt(nf)*proj-sqrt(nf)*rh);}",
"void main(){float t=uTime*.35;vec3 p=position;vec3 f=field(p,t+aSeed*.3);float orbit=1.1*sin(t*(.31+uMid*1.4)+aSeed*19.)+.55*sin(t*.17+aSeed*37.);float angle=atan(p.y,p.x)+orbit*(.8+uWarp*.8)+uBeat*.9+f.z*.22;float radius=length(p.xy);vec2 radial=vec2(cos(angle),sin(angle));float breathing=sin(t*.43+aSeed*31.+f.x*1.7)*(.12+uBass*.22+uBeat*.18);p.xy=radial*(radius+breathing);p.xy+=f.xy*(.16+uWarp*.14+uMorph*.32)+vec2(sin(t*.21+aSeed*13.),cos(t*.19+aSeed*17.))*(.08+uMorph*.12);p.z+=f.z*.14+sin(t*.37+aSeed*27.)*(.12+uHigh*.22);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float size=(1.1+uHigh*2.8+uBeat*3.5)*(1.0+(.5+.5*sin(aSeed*90.+t*2.))*1.8);gl_PointSize=clamp(size*(1.8/-mv.z),1.0,9.0);vEnergy=clamp(length(f)*.12+uBass*.5+uBeat*.5,0.,1.);vAlpha=.28+.55*(.5+.5*sin(aSeed*50.+t*1.4))+uMid*.2;}"
].join('\n');
const particleFragmentShader = [
"precision highp float;","varying float vAlpha;","varying float vEnergy;",
"void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float glow=exp(-d*15.);float core=smoothstep(.22,.02,d);vec3 gold=vec3(1.,.72,.39);vec3 violet=vec3(.48,.62,1.);vec3 col=mix(gold,violet,clamp(vEnergy*.8,0.,1.));gl_FragColor=vec4(col*(.35+glow*.9+core*.8),vAlpha*(1.-smoothstep(.2,.5,d)));}"
].join('\n');
function Visualizer({audioRef,mode,params,variant,onMetrics}:{audioRef:any;mode:Mode;params:{scale:number;warp:number;density:number;k:number;n:number;sensitivity:number};variant:number;onMetrics:(m:any)=>void}){
 const host=useRef<HTMLDivElement>(null),state=useRef<any>({}),paramsRef=useRef(params);paramsRef.current=params;
 useEffect(()=>{
  if(!host.current)return;const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));host.current.appendChild(renderer.domElement);
  const uniforms:any={uTime:{value:0},uResolution:{value:new THREE.Vector2(1,1)},uBass:{value:0},uMid:{value:0},uHigh:{value:0},uScale:{value:4.2},uWarp:{value:1},uDensity:{value:1},uMode:{value:0},uK:{value:1.0},uN:{value:2.0},uMorph:{value:0},uBeat:{value:0},uVariant:{value:0},uColorA:{value:new THREE.Color('#a77a4a')},uColorB:{value:new THREE.Color('#f0c58a')}};
  const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms});const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);scene.add(plane);const particleCount=110*110,positions=new Float32Array(particleCount*3),seeds=new Float32Array(particleCount);for(let i=0;i<particleCount;i++){const radius=Math.sqrt(Math.random())*.95,angle=Math.random()*Math.PI*2;positions[i*3]=Math.cos(angle)*radius;positions[i*3+1]=Math.sin(angle)*radius;positions[i*3+2]=(Math.random()-.5)*.45;seeds[i]=Math.random();}const particleGeometry=new THREE.BufferGeometry();particleGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));particleGeometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,1));const particleMaterial=new THREE.ShaderMaterial({vertexShader:particleVertexShader,fragmentShader:particleFragmentShader,uniforms,transparent:true,depthTest:false,blending:THREE.AdditiveBlending});const particles=new THREE.Points(particleGeometry,particleMaterial);particles.visible=false;scene.add(particles);
  const resize=()=>{const w=host.current?.clientWidth||1,h=host.current?.clientHeight||1;renderer.setSize(w,h,false);uniforms.uResolution.value.set(w*renderer.getPixelRatio(),h*renderer.getPixelRatio());};
  const ro=new ResizeObserver(resize);ro.observe(host.current);resize();const clock=new THREE.Clock();let raf=0,frame=0,previousBass=0,beatPulse=0;const frequencyData=new Uint8Array(512);
  const draw=()=>{raf=requestAnimationFrame(draw);const t=clock.getElapsedTime();uniforms.uTime.value=t;const an=audioRef.current?.analyser;
   if(an){const d=frequencyData.subarray(0,an.frequencyBinCount);an.getByteFrequencyData(d);const avg=(a:number,b:number)=>{let s=0;for(let i=a;i<b&&i<d.length;i++)s+=d[i];return s/Math.max(1,b-a)/255;};const bass=avg(1,12),mid=avg(12,80),high=avg(80,220);const sensitivity=paramsRef.current.sensitivity;const rise=Math.max(0,bass-previousBass);previousBass=bass;beatPulse=Math.max(beatPulse*.91,Math.min(1,rise*7.5));uniforms.uBass.value+=(Math.min(1,bass*sensitivity)-uniforms.uBass.value)*.22;uniforms.uMid.value+=(Math.min(1,mid*sensitivity)-uniforms.uMid.value)*.16;uniforms.uHigh.value+=(Math.min(1,high*sensitivity)-uniforms.uHigh.value)*.24;uniforms.uBeat.value=beatPulse;uniforms.uMorph.value+=(Math.min(1,(bass*.48+mid*.34+high*.18)*sensitivity)-uniforms.uMorph.value)*.12;if(frame++%8===0)onMetrics({bass,mid,high,energy:(bass+mid+high)/3});}
   else{uniforms.uBass.value+=(.12+.08*Math.sin(t*1.2)-uniforms.uBass.value)*.03;uniforms.uMid.value=.13+.08*Math.sin(t*.8);uniforms.uHigh.value=.1+.06*Math.sin(t*1.8);uniforms.uBeat.value=.12+.1*Math.sin(t*2.4);uniforms.uMorph.value=.12+.08*Math.sin(t*.7);}
   particles.visible=uniforms.uMode.value>2.5;plane.visible=!particles.visible;renderer.render(scene,camera);};draw();state.current=uniforms;
  return()=>{cancelAnimationFrame(raf);ro.disconnect();mat.dispose();particleMaterial.dispose();particleGeometry.dispose();renderer.dispose();host.current?.removeChild(renderer.domElement);};
 },[audioRef,onMetrics]);
 useEffect(()=>{const u=state.current;if(!u.uScale)return;u.uScale.value=params.scale;u.uWarp.value=params.warp;u.uDensity.value=params.density;u.uK.value=params.k;u.uN.value=params.n;u.uVariant.value=variant;u.uMode.value=mode==='singularity'?0:mode==='ripple'?1:mode==='vortex'?2:3;},[params,mode,variant]);
 return <div className="visual-canvas" ref={host}><div className="canvas-overlay"><span>LIVE FIELD / {mode.toUpperCase()}</span><span>GPU · GLSL</span></div></div>;
}
export default function App(){
 const audioRef=useRef<any>(null),fileRef=useRef<HTMLInputElement>(null),audioEl=useRef<HTMLAudioElement>(null);
 const [mode,setMode]=useState<Mode>('singularity'),[formulaVariant,setFormulaVariant]=useState(0),[playing,setPlaying]=useState(false),[fileName,setFileName]=useState('No audio source');
 const [params,setParams]=useState({scale:4.2,warp:1,density:1,k:1,n:2,sensitivity:1.8}),[metrics,setMetrics]=useState({bass:0,mid:0,high:0,energy:0});
 const [volume,setVolume]=useState(75),[time,setTime]=useState(0),[duration,setDuration]=useState(0),[ready,setReady]=useState(false),[recording,setRecording]=useState(false),[micOn,setMicOn]=useState(false);
 const recorderRef=useRef<MediaRecorder|null>(null),chunksRef=useRef<Blob[]>([]);
 const onMetrics=useCallback((m:any)=>setMetrics(m),[]);
 const setupAudio=()=>{if(!audioEl.current||audioRef.current)return;const ctx=new AudioContext(),source=ctx.createMediaElementSource(audioEl.current),analyser=ctx.createAnalyser(),recordingDestination=ctx.createMediaStreamDestination();analyser.fftSize=1024;analyser.smoothingTimeConstant=.82;source.connect(analyser);analyser.connect(ctx.destination);analyser.connect(recordingDestination);audioRef.current={ctx,analyser,source,recordingDestination};};
 const toggleMic=async()=>{if(micOn){const current=audioRef.current;current?.micSource?.disconnect();current?.micStream?.getTracks().forEach((t:MediaStreamTrack)=>t.stop());if(current?.baseAnalyser){current.analyser=current.baseAnalyser;delete current.baseAnalyser;}if(current?.micOnly){await current.ctx.close();audioRef.current=null;}else if(current){delete current.micSource;delete current.micStream;}setMicOn(false);return;}
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});let current=audioRef.current;if(!current){const ctx=new AudioContext(),analyser=ctx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.82;current={ctx,analyser,micOnly:true};audioRef.current=current;}const micAnalyser=current.ctx.createAnalyser();micAnalyser.fftSize=1024;micAnalyser.smoothingTimeConstant=.82;current.baseAnalyser=current.analyser;current.analyser=micAnalyser;const micSource=current.ctx.createMediaStreamSource(stream);micSource.connect(micAnalyser);current.micSource=micSource;current.micStream=stream;await current.ctx.resume();setMicOn(true);
  }catch(e){alert('Не удалось получить доступ к микрофону. Проверьте разрешение браузера и HTTPS.');}
 };
 const toggle=async()=>{if(!audioEl.current)return;if(micOn){const current=audioRef.current;current?.micSource?.disconnect();current?.micStream?.getTracks().forEach((t:MediaStreamTrack)=>t.stop());if(current?.baseAnalyser){current.analyser=current.baseAnalyser;delete current.baseAnalyser;}if(current?.micOnly){await current.ctx.close();audioRef.current=null;}else if(current){delete current.micSource;delete current.micStream;}setMicOn(false);}setupAudio();if(audioRef.current?.ctx.state==='suspended')await audioRef.current.ctx.resume();if(audioEl.current.paused){await audioEl.current.play();setPlaying(true);}else{audioEl.current.pause();setPlaying(false);}};
 const load=(f?:File)=>{if(!f)return;audioEl.current!.src=URL.createObjectURL(f);audioEl.current!.load();setFileName(f.name);setReady(true);setPlaying(false);};
 useEffect(()=>{const el=audioEl.current!;const tick=()=>setTime(el.currentTime),meta=()=>setDuration(el.duration||0),end=()=>setPlaying(false);el.addEventListener('timeupdate',tick);el.addEventListener('loadedmetadata',meta);el.addEventListener('ended',end);return()=>{el.removeEventListener('timeupdate',tick);el.removeEventListener('loadedmetadata',meta);el.removeEventListener('ended',end);};},[]);
 useEffect(()=>{if(audioEl.current)audioEl.current.volume=volume/100;},[volume]);
 const fmt=(n:number)=>Math.floor(n/60).toString().padStart(2,'0')+':'+Math.floor(n%60).toString().padStart(2,'0');
 const fullscreen=()=>{const el=document.querySelector('.stage');if(!document.fullscreenElement)el?.requestFullscreen?.();else document.exitFullscreen?.();};
 const snapshot=()=>{const canvas=document.querySelector('.visual-canvas canvas') as HTMLCanvasElement|null;if(!canvas)return;const a=document.createElement('a');a.download='form-visual.png';a.href=canvas.toDataURL('image/png');a.click();};
 const toggleRecording=()=>{const canvas=document.querySelector('.visual-canvas canvas') as HTMLCanvasElement|null;if(!canvas)return;
  if(recording){recorderRef.current?.stop();setRecording(false);return;}
  if(!('MediaRecorder' in window)||!canvas.captureStream){alert('Запись видео не поддерживается этим браузером. Попробуйте Chrome или Edge.');return;}
  const stream=canvas.captureStream(60);const audioTracks=[...(audioRef.current?.recordingDestination?.stream?.getAudioTracks?.()||[]),...(audioRef.current?.micStream?.getAudioTracks?.()||[])];audioTracks.forEach((track:MediaStreamTrack)=>stream.addTrack(track));const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunksRef.current=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data);};
  recorder.onstop=()=>{const blob=new Blob(chunksRef.current,{type:recorder.mimeType||'video/webm'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='form-visual.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);stream.getTracks().forEach(t=>t.stop());};
  recorderRef.current=recorder;recorder.start(250);setRecording(true);
 };
 return <main className="app-shell">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark">F</span><span>FORM<span className="brand-muted"> / LAB</span></span></a><div className="top-meta"><i className="status-dot"/> EXPERIMENTAL VISUAL INSTRUMENT <b/> BUILD 001</div><button className="icon-button" title="About"><CircleHelp size={17}/></button></header>
  <section className="workspace"><aside className="sidebar">
   <div className="eyebrow">01 / GENERATIVE SYSTEM</div><h1>Shape the<br/><em>invisible.</em></h1><p className="intro">A mathematical playground for sound, geometry and emergent motion.</p>
   <div className="section-label"><span>FIELD PRESETS</span><span>04</span></div>
   <div className="preset-list">
    <button className={'preset '+(mode==='singularity'?'active':'')} onClick={()=>setMode('singularity')}><i><Activity size={17}/></i><span><b>Singularity</b><small>Radial interference field</small></span><label>01</label></button>
    <button className={'preset '+(mode==='ripple'?'active':'')} onClick={()=>setMode('ripple')}><i><Waves size={17}/></i><span><b>Wave field</b><small>Displaced surface topology</small></span><label>02</label></button>
    <button className={'preset '+(mode==='vortex'?'active':'')} onClick={()=>setMode('vortex')}><i><Sparkles size={17}/></i><span><b>Vortex lattice</b><small>Nonlinear rotational flow</small></span><label>03</label></button>
    <button className={'preset '+(mode==='particles'?'active':'')} onClick={()=>setMode('particles')}><i><Sparkles size={17}/></i><span><b>Particle flow</b><small>110 × 110 field tracers</small></span><label>04</label></button>
   </div>
   <div className="section-label audio-heading"><span>AUDIO INPUT</span><span className="live-tag">LIVE</span></div>
   <button className="upload-card" onClick={()=>fileRef.current?.click()}><i><Upload size={18}/></i><span><b>{ready?fileName:'Drop a track here'}</b><small>{ready?'Audio loaded · ready to play':'or browse files · MP3 / WAV / OGG'}</small></span><span>＋</span></button>
   <input ref={fileRef} type="file" accept="audio/*" hidden onChange={e=>load(e.target.files?.[0])}/>
   <button className={"mic-button "+(micOn?"mic-active":"")} onClick={toggleMic}><span>{micOn?<MicOff size={15}/>:<Mic size={15}/>}</span>{micOn?"MICROPHONE ACTIVE":"USE MICROPHONE"}<small>{micOn?"Click to disconnect":"Live audio input · browser permission required"}</small></button>
   <div className="audio-player"><button className="play-button" onClick={toggle} disabled={!ready}>{playing?<Pause size={17}/>:<Play size={17}/>}</button><div className="track-info"><div className="track-top"><span>{playing?'PLAYING NOW':ready?'READY TO PLAY':'AUDIO ENGINE IDLE'}</span><span>{fmt(time)} / {fmt(duration)}</span></div><input className="seek" type="range" min="0" max={duration||1} value={Math.min(time,duration||1)} onChange={e=>{audioEl.current!.currentTime=Number(e.target.value)}}/></div></div>
   <div className="volume-row"><Volume2 size={15}/><input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(Number(e.target.value))}/><span>{volume}%</span></div>
   <div className="section-label controls-heading"><span>FORMULA INTERPRETATION</span><span>A / B</span></div><div className="preset-list formula-variants"><button className={"preset "+(formulaVariant===0?"active":"")} onClick={()=>setFormulaVariant(0)}><i>A</i><span><b>Scalar broadcast</b><small>k·r̂z subtracted from x, y, z</small></span><label>A</label></button><button className={"preset "+(formulaVariant===1?"active":"")} onClick={()=>setFormulaVariant(1)}><i>B</i><span><b>Directional projection</b><small>k·r̂z multiplied by r̂</small></span><label>B</label></button></div><div className="section-label controls-heading"><span>PARAMETERS</span><button className="text-button" onClick={()=>setParams({scale:4.2,warp:1,density:1,k:1,n:2,sensitivity:1.8})}><RotateCcw size={12}/> RESET</button></div>
   {([{key:'scale',label:'FIELD SCALE',min:2,max:7,step:.1,unit:'×'},{key:'warp',label:'WARP INTENSITY',min:0,max:2.5,step:.05,unit:''},{key:'density',label:'INTERFERENCE',min:.5,max:2,step:.05,unit:'×'},{key:'k',label:'FORMULA COEFFICIENT · k',min:0,max:3,step:.01,unit:''},{key:'n',label:'FACTORIAL ORDER · n',min:1,max:6,step:1,unit:''},{key:'sensitivity',label:'AUDIO MORPH AMOUNT',min:0,max:4,step:.05,unit:'×'}] as const).map(x=><div className="control" key={x.key}><div className="control-label"><span>{x.label}</span><b>{params[x.key].toFixed(x.key==='n'?0:2)}{x.unit}</b></div><input type="range" min={x.min} max={x.max} step={x.step} value={params[x.key]} onChange={e=>setParams(p=>({...p,[x.key]:Number(e.target.value)}))}/></div>)}
   <div className="sidebar-foot"><span>MATHEMATICAL CORE <b>GLSL / 001</b></span><span>RENDER <b>WEBGL</b></span></div>
  </aside>
  <section className="stage-column"><div className="stage-toolbar"><div><span className="stage-index">CANVAS / 001</span><span className="stage-title">{mode==='singularity'?'Radial singularity':mode==='ripple'?'Wave displacement':mode==='vortex'?'Vortex lattice':'Particle flow'}</span></div><div className="stage-actions"><span className="render-state"><i/> {recording?"RECORDING":"RENDERING"}</span><button className="icon-button" onClick={snapshot} title="Save PNG"><Camera size={16}/></button><button className={"icon-button "+(recording?"recording":"")} onClick={toggleRecording} title={recording?"Stop recording":"Record WebM"}>{recording?<CircleStop size={16}/>:<Video size={16}/>}</button><button className="icon-button" onClick={fullscreen}><Expand size={16}/></button></div></div>
   <div className="stage"><Visualizer audioRef={audioRef} mode={mode} params={params} variant={formulaVariant} onMetrics={onMetrics}/><div className="corner-readout"><span>FIELD ENERGY</span><b>{(metrics.energy*100).toFixed(1)}<small>%</small></b></div><div className="bottom-readout"><span>ΔP = [A: k·r̂z·(1,1,1) | B: k·r̂z·r̂] − (t/n!)·[2√((n+1)!)·proj(r̂,b) − √((n+1)!)·r̂]</span><span>GPU / GLSL</span></div></div>
   <div className="metrics-strip">{([{key:'bass',label:'LOW / BASS'},{key:'mid',label:'MID / BODY'},{key:'high',label:'HIGH / AIR'}] as const).map(x=><div className="metric" key={x.key}><span><i className={'metric-dot '+x.key}/>{x.label}</span><div className="meter"><i style={{width:(metrics[x.key]*100)+'%'}}/></div><b>{Math.round(metrics[x.key]*100)}%</b></div>)}</div>
   <div className="formula-card"><div className="formula-heading"><span><AudioLines size={14}/> ACTIVE MODEL</span><span>REAL-TIME / AUDIO-MORPHING</span></div><div className="formula-main">ΔP<sub>i,j</sub>(t) = [ A: k·r̂<sub>z</sub>(1,1,1) | B: k·r̂<sub>z</sub>r̂ ] − <span>t / n! · [ 2√((n+1)!) · r̂ · b(t) / ‖b(t)‖² · b(t) − √((n+1)!) · r̂ ]</span></div><p>Compare A (scalar broadcast) and B (directional projection). The remaining vector field is identical in both modes. Evaluated per pixel on the GPU · Bass drives radial expansion and beat pulses; mids bend topology; highs sharpen interference. Audio energy continuously morphs the field.</p></div>
  </section></section>
  <footer className="footer"><span>FORM / AUDIO VISUAL LAB</span><span>BUILT FOR CURIOSITY ✳</span><span>LOCAL AUDIO · NO UPLOADS</span></footer><audio ref={audioEl}/>
 </main>;
}
