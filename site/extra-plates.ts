// Additional two-colour calendar engravings, using the same seeded pen.
type Pen = {
  rand:()=>number;
  line:(x:number,y:number,x2:number,y2:number,color?:string,width?:number)=>void;
  oval:(x:number,y:number,r:number,h?:number,color?:string,width?:number,fill?:string)=>void;
  star:(x:number,y:number,r:number,color?:string)=>void;
  scatter:(w:number,h:number,n:number)=>void;
  globe:(x:number,y:number,r:number,phase:number,color?:string,craters?:boolean)=>void;
  mountains:(w:number,y:number,trees:boolean)=>void;
};
const ink="#142d39", copper="#ad412b", paper="#f6f1e6";

export function extraPlate(canvas:HTMLCanvasElement, index:number, pen:Pen) {
  const c=canvas.getContext("2d")!;
  const {rand,line,oval,star,scatter,globe,mountains}=pen;
  // Vary the fixed background on each plate without changing it on redraw.
  for(let i=0;i<index;i++) rand();
  scatter(540,320,62);
  c.save();
  if (index===7) {
    c.translate(270,160);
    c.rotate(-.29);
    // An engraved Mars with a polar cap and a fine graduation on either side.
    for (let i=-21;i<=21;i++) {
      const a=i*.044, r=i%5?145:154;
      for (const side of [-1,1])
        line(side*139*Math.cos(a),139*Math.sin(a),side*r*Math.cos(a),r*Math.sin(a),ink,1.4);
    }
    line(0,-160,0,160);
    globe(0,0,124,.13,copper,true);
    oval(0,0,124,124,copper,2.3);
    c.clip();
    for (let y=-123;y<=123;y+=2.7) {
      const edge=Math.sqrt(124**2-y*y);
      for (let x=-edge;x<edge;x+=3) {
        const k=Math.sin(.08*x+.013*y)+Math.cos(.11*y-.04*x)+Math.sin(.08*y+.035*x);
        if (y< -108+Math.sin(x*.1)*3) line(x,y,x+3,y,paper,3.5);
        else if (k+rand()>.9 || Math.abs(x)>edge*.87) line(x,y,x+3,y-.8,copper,1.6);
      }
    }
  } else if (index===9) {
    // The two disks are enlarged separately so Jupiter's belts remain legible.
    c.save();
    c.translate(270,160);
    c.rotate(-.5);
    for (const r of [99,108]) oval(0,0,228,r,ink,1);
    c.restore();
    c.save();
    c.translate(160,88);
    c.rotate(.2);
    globe(0,0,47,.12,copper);
    oval(0,0,47,47,copper,2);
    c.clip();
    for(let y=-45;y<=45;y+=3.2)
      line(-48,y,48,y,copper,Math.abs(y)>7 && Math.abs(y)<20?2.6:1);
    oval(13,15,9,4,copper,2,paper);
    c.restore();
    c.translate(314,183);
    c.rotate(.67);
    globe(0,0,104,-.76,ink,true);
  } else {
    // Back-project the streaks towards one radiant. The long May grazers
    // run nearly parallel to the local horizon.
    const winter=index===10;
    oval(270,160,151);
    oval(270,160,146,146,ink,2,paper);
    c.clip();
    scatter(540,320,147);
    const radiant=winter?[325,151]:[88,207];
    function meteor(x:number,y:number,fraction:number) {
      const dx=(radiant[0]-x)*fraction, dy=(radiant[1]-y)*fraction;
      line(x,y,x+dx,y+dy,copper,1.6);
      line(x,y,x+dx*.65,y+dy*.65,copper,2.7);
      line(x,y,x+dx*.32,y+dy*.32,copper,4.1);
      star(x,y,9,copper);
    }
    if (winter) {
      // Little Dipper, sketched from the Ottawa horizon at 11 pm EST.
      const dipper=[[243,42,11],[243,78,6],[252,119,6],[284,152,6],
        [324,172,10],[316,199,8],[272,174,5],[284,152,6]];
      for (let i=1;i<dipper.length;i++) {
        const [x,y,r]=dipper[i-1];
        line(x,y,dipper[i][0],dipper[i][1],ink,1.7);
        star(x,y,r);
      }
      oval(radiant[0],radiant[1],10,10,copper,1.6);
      meteor(167,102,.38);
      meteor(153,170,.51);
      meteor(348,77,.58);
      meteor(397,187,.63);
      mountains(540,243,true);
    } else {
      meteor(324,56,.52);
      meteor(384,114,.7);
      meteor(360,158,.49);
      meteor(405,184,.72);
      mountains(540,214,false);
    }
  }
  c.restore();
}
