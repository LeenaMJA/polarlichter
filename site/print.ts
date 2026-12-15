import {drawSky, type City, type Target, type Sky} from "./sky";

export function printSky(canvas:HTMLCanvasElement, sky:Sky, selected:Target, city:City,
                         stamp:string, note:string, lines:boolean, labels:boolean) {
  const ctx=canvas.getContext("2d")!;
  const ink="#f6ebd1", gold="#b99e66";
  ctx.fillStyle="#08132a";
  ctx.fillRect(0,0,1440,1800);
  ctx.strokeStyle=gold; ctx.lineWidth=2;
  ctx.strokeRect(38,38,1364,1724); ctx.lineWidth=1; ctx.strokeRect(48,48,1344,1704);
  ctx.save();
  ctx.translate(720,744); ctx.scale(1.82,1.82);
  drawSky(ctx,sky,selected,lines,labels);
  ctx.restore();
  ctx.textAlign="center"; ctx.fillStyle=gold;
  ctx.font="500 24px DM Sans"; ctx.fillText("P O L A R L I C H T E R     ✦     S T A R   A T L A S",720,106);
  ctx.fillStyle=ink; ctx.font='italic 82px Newsreader, Georgia, serif';
  ctx.fillText(city,720,1444);
  ctx.font="36px DM Sans"; ctx.fillText(stamp,720,1509);
  ctx.fillStyle=gold; ctx.fillRect(500,1555,440,2);
  ctx.fillStyle=ink; ctx.font="italic 48px Newsreader, Georgia, serif";
  ctx.fillText(note,720,1643,1260);
  ctx.fillStyle="#b3c0d7"; ctx.font="18px DM Sans";
  ctx.fillText("Star chart adapted from HYG 4.2 · David Nash / Astronomy Nexus · astronexus.com/projects/hyg",720,1706);
  ctx.fillText("CC BY-SA 4.0 · creativecommons.org/licenses/by-sa/4.0/    •    Astronomy Engine    •    GeoNames",720,1734);
}
