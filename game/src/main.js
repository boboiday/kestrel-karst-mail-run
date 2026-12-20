'use strict';
/* Kestrel over Karst — mission state, flight model and the frame loop. */
(() => {
  const canvas=document.getElementById('sky'),ctx=canvas.getContext('2d');
  const brief=document.getElementById('brief');
  KestrelInput.bindMouse(canvas);
  let state;
  function freshState(){
    return {
      phase:'brief',camera:'chase',ringIndex:0,score:0,elapsed:0,
      fuel:100,hull:100,gust:0,message:'',messageUntil:0,loseReason:'',
      plane:{x:0,y:215,z:-980,heading:0.03,pitch:0.02,roll:-0.06,speed:57,vy:0},
    };
  }
  function say(text,now,secs=2.4){state.message=text;state.messageUntil=now+secs;}
  function startRun(now){
    const camera=state?state.camera:'chase';
    state=freshState();state.camera=camera;state.phase='fly';
    brief.classList.add('hidden');say('✉ RING 1 AHEAD — GOOD FLYING!',now);
    KestrelAudio.wake();
  }
  /* Deterministic photo poses (?shot=1..4): real renders, fixed mid-flight state. */
  function photoPose(n){
    state=freshState();brief.classList.add('hidden');state.phase='fly';
    const p=state.plane;
    if(n===1){Object.assign(p,{x:0,y:218,z:-985,heading:0.04,pitch:0.02,roll:-0.10,speed:58,vy:2});
      state.elapsed=38;state.fuel=86;state.score=0;say('✉ RING 1 — THREAD THE GOLD!',0,99);}
    if(n===2){Object.assign(p,{x:-235,y:262,z:-505,heading:-2.32,pitch:0.05,roll:0.58,speed:63,vy:4});
      state.ringIndex=7;state.elapsed=196;state.fuel=58;state.score=3150;
      say('🌾 BANKING OVER THE TERRACES',0,99);}
    if(n===3){Object.assign(p,{x:-690,y:438,z:330,heading:-0.74,pitch:0.03,roll:-0.30,speed:66,vy:1});
      state.ringIndex=5;state.elapsed=141;state.fuel=69;state.score=2250;
      say('⛵ HIGH OVER THE BAYU SEA',0,99);}
    if(n===4){Object.assign(p,{x:0,y:96,z:-705,heading:0,pitch:-0.11,roll:0.02,speed:39,vy:-4});
      state.ringIndex=10;state.phase='land';state.elapsed=318;state.fuel=34;state.score=4600;
      say('🛬 FINAL APPROACH — GEAR DOWN',0,99);}
    draw(12.5);
  }
  function stepFlight(dt,now){
    const p=state.plane;
    // Gusts wander with time and place; stronger near the volcano.
    state.gust=0.5+0.5*Math.sin(now*0.37+p.x*0.0011)*Math.sin(now*0.23-p.z*0.0009);
    const rollTarget=KestrelInput.roll()*0.95;
    p.roll+=(rollTarget-p.roll)*Math.min(1,dt*4.2);
    p.heading+=Math.sin(p.roll)*dt*0.62*(54/Math.max(30,p.speed));
    const pitchTarget=KestrelInput.pitch()*0.42+(state.gust-0.5)*0.05;
    p.pitch+=(pitchTarget-p.pitch)*Math.min(1,dt*3.4);
    let accel=0;
    if(KestrelInput.boosting()&&state.fuel>0){accel+=17;state.fuel-=dt*2.6;}
    if(KestrelInput.braking())accel-=20;
    accel-=Math.sin(p.pitch)*26;                       // climbing bleeds speed
    accel+=(56-p.speed)*0.22;                          // drag toward cruise
    p.speed=Math.max(14,Math.min(96,p.speed+accel*dt));
    const stalling=p.speed<32;
    p.vy=Math.sin(p.pitch)*p.speed-(stalling?(32-p.speed)*0.85:0)+(state.gust-0.5)*3.2;
    p.x+=Math.sin(p.heading)*Math.cos(p.pitch)*p.speed*dt;
    p.z+=Math.cos(p.heading)*Math.cos(p.pitch)*p.speed*dt;
    p.y+=p.vy*dt;
    p.y=Math.min(980,p.y);
    state.fuel=Math.max(0,state.fuel-dt*0.55);
    state.elapsed+=dt;
    if(state.fuel<=0&&p.speed>34)p.speed-=dt*5;
    // Ring capture: pass within the hoop of the next ring, in order.
    if(state.ringIndex<10){
      const ring=BayuWorld.rings[state.ringIndex];
      const d=Math.hypot(p.x-ring.x,p.y-ring.y,p.z-ring.z);
      if(d<62){
        state.ringIndex++;state.score+=450;KestrelAudio.ring();
        if(state.ringIndex>=10){state.phase='land';say('🏁 ALL RINGS! LAND ON THE STRIP',now,3.4);}
        else say(`✅ RING ${state.ringIndex} CLEAR · +450`,now);
      }
    }
    // Ground contact: gentle on the strip wins, anything hard hurts.
    const ground=Math.max(0,BayuWorld.groundHeight(p.x,p.z));
    const r=BayuWorld.runway;
    const onStrip=Math.abs(p.x-r.x)<r.halfWidth&&p.z>r.z0&&p.z<r.z1;
    if(p.y<=ground+7){
      if(state.phase==='land'&&onStrip&&p.vy>-11&&p.speed<62){
        state.phase='won';state.score+=Math.round(state.hull*4+state.fuel*3);
        p.y=ground+7;p.pitch=0;p.roll=0;KestrelAudio.fanfare();
      }else if(onStrip&&p.vy>-11&&p.speed<62){
        p.y=ground+7;p.vy=Math.max(0,p.vy);            // touch-and-go, keep flying
        if(state.phase==='fly')say('🛫 TOUCH-AND-GO — RINGS FIRST!',now);
      }else{
        const hard=Math.abs(p.vy)+Math.max(0,p.speed-58)*0.7;
        state.hull-=18+hard;KestrelAudio.thud();
        if(state.hull<=0||hard>30){
          state.phase='lost';state.hull=Math.max(0,state.hull);
          state.loseReason=ground<=1?'Ditched in the sea':'Struck the karst';
        }else{
          p.y=ground+26;p.vy=9;p.speed=Math.max(36,p.speed*0.72);
          say(`💥 HARD CONTACT · HULL ${Math.round(state.hull)}%`,now,3);
        }
      }
    }
    if(state.fuel<=0&&p.y<ground+30&&state.phase!=='won'){
      state.phase='lost';state.loseReason='Out of fuel';
    }
    KestrelAudio.engine(p.speed,KestrelInput.boosting(),state.phase==='fly'||state.phase==='land');
    if(stalling&&Math.floor(now*1.6)!==Math.floor((now-dt)*1.6))KestrelAudio.warn();
  }
  function handleTaps(now){
    let code;
    while((code=KestrelInput.takeTap())){
      if(code==='KeyM'){const m=KestrelAudio.toggleMute();say(m?'🔇 SOUND OFF':'🔊 SOUND ON',now,1.4);}
      if(code==='KeyC'){state.camera=state.camera==='chase'?'close':'chase';
        say(state.camera==='close'?'📷 CLOSE CAMERA':'📷 CHASE CAMERA',now,1.4);}
      if(code==='KeyP'&&(state.phase==='fly'||state.phase==='land'||state.phase==='paused')){
        if(state.phase==='paused'){state.phase=state.ringIndex>=10?'land':'fly';}
        else{state.phase='paused';KestrelAudio.engine(0,false,false);}
      }
      if(code==='KeyR')startRun(now);
      if((code==='Enter'||code==='Space')&&state.phase==='brief')startRun(now);
    }
  }
  function draw(now){
    KarstRender.drawScene(ctx,state,now);
    if(state.camera==='chase')KestrelPlaneArt.drawPlane(ctx,state.plane,now,1);
    else KestrelPlaneArt.drawPlane(ctx,state.plane,now,1.55);
    KestrelPlaneArt.drawPanel(ctx,state.plane,state);
    KestrelHud.drawHud(ctx,state,now);
  }
  state=freshState();
  const shot=Number(new URLSearchParams(location.search).get('shot')||0);
  if(shot>=1&&shot<=4){photoPose(shot);return;}
  document.getElementById('launch').addEventListener('click',()=>startRun(performance.now()/1000));
  let last=performance.now()/1000;
  function frame(){
    const now=performance.now()/1000;
    const dt=Math.min(0.05,now-last);last=now;
    handleTaps(now);
    if(state.phase==='fly'||state.phase==='land')stepFlight(dt,now);
    else if(state.phase==='brief'){ // gentle idle orbit behind the brief card
      state.plane.heading+=dt*0.05;
      state.plane.x=Math.sin(now*0.05)*420;state.plane.z=-420+Math.cos(now*0.05)*420;
      state.plane.y=230+Math.sin(now*0.4)*14;state.plane.roll=0.24;
    }
    draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
