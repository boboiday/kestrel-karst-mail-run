'use strict';
/* Keyboard + hold-to-steer mouse. Keys are tracked by physical code. */
const KestrelInput = (() => {
  const down=new Set(); let mouseHeld=false,mouseX=0.5,mouseY=0.5; const taps=[];
  addEventListener('keydown',e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
    if(!e.repeat)taps.push(e.code);
    down.add(e.code); KestrelAudio.wake();
  });
  addEventListener('keyup',e=>down.delete(e.code));
  addEventListener('blur',()=>{down.clear();mouseHeld=false;});
  function bindMouse(canvas){
    canvas.addEventListener('pointerdown',e=>{mouseHeld=true;track(e);KestrelAudio.wake();});
    addEventListener('pointerup',()=>mouseHeld=false);
    addEventListener('pointermove',track);
    function track(e){const r=canvas.getBoundingClientRect();
      mouseX=(e.clientX-r.left)/r.width; mouseY=(e.clientY-r.top)/r.height;}
  }
  const has=(...codes)=>codes.some(c=>down.has(c));
  return {
    bindMouse,
    pitch(){let v=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0);
      if(mouseHeld)v+=(0.5-mouseY)*1.7; return Math.max(-1,Math.min(1,v));},
    roll(){let v=(has('KeyD','ArrowRight')?1:0)-(has('KeyA','ArrowLeft')?1:0);
      if(mouseHeld)v+=(mouseX-0.5)*2.1; return Math.max(-1,Math.min(1,v));},
    boosting(){return has('ShiftLeft','ShiftRight');},
    braking(){return has('Space','ControlLeft','ControlRight');},
    takeTap(){return taps.shift()||null;}
  };
})();
