# Polarlichter

[Open Polarlichter](dist/index.html) in a browser. The astronomy guide, sky atlas, observing calendar, problem sets, field notes and May 2024 aurora replay run from one local file. No installation, account or network connection is needed to use it.

[Black holes](dist/index.html#learn/black-holes) · [Special relativity](dist/index.html#learn/relativity) · [Stellar evolution](dist/index.html#learn/evolution)

![The Schwarzschild disk at an inclination of 80 degrees with light bending enabled](black-hole-preview.png)

## Three experiments in astrophysics

**[Black holes](dist/index.html#learn/black-holes)**

- Tilt the disk and switch **Light bending** off and on. Select the bright gas on either side to compare the frequency ratio `g = νobserved / νemitted`. A value above one means a blueshift. Select the arc below the disk to find a second crossing. Tab to the image and use the arrow keys to inspect it, Shift for small steps and Escape to clear. The probe and image use the same ray calculation. The screen marker samples a point, so a thin ring can fall between samples.
- In **Photon paths**, choose **Set critical**. One left-arrow step on the slider sends the ray through the horizon. One right-arrow step from critical lets it escape after winding around the hole. The slider varies the impact parameter b, with smaller increments near the threshold. The marker moves along the plotted path for illustration. Its speed does not represent a coordinate or proper time.
- The [solver](site/schwarzschild.ts) assumes a nonrotating black hole and a distant observer. Use `rɡ = GM/c²` as the length unit. For inverse radius `u = 1/r` the integrator solves `u″ = 3u² − u` with `u(0) = 0` and `u′(0) = 1/b`. The horizon is at 2, the photon sphere at 3 and the critical impact parameter at `3√3`. The exact critical solution avoids numerical drift. The [image](site/disk.ts) interpolates precomputed paths, concentrating samples near the critical curve. It tests the first three crossings of the equatorial plane and stops at the first emitting part of an opaque thin disk extending from 6 to 26. The dark region depends on the emission geometry. See [Gralla, Holz and Wald](https://arxiv.org/abs/1906.00873).
- The orbital frequency scales as `r^(−3/2)`. The model weights a prescribed emission profile by `g⁴` before tone mapping, following [Luminet’s thin-disk calculation](https://articles.adsabs.harvard.edu/pdf/1979A%26A....75..228L). The straight-ray comparison keeps the same shading rule to isolate the visual effect of bending. Both views use illustrative colours, glow, disk textures and background points. The model omits spin, disk thickness, travel-time differences and higher-order images after the third crossing. [NASA describes the viewing geometry](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/).

**[Special relativity](dist/index.html#learn/relativity)**

Scrub a light pulse between mirrors separated by half a light-second. Switch from **Laboratory** to **On board** at the same reflection or return. The [clock](site/relativity.ts) takes one second per round trip in its rest frame. The lab measures `Δt = γΔτ` with `γ = 1/√(1 − v²/c²)`. A tick spans 1.667 lab seconds at 0.80c. The chart uses equal horizontal and vertical scales, refitting them to each experiment. The wavefront shows possible free propagation from the last launch or reflection. Times are coordinates from synchronized clocks within each frame. The model omits acceleration, gravitational effects and delays in seeing the mirrors. See [MIT’s light-clock derivation](https://ocw.mit.edu/courses/sts-042-einstein-oppenheimer-feynman-physics-in-the-20th-century-fall-2020/mitsts_042j_f20_lec05.pdf#page=24) and [OpenStax on Lorentz transformations](https://openstax.org/books/university-physics-volume-3/pages/5-summary).

**[Stellar evolution](dist/index.html#learn/evolution)**

Select one or fifteen solar masses. Play the sequence, use the stage slider or select a marked point on the Hertzsprung–Russell diagram. Temperature decreases to the right. Luminosity includes all wavelengths. Radius follows `R/R☉ = √(L/L☉) × (5772 K/T)²`. The [tracks](site/evolution.ts) join representative snapshots in logarithmic coordinates. Each step represents a stage of unequal duration. Portrait colours and sizes are schematic. The massive track ends at the last photosphere before collapse, where a temperature and luminosity for the remnant would be misleading. Rotation, composition, companions and mass loss affect the outcome. Sources include [Schröder and Smith’s solar model](https://academic.oup.com/mnras/article/386/1/155/977315), [Groh et al. on massive stars](https://www.aanda.org/articles/aa/pdf/2013/10/aa21906-13.pdf#page=6), [the IAU solar temperature](https://www.astronomy.ohio-state.edu/pogge.1/Ast2292/Docs/NominalConstants.pdf) and [NASA’s overview](https://science.nasa.gov/universe/stars/types/).

## Other models

Open the topic name beside Polarlichter to switch models. The [default view](guide-preview.png) opens on Saturn. Each model has a worked example, references and a link to an observing tool or the replay. Use Tab to move, Enter or Space on buttons and arrows on sliders. Escape closes the topic picker. The model views use schematic colours, orientations and scales. Where the model can be compared with an ephemeris, the comparison uses [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) running locally.

| Topic | Experiment | Method and limits |
| --- | --- | --- |
| [Orbital mechanics](dist/index.html#learn/planets) | Turn on Labels. Vary Saturn’s opening angle B and compare the projected semiaxes a and b. Today sets the absolute tilt seen from Earth at 00:00 UTC. | For a thin circular ring, `b/a = abs(sin B)`. Either side of the ring gives the same ratio. Optical depth and occultation affect brightness. The [portrait](site/planet-art.ts) is illustrative. See [NASA on the B ring and Mimas](https://science.nasa.gov/photojournal/straw-in-the-b-rings-edge/). |
| [Planetary orbits](dist/index.html#learn/planets) | Switch to Orbits, select Mercury and play one orbit. Compare speed at the extremes of distance. | The [map](site/planets.ts) projects the planets onto the J2000 ecliptic for ±365 days, sampled at 00:00 UTC. Each path samples one orbital period centred on the base date. Radius on screen scales as projected distance to the power 0.4 to keep the inner planets visible. Markers are enlarged. Displayed distances and speeds come from three-dimensional heliocentric state vectors. |
| [Lunar geometry](dist/index.html#learn/moon) | Press Now. Compare the model’s directed longitude difference D and illuminated fraction k with the ephemeris at the same instant. | The [model](site/lunar-lab.ts) starts at the latest new Moon and advances uniformly in 29.53 days. A longer lunation can wrap the model first. `k = (1 − cos D) / 2` assumes parallel sunlight and coplanar orbits. The disk is north up, with illustrative terrain and no eclipse shading. The calendar uses independent phase searches. See [NASA’s lunar orbit reference](https://eclipse.gsfc.nasa.gov/help/moonorbit.html). |
| [Stellar photometry](dist/index.html#learn/stars) | Compare Sirius and Rigel. Swap the reference and see which star supplies more V-band flux at Earth and at equal distance. | The [colour–magnitude diagram](site/star-lab.ts) uses 2,512 stars with both B−V and usable distances. For distance d in light-years, `M = m − 5 log10(d / 32.6156)`. Flux and luminosity ratios are `10^(−0.4 Δm)` and `10^(−0.4 ΔM)`. These are visual-band estimates. Extinction, rounding and the magnitude cut limit interpretation. See [K-State on magnitudes](https://www.phys.k-state.edu/personal/wysin/astro/magnitudes.html). |
| [Meteor radiants](dist/index.html#learn/meteors) | Place the crosshair with a pointer or arrows. Shift gives finer steps. Press Enter or Fit radiant to compare with a least-squares estimate. | The [simulation](site/meteor-lab.ts) offsets seven trails and fits their tabulated endpoints. The fit minimizes the sum of squared perpendicular distances to the lines in a unit square with origin at top left. RMS describes scatter about the fit. Your offset is a separate distance. Angular uncertainties require calibration. See [IMO observing methods](https://www.imo.net/observations/methods/visual-observation/minor/). |
| [Auroral emission](dist/index.html#learn/auroras) | Isolate each band. Open Emission model to change the logarithmic quenching rate q. | The [model](site/aurora-lab.ts) compares the probability `1 / (1 + qτ)` of radiative decay for oxygen states with lifetimes of about 110 and 0.7 seconds. A shared q isolates the lifetime effect. Real quenching depends on state, density and temperature. The percentages give neither a line intensity ratio nor aurora brightness. The illustration is independent of reports. See [CSA emission heights](https://www.asc-csa.gc.ca/eng/astronomy/northern-lights/colours-of-northern-lights.asp) and [oxygen lifetimes](https://aurora.unis.no/doc/PHD-Thesis-Charlotte-van-Hazendonk.pdf#page=36). |

The Earth drawing uses [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). [coast.json](site/coast.json) retains each land polygon ring in source order with longitude and latitude rounded to tenths of a degree and stored as integers. The [input GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson) had SHA-256 `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`. Clouds, terrain and planetary weather are artistic.

### Problem sets

[Quizzes](dist/index.html#quizzes) draws from [32 quantitative problems](site/questions.ts). Choose a four-question topic or a mixed round with two per topic for 16 questions. The original 20 problems retain their saved progress. Work in the units shown. Type a decimal or scientific notation without commas and press Enter. Each value must be within 1% of its unrounded target, including the separate standard uncertainty where requested. Empty, malformed or non-finite entries leave the question open. **Show choices** switches to three shuffled answers for that question. Both modes lock the first valid submission and explain the calculation. You can retry just the missed questions.

[Progress](site/study.ts) stores only solved IDs in `polarlichter.learn.v2`. The older introductory questions had different solutions. Their `polarlichter.learn.v1` records remain untouched and confer no credit toward the new set. If storage fails, progress lasts in this tab. Field notes use their own key and backup format.

## Aurora replay

[Open the replay](dist/index.html#replay) to start at the observation peak with both provinces selected.

**The observation clock shows a sharp peak. The submission clock spreads it out.** In the hour beginning at 02:00 UTC on May 11, 34 sightings began and 6 reports arrived. Submissions peaked twice that morning, at 8 in each of the 03:00 and 05:00 hours. The two counts in any one hour can refer to different reports.

| Selection | Sightings | Submitted May 10–13 | Submitted later | Median delay |
| --- | ---: | ---: | ---: | ---: |
| Ontario | 61 | 41 | 20 | 11h 53m |
| Québec | 18 | 13 | 5 | 9h 47m |
| Both | 79 | 54 | 25 | 10h 19m |

## Read the reporting gap

Each symbol stands for one sighting in the selected province or provinces. The grid shows the situation at the **end of the selected UTC hour**. A filled copper star means a report has arrived. An open teal star means someone has seen the aurora and will file the report later. A dot means the sighting is still in the future.

Scrub from 02:00 to 03:00 UTC on May 11. In the first hour the lines show 34 starts and 6 receipts. By the end of that hour, 47 sightings have begun in total and only 6 reports have arrived. The gap is 41. One hour later it reaches 42, its maximum. At the end of May 13 there are still 25 open stars. Choose **After May 13** to open **Until the last report**. Play or step through the 21 later UTC hours with arrivals. The cursor highlights the matching table row. The spacing is one step per occupied bucket. The caption shows the elapsed time between hourly cutoffs. Ontario has 16 such hours and Québec has five. This [second player](site/arrivals.ts) never changes the four-day replay clock or cohort.

The grid uses cumulative starts minus cumulative submissions. This works here because the verified data have complete timestamps and no receipt precedes its sighting. It would need revision for a release with earlier or missing receipts. The symbols represent totals and have no persistent identity or geographic position.

**Listen to the storm** plays a synthesized score when you scrub or play. The left chimes follow observation counts and the right chimes follow submissions. Higher counts produce higher, fuller notes on a pentatonic scale. The chosen clock is louder and sounds first. The bass swells with the hourly Ottawa field range, even when nobody reports anything. Audio starts only after a click and switches off when leaving the replay or hiding the page. Headphones help separate the two clocks. No microphone is used.

## Sky events

Choose **Events** in the header to open the [illustrated guide](dist/index.html#events). It pauses the replay and keeps its hour, clock and province selection. Filter by Moon, meteors or planets and select a date for observing tips, suggested hours and sources. **Find in star atlas** opens a chart for that evening and highlights the target. **Save viewing time** downloads an iCalendar file to import yourself.

The guide uses Eastern time for Toronto, Ottawa and Montréal, including daylight saving time. The replay stays in UTC. The suggested sessions are planning choices. Visibility depends on your location, clouds, local horizon and light pollution. Calendar exports encode the sessions as UTC instants so calendar apps can display them in your own time zone.

| Eastern date | Event and reference |
| --- | --- |
| Dec 17, 2026 | [Io overtakes Ganymede as both cross Jupiter](https://www.astronomy.com/observing/sky-this-month-december-2026/). **Replay the transit** opens the telescope at 1:25 am EST. |
| Dec 23, 2026 | [Cold Supermoon](https://www.timeanddate.com/news/astronomy/moon-december-2026) at [8:28 pm EST](https://www.timeanddate.com/moon/phases/canada/toronto?year=2026) |
| Jan 3–4, 2027 | [Quadrantids](https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/) during a [favorable lunar phase](https://www.imo.net/meteor-shower-calendar-2027/) |
| Feb 10, 2027 | [Jupiter at opposition](https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_en.cgi?lst=1&year=2027) |
| Feb 19, 2027 | [Mars at opposition](https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_en.cgi?lst=1&year=2027). Compare Mars and Jupiter near the Moon. |
| Feb 20, 2027 | Penumbral lunar eclipse at moonrise in [Toronto](https://www.timeanddate.com/eclipse/in/canada/toronto?iso=20270220), [Ottawa](https://www.timeanddate.com/eclipse/in/canada/ottawa?iso=20270220) and [Montréal](https://www.timeanddate.com/eclipse/in/canada/montreal?iso=20270220) |
| May 6, 2027 | [Eta Aquariids](https://www.imo.net/files/data/calendar/cal2027.pdf#page=7) before dawn, from the debris of Halley’s comet |
| Jun 8, 2027 | [Crescent Moon near Jupiter](https://astropixels.com/almanac/almanac21/almanac2027gmt.html) in the west after sunset |
| Aug 12–13, 2027 | [Perseids](https://science.nasa.gov/solar-system/meteors-meteorites/meteor-showers/) with some [moonlight interference](https://www.imo.net/meteor-shower-calendar-2027/) |
| Oct 17, 2027 | [Saturn at opposition](https://www.almanac.com/saturn-opposition) |
| Dec 22, 2027 | [Ursids](https://www.imo.net/files/data/calendar/cal2027.pdf#page=20) near the Little Dipper |

The eleven observing sessions live in [events.ts](site/events.ts) and [new-events.ts](site/new-events.ts). Use **Next four Moon phases** in All events or Moon to open a phase in the lesson. Times are approximate, rounded to a minute and shown in Eastern time. These continue updating beyond the curated events. The device clock drives the countdown and moves finished sessions to Past events. The guide does not fetch new dates. The calendar illustrations of the Moon, planets and meteor showers are original line drawings rendered locally by [plates.ts](site/plates.ts). The source links and [NOAA’s short-term aurora forecast](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) require internet access. No calendar account, location access or network connection is needed for the guide itself.

## Star atlas

Open the [atlas](dist/index.html#atlas) to see the sky over Ottawa, Toronto or Montréal. Ottawa is the default. **Sky at this hour** uses the exact start of the replay hour. **Tonight** starts at 10 pm Eastern on the current Toronto date. Event links open one hour into the suggested session, except for the eclipse, which opens at maximum shading. Choose a custom evening between 1970 and 2099 with **Date**. An observing night runs from local noon to the next local noon so you can scrub straight through midnight. The slider measures elapsed minutes in `America/Toronto`. It spans 23 or 25 hours across daylight saving transitions.

- Hold the chart overhead with north at the top. East is to your left. The rim is the horizon and the centre is straight up. Tap a star, or use the arrow beside the selected object to cycle through bright stars. Play the time lapse to follow an object across the sky. A selected object can set below the horizon.
- Toggle the 24 pattern sketches, hide labels, or switch to **Red light** outdoors. This changes the page colours only. Device brightness and system controls stay as they were.
- Try **Light finder** with the [February eclipse](dist/index.html#atlas/eclipse) in Montréal and enter 2018. The result is Sirius, about 8.6 light-years away. The search compares the estimated departure of the light reaching us at the chart time with the middle of the requested year. It considers stars above the geometric horizon with usable distances. Equal matches favour the brighter star. The departure year is approximate, and the nearest available match can be far from your request. [NASA explains light-years](https://science.nasa.gov/exoplanets/what-is-a-light-year/).
- Choose **Make a sky print** for a 1440 × 1800 PNG of your selection. Personalize the caption or keep the suggested one. The export uses the full-colour map even in red-light mode. The year, date and message stay on this device.

### Observing tools

- **Moonless nights** opens a lunar calendar for the selected city. From Sky events it opens on today’s Eastern date, using Ottawa until you choose another city. From the atlas it uses the selected observing evening. The [planner](site/planner.ts) uses [Astronomy Engine’s altitude crossings](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) to count whole elapsed minutes when the Sun’s centre is more than 18° below the horizon and the Moon’s centre is below 0°. It uses a geometric horizon without atmospheric refraction. The phase diagrams show approximate illumination at 10 pm Eastern. The selected time starts near the middle of the longest moonless window, or near the middle of astronomical night when the Moon stays up. Drag the slider and open that time in the atlas.
- **Best night** compares all dates in the displayed month, including past dates. **Weekend pick** compares the next four full Friday and Saturday pairs from the device clock in Eastern time, including today if it is Friday before astronomical dusk. Both maximize moonless minutes, with ties going to the earliest date. **Save moonless window** downloads the entire interval containing the cursor if it has yet to end. Calendar files use [UTC start and end instants](site/calendar.ts). These calculations make no allowance for clouds, obstructions or city lights.
- **Jupiter’s moons** opens a [simulated telescope](site/jupiter.ts). Select Io, Europa, Ganymede or Callisto, step by one hour, scrub in five-minute increments, mirror the image or zoom in. **Tracks** plots east–west displacement over 48 hours, sampled hourly around the cursor. **See a double transit** replays [the December 17 encounter](dist/index.html#atlas/transit). [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) supplies the light departure time at Jupiter and jovicentric moon positions. The projection uses the Earth–Jupiter line of sight and Jupiter’s pole and flattening. The city affects altitude and daylight. Disk crossings use moon centres. Markers are enlarged, cloud bands are illustrative and the simulation omits shadows, eclipses and moons hiding one another. See [NASA’s moon guide](https://science.nasa.gov/jupiter/jupiter-moons/).
- **Star trails** projects the catalogue from the selected time using a stereographic lens 26° above the horizon. Turn north, east, south or west, then compare exposures from five minutes to six hours. [The renderer](site/trails.ts) recomputes star directions at intervals of at most three minutes. The landscape, water, colours and simulated night lighting are artistic. Daylight, moonlight and weather have no effect on the trails. **Save print** downloads a 1600 × 1190 PNG with the city, direction, date, time, duration and credits. See [NASA’s explanation of the arcs around Polaris](https://science.nasa.gov/image-article/apod-1996-december-01-star-trails-in-northern-skies/) and the [Ottawa sample](star-trails.png).
- **Search** finds a star by name or catalogue number, the Moon or a planet. Try Polaris, HIP 32349 or Saturn. **Night path** opens the same [altitude chart](site/finder.ts) for your selection. The dark band shows astronomical night. **Night high** moves the cursor to the highest above-horizon sample during that band. The curve and peak use ten-minute samples. Drag the time control or tap the plot, then use **Show on map** to set the atlas to that instant. The altitude calculation uses the same assumptions as the sky chart.
- **Name the pattern** is a [five-round challenge](site/quiz.ts) below the chart. Each question uses a distinct sketch whose member stars are all above the selected geometric horizon. The orientation matches the map. A clue gives the brightest member and its position. After guessing, **Locate on map** highlights the answer in gold. Changing the city or time starts a new set. Some patterns are asterisms spanning parts of constellations.
- **Field notes** saves the selected city, time, sky scene, object, approximate chart mark and optional text. You can reopen the sky, edit an entry, undo the last deletion or download a readable copy with **Save text**.

### Back up and restore field notes

1. In [the atlas](dist/index.html#atlas), open **Field notes** and save a sky. Choose **Back up JSON** to download a restorable copy of the saved entries. Save any draft first. If several numbered downloads appear, keep them all.
2. Open **Field notes** in the destination browser, choose **Restore backup** and select one JSON file. The preview lists each incoming sky in Eastern time and places each incoming note below its matching saved note. Nothing changes until you confirm.
3. Review the counts. An exact match on city, instant, object, scene and text is skipped, including repeats inside the file. For the same city, instant and object with a different scene or text, **Keep both** adds the new version as a separate entry. Clear the box to skip it. The comparison shows the first matching sky in the notebook or earlier in the file.
4. Choose **Add …** to append the selection in file order. Existing entries keep their order and contents. Repeat for any remaining files. If everything is a duplicate or skipped, the add button is disabled.

**Keyboard.** Use Tab or Shift+Tab to move, Enter to activate a download or file picker, the arrow keys to scroll the focused list and Space to change **Keep both**. Longer conflict lists have a shortcut to the restore actions. Escape or **Cancel** dismisses the preview and returns focus to **Restore backup**. Merging or cancelling preserves an edit in progress and the most recent undo. The dialog announces totals, errors and results.

**Local storage.** The [notebook](site/notebook.ts) uses the existing `polarlichter.notes.v1` browser key. Notes stay separate from the research data. No files or notes are uploaded. The downloads are unencrypted and include the selected city, time and personal text. Keep them private. Browser storage can change with the browser, profile or local file path. Back up before moving the HTML or clearing browser data.

If storage is blocked or damaged when opened, the notebook shows any readable entries and protects the original storage. Changes then last only in this tab. Download a JSON copy before closing. A failed ordinary save also warns about temporary changes. When restoring to available storage, Polarlichter checks that the stored copy still matches the one it loaded, then writes the merged array once. On a read or write error, the preview stays open for retry. If another tab changed the notebook, reopen Field notes and review the file again. Use one tab for edits because browser storage cannot lock simultaneous writes.

**File format.** The [validator](site/backup.ts) accepts a UTF-8 JSON object with exactly `format` set to `polarlichter-field-notes`, `version` set to `1`, and `entries` containing 1–5,000 records. Each file is limited to 8 MiB. Larger notebooks split into independent downloads. Each record has exactly five fields.

| Field | Accepted value |
| --- | --- |
| `time` | Whole-minute Unix time in milliseconds, from 1970-01-01 17:00 UTC through 2100-01-01 17:00 UTC inclusive |
| `city` | Ottawa, Montréal or Toronto |
| `target` | A string identifying a catalogue star, supported solar system body or the selected shower’s radiant |
| `scene` | An atlas scene key, including `tonight`, `replay`, `custom` or an event key |
| `note` | Text up to the editor limit of 2,000 UTF-16 code units, including empty text |

The [preview](site/restore.ts) treats text as literal and rejects an entire file if any entry fails validation. Plain-text exports are for reading only. The atlas reconstructs the object name and approximate chart mark locally from the catalogue. A successful file check cannot guarantee enough remaining browser storage.

### How the chart is made

[sky.ts](site/sky.ts) uses [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) by Don Cross (MIT) and rounded [GeoNames city centres](https://www.geonames.org/ca/largest-cities-in-canada.html) at sea level. It rotates fixed J2000 star directions into the local horizon frame and calculates the Sun, Moon and five planets from Mercury through Saturn, excluding Earth. An azimuthal equidistant projection maps altitude to distance from the centre. The four approximate meteor radiants come from the [International Meteor Organization’s 2027 calendar, Table 5](https://www.imo.net/files/meteor-shower/cal2027.pdf#page=25).

The [2,571-star catalogue](site/stars.json) is a filtered and reformatted adaptation of [HYG 4.2](https://www.astronexus.com/projects/hyg) by David Nash / Astronomy Nexus. The adapted catalogue and the charts in both print formats are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [The Python builder](pipeline/stars.py) excludes the Sun and stars fainter than magnitude 5.4, converts right ascension from hours to degrees, and converts parsecs to light-years rounded to tenths. It treats missing, nonpositive and sentinel distances of at least 100,000 parsecs as unknown. Each row holds a star identifier, right ascension, declination, visual magnitude, B−V colour, proper name and distance. Positive keys are Hipparcos numbers and negative keys encode HYG numbers for stars without a Hipparcos entry. See the [catalogue fields](https://www.astronexus.com/projects/hyg-details). The sky chart uses public star directions and city locations independently of the aurora reports.

**Limits.** The chart shows geometry, including stars that daylight hides. It omits proper motion, atmospheric refraction, buildings, cloud cover, light pollution, aurora curtains, eclipse shading and individual meteor paths. Star sizes, colours, the Milky Way band and [constellation sketches](site/patterns.ts) are illustrative. A meteor radiant marks the direction trails appear to come from. The chart cannot predict what you will see.

## 60-second astrophysics demo

| Time | Action |
| --- | --- |
| 0–15 s | Open **Black holes**. Toggle **Light bending** off and on at 80°. Select the upper arc and the lower arc. Compare the crossing numbers. |
| 15–30 s | Choose **Photon paths** and **Set critical**. Move the slider one step left, then two steps right. Watch capture change to escape. |
| 30–45 s | Open **Special relativity**. At 0.80c, take the pulse to the end of its tick. Switch to **On board** to compare one second with 1.667 lab seconds. |
| 45–60 s | Open **Stellar evolution**. Press End on the stage slider. Switch to 15 solar masses and repeat. Compare a cooling white dwarf with the onset of core collapse. |

## 60-second guide demo

| Time | Action |
| --- | --- |
| 0–15 s | On Saturn, turn on **Labels**. At 18° the projected minor axis is 30.9% of the major axis. Select **Today** to compare with the ephemeris. |
| 15–30 s | Open the topic picker beside Polarlichter and select **Stellar photometry**. Sirius delivers 4.45 times Rigel’s V-band flux here. **Swap stars** to see how much more luminous Rigel is at equal distance. |
| 30–45 s | Select **Meteor radiants**. Estimate where the seven trails meet and press **Fit radiant**. Compare your offset with the fitted lines’ RMS residual. |
| 45–60 s | Open **Practice problems**. Enter a calculation or select **Show choices**. Read the solution. Open **Events** to choose an observing session. |

## 60-second replay demo

| Time | Action and narration |
| --- | --- |
| 0–10 s | Open **Aurora replay** on **Observed** and **Both provinces**. “Each report counts once, in the hour the observer first saw the aurora. Here 34 sightings began.” |
| 10–20 s | Choose **Submitted**. “The cursor stays at May 11, 02:00 UTC. Six reports arrived in this hour. The 79 sightings and vertical scale stayed fixed. The solid line now follows the submission clock.” |
| 20–30 s | Press **Jump to peak** twice. “Three and five in the morning UTC tie at eight submissions each. At the end of the first peak, 42 sightings still awaited a report.” |
| 30–40 s | Open **After May 13** and drag the second slider to its end. “Only 54 reports arrived during the four days. The remaining 25 filled in through October.” Close the table. |
| 40–50 s | Select **Québec**, then **Ontario**. “Québec has 18 positive reports and Ontario has 61. Switching clocks within either province keeps those same reports.” |
| 50–60 s | Return to **Both provinces**, **Observed** and **Jump to peak**. Choose **Listen to the storm** and play. “Ottawa’s magnetic field drives the bass. The chimes track reporting activity. These counts cannot tell us how bright the lights were.” |

Use the step buttons or the arrow keys on the slider for individual hours. Home and End go to the first and last hours. Click or drag either chart to seek. The speed control cycles through 1×, 2× and 4×. Playback stops at the last hour. Play again to restart from May 10.

## Setup and verification

Run these commands from the project directory. Use Python 3.11+ with its standard library, Node.js 20+ and npm. The checked-in aggregate and star catalogue let you rebuild without the original downloads.

```sh
npm ci
npm test
npm run test:optics
npm run build
npm run test:browser
```

- `npm test` runs the Python tests offline. The equivalent command without Node is `python3 -B -m unittest discover -s tests -v`.
- `npm run test:optics` checks the [light paths](tests/optics.mjs) against a separate numerical integral at eight turning radii. It also checks the endpoints at every slider step, the unstable orbit and disk intersections.
- `npm run build` checks strict TypeScript and bundles one local file, `dist/index.html`. Open it directly, or use `npm run preview` at [localhost](http://127.0.0.1:8000/). The preview binds only to loopback. Stop it with Ctrl+C.
- `npm run test:browser` uses Playwright Core and an installed Google Chrome. Chrome is needed only for that test. It opens the built file offline, checks both clocks across all 96 hours and three province settings, and checks controls, layout, peaks, late reports and station values in desktop and mobile emulation. It checks all three cumulative categories and their symbols at each hour. Simulated dates keep tests for event filters, all eleven observing guides, calendar times and the archive stable. Other checks exercise audio controls, event and replay links, Moon altitudes in all three cities, time lapse, 23- and 25-hour nights, Light finder, red light, PNG downloads and return to the replay. The browser run also checks the late-arrival player, Jupiter’s double transit and track controls, moonless intervals and calendar downloads, search, Night high, a trail print, all five challenge rounds, notebook editing, deletion, undo, plain text export and reopening a saved sky after reload.
- The same command runs [the restore suite](tests/restore.mjs). To run it separately after building, use `node tests/restore.mjs`. It exercises the keyboard, real JSON downloads and file selection, focus, cancellation, duplicate and conflict choices, legacy notes, draft and undo preservation, literal text, malformed files, size limits, storage errors and stale previews. Tests use synthetic notes in isolated browser contexts.

- The [guide suite](tests/guide.mjs) checks all eight models, keyboard navigation, five viewport widths, references between tools, lunar dates beyond the archive and the numerical readouts. It checks the lensed image, frequency probe, reference frames, stellar endpoints, all 32 numerical solutions against an independent answer list, malformed input, shuffled choices, score locking, retries, mixed rounds and separate progress keys. Run it separately with `node tests/guide.mjs`.

### Reproduce the data

```sh
python3 -B -m pipeline --check
python3 -B -m pipeline.stars --check
```

On the first run, the pipeline downloads the [cleaned CSV](https://zenodo.org/api/records/16783265/files/web_observations_2014-08-01_to_2025-08-02_cleaned.csv/content) and [Ottawa export](https://imag-data.bgs.ac.uk/GIN_V1/GINServices?Request=GetData&format=iaga2002&observatoryIagaCode=OTT&samplesPerDay=Minute&publicationState=definitive&dataStartDate=2024-05-10&dataDuration=5). It verifies SHA-256, prints exclusion and cohort totals, and compares the output byte for byte with `site/hourly.json`. For offline regeneration, pass `--cache /path/to/inputs` with the two verified files named `cleaned.csv` and `OTT.min`. The default cache is `.cache/`. Keep inputs private and outside `site/` and `dist/`.

The second command independently downloads and verifies [HYG 4.2](https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz), or reads `hygdata_v42.csv.gz` from the same cache convention. Omit `--check` to regenerate `site/stars.json`.

To regenerate the hourly data, run `npm run data` or `python3 -B -m pipeline` without `--check`, then rerun the tests and build. A changed source file fails verification. Inspect its provenance and schema before changing the pins in [reports.py](pipeline/reports.py) or [ottawa.py](pipeline/ottawa.py).

| Input | SHA-256 |
| --- | --- |
| Aurorasaurus cleaned | `a411123264b2b5d364047cc47f417cc9310c9525d8866e6d03dbb69c5e636c21` |
| HYG 4.2 gzip | `5ca9431ff364c8002a4a3efa91b2b9296746aea1543374db4cb6b4fab049d601` |
| Ottawa definitive minutes | `d8ae5ea32d1b83103f05b78c327538269f1a5a838d2811bcff1864b998b2a324` |

## Source inspection and cohort rules

MacDonald, New Mexico Consortium, Brandt Edson and Natsheh, [Aurorasaurus Web Observations (2014–2025)](https://zenodo.org/records/16783265), DOI 10.5281/zenodo.16783265, CC0. We used `web_observations_2014-08-01_to_2025-08-02_cleaned.csv`. The other CSV is a transformed version of the same source. Combining them would count reports twice. The field definitions come from [MacDonald et al., Table 1](https://www.frontiersin.org/journals/astronomy-and-space-sciences/articles/10.3389/fspas.2026.1883317/full#T1).

| Field | What the file contains and how it is used |
| --- | --- |
| `obs_id` | The observation key. Trim whitespace, reject blanks and keep the first occurrence in file order before any other filter. Distinct keys survive even when time and place coincide. No fuzzy matching or grouping by person. |
| `time_start` | Observation start, in quarter-hour increments. Select the cohort and count once here. A report already underway at the opening boundary is outside the cohort if it started earlier. |
| `time_end` | End of observation. Inspected but unused. Spanning multiple hours adds no extra counts. |
| `timestamp` | Platform receipt, with seconds and often fractional seconds. This only determines the submitted bucket and elapsed delay. |
| `address_country`, `address_state` | Trim and compare case-insensitively. Canadian province codes are ON and QC. Across the file these codes occur with Canada, Canadá, 加拿大 and Kanada. Accept all four country labels. No coordinate fallback. |
| `see_aurora` | The CSV uses True and False. Only explicit True counts as a sighting. Anonymous positive reports qualify. |

**Window.** All 22,280 rows have explicit +00:00 offsets on the three time fields. Use the half-open interval [2024-05-10 00:00 UTC, 2024-05-14 00:00 UTC). This follows the source’s UTC dates, gives 96 comparable hours across provincial time zones and aligns with the station. It includes some of the preceding local evening and omits the end of May 13 local time. For example, the 02:00 UTC peak on May 11 was 22:00 on May 10 in Toronto and Montréal. Browser and machine time zones never determine membership or display.

**Bucketing.** Convert each aware timestamp independently to UTC and floor it to the hour. An exact boundary belongs to the new hour. Zero-fill the 96 hours on each clock. “Same hour” means identical UTC buckets, which can differ from a delay under 60 minutes. Compute the median from individual nonnegative elapsed times before rounding to minutes. Pool reports before computing the combined median.

**Missing and anomalous values.** Missing, malformed or zone-naive starts cannot establish membership. Exclude missing geography and unknown sighting flags. A missing or invalid receipt keeps the sighting in the cohort and increments an unplaced counter. An early receipt keeps its own bucket and is flagged and excluded from the delay median. Store any out-of-window receipt by its actual UTC hour. None of the 79 selected reports had missing or early receipts. The dashboard is specific to this verified release. Its three delay groups assume complete, nonnegative delays, which the export tests enforce.

### Exclusion audit

These exclusions are sequential and mutually exclusive.

| Step | Removed | Remaining |
| --- | ---: | ---: |
| Read cleaned rows | — | 22,280 |
| Missing or duplicate observation key, invalid start | 0 | 22,280 |
| Observation start outside the UTC window | 17,171 | 5,109 |
| Missing country or province | 90 | 5,019 |
| Other geography | 4,931 | 88 |
| Negative sightings (8 ON and 1 QC) | 9 | 79 |
| Unknown sighting flag | 0 | 79 |

**Reconciliation.** The 79 sightings produced 18 receipts in the same hour, 36 later within the window and 25 after it. The last group spans 21 nonempty UTC hours. Seventeen reports arrived later in May, seven in June and one on October 27. The late table omits hours with zero arrivals so the four-day plot stays legible. The accounting check for every selection is observed total = in-window submissions + outside submissions + missing submissions.

## Interpretation and tradeoffs

- A report is a voluntary account. Multiple people can report one display, and a person can submit more than once. Population, cloud cover, light pollution, outreach, internet access and recall affect the sample. The project documented a [website outage in Figure 4](https://doi.org/10.3389/fspas.2026.1883317) from May 10 at 23:10:24 to May 11 at 00:23:05 UTC. The timing alone cannot establish how many reports were lost or delayed.
- A zero means no qualifying reports in that bucket. **Counts do not measure aurora brightness**, sky coverage or the probability of seeing the aurora. The illustrated header is independent of the data.
- The solid line follows the selected clock. The dashed trace retains the other clock for comparison. Curves connect hourly values for readability. Only the hourly samples have meaning. The vertical scale adapts by province and uses both series so a clock switch leaves it unchanged.
- Province labels avoid inferring boundaries from approximate locations. Missing labels can exclude otherwise valid sightings. The replay uses only the province fields to protect privacy.

### Ottawa station

The [INTERMAGNET service](https://imag-data.bgs.ac.uk/GIN_V1/) returned definitive IAGA-2002 minutes for Ottawa, station OTT, source GSC. The parser validates the metadata, column names and all 7,200 consecutive minute timestamps from May 10 through May 14 UTC. It rejects missing, unobserved or nonfinite X values. The last day is a coverage check and falls outside the plot.

For each of the first 96 UTC hours we calculate max(X) − min(X) across 60 readings, rounded to 0.1 nT. [X is the northward field component](https://geomag.nrcan.gc.ca/mag_fld/comp-en.php?wbdisable=true). The largest range was 1,154.3 nT during the 02:00 UTC hour on May 11. This independent station measurement shares the cursor and has its own scale. Its coincidence with the observation peak cannot establish causation or regional visibility.

We thank Natural Resources Canada’s Geological Survey of Canada for operating Ottawa and INTERMAGNET for supporting magnetic observatory standards. Polarlichter derived the hourly ranges under [INTERMAGNET’s terms](https://intermagnet.org/data_conditions.html) and [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The noncommercial condition applies to this station data.

## Architecture and checks

- [Python pipeline](pipeline/__main__.py) verifies local or downloaded inputs. [Report processing](pipeline/reports.py) reads six fields into the selection logic and creates the three aggregate series. [Station processing](pipeline/ottawa.py) supplies an independent array of hourly ranges.
- [hourly.json](site/hourly.json) contains only UTC boundaries, hourly counts, sparse outside-hour counts, summary statistics and the station ranges. No reporter or observation IDs, report coordinates, report text, individual timestamp pairs or minute samples enter the site.
- [Guide navigation](site/learn.ts) mounts one model at a time and disposes its observers and animation work when the route changes. The question bank supplies numerical expressions and displayed options to a single grading flow in [study.ts](site/study.ts).
- [TypeScript controls](site/main.ts) manage region, clock, cursor and playback. [SVG charts](site/charts.ts), the cumulative grid and [Web Audio score](site/sound.ts) share that cursor.
- [Events](site/events.ts) handles navigation and calendar files. [Atlas controls](site/atlas.ts) drive the same canvas renderer used for [PNG prints](site/print.ts). [The build](build.mjs) uses esbuild to inline code, data, CSS and the Newsreader, IBM Plex Mono and DM Sans fonts with their SIL Open Font Licences. There is no application server, analytics or runtime data fetch.
- [Report tests](tests/test_reports.py) check offsets, half-open boundaries, duplicates, coincident reports, localized geography, missing values, negative reports, early and late receipts, aggregation fields, peaks and conservation. [Station tests](tests/test_ottawa.py) exercise range calculations, bad metadata, gaps, duplicates, truncation and sentinels. [Catalogue tests](tests/test_stars.py) verify names and positions of reference stars, ordering, ranges, uniqueness and missing distances. [Browser checks](tests/replay.mjs) compare every displayed hour against the aggregate.

### Verification record

Verified locally with Python 3.13.5, Node 24.10.0, npm 11.6.0 and headless Chrome 159. The two data builders matched the shipped JSON files byte for byte using SHA-256-checked inputs. All 12 Python tests and strict TypeScript passed using the existing local dependencies. Two builds produced byte-identical HTML. Offline Chrome passed 576 replay combinations in each of two configurations, desktop in Vancouver time and touch emulation in Tokyo time. The replay, calendar and atlas fit 12 tested widths from 320 to 1920 pixels. The guide and quizzes also have tests at five widths from 320 to 1440 pixels. The tests downloaded and checked event and moonless-window calendar files, two PNG formats and plain text and JSON notebook exports. The restore suite checked the keyboard flow and simulated blocked storage, quota errors and a concurrent edit. An earlier, separate comparison of 5,478 observing nights against sampled Sun and Moon altitudes from the same library checked the planner across all three cities. This is an internal consistency check.

The browser checks verify the audio controls. Physical speakers, phones, screen readers, Safari, Firefox, calendar-app import, telescope observations and outdoor visibility were outside the verification. No deployment or publication was performed.
