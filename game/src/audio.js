'use strict';
/* All sound is synthesised: a puttering engine, ring chimes, a stall warble. */
const KestrelAudio = (() => {
  let ctx=null,engineOsc=null,engineGain=null,muted=false;
  function wake(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return;}
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    ctx=new AC();
    engineOsc=ctx.createOscillator(); engineOsc.type='sawtooth'; engineOsc.frequency.value=72;
    const filter=ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=420;
    engineGain=ctx.createGain(); engineGain.gain.value=0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination); engineOsc.start();
  }
  function engine(speed,boosting,on){
    if(!ctx)return;
    const target=(on&&!muted)?0.035+Math.min(0.05,speed/2600):0;
    engineGain.gain.setTargetAtTime(target,ctx.currentTime,0.12);
    engineOsc.frequency.setTargetAtTime(58+speed*0.55+(boosting?26:0),ctx.currentTime,0.1);
  }
  function tone(freq,delay,dur,type='sine',vol=0.16){
    if(!ctx||muted)return;
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
    o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dur+0.05);
  }
  return {
    wake,engine,
    ring(){tone(880,0,.35);tone(1318,.09,.45);tone(1760,.18,.5,'sine',.1);},
    warn(){tone(1180,0,.14,'square',.06);tone(1180,.2,.14,'square',.06);},
    thud(){tone(64,0,.4,'triangle',.3);tone(42,.03,.5,'sine',.28);},
    fanfare(){[523,659,784,1046].forEach((f,i)=>tone(f,i*.13,.55,'triangle',.18));},
    toggleMute(){muted=!muted;if(engineGain)engineGain.gain.value=0;return muted;},
    isMuted(){return muted;}
  };
})();
