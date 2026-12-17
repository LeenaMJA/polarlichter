# Polarlichter

[Open the offline app](dist/index.html#courses) in a browser. The single HTML file contains the lessons, simulations, observing calendar, quizzes, star catalogue and fonts. No account, server or network connection is required. External reading links open separately.

![The four starting courses in Polarlichter](courses-preview.png)

## Courses

Each course has four lessons. Start with the physical idea, choose a prediction, adjust the instrument and select **Check measurement**. An incorrect prediction still lets you experiment. The explanation compares your choice with the model. Solve the follow-up problem to complete the lesson. A first mistake gives a clue, and a second distinct mistake reveals the calculation.

| Course | Experiments |
| --- | --- |
| [Relativity & black holes](dist/index.html#courses/gravity/1) | Time a light pulse, compare inertial frames, isolate gravitational lensing and find the first escaping ray above the critical impact parameter. |
| [The lives of stars](dist/index.html#courses/stars/1) | Compare Sirius and Rigel from Earth and at equal distance, infer a giant’s radius, then follow a massive star to core collapse. |
| [Orbital mechanics](dist/index.html#courses/orbits/1) | Infer Saturn’s ring opening, locate Mercury near perihelion and solve the two possible lunar phases for a measured illuminated fraction. |
| [Meteors & auroras](dist/index.html#courses/sky/1) | Fit seven meteor trails, investigate the uncertainty of their intersection, isolate an oxygen line and change the collision rate. |

Open **Lesson 1 of 4** to choose any lesson. Skipping ahead gives no credit for the intervening lessons. **Worked problem & sources** contains a separate calculation and further reading. Use Tab and Shift+Tab to move, Enter to follow links, Enter or Space on buttons, arrow keys on sliders and Escape to dismiss the lesson menu or a dialog. The meteor crosshair also responds to arrows, with Shift for fine steps.

## Unlocks and Finished

The four courses above are available on first launch. Complete all four lessons of **any course level**, in any order, to see two choices. You can start a newly posted course or choose the next level of the same course. Both stay available. The [Finished tab](dist/index.html#finished) lists completed levels newest first, with links to review them and continue a subject. A review preserves credit and never creates a second release.

| First-time finish | Newly available course | What you can measure |
| --- | --- | --- |
| 1 | Finding exoplanets | Fit a dip in starlight to a planet’s size, path and background light. |
| 2 | Doppler spectroscopy | Match hydrogen lines, recover radial velocity and test a linear approximation. |
| 3 | The cosmic distance ladder | Adjust Earth’s position, measure parallax and correct for extinction. |
| 4 | Gravitational waves | Read a simulated chirp, vary the mass and estimate time to merger. |
| 5 onward | Numbered case studies | Combine four experiments across subjects, starting with **A star in motion**. |

Level 2 requires numerical answers with a 1% tolerance. Work in the units shown. Higher levels use more involved calculations and changing inputs. Case studies rotate through six themes, using reproducible numerical variants. Later levels revisit physical models and can repeat question formats. The app posts the next course locally, even offline. All material comes from the bundled lessons and calculations.

## 60-second demo

| Time | Try it |
| --- | --- |
| 0–10 s | Open **Relativity & black holes**. A tick takes one second on board. Predict the laboratory tick at 0.60c. |
| 10–25 s | Move the speed slider from 0.80c to 0.60c. Play the light clock. The light travels diagonally in the lab while the mirrors move. The lab measures 1.250 seconds. |
| 25–35 s | Select **Check measurement**. Use the time factor of 1.25 to turn 12 minutes on board into 15 minutes in the lab. |
| 35–45 s | Jump to lesson 3. Predict what happens to the far rim, then toggle **Light bending** at 80°. The arch disappears in the straight-ray comparison. |
| 45–55 s | In **Events**, open **Two moons cross Jupiter** under upcoming or past events. Replay the transit and step through the encounter. |
| 55–60 s | In **Quizzes**, open **Black holes** for a numerical problem. Return to **Courses** to see your saved lesson count. |

## Events and quizzes

[Events](dist/index.html#events) includes eleven illustrated viewing windows from December 2026 through December 2027 for southern Ontario and Québec. Filter by Moon, meteors or planets. Upcoming sessions offer calendar downloads. The archive retains past viewing guides. Each guide links to its sources and a related lesson.

- Dates use Eastern time, including daylight saving changes. The calendar uses the device clock and a curated list. No live weather or event service is queried.
- **Moonless nights** compares Toronto, Ottawa and Montréal using approximate city centres. The Sun’s centre must be below −18° and the Moon’s below 0° at a level horizon. The planner starts in Ottawa and uses whole minutes. Local terrain, city lighting and weather affect visibility.
- The Jupiter simulation includes light travel time. Moon markers are enlarged, cloud bands are illustrative, and the model omits shadows, eclipses and mutual coverage. Calendar files encode absolute times in UTC.

[Quizzes](dist/index.html#quizzes) has 32 quantitative problems in eight sets. A mixed round draws two from each topic. Enter a decimal or scientific notation in the displayed units, without commas. Each value, including a separate standard uncertainty where requested, must be within 1% of the unrounded target. **Show choices** switches that question to three shuffled answers. The first valid submission locks the answer and displays the reasoning. Retry just the missed problems or start another round.

## Local progress

Courses store completed lesson IDs in completion order and the last active lesson per level in `polarlichter.courses.v1`. **Continue** reopens the lesson from its prediction. Individual instrument positions and tentative answers reset when leaving a lesson. Quizzes retain the previous solved IDs in `polarlichter.learn.v2`. An unavailable, unreadable or full store gives tab-only progress with a notice. Browser policies for local files vary, and moving the file or switching browser profiles can make prior progress unavailable.

The [progress reader](site/progress.ts) recognizes the four original course IDs and rebuilds releases from completed lessons, so earlier saves immediately unlock earned content. New IDs include the level, such as `gravity-2/1`. Individual lessons and partial courses stay out of Finished until the fourth distinct lesson passes.

The four tabs replace the old guide, atlas and reporting replay. Old tab bookmarks return to Courses. This build leaves prior field notes and legacy quiz data untouched. It has no field-note viewer or editor. The previous interface is preserved in local Git history at `601d5f0`.

## Architecture and limitations

- [Navigation](site/main.ts) selects one view by URL fragment and disposes of the previous instrument. [The curriculum](site/curriculum.ts) defines the questions, measurement checks, hints and explanations. [Courses](site/courses.ts) renders the index, manages progress and records completion only after the measurement and application both pass.
- The [catalogue](site/catalog.ts) assigns the next release and selects the lesson set by subject, level and case number. [Advanced lessons](site/advanced.ts) reuse the original controls with new tasks. Eight subjects have 32 first-level lessons across twelve interactive models.
- [Transit fitting](site/exoplanets.ts) models circular disks, uniform stellar brightness and a straight crossing at constant speed. [Doppler spectroscopy](site/doppler.ts) assumes purely radial motion. Its [hydrogen lines](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm) use rounded air wavelengths as nominal vacuum values.
- [Parallax and chirp simulations](site/observatory.ts) illustrate [ESA’s distance scale](https://www.esa.int/pt/articles/about-us/directorates/science/gaia/cosmic-distances) and the [leading-order inspiral relation](https://dcc-llo.ligo.org/public/0126/P1600161/016/BBHBasicsANDPFullAuth.pdf#page=4). The first assumes a circular Earth orbit, a target on the ecliptic and a fixed background. The second uses normalized strain, omits spin and redshift, and extrapolates a formal merger time. Neither uses live observations.
- [The original eight instruments](site/learn.ts) pair canvas or DOM models with readings, controls and sources. The light clock assumes constant relative velocity. [Ray tracing](site/schwarzschild.ts) uses a Schwarzschild spacetime and a thin disk with illustrative emission. The visible dark region depends on the emitting material and viewing geometry. See [Gralla, Holz & Wald](https://arxiv.org/abs/1906.00873).
- Stellar evolutionary tracks are schematic snapshots of unequal duration. Portrait sizes are compressed. Visual magnitudes use the V band and omit interstellar extinction. Evolutionary luminosities cover all wavelengths. The catalogue favours nearby or intrinsically bright stars.
- Planet separations are compressed on the orbit map. The Moon model advances uniformly through a 29.53-day cycle. **Now** compares it with the computed ephemeris. The meteor trails are simulated in normalized coordinates. The aurora shows approximate [emission heights](https://www.asc-csa.gc.ca/eng/astronomy/northern-lights/colours-of-northern-lights.asp) and competing rates. Emission probabilities and voluntary report counts cannot measure aurora brightness.
- [Events](site/events.ts), the [night planner](site/planner.ts) and the [Jupiter model](site/jupiter.ts) share local astronomical calculations. [Quiz logic](site/study.ts) grades the [problem bank](site/questions.ts) independently of course progress.
- [Build script](build.mjs) bundles TypeScript, CSS, fonts and imported assets into [dist/index.html](dist/index.html) with esbuild. The [Python pipeline](pipeline/) reproduces the star catalogue and archived May 2024 research. [Data methods](docs/data.md) documents source hashes, UTC windows, exclusions, delayed reports, Ottawa station data and credits. One quiz uses two aggregate counts from that study. The build excludes the hourly archive, raw observations, reporter identities and sighting locations.

## Setup and verification

Open the committed HTML directly to use the app. Development uses Python 3.11+ with its standard library, Node.js 20+, npm and the dependencies pinned in [package-lock.json](package-lock.json). With those dependencies already available in `node_modules`, run from this directory.

```sh
npm test
npm run test:optics
npm run test:progress
npm run build
npm run test:browser
```

- The 12 Python tests cover UTC bucketing, observation cohorts, duplicate or missing values, late reports, station validation and the star catalogue.
- The optics suite checks capture, escape, critical orbits and disk intersections against independent calculations.
- The [progress tests](tests/progress.mjs) simulate 60 successive levels and validate duplicate completions, mixed cases and malformed records.
- The build runs strict TypeScript checking. Run it before browser tests, which exercise the bundled HTML using Playwright Core and an existing Google Chrome installation in offline mode.
- [Events](tests/events.mjs), [quizzes](tests/quizzes.mjs), [instruments](tests/instruments.mjs), [courses](tests/courses.mjs), [new subjects](tests/levels.mjs) and [progression](tests/progression.mjs) cover navigation, keyboard use, desktop and emulated touch layouts, downloads, physical readings, the 32 first-level lessons, 32 Level 2 numerical lessons, course releases and progress failure cases.
- Optional `npm run preview` serves the built file at [127.0.0.1:8000](http://127.0.0.1:8000/). Stop with Ctrl+C. Rebuilding the app does not require re-downloading research data.

## Credits

[Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross supplies ephemerides under the MIT licence. The [catalogue](site/stars.json) is a filtered, reformatted adaptation of David Nash / Astronomy Nexus’s [HYG 4.2](https://www.astronexus.com/projects/hyg), shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Of 2,571 stars, 2,512 have both usable distance and colour for the photometry lesson. [GeoNames](https://www.geonames.org/ca/largest-cities-in-canada.html) supplies approximate city centres. The Earth illustration uses [Natural Earth land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) in the public domain. Embedded font licences accompany the built file.
