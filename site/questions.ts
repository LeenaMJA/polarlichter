// Each question has a stable ID within its chapter. The first answer is the
// correct one in the source. The quiz shuffles the displayed choices.
type Item=[question:string,answer:string,other:string,third:string,why:string];
export const topics=[
  {key:"planets",name:"Planets",art:5},
  {key:"moon",name:"Moon phases",art:0},
  {key:"stars",name:"Starlight",art:11},
  {key:"meteors",name:"Meteors",art:4},
  {key:"auroras",name:"Auroras",art:12},
] as const;
export type Topic=typeof topics[number]["key"];
const questions:Record<Topic,Item[]>={
  planets:[
    ["You turn Saturn’s rings edge-on. Why do they almost disappear?","They’re extremely thin for their width","Saturn stops reflecting sunlight","All the ice moves behind Saturn","The main rings are typically only about ten metres thick. Seen edge-on, that leaves very little surface facing us."],
    ["Earth completes one orbit. Which planet has already made about four trips around the Sun?","Mercury","Saturn","Mars","A Mercury year lasts about 88 Earth days. Divide 365 by 88 and you get just over four orbits."],
    ["Venus lies farther from the Sun than Mercury. Why is its surface hotter?","Its dense atmosphere traps heat","Its clouds produce their own sunlight","Its orbit takes less time","The thick carbon dioxide atmosphere on Venus slows the escape of heat. This powerful greenhouse effect raises its surface temperature."],
    ["Which world could spend about 21 Earth years with one pole in darkness?","Uranus","Earth","Jupiter","Uranus spins nearly on its side. One quarter of its 84-year orbit lasts about 21 years."],
  ],
  moon:[
    ["How much of the visible lunar disk is sunlit at first quarter?","Half","A quarter","All of it","Quarter refers to the distance through the phase cycle. From Earth we see half of the bright side and half of the dark side."],
    ["The bright part of the Moon grows from night to night. What do astronomers call this?","Waxing","Waning","An eclipse","The Moon waxes from new to full. After full Moon, the visible sunlit area shrinks and we call it waning."],
    ["Which Moon would you expect to rise around sunset?","Full Moon","New Moon","First quarter","A full Moon lies opposite the Sun in the sky. As the Sun slips below the western horizon, the Moon climbs in the east."],
    ["What normally makes a crescent Moon look partly dark?","We see some of the Moon’s night side","Earth casts a shadow across it","Clouds block the sunlight","Sunlight illuminates about half the Moon. As it moves around us, we see that half from changing angles. Earth’s shadow comes into play during a lunar eclipse."],
  ],
  stars:[
    ["Sirius looks brighter than Rigel from Earth. Which shines brighter at the same distance?","Rigel","Sirius","They tie","Sirius is much closer to Earth. Place both at 32.6 light-years and Rigel’s much greater light output becomes clear."],
    ["Which star looks brightest if their apparent magnitudes are −1, 0 and +4?","The one at −1","The one at 0","The one at +4","The magnitude scale runs backwards. A smaller number means more light reaching us."],
    ["Which star usually has a hotter surface?","A blue star","A red star","Colour gives no clue","Hotter surfaces give off a greater fraction of their light at shorter wavelengths. In the diagram, these stars lie toward the blue end."],
    ["A cool red giant can outshine a hotter star. How?","It has a much larger radiating surface","Cool surfaces radiate more per square metre","A red colour always means a nearby star","Each patch of a cooler surface emits less energy, but a giant has an enormous surface area. Together those patches can put out more light."],
  ],
  meteors:[
    ["You trace three meteor streaks backward. Where do their paths seem to meet?","The radiant","The north celestial pole","The Moon","The radiant marks the direction the shower appears to come from. It helps distinguish shower meteors from chance streaks."],
    ["Why do streaks in one shower appear to fan apart?","Perspective makes parallel tracks converge in the distance","A star is exploding at the radiant","The Moon scatters the grains","Picture straight railway tracks receding into the distance. Parallel paths through the atmosphere have a similar vanishing point."],
    ["What brings the Perseids back each August?","Earth crosses a stream of comet debris","The same meteors orbit Earth again","Perseus sheds dust once a year","Earth returns to the debris trail of comet Swift–Tuttle every year. Different grains enter the atmosphere on each pass."],
    ["What would give you the widest view of a meteor shower?","Your unaided eyes","A high-power telescope","A zoomed-in phone camera","Meteors can cross very different parts of the sky. A broad view improves your chance of catching a faint streak away from the radiant."],
  ],
  auroras:[
    ["Which gas produces the common green auroral glow?","Oxygen","Hydrogen","Carbon dioxide","Oxygen can emit green light when it releases energy after a collision. This glow is common around 100 to 300 km up."],
    ["A curtain has a pink fringe below a green band. What can create that lower edge?","Nitrogen near 100 km","Oxygen above 300 km","Sunlight reflected off cloud","Energetic electrons can reach denser layers of air and excite nitrogen molecules. Their light can add a pink fringe."],
    ["Why can oxygen give off both green and red light?","It can release energy in different transitions","Green light turns red as it falls","Red always means another gas","Oxygen has several ways of releasing energy. Higher up, less frequent collisions give a slow red-emitting transition time to occur."],
    ["The replay has more reports in one hour. What can you conclude?","More reports fall in that time bucket","The aurora was brighter","The whole province had clear skies","The counts reflect voluntary reports. Cloud, population, internet access and delays between seeing and submitting all change the picture."],
  ],
};
export const deck=topics.flatMap(t=>questions[t.key].map(([prompt,answer,b,c,why],i)=>
  ({topic:t.key,name:t.name,id:t.key+"-"+i,prompt,answer,options:[answer,b,c],why})));
export type Question=typeof deck[number];
