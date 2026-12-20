'use strict';
/* Bayu archipelago geography: karst cones, a volcano, terraced hills, one runway. */
const BayuWorld = (() => {
  const isles = [
    {x:0,z:0,r:760,h:95,kind:'home'},          // runway island, kept low near the strip
    {x:-1500,z:1900,r:900,h:560,kind:'volcano'},
    {x:1250,z:900,r:620,h:230,kind:'karst'},
    {x:-1250,z:650,r:560,h:205,kind:'karst'},
    {x:900,z:-1250,r:680,h:185,kind:'terrace'},
    {x:-1050,z:-1350,r:720,h:215,kind:'terrace'},
    {x:1900,z:-250,r:520,h:160,kind:'karst'},
    {x:-2050,z:-350,r:560,h:175,kind:'karst'},
    {x:450,z:2350,r:700,h:240,kind:'karst'},
    {x:-350,z:-2450,r:760,h:150,kind:'terrace'},
    {x:2300,z:1500,r:640,h:200,kind:'karst'},
    {x:-2400,z:1450,r:600,h:190,kind:'karst'},
  ];
  const runway = {x:0, z0:-430, z1:430, halfWidth:52, heading:0};
  const lighthouse = {x:330, z:520};
  // Ten mail rings: a grand tour that starts over the home strip and comes back to it.
  const rings = [
    {x:0,y:205,z:-180},{x:620,y:260,z:520},{x:1250,y:330,z:1080},
    {x:520,y:300,z:1850},{x:-620,y:360,z:2100},{x:-1420,y:330,z:1150},
    {x:-1250,y:280,z:120},{x:-820,y:240,z:-1050},{x:250,y:225,z:-1650},
    {x:980,y:250,z:-820},
  ];
  const boats = [
    {x:760,z:-420,a:.7},{x:-880,z:980,a:-.4},{x:1500,z:260,a:1.9},
    {x:-520,z:-1900,a:.2},{x:2050,z:1050,a:-1.1},{x:-1900,z:250,a:2.6},
  ];
  function hash2(a,b){const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);}
  function groundHeight(x,z){
    let h=-26;
    for(const isle of isles){
      const dx=x-isle.x,dz=z-isle.z,d=Math.hypot(dx,dz)/isle.r;
      if(d>1.35)continue;
      let bump;
      if(isle.kind==='volcano'){
        bump=isle.h*Math.max(0,1-d)**1.25;
        if(d<0.16)bump-=70*(1-d/0.16);                 // crater dip
      }else if(isle.kind==='terrace'){
        const raw=isle.h*Math.exp(-d*d*2.1);
        bump=Math.floor(raw/26)*26+Math.min(14,raw%26); // stepped rice terraces
      }else{
        bump=isle.h*Math.exp(-d*d*2.6)*(1+0.22*Math.sin(Math.atan2(dz,dx)*5+isle.x));
      }
      h=Math.max(h,bump-24);
    }
    // Flatten a coastal shelf for the runway and its apron.
    const rx=Math.abs(x-runway.x), rz=Math.max(runway.z0-160-z,0,z-(runway.z1+160));
    const shelf=Math.max(rx-190,rz);
    if(shelf<260){const t=Math.max(0,Math.min(1,shelf/260));h=h*t+6*(1-t);}
    return h;
  }
  function surfaceColour(x,z,h,slope){
    if(h<3)return '#e8d29a';                                   // pale sand rim
    if(h>400)return slope>0.8?'#6d5a52':'#7d6a58';             // volcano summit rock
    if(slope>1.05)return '#b39a72';                            // bare karst cliff
    if(h>250)return slope>0.7?'#5d7a4a':'#3d7a45';
    const n=hash2(Math.floor(x/90),Math.floor(z/90));
    if(h<70&&n>0.55)return '#79b657';                          // bright lowland / paddy
    return n>0.5?'#4c9a52':'#357a43';                          // two forest greens
  }
  return {isles,runway,lighthouse,rings,boats,groundHeight,surfaceColour,hash2};
})();
