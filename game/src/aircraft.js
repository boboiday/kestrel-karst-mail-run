'use strict';
/* The little mail plane, drawn as layered vector art, plus its lit panel. */
const KestrelPlaneArt = (() => {
  function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function drawPlane(ctx,plane,time,scale=1){
    const cx=640,cy=468+Math.sin(time*2.1)*3;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(plane.roll*0.72);ctx.scale(scale,scale);
    // Soft shadow blob far below sells the height.
    ctx.fillStyle='rgba(6,40,50,.20)';
    ctx.beginPath();ctx.ellipse(16,150,190,26,0,0,7);ctx.fill();
    // Tailplane and striped fin behind the fuselage.
    ctx.fillStyle='#c8503c';
    ctx.beginPath();ctx.moveTo(-118,34);ctx.lineTo(-30,18);ctx.lineTo(-18,38);ctx.lineTo(-104,52);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(118,34);ctx.lineTo(30,18);ctx.lineTo(18,38);ctx.lineTo(104,52);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e86a4a';
    ctx.beginPath();ctx.moveTo(-16,26);ctx.quadraticCurveTo(0,-66,18,24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffd75e';ctx.fillRect(-7,-38,15,9);ctx.fillRect(-10,-18,21,8);
    // Main wing: cream with coral stripes and dark tips.
    const wingGrad=ctx.createLinearGradient(-330,0,330,0);
    wingGrad.addColorStop(0,'#e8dcc2');wingGrad.addColorStop(.5,'#fff6df');wingGrad.addColorStop(1,'#e2d2b2');
    ctx.fillStyle=wingGrad;
    ctx.beginPath();
    ctx.moveTo(-338,26);ctx.quadraticCurveTo(-180,-6,-52,2);ctx.lineTo(52,2);
    ctx.quadraticCurveTo(180,-6,338,26);ctx.quadraticCurveTo(190,52,54,44);
    ctx.lineTo(-54,44);ctx.quadraticCurveTo(-190,52,-338,26);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(120,80,40,.45)';ctx.lineWidth=2;ctx.stroke();
    for(const sx of [-268,-196,196,268]){
      ctx.fillStyle='#e86a4a';
      ctx.beginPath();ctx.moveTo(sx,12);ctx.lineTo(sx+30,16);ctx.lineTo(sx+24,40);ctx.lineTo(sx-4,38);ctx.closePath();ctx.fill();
    }
    ctx.fillStyle='#31485e';
    ctx.beginPath();ctx.ellipse(-334,27,16,11,-.2,0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(334,27,16,11,.2,0,7);ctx.fill();
    // Navigation lights: red port, green starboard, both glowing.
    for(const [lx,colour] of [[-338,'#ff4444'],[338,'#3dff7a']]){
      const glow=ctx.createRadialGradient(lx,26,1,lx,26,26);
      glow.addColorStop(0,colour);glow.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=glow;ctx.beginPath();ctx.arc(lx,26,26,0,7);ctx.fill();
    }
    // Fuselage body tapering to the tail.
    const body=ctx.createLinearGradient(-58,0,58,0);
    body.addColorStop(0,'#d96a44');body.addColorStop(.45,'#ffb37a');body.addColorStop(1,'#c8503c');
    ctx.fillStyle=body;
    ctx.beginPath();
    ctx.moveTo(-34,58);ctx.quadraticCurveTo(-58,-6,-38,-52);
    ctx.quadraticCurveTo(-18,-86,0,-88);ctx.quadraticCurveTo(18,-86,38,-52);
    ctx.quadraticCurveTo(58,-6,34,58);ctx.quadraticCurveTo(0,72,-34,58);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(90,40,20,.5)';ctx.stroke();
    // Mail stripe and roundel.
    ctx.fillStyle='#fff3d6';ctx.fillRect(-45,-2,90,13);
    ctx.fillStyle='#1b7f8c';ctx.beginPath();ctx.arc(0,32,15,0,7);ctx.fill();
    ctx.fillStyle='#ffd75e';ctx.beginPath();ctx.arc(0,32,8,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 11px Verdana';ctx.textAlign='center';
    ctx.fillText('MAIL',0,8);
    // Glass canopy with a sun glint and a hint of the pilot.
    const glass=ctx.createLinearGradient(-34,-84,34,-30);
    glass.addColorStop(0,'#bfeaff');glass.addColorStop(.55,'#3d8fc4');glass.addColorStop(1,'#174a72');
    ctx.fillStyle=glass;
    ctx.beginPath();ctx.ellipse(0,-56,33,30,0,Math.PI,0);ctx.quadraticCurveTo(30,-24,0,-22);
    ctx.quadraticCurveTo(-30,-24,-33,-56);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.75)';
    ctx.beginPath();ctx.ellipse(-13,-66,9,16,-.5,0,7);ctx.fill();
    ctx.fillStyle='#5b3a24';ctx.beginPath();ctx.arc(2,-44,9,0,7);ctx.fill();
    ctx.fillStyle='#ffd75e';ctx.fillRect(-7,-53,18,5);
    // Spinning propeller: translucent disc plus two blurred blades.
    ctx.fillStyle='rgba(240,248,255,.16)';
    ctx.beginPath();ctx.ellipse(0,-92,74,17,0,0,7);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,-92,74,17,0,0,7);ctx.stroke();
    const blade=Math.sin(time*46)*66;
    ctx.strokeStyle='rgba(40,30,24,.72)';ctx.lineWidth=8;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-blade,-92);ctx.lineTo(blade,-92);ctx.stroke();
    ctx.fillStyle='#31485e';ctx.beginPath();ctx.arc(0,-92,10,0,7);ctx.fill();
    ctx.fillStyle='#ffd75e';ctx.beginPath();ctx.arc(0,-92,4.5,0,7);ctx.fill();
    // Fixed gear legs and wheels.
    ctx.strokeStyle='#31485e';ctx.lineWidth=6;
    ctx.beginPath();ctx.moveTo(-30,56);ctx.lineTo(-52,92);ctx.moveTo(30,56);ctx.lineTo(52,92);ctx.stroke();
    for(const wx of [-54,54]){
      ctx.fillStyle='#1c2733';ctx.beginPath();ctx.ellipse(wx,98,13,17,0,0,7);ctx.fill();
      ctx.fillStyle='#cfd8de';ctx.beginPath();ctx.arc(wx,98,5.5,0,7);ctx.fill();
    }
    ctx.restore();
  }
  function gauge(ctx,x,y,r,label,value,angle,colour='#ffd98a'){
    ctx.fillStyle='#101d29';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
    ctx.strokeStyle=colour;ctx.lineWidth=2.4;ctx.stroke();
    ctx.strokeStyle='rgba(255,240,200,.55)';ctx.lineWidth=1.6;
    for(let i=0;i<10;i++){const a=-2.35+i*0.52;
      ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r-6),y+Math.sin(a)*(r-6));
      ctx.lineTo(x+Math.cos(a)*(r-11),y+Math.sin(a)*(r-11));ctx.stroke();}
    ctx.strokeStyle='#ffdf8a';ctx.lineWidth=3.4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*(r-10),y+Math.sin(angle)*(r-10));ctx.stroke();
    ctx.fillStyle='#ffe9bb';ctx.beginPath();ctx.arc(x,y,3.6,0,7);ctx.fill();
    ctx.font='bold 11px Verdana';ctx.textAlign='center';ctx.fillStyle='#cfe8ef';
    ctx.fillText(label,x,y+r-7);
    ctx.font='bold 14px Verdana';ctx.fillStyle='#fff3cf';ctx.fillText(value,x,y+16);
  }
  function drawPanel(ctx,plane,state){
    const top=606;
    const grad=ctx.createLinearGradient(0,top,0,720);
    grad.addColorStop(0,'#2a3d4f');grad.addColorStop(.12,'#162635');grad.addColorStop(1,'#0a1622');
    ctx.fillStyle=grad;ctx.fillRect(0,top,1280,114);
    ctx.fillStyle='#ffca6a';ctx.fillRect(0,top,1280,3);
    // Artificial horizon.
    ctx.save();ctx.beginPath();ctx.arc(118,664,46,0,7);ctx.clip();
    ctx.translate(118,664);ctx.rotate(-plane.roll);
    ctx.fillStyle='#4db3e8';ctx.fillRect(-60,-60-plane.pitch*46,120,60);
    ctx.fillStyle='#8a5a33';ctx.fillRect(-60,-plane.pitch*46,120,70);
    ctx.fillStyle='#fff';ctx.fillRect(-60,-plane.pitch*46-1.5,120,3);
    ctx.restore();
    ctx.strokeStyle='#ffd98a';ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(118,664,46,0,7);ctx.stroke();
    ctx.strokeStyle='#ffe9a8';ctx.lineWidth=4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(88,664);ctx.lineTo(108,664);ctx.lineTo(118,656);
    ctx.lineTo(128,664);ctx.lineTo(148,664);ctx.stroke();
    ctx.font='bold 11px Verdana';ctx.textAlign='center';ctx.fillStyle='#cfe8ef';
    ctx.fillText('HORIZON',118,704);
    const altFt=Math.max(0,Math.round(plane.y*3.28));
    const spdKt=Math.round(plane.speed*1.94);
    gauge(ctx,248,664,46,'ALT FT',String(altFt),-2.35+(altFt%1000)/1000*4.7);
    gauge(ctx,378,664,46,'SPD KT',String(spdKt),-2.35+Math.min(1,spdKt/220)*4.7,
      spdKt<62?'#ff7a5c':'#ffd98a');
    // Heading compass strip in the middle of the panel.
    const hdg=((Math.round(plane.heading*180/Math.PI)%360)+360)%360;
    rounded(ctx,478,626,324,58,12);ctx.fillStyle='#101d29';ctx.fill();
    ctx.strokeStyle='#ffd98a';ctx.lineWidth=2.4;ctx.stroke();
    ctx.save();rounded(ctx,478,626,324,58,12);ctx.clip();
    ctx.font='bold 19px Verdana';ctx.textAlign='center';
    for(let d=-60;d<=60;d+=10){
      const deg=((Math.round((hdg+d)/10)*10)%360+360)%360, x=640+d*2.55;
      ctx.fillStyle='#cfe8ef';ctx.fillRect(x-1,664,2,10);
      if(deg%30!==0)continue;
      const label=deg===0?'N':deg===90?'E':deg===180?'S':deg===270?'W':String(deg/10).padStart(2,'0');
      ctx.fillStyle=deg%90===0?'#ffd75e':'#cfe8ef';
      ctx.fillText(label,x,660);
    }
    ctx.restore();
    ctx.fillStyle='#ff9d3c';ctx.beginPath();ctx.moveTo(640,622);ctx.lineTo(630,608);ctx.lineTo(650,608);ctx.closePath();ctx.fill();
    ctx.font='bold 12px Verdana';ctx.fillStyle='#ffe9bb';ctx.textAlign='center';
    ctx.fillText(`HDG ${String(hdg).padStart(3,'0')}°`,640,704);
    const vs=Math.round(plane.vy*197);
    gauge(ctx,902,664,46,'VERT FPM',(vs>0?'+':'')+vs,-Math.PI/2+Math.max(-1,Math.min(1,vs/1800))*2.1,'#9fe8e2');
    gauge(ctx,1032,664,46,'FUEL %',String(Math.max(0,Math.round(state.fuel))),
      -2.35+Math.max(0,state.fuel)/100*4.7,state.fuel<22?'#ff7a5c':'#a8e063');
    // Hull lamp cluster.
    rounded(ctx,1112,626,140,76,12);ctx.fillStyle='#101d29';ctx.fill();
    ctx.strokeStyle='#ffd98a';ctx.lineWidth=2.2;ctx.stroke();
    ctx.font='bold 12px Verdana';ctx.fillStyle='#cfe8ef';ctx.fillText('HULL',1182,646);
    for(let i=0;i<5;i++){
      ctx.fillStyle=i<Math.ceil(state.hull/20)?'#7ee787':'#3a2c28';
      ctx.beginPath();ctx.arc(1140+i*21,668,7.5,0,7);ctx.fill();
    }
    ctx.font='bold 14px Verdana';ctx.fillStyle='#fff3cf';
    ctx.fillText(`${Math.max(0,Math.round(state.hull))}%`,1182,694);
  }
  return {drawPlane,drawPanel};
})();
