'use strict';
/* Heads-up readouts, next-ring guidance, minimap and centre messages. */
const KestrelHud = (() => {
  function pill(ctx,x,y,w,h,fill='rgba(7,28,42,.78)'){
    ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle='rgba(255,202,106,.85)';ctx.lineWidth=2;ctx.stroke();
  }
  function fmtTime(sec){const m=Math.floor(sec/60),s=Math.floor(sec%60);
    return `${m}:${String(s).padStart(2,'0')}`;}
  function drawHud(ctx,state,time){
    const p=state.plane;
    const altFt=Math.max(0,Math.round(p.y*3.28)),spdKt=Math.round(p.speed*1.94);
    const hdg=((Math.round(p.heading*180/Math.PI)%360)+360)%360;
    // Big flight readouts, top-left.
    pill(ctx,18,16,356,96);
    ctx.textAlign='left';ctx.fillStyle='#9fe8e2';ctx.font='bold 15px Verdana';
    ctx.fillText('ALT',38,44);ctx.fillText('SPD',158,44);ctx.fillText('HDG',272,44);
    ctx.fillStyle='#ffffff';ctx.font='bold 38px Verdana';
    ctx.fillText(String(altFt),36,86);ctx.fillText(String(spdKt),156,86);
    ctx.fillText(`${String(hdg).padStart(3,'0')}°`,268,86);
    ctx.font='bold 14px Verdana';ctx.fillStyle='#ffd98a';
    ctx.fillText('ft',118,86);ctx.fillText('kt',232,86);
    // Mission readouts, top-right.
    pill(ctx,906,16,356,96);
    ctx.fillStyle='#9fe8e2';ctx.font='bold 15px Verdana';
    ctx.fillText('RINGS',926,44);ctx.fillText('SCORE',1036,44);ctx.fillText('TIME',1162,44);
    ctx.fillStyle='#ffffff';ctx.font='bold 38px Verdana';
    ctx.fillText(`${state.ringIndex}/10`,924,86);
    ctx.fillText(String(state.score),1034,86);
    ctx.fillText(fmtTime(state.elapsed),1158,86);
    // Title ribbon, top-centre.
    pill(ctx,462,16,356,52,'rgba(60,32,10,.72)');
    ctx.textAlign='center';ctx.fillStyle='#ffd98a';ctx.font='bold 21px Verdana';
    ctx.fillText('KESTREL OVER KARST',640,42);
    ctx.fillStyle='#ffe9bb';ctx.font='bold 13px Verdana';
    ctx.fillText(state.phase==='land'?'FINAL — LAND ON THE STRIP':'BAYU MAIL RUN',640,61);
    drawGuidance(ctx,state,time);
    drawMinimap(ctx,state);
    // Warnings stack above the panel.
    let wy=560;
    const warn=(text,colour)=>{
      ctx.font='bold 27px Verdana';ctx.textAlign='center';
      const w=ctx.measureText(text).width+44;
      pill(ctx,640-w/2,wy-32,w,44,'rgba(70,14,8,.82)');
      ctx.fillStyle=colour;ctx.fillText(text,640,wy);wy-=54;
    };
    if(state.phase==='fly'&&spdKt<62)warn('⚠ STALL — NOSE DOWN / BOOST','#ffb09a');
    if(state.fuel<22&&state.phase!=='done')warn('⚠ LOW FUEL','#ffd98a');
    if(state.gust>0.72&&state.phase==='fly')warn('🌬 GUST FRONT','#bfeaff');
    if(state.message&&time<state.messageUntil){
      ctx.font='bold 34px Verdana';ctx.textAlign='center';
      const w=ctx.measureText(state.message).width+56;
      pill(ctx,640-w/2,128,w,58,'rgba(9,52,44,.85)');
      ctx.fillStyle='#c9ffe9';ctx.fillText(state.message,640,167);
    }
    if(state.phase==='paused')centreCard(ctx,'⏸ PAUSED','P resume · R restart');
    if(state.phase==='won')centreCard(ctx,'🎉 MAIL DELIVERED!',
      `Score ${state.score} · time ${fmtTime(state.elapsed)} · hull ${Math.round(state.hull)}% — R fly again`);
    if(state.phase==='lost')centreCard(ctx,'💥 KESTREL DOWN',
      `${state.loseReason} · rings ${state.ringIndex}/10 — R try again`);
    // Control reminder, bottom-left above the panel.
    ctx.textAlign='left';ctx.font='bold 14px Verdana';
    ctx.fillStyle='rgba(4,20,32,.62)';ctx.beginPath();ctx.roundRect(18,566,470,30,9);ctx.fill();
    ctx.fillStyle='#e8f6f2';
    ctx.fillText('W/S pitch · A/D bank · Shift boost · Space brake · C camera · P pause',30,586);
  }
  function centreCard(ctx,title,sub){
    pill(ctx,330,252,620,150,'rgba(8,34,52,.92)');
    ctx.textAlign='center';ctx.fillStyle='#ffd98a';ctx.font='bold 46px Verdana';
    ctx.fillText(title,640,318);
    ctx.fillStyle='#e8f6f2';ctx.font='bold 20px Verdana';ctx.fillText(sub,640,362);
  }
  function drawGuidance(ctx,state,time){
    let tx,tz,ty,label;
    if(state.ringIndex<10){const r=BayuWorld.rings[state.ringIndex];
      tx=r.x;ty=r.y;tz=r.z;label=`RING ${state.ringIndex+1}`;}
    else{tx=BayuWorld.runway.x;ty=30;tz=0;label='RUNWAY';}
    const p=state.plane,dx=tx-p.x,dz=tz-p.z;
    const dist=Math.hypot(dx,dz,ty-p.y);
    let rel=Math.atan2(dx,dz)-p.heading;
    while(rel>Math.PI)rel-=2*Math.PI;while(rel<-Math.PI)rel+=2*Math.PI;
    pill(ctx,18,128,240,64,'rgba(60,32,10,.78)');
    ctx.save();ctx.translate(64,160);ctx.rotate(rel);
    ctx.fillStyle='#ffc233';ctx.beginPath();
    ctx.moveTo(0,-21);ctx.lineTo(13,13);ctx.lineTo(0,6);ctx.lineTo(-13,13);
    ctx.closePath();ctx.fill();ctx.restore();
    ctx.textAlign='left';ctx.fillStyle='#ffd98a';ctx.font='bold 17px Verdana';
    ctx.fillText(label,94,154);
    ctx.fillStyle='#ffffff';ctx.font='bold 24px Verdana';
    ctx.fillText(`${Math.round(dist)} m`,94,181);
  }
  function drawMinimap(ctx,state){
    const x0=1096,y0=128,size=166,scale=size/6200;
    ctx.save();ctx.beginPath();ctx.roundRect(x0,y0,size,size,16);ctx.clip();
    ctx.fillStyle='#14708e';ctx.fillRect(x0,y0,size,size);
    const mx=wx=>x0+size/2+wx*scale, mz=wz=>y0+size/2-wz*scale;
    for(const isle of BayuWorld.isles){
      ctx.fillStyle=isle.kind==='volcano'?'#8a7466':'#4c9a52';
      ctx.beginPath();ctx.ellipse(mx(isle.x),mz(isle.z),isle.r*scale,isle.r*scale*.8,0,0,7);ctx.fill();
      ctx.strokeStyle='#e8d29a';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.fillStyle='#39434d';
    ctx.fillRect(mx(-26),mz(430),52*scale,860*scale);
    BayuWorld.rings.forEach((ring,i)=>{
      ctx.fillStyle=i<state.ringIndex?'#7ee787':i===state.ringIndex?'#ffc233':'rgba(255,255,255,.55)';
      ctx.beginPath();ctx.arc(mx(ring.x),mz(ring.z),i===state.ringIndex?6:4,0,7);ctx.fill();
    });
    const p=state.plane;
    ctx.save();ctx.translate(mx(p.x),mz(p.z));ctx.rotate(p.heading);
    ctx.fillStyle='#ffffff';ctx.strokeStyle='#c8503c';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,9);ctx.lineTo(0,4);ctx.lineTo(-8,9);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.restore();
    ctx.beginPath();ctx.roundRect(x0,y0,size,size,16);
    ctx.strokeStyle='rgba(255,202,106,.9)';ctx.lineWidth=2.4;ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#ffe9bb';ctx.font='bold 13px Verdana';
    ctx.fillText('BAYU CHART · N ↑',x0+size/2,y0+size+19);
  }
  return {drawHud,fmtTime};
})();
