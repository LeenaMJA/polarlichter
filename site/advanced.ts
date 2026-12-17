import type { Lesson } from "./curriculum";

const pressed=(root:HTMLElement,selector:string)=>!!root.querySelector(selector+'[aria-pressed="true"]');
const value=(root:HTMLElement,selector:string)=>root.querySelector<HTMLInputElement>(selector)!.valueAsNumber;
const pair=(root:HTMLElement,target:string,reference:string)=>
  root.querySelector<HTMLSelectElement>(".starlab-select")!.value===target &&
  root.querySelector<HTMLSelectElement>(".starlab-reference")!.value===reference;

const display=(n:number)=>String(Number(n.toPrecision(5)));
const radians=Math.PI/180;
const gamma=(beta:number)=>1/Math.sqrt(1-beta**2);

// Each problem has an unrounded grading target. Keep the guided choices usable
// independently of the numerical input, including for the smallest RMS values.
function calculate(prompt:string, unit:string, answer:number, clue:string, steps:string)
    : Pick<Lesson,"apply"|"clue"|"reasoning"|"numeric"> {
  const index=(Math.round(answer*1000)%3) as 0|1|2;
  const choice=(n:number)=>display(n)+" "+unit;
  const choices:[string,string,string]=unit==="%" && answer>65
    ? [choice(answer*.91),choice(answer*.75),choice(answer*.55)]
    : [choice(answer*.8),choice(answer*1.2),choice(answer*1.5)];
  choices[index]=choice(answer);
  return {
    apply:[prompt,choices,index],numeric:{value:answer,unit},clue,
    reasoning:`${steps} ≈ ${choice(answer)}.`,
  };
}

// Derive each case from its route, so a reload or a review gives the same data.
// Level 2 uses a direct calculation. Later cases add inversions or a second effect.
type Parameter=(first:number,span:number)=>number;
export function advanced(key:string,level:number,seed:number):Lesson[] {
  const parameter:Parameter=(first,span)=>first+((seed*23+(level-2)*37)>>>0)%span;
  const harder=level>=3;
  switch (key) {
    case "gravity": return gravity(parameter,harder);
    case "stars": return stars(parameter,harder);
    case "orbits": return orbits(parameter,harder);
    case "sky": return sky(parameter,harder);
    default: throw new Error("Unknown advanced course");
  }
}

function gravity(p:Parameter,harder:boolean):Lesson[] {
  const trip=p(180,131), time=p(12,31), inbound=p(61,26)/100;
  const rg=p(8,43),area=p(24,107)*1000, radius=p(7,9), outer=p(17,10);
  const weight=(r:number)=>(1-3/r)**2;
  return [
    {
      topic:"relativity",title:"Distance per tick",
      concept:"The ship’s speed βc uses lab time. Divide the lab displacement by the time on board instead and the ratio becomes γβc. This is called proper velocity.",
      predict:["Can the ship cover more than one lab light-second in a second on its own clock?",["Only at c","Yes, above c/√2","No, in any frame"],1],
      task:"Use Laboratory. Find a speed where the clock travels between 2.00 and 2.10 light-seconds per tick.",
      hint:"Read Clock travel in lab. Start at 0.90c. Use the arrow keys for steps of 0.01c.",
      measured:lab=>pressed(lab,"[data-frame=lab]") && value(lab,".relab-speed")===.90,
      finding:"At 0.90c each second on board spans 2.294 lab seconds. The ship advances 2.065 lab light-seconds. The ratio mixes a lab distance with ship time, so a value above c is consistent with subluminal travel.",
      ...(harder?calculate(
        `A probe crosses ${trip} lab light-seconds in ${time} seconds of proper time. Find its constant speed as a percentage of c.`,
        "%",100*trip/Math.hypot(trip,time),
        "Find the lab duration first. Its square is the sum of squared proper time and squared distance in light-seconds.",
        `The spacetime interval gives β × 100 = 100 × ${trip} / √(${time}² + ${trip}²)`
      ):calculate(
        `At 0.90c, how many seconds pass on board while the ship crosses ${trip} lab light-seconds?`,
        "s",trip/(.9*gamma(.9)),
        "Divide the distance by the clock travel per tick. Each tick lasts one second on board.",
        `The proper duration is ${trip} × √(1 − 0.90²) / 0.90`
      )),
    },
    {
      topic:"relativity",title:"Two legs of a round trip",
      concept:"A returning traveller can compare clocks directly with a friend who stayed home. For each constant-speed leg, the travelling clock records the lab duration divided by γ. Assume the turnaround takes negligible time.",
      predict:["On the return leg, reversing the velocity at the same speed does what to γ?",["Inverts it","Reverses its sign","Leaves it unchanged"],2],
      task:"In Laboratory, push speed to 0.99c and advance the pulse to the end of one tick. Compare the elapsed lab time with one second on board.",
      hint:"Drag both the relative speed and tick position sliders to the right edge, or focus each and press End.",
      measured:lab=>pressed(lab,"[data-frame=lab]") && value(lab,".relab-speed")===.99 && value(lab,".relab-phase")===1000,
      finding:"The lab records 7.089 seconds for one second on board. Reversing the velocity leaves γ unchanged because it depends on β². If the return speed changes, compute the two legs separately.",
      ...(harder?calculate(
        `A destination is stationary ${time} light-years away in Earth’s frame. The ship goes out at 0.99c and returns at ${inbound}c. How many years pass on board in total?`,
        "years",time/(.99*gamma(.99))+time/(inbound*gamma(inbound)),
        "Each one-way lab duration is distance divided by that leg’s speed. Convert each duration to ship time before adding.",
        `The sum is ${time} × [√(1 − 0.99²)/0.99 + √(1 − ${inbound}²)/${inbound}]`
      ):calculate(
        `Earth records ${time} years for the entire round trip at 0.99c in both directions. How many years older is the friend on Earth than the traveller, if they began the same age?`,
        "years",time*(1-1/gamma(.99)),
        "Compute the total time on board, then subtract it from the Earth duration.",
        `The difference in ages is ${time} × (1 − √(1 − 0.99²))`
      )),
    },
    {
      topic:"black-holes",title:"The capture cross section",
      concept:"A parallel beam from far away samples every sideways offset b. Rays inside the critical circle get captured. In Schwarzschild geometry its radius is 3√3 r_g, where r_g = GM/c².",
      predict:["Double the mass at fixed incoming photon density and speed. What happens to the capture rate?",["It doubles","It quadruples","It grows eightfold"],1],
      task:"In Photon paths, start at the critical orbit. Move to the nearest captured ray and read the incoming offset.",
      hint:"Select Set critical, then press −1 once or press Left once on the impact slider.",
      measured:lab=>pressed(lab,".bh-rays") && value(lab,".bh-range")===-1,
      finding:"This ray starts just inside b ≈ 5.196 r_g. The capture area πb² is 27π r_g², even though the horizon lies at a radial coordinate of 2 r_g. The turning point and the incoming offset are different quantities.",
      ...(harder?calculate(
        `A hole has a capture cross section of ${area} km². What is its horizon radius?`,
        "km",2*Math.sqrt(area/(27*Math.PI)),
        "Divide the area by 27π, take the square root and convert gravitational radii to the horizon radius.",
        `The horizon lies at 2r_g = 2 × √(${area} / (27π))`
      ):calculate(
        `What capture area does a black hole with r_g = ${rg} km present to a parallel beam from infinity?`,
        "km²",27*Math.PI*rg**2,
        "Calculate the area of the critical circle in the incoming beam.",
        `The area is 27π × ${rg}²`
      )),
    },
    {
      topic:"black-holes",title:"Why face-on light still reddens",
      concept:"Even with no motion along the line of sight, gravity and orbital time dilation shift a disk’s spectrum. For circular motion viewed face-on in this model, the observed frequency divided by the emitted frequency is g = √(1 − 3/r), with r in gravitational radii.",
      predict:["At which radius does a face-on observer see the greatest redshift?",["6 r_g","12 r_g","24 r_g"],0],
      task:"Set the disk inclination to 0° with Light bending on. Probe a bright part of the direct image and compare its frequency ratio with one.",
      hint:"Use Accretion disk. Press Home on the slider, then tap the bright annulus or focus the picture and press Enter. Look for Direct image.",
      measured:lab=>pressed(lab,".bh-disk") && value(lab,".bh-range")===0 &&
        lab.querySelector<HTMLInputElement>(".bh-bending input")!.checked &&
        lab.querySelector(".bh-caption")!.textContent!.startsWith("Direct image"),
      finding:"At small radii the shift is greatest. In the rendering model the observed intensity integrated over frequency is weighted by g⁴. This factor acts before the display’s colour and brightness adjustments.",
      ...(harder?calculate(
        `Two patches emit the same intrinsic intensity at r = ${radius} and r = ${outer}. Express the inner patch’s observed intensity as a percentage of the outer patch’s.`,
        "%",100*weight(radius)/weight(outer),
        "Form the ratio of the two frequency factors before raising it to the fourth power.",
        `The intensity ratio in percent is 100 × [(1 − 3/${radius})/(1 − 3/${outer})]²`
      ):calculate(
        `At r = ${radius}, what percentage of the emitted intensity across all wavelengths remains after applying the g⁴ weighting?`,
        "%",100*weight(radius),
        "Square the expression inside the root, then express the result as a percentage.",
        `The transfer factor in percent is 100 × (1 − 3/${radius})²`
      )),
    },
  ];
}

function stars(p:Parameter,harder:boolean):Lesson[] {
  const extinction=p(15,61)/100, distance=p(8,13), contrast=p(25,31)/10;
  const trueRatio=(distance**2*10**(.4*(extinction-.5))).toFixed(5);
  const temp=p(15,61)*1000, power=p(3,16)*100, duration=p(120,157), loss=p(2,13)/100;
  return [
    {
      topic:"stars",title:"Seeing through interstellar dust",
      concept:"Dust attenuates the light of a distant star. If A is the extinction in magnitudes, observed flux scales with luminosity times 10^(−0.4A) divided by distance squared. The catalogue comparison assumes zero extinction.",
      predict:["If only the more distant star suffers extinction, what does ignoring dust do to its inferred luminosity?",["Overestimates it","Underestimates it","No effect"],1],
      task:"Observe Betelgeuse from Earth with Arcturus as the reference. Compare their visual flux ratio with the inferred ratio of visual luminosities.",
      hint:"Select From Earth. Choose Betelgeuse as target and Arcturus in the reference list.",
      measured:lab=>pressed(lab,"[data-view=apparent]") && pair(lab,"27989","69673"),
      finding:"The apparent magnitudes differ by 0.50, giving a flux ratio near 0.631. Betelgeuse is over 13 times farther away in this catalogue. Correcting for distance reverses the ranking. Any extra extinction would widen the luminosity gap.",
      ...(harder?calculate(
        `A target appears 0.50 mag fainter than its reference and is ${distance} times farther away. Its true visual luminosity ratio is ${trueRatio}. What is its extra extinction in magnitudes?`,
        "mag",extinction,
        "The expected dust-free magnitude difference is 5 log₁₀(distance ratio) − 2.5 log₁₀(luminosity ratio).",
        `The excess dimming is 0.50 − 5 log₁₀(${distance}) + 2.5 log₁₀(${trueRatio})`
      ):calculate(
        `A target appears 0.50 mag fainter than its reference, is ${distance} times farther away and suffers ${extinction} mag more extinction. What is the true target-to-reference visual luminosity ratio?`,
        "ratio",distance**2*10**(-.4*(.5-extinction)),
        "Remove the extra extinction from the magnitude difference before correcting for distance.",
        `The corrected ratio is ${distance}² × 10^[−0.4 × (0.50 − ${extinction})]`
      )),
    },
    {
      topic:"stars",title:"Who makes the catalogue?",
      concept:"A survey that cuts off at a fixed apparent magnitude sees luminous stars over larger volumes. In a uniform population without dust, the detection distance scales as √L and the volume scales as L^(3/2).",
      predict:["Two populations have equal observed counts. One is brighter intrinsically. Which is more common per cubic parsec?",["The brighter one","They tie","The fainter one"],2],
      task:"Put Rigel and Betelgeuse at equal distance. Use Rigel as target. Compare their visual luminosity ratio with the smaller contrast seen from Earth.",
      hint:"Select Equal distance · 10 pc, put Rigel first and choose Betelgeuse as reference.",
      measured:lab=>pressed(lab,"[data-view=absolute]") && pair(lab,"24436","27989"),
      finding:"Rigel and Betelgeuse are fairly close in apparent magnitude, yet Rigel has substantially greater inferred visual luminosity. Treating the catalogue as a fixed volume would bias a census toward luminous stars.",
      ...(harder?calculate(
        `A survey finds ${distance} times as many bright stars as faint ones. Each bright star is ${contrast} times as luminous. Assuming uniform densities, find the bright-to-faint space density ratio.`,
        "ratio",distance/contrast**1.5,
        "Divide the observed count ratio by the ratio of the detection volumes.",
        `The density ratio is ${distance} / ${contrast}^(3/2)`
      ):calculate(
        `The detection volume for a brighter star is ${distance} times larger. Find its luminosity divided by that of the fainter star in the same survey band.`,
        "ratio",distance**(2/3),
        "Use the volume ratio to infer the distance ratio, then square it.",
        `The luminosity ratio is ${distance}^(2/3)`
      )),
    },
    {
      topic:"evolution",title:"A contracting stellar core",
      concept:"After a star loses most of its envelope, its exposed core can heat up dramatically while total luminosity barely changes. The Stefan–Boltzmann law gives a radius proportional to √L/T².",
      predict:["Which way does a heating core move on a conventional H–R diagram at fixed luminosity?",["Left","Right","Up"],0],
      task:"On the 1 M☉ track, find the stage just after Asymptotic giant. Compare the radius of the exposed core with that of its predecessor.",
      hint:"Move the stage slider to Exposed core, one step before the white dwarf. The portrait compresses the change in size.",
      measured:lab=>pressed(lab,"[data-mass='1']") && value(lab,".evo-range")===4,
      finding:"Between these two landmarks luminosity drops from 2,090 to 2,000 L☉, while temperature rises from 3,200 to 100,000 K. The radius falls by almost three orders of magnitude.",
      ...(harder?calculate(
        `A core heats from ${temp} K at ${power} L☉ to 100,000 K at 2,000 L☉. What is the initial radius divided by the final radius?`,
        "ratio",Math.sqrt(power/2000)*(100000/temp)**2,
        "The radius ratio contains both a square root of the luminosity ratio and an inverse square of the temperature ratio.",
        `The radius ratio is √(${power}/2000) × (100000/${temp})²`
      ):calculate(
        `A core radiates ${power} solar luminosities at ${temp} K. Using the Sun’s 5,772 K temperature, find its radius in solar units.`,
        "R☉",Math.sqrt(power)*(5772/temp)**2,
        "Normalize both temperature and luminosity to solar values before solving for radius.",
        `The radius is √${power} × (5772/${temp})²`
      )),
    },
    {
      topic:"evolution",title:"The energy budget of a supergiant",
      concept:"A bright but short phase can contribute less energy than a dimmer phase that lasts much longer. The area under a luminosity-versus-time curve gives total radiated energy.",
      predict:["Which extra information would let you convert an H–R track into an energy budget?",["Its colour scale","Time spent at each point","The plot’s aspect ratio"],1],
      task:"On the 15 M☉ track, compare the main sequence with the red supergiant. Leave the slider at the final point with a measured luminosity.",
      hint:"Select 15 M☉, move to the end and then back one step. Red supergiant has a luminosity of 80,000 L☉.",
      measured:lab=>pressed(lab,"[data-mass='15']") && value(lab,".evo-range")===3,
      finding:"These landmarks differ by a factor of four in power. If their luminosities were constant, the brighter phase would need a quarter as much time to radiate the same energy. The animation gives each stage equal screen time.",
      ...(harder?calculate(
        `A phase at 20,000 L☉ lasts 9 million years. How many thousand years at 80,000 L☉ would supply ${Math.round(loss*100)}% of the combined energy of both phases? Assume constant luminosities.`,
        "thousand years",9000/4*loss/(1-loss),
        "For a fraction f of the combined energy, the ratio to the earlier phase is f/(1 − f).",
        `The duration in thousands of years is 9000 × ${loss} / [4 × (1 − ${loss})]`
      ):calculate(
        `Assume 9 million years at 20,000 L☉ followed by ${duration} thousand years at 80,000 L☉. What percentage of the combined energy comes from the brighter phase?`,
        "%",100*4*duration/(9000+4*duration),
        "Use thousands of years throughout. Divide the brighter phase’s energy by the sum of both energies.",
        `The energy fraction in percent is 100 × 4 × ${duration} / (9000 + 4 × ${duration})`
      )),
    },
  ];
}

function orbits(p:Parameter,harder:boolean):Lesson[] {
  const tilt=p(2,15),width=p(100,57),height=p(3,16);
  const angle=tilt*radians, projected=width*Math.sin(angle)+height*Math.cos(angle);
  const period=p(480,191), periodRatio=period/(period-365.25);
  const day=29.53,sigma=p(3,17)/1000,phase=p(30,43),fraction=p(77,22)/100;
  const windowDays=day*Math.acos(2*fraction-1)/Math.PI;
  return [
    {
      topic:"planets",title:"An edge-on ring",
      concept:"An infinitely thin ring vanishes in projection when seen edge-on. Give a ring a finite thickness H, and its full projected width across the short axis becomes D sin B + H cos B for diameter D and opening angle B.",
      predict:["What width remains when B reaches zero?",["D","H","Zero for any H"],1],
      task:"Turn on Saturn’s labels and take the ring opening down to 0°. Compare the axis ratio with the finite thickness model.",
      hint:"Choose Planet and Saturn, switch Labels on and move the slider fully left. Use the numerical readout for this idealized thin ring.",
      measured:lab=>pressed(lab,"#portrait") && pressed(lab,"#worldLabels") && lab.querySelector("#planetName")!.textContent==="Saturn" && value(lab,"#planetRange")===0,
      finding:"The instrument assumes H = 0, so b/a falls to zero. For a finite slab the two contributions matter equally when tan B = H/D. A small tilt can mimic substantial thickness.",
      ...(harder?calculate(
        `A model ring spans ${width} pixels in diameter. Its projected short width is ${projected.toFixed(4)} pixels at ${tilt}°. Estimate its true thickness in pixels at that scale.`,
        "px",height,
        "Subtract the width due to projection of the diameter. The thickness term is multiplied by cos B.",
        `The thickness is (${projected.toFixed(4)} − ${width} sin ${tilt}°) / cos ${tilt}°`
      ):calculate(
        `A model ring has diameter ${width} km and thickness ${height} km. At what opening angle are their contributions to projected width equal?`,
        "°",Math.atan(height/width)/radians,
        "Take the inverse tangent of thickness divided by diameter. Express the result in degrees.",
        `The opening is arctan(${height}/${width})`
      )),
    },
    {
      topic:"planets",title:"Recovering an orbit from oppositions",
      concept:"In uniform prograde orbits, Earth gains one full revolution on an outer planet between oppositions. Using years, the interval S satisfies 1/S = 1 − 1/P. Kepler’s third law links period P and semimajor axis a through P² = a³ for a in AU.",
      predict:["As an outer planet moves to an extremely wide orbit, what does S approach?",["One Earth year","One half-year","Infinity"],0],
      task:"Switch to Orbits, select Mars and inspect its path relative to Earth. Find the period in the planet’s data and compare it with an Earth year.",
      hint:"In Orbits choose the fourth planet. Open its details for the 687-day period. Distances on the map are compressed.",
      measured:lab=>pressed(lab,"#orbitMap") && lab.querySelector("#planetName")!.textContent==="Mars",
      finding:"Mars takes about 1.88 years to orbit the Sun. Earth gains roughly 0.47 revolutions per year, so oppositions recur on average every 2.14 years. Eccentricity changes individual intervals.",
      ...(harder?calculate(
        `A planet reaches opposition every ${period} days on average. Estimate its semimajor axis using 365.25 days per year.`,
        "AU",periodRatio**(2/3),
        "Convert the opposition interval to years, solve for the planet’s orbital period, then apply Kepler’s third law.",
        `In Earth units, a = [${period} / (${period} − 365.25)]^(2/3)`
      ):calculate(
        `An outer planet has a semimajor axis of ${width/50} AU. How many days separate oppositions on average? Use 365.25 days per year.`,
        "days",365.25/(1-(width/50)**-1.5),
        "The planet’s period in years is a^(3/2). Subtract its orbital frequency from Earth’s and invert.",
        `The interval is 365.25 / [1 − 1/(${width/50}^(3/2))]`
      )),
    },
    {
      topic:"moon",title:"Propagating a phase error",
      concept:"The illuminated fraction k = (1 − cos D)/2 changes at a rate (π/29.53) sin D per day for a uniform lunar cycle. A small measurement error in k corresponds to a timing error of about |δk| divided by the absolute rate.",
      predict:["Move from first quarter to a 45° waxing crescent. How does the same small error in k affect the inferred age uncertainty?",["Halves it","Doubles it","Multiplies it by √2"],2],
      task:"Select the waxing crescent landmark at 45°. Compare its illuminated fraction and local slope with first quarter.",
      hint:"The second phase button lands at exactly 45°. The displayed fraction is about 0.146.",
      measured:lab=>Math.abs(value(lab,".moonlab-range")/2953-.125)<.0001,
      finding:"At 45° the slope is about 0.0752 per day, compared with 0.1064 at first quarter. The same photometric uncertainty therefore yields a larger timing uncertainty. This linear estimate fails close to a stationary point.",
      ...(harder?calculate(
        `A waxing Moon has k = ${phase/100} with a small uncertainty of ${sigma}. Estimate the timing uncertainty in hours using the local slope.`,
        "h",24*sigma*day/(Math.PI*Math.sqrt(1-(1-2*phase/100)**2)),
        "Use cos D = 1 − 2k and sin D = √(1 − cos² D) on the waxing branch. Convert the result from days to hours.",
        `The uncertainty is 24 × ${sigma} × 29.53 / [π × √(1 − (1 − 2 × ${phase/100})²)]`
      ):calculate(
        `At D = ${phase}°, the uncertainty in k is ${sigma}. Estimate the timing uncertainty in hours to first order.`,
        "h",24*sigma*day/(Math.PI*Math.sin(phase*radians)),
        "Use sin D with D in degrees. The rate is per day, so convert the time to hours.",
        `The uncertainty is 24 × ${sigma} × 29.53 / (π sin ${phase}°)`
      )),
    },
    {
      topic:"moon",title:"How long does full Moon last?",
      concept:"At full Moon the local slope of illumination vanishes. To find a time window, solve for the two crossings of an illumination threshold. At an angle θ from opposition, k = (1 + cos θ)/2.",
      predict:["Close to full Moon, halving θ leaves about what fraction of the original unlit area?",["One quarter","One half","Three quarters"],0],
      task:"Centre the model exactly on opposition and check the model fraction at 180°. Compare the illuminated fraction on either side.",
      hint:"Choose Full Moon after exploring both gibbous phases. Use D = 180° rather than the rounded percentage.",
      measured:lab=>pressed(lab,".moonlab-stops button:nth-child(5)"),
      finding:"The unlit fraction near opposition is approximately θ²/4 with θ in radians. For a threshold k, the exact one-sided angle is arccos(2k − 1). The total window spans twice that angle.",
      ...(harder?calculate(
        `An observing rule excludes a ${windowDays.toFixed(3)}-day interval centred on full Moon. In the uniform model, what percentage of the lunar disk is lit at either boundary?`,
        "%",100*fraction,
        "The half-window covers 180° times the total duration divided by the cycle length. Substitute that angle into the illumination formula.",
        `The boundary percentage is 50 × [1 + cos(180° × ${windowDays.toFixed(3)} / 29.53)]`
      ):calculate(
        `How many days per uniform cycle have at least ${Math.round(fraction*100)}% of the disk illuminated?`,
        "days",windowDays,
        "Use the threshold fraction to find the one-sided angle. Divide twice that angle by 360° and multiply by 29.53 days.",
        `The duration is 29.53 × arccos(2 × ${fraction} − 1) / π using radians`
      )),
    },
  ];
}

function sky(p:Parameter,harder:boolean):Lesson[] {
  const error=p(4,11)/1000, outlier=p(24,43)/1000;
  const x=p(12,19)/1000, y=p(9,17)/1000, scale=p(20,41);
  const rate=p(7,29)/1000,red=1/(1+110*rate),green=1/(1+.7*rate);
  const ratio=p(12,17)/10, efficiency=p(34,47)/100;
  return [
    {
      topic:"meteors",title:"Auditing a radiant fit",
      concept:"A radiant fit uses the perpendicular distance of each extended trail from a candidate point. Squaring the distances makes a single outlier unusually influential. Test a fixed candidate before considering a refit.",
      predict:["Seven trails have the same residual magnitude. One doubles. How does the RMS residual change?",["It doubles","It grows by √(10/7)","It grows by 8/7"],1],
      task:"Fit the radiant. Expand Trail coordinates and method and compare the seven pairs of endpoints used in the calculation.",
      hint:"Select Fit radiant, then leave the coordinates table open. RMS uses distances to extended lines in the normalized square.",
      measured:lab=>pressed(lab,".meteorlab-fit") && !!lab.querySelector(".meteorlab-model[open]"),
      finding:"Seven squared errors of d² sum to 7d². After one distance doubles, the sum becomes 10d². Taking a square root leaves an RMS about 1.20 times as large. Allowing the point to move would change the individual distances.",
      ...(harder?calculate(
        `Seven lines give RMS ${error} at a fixed point. An eighth raises the RMS to ${2*error}. What is the new line’s absolute residual?`,
        "units",5*error,
        "Multiply each squared RMS by its sample size. The difference is the new squared residual.",
        `The new distance is √(8 × ${2*error}² − 7 × ${error}²)`
      ):calculate(
        `Seven lines give RMS ${error}. An eighth misses the same point by ${outlier}. What is the new RMS without refitting?`,
        "units",Math.sqrt((7*error**2+outlier**2)/8),
        "Recover the original sum of squared residuals before adding the eighth squared distance.",
        `The new RMS is √[(7 × ${error}² + ${outlier}²)/8]`
      )),
    },
    {
      topic:"meteors",title:"Calibrating the crosshair",
      concept:"The crosshair offset uses a unit square. If the camera spans different angles along its two axes, convert x and y errors separately before combining them in a local tangent plane.",
      predict:["Which quantity is enough to convert a normalized offset directly into angle in an isotropic small field?",["Exposure time","Trail count","A common angular scale"],2],
      task:"Fit the radiant and place the crosshair within 0.015 normalized units. Compare the separate x and y differences shown in the readout.",
      hint:"Click the intersection or use arrow keys on the sky to move by 0.01 per step. Shift reduces that step to 0.001. Keep the fit visible.",
      measured:lab=>pressed(lab,".meteorlab-fit") && Number(lab.querySelector<HTMLElement>(".meteorlab-status")!.dataset.offset)<.015,
      finding:"The offset is √(Δx² + Δy²). A locally linear camera calibration with perpendicular axes gives angular separation √[(sₓΔx)² + (sᵧΔy)²]. The simulated sky supplies no real angular calibration.",
      ...(harder?calculate(
        `A local calibration spans ${scale} arcminutes per x unit and ${scale/2} per y unit. For Δx = ${x} and Δy = ${y}, what is the separation in arcseconds?`,
        "arcsec",60*Math.hypot(scale*x,scale/2*y),
        "Scale the two components separately, combine them in quadrature and convert arcminutes to arcseconds.",
        `The separation is 60 × √[(${scale} × ${x})² + (${scale/2} × ${y})²]`
      ):calculate(
        `A square field spans ${scale} arcminutes on each axis. For Δx = ${x} and Δy = ${y}, what is the separation in arcseconds?`,
        "arcsec",60*scale*Math.hypot(x,y),
        "One arcminute contains 60 arcseconds. Multiply the normalized offset by the scale in arcseconds per unit.",
        `The separation is 60 × ${scale} × √(${x}² + ${y}²)`
      )),
    },
    {
      topic:"auroras",title:"An oxygen line ratio",
      concept:"Suppose equal populations of two oxygen states decay independently at the same quenching rate q. With lifetimes of 110 s and 0.7 s, the red-to-green ratio of radiative probabilities is (1 + 0.7q)/(1 + 110q).",
      predict:["How does the ratio behave as q grows very large?",["It approaches 0.7/110","It approaches one","It rises without bound"],0],
      task:"Isolate Green and expand Emission model. Set q to 0.01 s⁻¹. Compare the green and red radiative probabilities.",
      hint:"Choose Green. The logarithmic rate slider starts at 0.1 s⁻¹. Ten left steps from that setting give 0.01 s⁻¹.",
      measured:lab=>pressed(lab,"[data-aurora=green]") && !!lab.querySelector(".auroralab-model[open]") && value(lab,".auroralab-rate")===-2,
      finding:"Green retains about 99.3% radiative probability while red drops to 47.6%. The ratio falls because the long-lived state is easier to quench. Real line intensities also depend on branching fractions and excitation rates.",
      ...(harder?calculate(
        `In this independent-state model the red-to-green probability ratio is ${(red/green).toFixed(5)}. What common quenching rate produced it?`,
        "s⁻¹",rate,
        "Call the ratio R. Cross-multiply and gather all terms containing q on the same side.",
        `Solving R(1 + 110q) = 1 + 0.7q gives q = (1 − R)/(110R − 0.7)`
      ):calculate(
        `At q = ${rate} s⁻¹, what percentage of the green radiative probability does the red state retain?`,
        "%",100*red/green,
        "Divide the red probability by the green probability, then multiply by 100.",
        `The percentage is 100 × (1 + 0.7 × ${rate})/(1 + 110 × ${rate})`
      )),
    },
    {
      topic:"auroras",title:"From camera counts to power",
      concept:"A photon carries energy hc/λ. A detector records only some of the photons that reach it, and that fraction depends on wavelength. Recover incident photon counts before inferring relative optical power.",
      predict:["For equal photon counts, which line carries more energy?",["630.0 nm","427.8 nm","Equal energy"],1],
      task:"Select Pink with labels visible. Identify the 427.8 nm contribution to the lower fringe and compare its wavelength with oxygen green at 557.7 nm.",
      hint:"Choose Pink beneath the sky. If the height guides are hidden, switch Labels on.",
      measured:lab=>pressed(lab,"[data-aurora=pink]") && pressed(lab,".auroralab-labels"),
      finding:"A pink fringe can combine molecular nitrogen bands with blue emission from nitrogen ions. At 427.8 nm each photon carries about 1.30 times the energy of a 557.7 nm photon. A broad colour channel cannot isolate those contributions.",
      ...(harder?calculate(
        `In equal exposures, a spectrometer records ${ratio} times as many blue as green photons. It detects ${Math.round(100*efficiency)}% of incident blue photons and 80% of green. Find the incident blue-to-green power ratio at 427.8 and 557.7 nm.`,
        "ratio",ratio*.8/efficiency*557.7/427.8,
        "Divide each measured count by its own efficiency, then multiply their ratio by the energy ratio.",
        `The power ratio is ${ratio} × (0.80/${efficiency}) × (557.7/427.8)`
      ):calculate(
        `For incident blue-to-green power ratio ${ratio}, what is the photon arrival rate ratio at 427.8 and 557.7 nm, blue divided by green?`,
        "ratio",ratio*427.8/557.7,
        "Divide the incident power ratio by the energy per blue photon relative to a green photon.",
        `The arrival ratio is ${ratio} × (427.8/557.7)`
      )),
    },
  ];
}
