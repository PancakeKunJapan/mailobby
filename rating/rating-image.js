/*
 * 結果を画像（グリッド）にする。筐体の表示を意識して、上にプレイヤー情報（アイコン・ネームプレート・フレーム・名前・レート）、
 * その下に新曲枠・旧曲枠（と、選んだときは候補曲）をジャケットの並びで描く。
 * rating.js より先に読み込む。DIFFS / REMOTE / when / fmtNeed は rating.js のものを使う。
 */
const IMG_FONT='"Noto Sans JP","Hiragino Sans","Yu Gothic UI",sans-serif';
const IMG_NUM='"Outfit","Noto Sans JP",sans-serif';

const loadImg=src=>new Promise(res=>{
  if(!src)return res(null);
  const i=new Image();
  i.crossOrigin="anonymous";
  i.onload=()=>res(i);
  i.onerror=()=>res(null);
  i.src=src;
});
function rr(c,x,y,w,h,r){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
function fitText(c,text,max){
  if(c.measureText(text).width<=max)return text;
  while(text.length>1&&c.measureText(text+"…").width>max)text=text.slice(0,-1);
  return text+"…";
}
function coverDraw(c,img,x,y,w,h){
  const s=Math.max(w/img.width,h/img.height),sw=w/s,sh=h/s;
  c.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}
function outlined(c,text,x,y,fill,stroke,lw){
  c.lineJoin="round";c.lineWidth=lw;c.strokeStyle=stroke;c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y);
}

// RATING の色（gamerch「RATINGと色」の区分。星の数は色に含めず、色の段階だけで分ける）
const TIERS=[[16000,"kiwami"],[15000,"rainbow"],[14500,"platinum"],[14000,"gold"],[13000,"silver"],[12000,"bronze"],[10000,"purple"],[7000,"red"],[4000,"yellow"],[2000,"green"],[1000,"blue"],[0,"white"]];
const TIER_COLORS={
  kiwami:["#ff7aa8","#ffd36b","#7dffb0","#6fd0ff","#c59bff","#ff7aa8"],
  rainbow:["#ff6b6b","#ffd93d","#6bff95","#4cc9f0","#b388ff"],
  platinum:["#fff7d6","#bdeaf2","#ffffff","#bdeaf2"],
  gold:["#fff1a8","#e0a82e","#fff1a8"],
  silver:["#f2f4f8","#a7b0c0","#f2f4f8"],
  bronze:["#f0b48a","#a0602e","#f0b48a"],
  purple:["#c79bff","#7b3fd1"],red:["#ff8a8a","#d62f2f"],yellow:["#fff08a","#e6b800"],
  green:["#9be88a","#2f9f3a"],blue:["#8fd0ff","#2b7fd6"],white:["#ffffff","#d8dde8"]};
const ratingTier=v=>TIERS.find(([min])=>v>=min)[1];
function tierFill(c,tier,x,y,w,h){
  const S=TIER_COLORS[tier];
  const g=c.createLinearGradient(x,y,x+w,y+h);
  S.forEach((col,i)=>g.addColorStop(i/(S.length-1),col));
  c.fillStyle=g;
}

// 名前・アイコン・RATING だけの、シンプルなプレイヤー表示
function drawPlate(c,x,y,pl,name,total,unknown){
  const W=520,H=108;
  const g=c.createLinearGradient(x,y,x+W,y+H);g.addColorStop(0,"#222a4d");g.addColorStop(1,"#2f2557");
  c.fillStyle=g;rr(c,x,y,W,H,16);c.fill();
  c.lineWidth=2;c.strokeStyle="#ffffff40";rr(c,x+1,y+1,W-2,H-2,15);c.stroke();
  const is=92,ix=x+8,iy=y+8;
  c.save();rr(c,ix,iy,is,is,10);c.clip();
  if(pl.icon)coverDraw(c,pl.icon,ix,iy,is,is);
  else{c.fillStyle="#7b86c8";c.fillRect(ix,iy,is,is);c.fillStyle="#ffffffd0";c.font=`800 44px ${IMG_FONT}`;c.textAlign="center";c.fillText((name||"M").slice(0,1),ix+is/2,iy+is/2+16);c.textAlign="left";}
  c.restore();
  c.lineWidth=3;c.strokeStyle="#fff";rr(c,ix,iy,is,is,10);c.stroke();
  const tx=ix+is+16,tw=x+W-tx-14;
  c.font=`800 30px ${IMG_FONT}`;c.fillStyle="#fff";
  c.fillText(fitText(c,name||"PLAYER",tw),tx,y+46);
  // RATING（色は値で変わる）
  const rw=Math.min(230,tw),rh=38,ry=y+H-rh-14;
  c.save();rr(c,tx,ry,rw,rh,10);c.clip();
  tierFill(c,ratingTier(total),tx,ry,rw,rh);c.fillRect(tx,ry,rw,rh);
  c.fillStyle="#ffffff38";c.fillRect(tx,ry,rw,rh/2);c.restore();
  c.lineWidth=3;c.strokeStyle=ratingTier(total)==="kiwami"?"#ffe08a":"#ffffffd9";rr(c,tx,ry,rw,rh,10);c.stroke();
  c.font=`800 13px ${IMG_NUM}`;outlined(c,"RATING",tx+12,ry+25,"#fff","#00000099",4);
  c.font=`800 28px ${IMG_NUM}`;c.textAlign="right";outlined(c,String(total),tx+rw-12,ry+30,"#fff","#000000b3",6);c.textAlign="left";
  if(unknown){c.font=`700 16px ${IMG_FONT}`;c.fillStyle="#f7c76b";c.fillText(`不明【${unknown}】`,tx+rw+10,ry+26);}
  return W;
}

function drawHeader(c,W,d,pl,name){
  const PAD=32,top=PAD;
  const pw=drawPlate(c,PAD,top,pl,name,d.total,d.unknown);
  const rx=W-PAD;
  c.textAlign="right";
  c.fillStyle="#ffffffb3";c.font=`500 14px ${IMG_FONT}`;c.fillText("maimai でらっくす レーティング",rx,top+22);
  c.fillStyle="#fff";c.font=`700 22px ${IMG_FONT}`;
  c.fillText(`新曲枠　${d.sumNew}`,rx,top+58);c.fillText(`旧曲枠　${d.sumOld}`,rx,top+88);
  c.fillStyle="#ffffffa6";c.font=`500 13px ${IMG_FONT}`;c.fillText(when(d.date),rx,top+108);
  c.textAlign="left";
  return top+108;
}

async function makeImage({d,mode,showCands,player,pname}){
  try{await Promise.all([document.fonts.load(`700 16px ${IMG_FONT}`),document.fonts.load(`800 16px ${IMG_NUM}`)]);}catch{}
  const sections=[
    {label:`新曲枠（${d.news.length}曲）`,list:d.news},
    ...(showCands&&d.newCands?.length?[{label:"新曲候補枠",list:d.newCands,cand:true}]:[]),
    {label:`旧曲枠（${d.olds.length}曲）`,list:d.olds},
    ...(showCands&&d.oldCands?.length?[{label:"旧曲候補枠",list:d.oldCands,cand:true}]:[])];

  const G=12,PAD=32;
  const L=mode==="title"?{cols:4,w:345,h:62}:mode==="jacket"?{cols:10,w:128,h:128}:{cols:10,w:128,h:204};
  const W=PAD*2+L.cols*L.w+(L.cols-1)*G;
  const HEAD=PAD+108+26,SEC=52;
  const H=HEAD+sections.reduce((t,s)=>t+SEC+Math.ceil(s.list.length/L.cols)*(L.h+G)+18,0)+PAD-8;

  const [icon,plate,course,cls]=await Promise.all([loadImg(player?.icon),loadImg(player?.plate),loadImg(player?.course),loadImg(player?.cls)]);
  const jackets=mode==="title"?[]:await Promise.all(sections.flatMap(s=>s.list).map(r=>loadImg(REMOTE+"jacket/"+r.img)));

  const cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const c=cv.getContext("2d");
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#0b0d14");bg.addColorStop(1,"#171b33");
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.textBaseline="alphabetic";
  drawHeader(c,W,d,{icon,plate,course,cls,title:player?.title},pname||player?.name||"");

  let y=HEAD,k=0;
  for(const s of sections){
    c.fillStyle="#fff";c.font=`800 22px ${IMG_FONT}`;c.fillText(s.label,PAD,y+28);
    c.fillStyle="#ffffff29";c.fillRect(PAD,y+40,W-PAD*2,1);
    y+=SEC;
    s.list.forEach((r,i)=>{
      const x=PAD+(i%L.cols)*(L.w+G),ty=y+Math.floor(i/L.cols)*(L.h+G);
      const [,label,color]=DIFFS[r.diff];
      const big=s.cand?`必要 ${fmtNeedShort(r.need)}`:String(r.value);
      const sub1=`${r.type} ${label} ${r.c.toFixed(1)}`;
      const sub2=s.cand?`現在 ${r.cur.toFixed(4)}%`:`${r.ach.toFixed(4)}%`;
      const img=mode==="title"?null:jackets[k++];
      const badge=(text,bx,by,size)=>{
        c.font=`800 ${size}px ${IMG_NUM}`;const tw=c.measureText(text).width+16;
        c.fillStyle="#000000c8";rr(c,bx-tw,by,tw,size+10,8);c.fill();
        c.fillStyle="#fff";c.textAlign="right";c.fillText(text,bx-8,by+size+1);c.textAlign="left";
      };
      const numTag=()=>{
        c.font=`800 14px ${IMG_NUM}`;c.fillStyle="#000000b8";rr(c,x+6,ty+6,30,22,6);c.fill();
        c.fillStyle="#fff";c.textAlign="center";c.fillText(String(i+1),x+21,ty+22);c.textAlign="left";
      };
      if(mode==="jacket"){
        c.save();rr(c,x,ty,L.w,L.h,10);c.clip();
        if(img)coverDraw(c,img,x,ty,L.w,L.h);else{c.fillStyle="#222839";c.fillRect(x,ty,L.w,L.h);}
        c.fillStyle=color;c.fillRect(x,ty+L.h-6,L.w,6);
        c.restore();
        numTag();
        badge(big,x+L.w-6,ty+L.h-42,s.cand?14:20);
      }else if(mode==="both"){
        c.fillStyle="#171b2b";rr(c,x,ty,L.w,L.h,10);c.fill();
        c.save();rr(c,x,ty,L.w,L.w,10);c.clip();
        if(img)coverDraw(c,img,x,ty,L.w,L.w);else{c.fillStyle="#222839";c.fillRect(x,ty,L.w,L.w);}
        c.restore();
        c.fillStyle=color;c.fillRect(x,ty+L.w,L.w,4);
        numTag();
        c.fillStyle="#fff";c.font=`700 12px ${IMG_FONT}`;c.fillText(fitText(c,r.name,L.w-12),x+6,ty+L.w+20);
        c.fillStyle="#9aa0b8";c.font=`500 11px ${IMG_FONT}`;c.fillText(`${r.type} ${label} ${r.c.toFixed(1)}`,x+6,ty+L.w+36);
        if(s.cand){
          c.fillStyle="#c3c7d6";c.fillText(`現在 ${r.cur.toFixed(2)}%`,x+6,ty+L.w+51);
          c.fillStyle="#fff";c.font=`800 14px ${IMG_NUM}`;c.fillText(`必要 ${fmtNeedShort(r.need)}`,x+6,ty+L.w+67);
        }else{
          c.fillStyle="#c3c7d6";c.fillText(`${r.ach.toFixed(4)}%`,x+6,ty+L.w+51);
          c.fillStyle="#fff";c.font=`800 20px ${IMG_NUM}`;c.textAlign="right";c.fillText(String(r.value),x+L.w-6,ty+L.w+67);c.textAlign="left";
        }
      }else{
        c.fillStyle="#171b2b";rr(c,x,ty,L.w,L.h,10);c.fill();
        c.fillStyle=color;c.fillRect(x,ty+8,5,L.h-16);
        c.fillStyle="#6d7390";c.font=`700 12px ${IMG_NUM}`;c.fillText(String(i+1),x+14,ty+20);
        c.fillStyle="#fff";c.font=`700 14px ${IMG_FONT}`;c.fillText(fitText(c,r.name,L.w-130),x+34,ty+27);
        c.fillStyle="#9aa0b8";c.font=`500 12px ${IMG_FONT}`;c.fillText(`${sub1}　${sub2}`,x+34,ty+50);
        c.fillStyle="#fff";c.font=`800 ${s.cand?15:21}px ${IMG_NUM}`;c.textAlign="right";c.fillText(big,x+L.w-12,ty+40);c.textAlign="left";
      }
    });
    y+=Math.ceil(s.list.length/L.cols)*(L.h+G)+18;
  }
  return cv;
}
