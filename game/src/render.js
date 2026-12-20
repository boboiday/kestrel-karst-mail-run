'use strict';
/* Software 3D renderer: heightfield quads, sea, runway, rings, clouds, boats.
   World axes: x east, z north, y up. Heading 0 faces north (+z). */
const KarstRender = (() => {
  const W=1280,H=720,HORIZON=318;
  function cameraFor(plane,mode){
    const back=mode==='close'?46:118, lift=mode==='close'?13:34;
    const fx=Math.sin(plane.heading),fz=Math.cos(plane.heading);
    return {x:plane.x-fx*back,y:plane.y+lift,z:plane.z-fz*back,
      heading:plane.heading,pitch:plane.pitch*0.55-0.10,roll:plane.roll*0.55};
  }
  function projector(cam){
    const ch=Math.cos(cam.heading),sh=Math.sin(cam.heading);
    const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
    const cr=Math.cos(cam.roll),sr=Math.sin(cam.roll);
    const focal=760;
    return function project(x,y,z){
      const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z;
      let right=dx*ch-dz*sh;                    // camera right
      let fwd=dx*sh+dz*ch;                      // camera forward (flat)
      let up=dy*cp-fwd*sp; fwd=dy*sp+fwd*cp;    // pitch tilt
      const r2=right*cr-up*sr, u2=right*sr+up*cr; right=r2; up=u2; // bank tilt
      if(fwd<8)return null;
      return {x:W/2+right*focal/fwd,y:HORIZON-up*focal/fwd,z:fwd,s:focal/fwd};
    };
  }
  function poly(ctx,pts,fill){
    ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function shade(hex,f){
    const n=parseInt(hex.slice(1),16);
    const r=Math.min(255,((n>>16)&255)*f),g=Math.min(255,((n>>8)&255)*f),b=Math.min(255,(n&255)*f);
    return `rgb(${r|0},${g|0},${b|0})`;
  }
  function paintSky(ctx,cam,time){
    const g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#2e6fb8');g.addColorStop(.34,'#7fc4e8');
    g.addColorStop(.52,'#ffd9a0');g.addColorStop(.60,'#ffb877');g.addColorStop(1,'#14607e');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // Sun sits west-northwest; place it by relative bearing.
    let rel=Math.atan2(-0.75,0.66)-cam.heading;
    while(rel>Math.PI)rel-=2*Math.PI;while(rel<-Math.PI)rel+=2*Math.PI;
    if(Math.abs(rel)<1.2){
      const sx=W/2+Math.tan(rel)*760, sy=HORIZON-150+cam.pitch*500;
      const glow=ctx.createRadialGradient(sx,sy,4,sx,sy,190);
      glow.addColorStop(0,'rgba(255,246,200,.95)');glow.addColorStop(.18,'rgba(255,205,110,.75)');
      glow.addColorStop(1,'rgba(255,170,80,0)');
      ctx.fillStyle=glow;ctx.fillRect(sx-200,sy-200,400,400);
      ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(sx,sy,34,0,7);ctx.fill();
    }
  }
  function paintTerrain(ctx,cam,project,time){
    const step=95,range=2550;
    const cx=Math.round(cam.x/step)*step,cz=Math.round(cam.z/step)*step;
    const quads=[];
    for(let gx=-range;gx<range;gx+=step)for(let gz=-range;gz<range;gz+=step){
      const x=cx+gx,z=cz+gz;
      const dist=Math.hypot(x-cam.x,z-cam.z); if(dist>range)continue;
      quads.push({x,z,dist});
    }
    quads.sort((a,b)=>b.dist-a.dist);           // painter: far shore first
    for(const q of quads){
      const corners=[[q.x,q.z],[q.x+step,q.z],[q.x+step,q.z+step],[q.x,q.z+step]];
      const hs=corners.map(([x,z])=>BayuWorld.groundHeight(x,z));
      const midH=(hs[0]+hs[1]+hs[2]+hs[3])/4;
      const pts=corners.map(([x,z],i)=>project(x,Math.max(hs[i],0),z));
      if(pts.some(p=>!p))continue;
      if(pts.every(p=>p.x<-80||p.x>W+80)&&pts.some(p=>p.x<-80)&&pts.some(p=>p.x>W+80))continue;
      const fog=Math.min(0.62,q.dist/range*0.75);
      let colour;
      if(midH<1.5){                              // sea: turquoise with sun glints
        const glint=BayuWorld.hash2(q.x/135+Math.floor(time*1.4),q.z/135);
        colour=glint>0.93?'#8fe8dd':(glint>0.45?'#1da2b8':'#178ca6');
      }else{
        const slope=Math.max(...hs)-Math.min(...hs);
        colour=BayuWorld.surfaceColour(q.x+step/2,q.z+step/2,midH,slope/step);
        colour=shade(colour,0.92+0.16*BayuWorld.hash2(q.x,q.z));
      }
      poly(ctx,pts,colour);
      if(fog>0.06){ctx.globalAlpha=fog*0.55;poly(ctx,pts,'#ffd9ae');ctx.globalAlpha=1;}
    }
  }
  function flatQuad(ctx,project,x1,z1,x2,z2,y,fill){
    const pts=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]].map(([x,z])=>project(x,y,z));
    if(pts.some(p=>!p))return null; poly(ctx,pts,fill); return pts;
  }
  function paintRunway(ctx,project,time){
    const r=BayuWorld.runway;
    flatQuad(ctx,project,r.x-r.halfWidth-16,r.z0-30,r.x+r.halfWidth+16,r.z1+30,7,'#8f9a8c');
    flatQuad(ctx,project,r.x-r.halfWidth,r.z0,r.x+r.halfWidth,r.z1,8,'#39434d');
    // Threshold piano keys at both ends.
    for(const end of [r.z0,r.z1-70])for(let i=0;i<6;i++){
      const x=r.x-r.halfWidth+8+i*16;
      flatQuad(ctx,project,x,end,x+9,end+62,9,'#f4f6f2');
    }
    for(let z=r.z0+110;z<r.z1-90;z+=95)         // centreline dashes
      flatQuad(ctx,project,r.x-3.5,z,r.x+3.5,z+52,9,'#ffd75e');
    for(let z=r.z0;z<=r.z1;z+=86)for(const side of [-1,1]){ // amber edge lights
      const p=project(r.x+side*(r.halfWidth+9),11,z); if(!p)continue;
      const rad=Math.max(2,Math.min(7,340/p.z));
      ctx.fillStyle='rgba(255,190,70,.35)';ctx.beginPath();ctx.arc(p.x,p.y,rad*2.4,0,7);ctx.fill();
      ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(p.x,p.y,rad,0,7);ctx.fill();
    }
    // Lighthouse with a sweeping beam.
    const lh=BayuWorld.lighthouse, base=project(lh.x,8,lh.z), top=project(lh.x,105,lh.z);
    if(base&&top&&base.z<3200){
      const wdt=Math.max(3,900/base.z);
      for(let i=0;i<4;i++){
        const y1=base.y-(base.y-top.y)*i/4,y2=base.y-(base.y-top.y)*(i+1)/4;
        ctx.fillStyle=i%2?'#e34b3f':'#f7f2e6';
        ctx.fillRect(base.x-wdt/2,y2,wdt,y1-y2);
      }
      ctx.fillStyle='#243447';ctx.fillRect(base.x-wdt*.7,top.y-8,wdt*1.4,10);
      const beamA=time*0.7, bx=top.x+Math.cos(beamA)*260, by=top.y+Math.sin(beamA)*36;
      const grad=ctx.createLinearGradient(top.x,top.y,bx,by);
      grad.addColorStop(0,'rgba(255,240,170,.55)');grad.addColorStop(1,'rgba(255,240,170,0)');
      ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(top.x,top.y);
      ctx.lineTo(bx,by-26);ctx.lineTo(bx,by+26);ctx.closePath();ctx.fill();
    }
  }
  function paintBoats(ctx,project,time){
    for(const boat of BayuWorld.boats){
      const bob=Math.sin(time*1.3+boat.x)*1.6;
      const c=Math.cos(boat.a),s=Math.sin(boat.a);
      const local=(lx,lz,y)=>project(boat.x+lx*c-lz*s,y+bob,boat.z+lx*s+lz*c);
      const hull=[local(-34,-9,3),local(34,-9,3),local(46,0,5),local(34,9,3),local(-34,9,3)].filter(Boolean);
      if(hull.length<5||hull[0].z>3000)continue;
      poly(ctx,hull,'#f2ead8');
      const cabin=[local(-8,-6,16),local(14,-6,16),local(14,6,16),local(-8,6,16)].filter(Boolean);
      if(cabin.length===4)poly(ctx,cabin,'#c8503c');
      ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=Math.max(1,260/hull[0].z);
      ctx.beginPath();
      const wakeA=local(-40,0,1),wakeB=local(-150,-26,1),wakeC=local(-150,26,1);
      if(wakeA&&wakeB&&wakeC){ctx.moveTo(wakeA.x,wakeA.y);ctx.lineTo(wakeB.x,wakeB.y);
        ctx.moveTo(wakeA.x,wakeA.y);ctx.lineTo(wakeC.x,wakeC.y);ctx.stroke();}
    }
  }
  function paintRings(ctx,project,state,time){
    BayuWorld.rings.forEach((ring,i)=>{
      const done=i<state.ringIndex, next=i===state.ringIndex;
      if(done)return;
      const centre=project(ring.x,ring.y,ring.z); if(!centre||centre.z>4200)return;
      const radius=58*centre.s; if(radius<3)return;
      const pulse=next?1+Math.sin(time*4)*0.05:1;
      // Light posts dropping from the ring to the sea mark it from afar.
      const foot=project(ring.x,2,ring.z);
      if(foot&&next){ctx.strokeStyle='rgba(255,214,110,.4)';ctx.lineWidth=Math.max(1,radius*0.05);
        ctx.beginPath();ctx.moveTo(centre.x,centre.y+radius);ctx.lineTo(foot.x,foot.y);ctx.stroke();}
      ctx.save();ctx.translate(centre.x,centre.y);ctx.scale(pulse,pulse);
      ctx.lineWidth=Math.max(2.5,radius*0.14);
      ctx.strokeStyle=next?'rgba(255,176,32,.35)':'rgba(140,230,220,.25)';
      ctx.beginPath();ctx.arc(0,0,radius*1.12,0,7);ctx.stroke();
      ctx.strokeStyle=next?'#ffc233':'#7fe0d4';
      ctx.beginPath();ctx.arc(0,0,radius,0,7);ctx.stroke();
      ctx.lineWidth=Math.max(1.5,radius*0.05);ctx.strokeStyle=next?'#fff3cf':'#d8fff8';
      ctx.beginPath();ctx.arc(0,0,radius*0.9,0,7);ctx.stroke();
      for(let k=0;k<8;k++){const a=k/8*Math.PI*2+time*(next?0.9:0.2);
        ctx.fillStyle=next?'#ffe9a8':'#bff5ec';
        ctx.beginPath();ctx.arc(Math.cos(a)*radius,Math.sin(a)*radius,Math.max(1.6,radius*0.07),0,7);ctx.fill();}
      ctx.restore();
      if(next&&radius>16){
        ctx.font=`bold ${Math.max(15,Math.min(30,radius*0.42))}px Verdana`;
        ctx.textAlign='center';ctx.fillStyle='#fff7dd';
        ctx.strokeStyle='rgba(60,30,0,.75)';ctx.lineWidth=4;
        const label=`RING ${i+1}`;ctx.strokeText(label,centre.x,centre.y-radius-14);
        ctx.fillText(label,centre.x,centre.y-radius-14);
      }
    });
  }
  function paintCloudsAndBirds(ctx,cam,project,time){
    for(let i=0;i<26;i++){
      const seed=BayuWorld.hash2(i,7.3);
      const x=((i*1733+time*14)%5600)-2800+Math.round(cam.x/5600)*5600;
      const z=((i*2917)%5600)-2800+Math.round(cam.z/5600)*5600;
      const y=520+seed*260, p=project(x,y,z);
      if(!p||p.z>3800||p.z<260)continue;
      const r=Math.min(165,95000/p.z);
      ctx.fillStyle='rgba(255,250,240,.88)';
      for(const [ox,oy,rr] of [[0,0,1],[-.75,.14,.68],[.78,.12,.72],[-.3,-.22,.6],[.35,-.2,.64]]){
        ctx.beginPath();ctx.ellipse(p.x+ox*r,p.y+oy*r,r*rr,r*rr*.42,0,0,7);ctx.fill();
      }
      ctx.fillStyle='rgba(255,190,140,.35)';
      ctx.beginPath();ctx.ellipse(p.x,p.y+r*.28,r*.95,r*.3,0,0,7);ctx.fill();
    }
    ctx.strokeStyle='rgba(28,44,58,.85)';ctx.lineWidth=2.4;ctx.lineCap='round';
    for(let i=0;i<9;i++){
      const bx=180+((i*337+time*46)%980), by=120+((i*71)%150)+Math.sin(time*2+i)*7;
      const flap=Math.sin(time*7+i*1.7)*6, s=9+(i%3)*3;
      ctx.beginPath();ctx.moveTo(bx-s,by+flap);ctx.quadraticCurveTo(bx-s/2,by-5,bx,by);
      ctx.quadraticCurveTo(bx+s/2,by-5,bx+s,by+flap);ctx.stroke();
    }
  }
  function drawScene(ctx,state,time){
    const cam=cameraFor(state.plane,state.camera);
    const project=projector(cam);
    paintSky(ctx,cam,time);
    paintTerrain(ctx,cam,project,time);
    paintRunway(ctx,project,time);
    paintBoats(ctx,project,time);
    paintRings(ctx,project,state,time);
    paintCloudsAndBirds(ctx,cam,project,time);
    return {cam,project};
  }
  return {drawScene,W,H};
})();
