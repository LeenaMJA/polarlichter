import { extraPlate } from "./extra-plates";
// Small two-ink illustrations. A seeded pen keeps stipple fixed on resize.
const ink="#142d39", copper="#ad412b", paper="#f6f1e6";
const tau=Math.PI*2;
function pen(canvas:HTMLCanvasElement) {
  const c=canvas.getContext("2d")!;
  c.clearRect(0,0,canvas.width,canvas.height);
  c.lineJoin="round"; c.lineCap="round";
  let seed=1847;
  const rand=()=>((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function stroke(color:string,width:number) {c.lineWidth=width; c.strokeStyle=color; c.stroke();}
  function line(x:number,y:number,a:number,b:number,color=ink,width=1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(a,b); stroke(color,width);
  }
  function oval(x:number,y:number,r:number,h=r,color=ink,width=1,fill="",from=0,to=tau) {
    c.beginPath(); c.ellipse(x,y,r,h,0,from,to);
    if (fill) {c.fillStyle=fill;c.fill();}
    if (width) stroke(color,width);
  }
  function star(x:number,y:number,r:number,color=ink) {
    for (let k=0;k<4;k++) {
      const a=k*Math.PI/4, size=k%2 ? r*.47 : r;
      const dx=Math.cos(a)*size,dy=Math.sin(a)*size;
      line(x-dx,y-dy,x+dx,y+dy,color,k%2?1.2:2);
    }
    oval(x,y,r*.16,r*.16,color,0,color);
  }
  function scatter(w:number,h:number,n:number) {
    for(let i=0;i<n;i++) {
      const x=rand()*w,y=rand()*h;
      if(i%17===0) star(x,y,4+rand()*10,i%2?ink:copper);
      else {const r=.5+rand()*1.7;oval(x,y,r,r,ink,0,ink);}
    }
  }
  function globe(x:number,y:number,r:number,phase:number,color=ink,craters=false) {
    c.save(); c.translate(x,y); c.scale(r/100,r/100);
    oval(0,0,100,100,color,2.1,paper); c.clip();
    // Parallel hatch follows the terminator. Extra cross-strokes darken the limb.
    for(let j=-99;j<=100;j+=2.65) {
      const len=Math.sqrt(10000-j*j);
      const a=phase<0 ? -len : len*(1-2*phase);
      const b=phase<0 ? len*(2*Math.abs(phase)-1) : len;
      if(phase) line(a,j,b,j,color,1.95);
      if(craters) line(-len,j,-len+rand()*7+Math.pow(j*.01,2)*51,j,color,1.15);
    }
    if(craters) {
      c.fillStyle=color;
      for(let i=0;i<140;i++) {
        const a=rand()*tau,d=rand()*96,s=rand()**3*13+1;
        const u=Math.cos(a)*d,v=Math.sin(a)*d;
        oval(u,v,s*(1-d/180),s,color,1.1,"",.6,4.8);
        for(let k=0;k<s*2;k++) c.fillRect(u+(rand()-.5)*s,v+(rand()-.5)*s,1.4,1.5);
      }
    }
    c.fillStyle=color;
    for(let i=0;i<1200;i++) {
      const a=rand()*tau,d=100*(1-rand()**3);
      c.fillRect(Math.cos(a)*d,Math.sin(a)*d,1.4,1.4);
    }
    c.restore();
  }
  function burst(x:number,y:number,r:number,color:string) {
    for(let i=0;i<104;i++){
      const a=tau*i/104, out=r*(1.1+rand()*.15+(i%4===0?.2:0));
      line(x+r*Math.cos(a),y+r*Math.sin(a),x+out*Math.cos(a),y+out*Math.sin(a),color,1);
    }
  }
  function orbit(x:number,y:number,w:number,h:number,angle:number) {
    c.save(); c.translate(x,y); c.rotate(angle);
    oval(0,0,w,h,ink,.9);
    for(const a of [1,2.1,3.45,5]) oval(Math.cos(a)*w,Math.sin(a)*h,3.4,3.4,ink,1,ink);
    c.restore();
  }
  function moonSequence() {
    for (const radius of [1010,1030]) oval(650,1146,radius,radius,ink,1);
    for(let i=-45;i<=45;i++) {
      const a=i/75;
      line(650+1030*Math.sin(a),1146-1030*Math.cos(a),650+(i%5?1024:1014)*Math.sin(a),1146-(i%5?1024:1014)*Math.cos(a),ink,1);
    }
    for(let i=-3;i<=3;i++) {
      const a=i*.196, x=650+1020*Math.sin(a), y=1146-1020*Math.cos(a);
      const r=i===0?80:58-6*Math.abs(i);
      if(i===0) {burst(x,y,r+6,copper); oval(x,y,r+5,r+5,copper,1.3);}
      globe(x,y,r,i/3.2,i===0?copper:ink,i===0);
    }
  }
  function mountains(w:number,y:number,trees:boolean) {
    for(let j=0;j<3;j++) {
      let h=0;
      for(let i=0;i<w;i+=1.5) {
        h=h*.94+rand()*4-2;
        const v=y-(.5+.5*Math.sin(i*.017+j*3))*(20-j*4)-Math.cos(i*.009+j)*10+h+j*11;
        line(i,v,i+4,y+39,ink,j===2?2.25:1.2);
        if(trees && j===2 && rand()>.76){
          const top=v-rand()*43-6;
          for(let a=top;a<v+3;a+=2){
            const length=(a-top)*(.07+rand()*.16);
            line(i-length,a+3,i+length,a+2,ink,2);
          }
        }
      }
    }
    for(let i=0;i<250;i++){
      const x=rand()*w,v=y+43+rand()**2*33;
      line(x,v,x+rand()*41,v,ink,1.2);
    }
  }
  function curtains() {
    for(let i=0;i<1030;i+=1.9) {
      const t=i/1030, x=1210-i;
      const lower=153+51*Math.sin(t*5)-31*Math.sin(t*11)+14*Math.cos(t*25);
      const h=Math.min(lower-16,60+rand()*60+19*Math.sin(t*67))*Math.sin(Math.PI*t)**.52;
      line(x,lower,x-58*t,lower-h, i%19<2.9?copper:ink,rand()*1.4+.55);
      if(i%7<3) line(x,lower+3,x-4,lower+rand()*16,ink,.9);
    }
    mountains(1300,242,true);
    globe(175,114,44,-.76,copper);
    burst(175,114,47,copper);
  }
  function model() {
    for(let i=0;i<3;i++) orbit(710,180,500-i*84,74+i*14,.08-i*.133);
    for(let j=-3;j<=3;j++) oval(710,180,36+32*Math.abs(j),134,ink,1.2);
    oval(710,180,134,134,ink,2);
    line(643,26,777,334,copper,2);
    orbit(710,180,151,47,.4);
    burst(710,180,51,copper);
    globe(710,180,48,.5,copper);
  }
  function vignette(n:number) {
    scatter(540,320,62);
    if (n===0 || n===3) {
      orbit(270,160,231,66,-.32);
      if(n===0) burst(270,160,103,copper);
      globe(270,160,101,n===0?.04:.61,ink,true);
      if(n===3) oval(313,141,107,107,copper,2);
    } else if(n===1 || n===4) {
      c.save();
      oval(270,160,146,146,ink,2,paper); c.clip();
      scatter(500,300,140);
      if(n===4){ c.translate(540,0); c.scale(-1,1); globe(178,125,21,.35,copper); }
      for(let j=0;j<9;j++){
        const x=155+rand()*185, y=54+rand()*137;
        const r=5+rand()*7;
        for(let k=0;k<3;k++) line(x,y+k*2,x+70+rand()*45,y-60+rand()*9,j%3?ink:copper,1.3);
        star(x,y,r,j%3?ink:copper);
      }
      mountains(520,211,n===1); c.restore();
      oval(270,160,151,151,ink,1);
    } else {
      const saturn=n===5;
      const r=saturn?95:n===6?129:115;
      c.save(); c.translate(270,160); c.rotate(saturn?-.32:.17);
      if(saturn) for(let k=0;k<26;k++) oval(0,0,162+3*k,35+k*.72,k<7?copper:ink,k%7?1.6:4);
      else if(n!==6) orbit(0,0,237,43,-.2);
      globe(0,0,r,.15,ink);
      c.save(); oval(0,0,r,r,ink,1.8); c.clip();
      for(let j=-r;j<=r;j+=2.7) {
        c.beginPath();
        for(let i=-r;i<r;i+=4) c.lineTo(i,j+8*Math.cos(i/r)+Math.sin(i*.08+j*.042)*2+rand());
        stroke(Math.abs(j)>15 && Math.abs(j)<44 ? copper:ink, (Math.cos(j*.17)+1.35)*.97);
      }
      if(!saturn) for(let j=0;j<7;j++) oval(26,31,25-3*j,11-1.6*j,copper,1.5,paper);
      c.restore();
      if(n===6) {
        for (const [a,b,radius] of [[-91,-18,11],[-57,6,8]]) {
          oval(a,b,radius+5,radius+5,paper,4,paper);
          oval(a,b,radius,radius,copper,3,copper);
          line(a-95,b,a-radius-7,b,copper,1.8);
        }
        oval(201,5,7,7,ink,1,ink);
        oval(-211,-3,5,5,ink,1,ink);
      }
      if(saturn) for(let k=0;k<26;k++){
        oval(0,0,162+3*k,35+k*.72,paper,5,"",0,Math.PI);
        oval(0,0,162+3*k,35+k*.72,k<7?copper:ink,k%7?1.6:4,"",0,Math.PI);
      }
      c.restore();
    }
  }
  return {scatter,moonSequence,curtains,model,vignette,rand,line,oval,star,globe,burst,orbit,mountains};
}
export function banner() {
  const p=pen(document.getElementById("plate") as HTMLCanvasElement);
  p.scatter(1300,350,170);
  if(document.body.classList.contains("show-events")) p.moonSequence();
  else if(document.body.classList.contains("show-atlas")) p.model();
  else p.curtains();
}
export function illustrate(root:HTMLElement) {
  for(const canvas of root.querySelectorAll<HTMLCanvasElement>("[data-plate]")) {
    const index=Number(canvas.dataset.plate);
    if (index===11) {
      const p=pen(canvas);
      p.scatter(540,320,112);
      p.orbit(270,160,221,66,-.47);
      p.burst(270,160,85,ink);p.star(270,160,84,copper);
      p.star(122,205,35,ink);p.star(437,98,25,ink);
    } else if(index===12) {
      const c=canvas.getContext("2d")!;
      c.save();c.translate(-94,42);c.scale(.55,.79);
      pen(canvas).curtains();c.restore();
    } else if (index>=7) extraPlate(canvas,index,pen(canvas));
    else pen(canvas).vignette(index);
  }
}
