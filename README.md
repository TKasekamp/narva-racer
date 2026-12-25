# Narva 1939: Old Town time trials

A browser rally game on the streets of Narva's Old Town, most of which was destroyed in 1944.

**Play:** open `index.html` in a browser. There is nothing to install or build. It uses WebGPU where the browser has it and WebGL 2 everywhere else; add `?webgl` to the address to force the second.

The **Graphics** menu on the title and pause screens has Low, Medium and High. Auto starts at High and steps down, then lowers the resolution, if the game runs below about 45 frames a second.

The **Car** menu has two: a heavy eight-cylinder saloon, and a small DKW F8 with 20 hp. The choice is remembered, and each car has its own times, ghosts and medals. Add `?car=dkw` (or `big`) to the address to start with one.

The **Weather** menu beside it has a clear day, overcast, rain, morning mist, evening, a summer night and winter. There are three sets of times, ghosts and medals: dry road, wet road (rain) and snow (winter). Everything except rain and winter counts as dry and has the same grip. Add `?weather=rain` (or `clear`, `overcast`, `mist`, `evening`, `night`, `winter`) to the address to start with one.

The game is in **Estonian** and English. Estonian is the default; the ET / EN switch on the title and pause screens changes everything at once and is remembered. Add `?lang=en` (or `et`) to the address to start in one. Signs, banners and posters in the town are always Estonian.

**About**, on the title screen, sums up for visitors what is real, the sources and the licences.

| Key | Action |
|---|---|
| W A S D / arrows | Drive (brake also reverses) |
| Space | Handbrake |
| R | Reset to the road, +5 s |
| Backspace | Restart the stage |
| C | Camera |
| G | Camera effects on / off (ambient shading, bloom, motion blur). Turn off on slow machines |
| N / M | Co-driver voice / all sound. The voice is the browser's own: in Estonian it speaks only if there is an Estonian voice, otherwise the corners are only shown. The game grows quieter while it speaks |
| Esc | Pause |

Best times, splits and the ghost of your best run are stored in your browser (localStorage).

## The guided tour

**Ringkäik**, beside the stages on the title screen, needs no driving. The camera flies past 25 sights in about 13 minutes, moves slowly round each one, and goes on by itself when there has been time to read. Twenty-one more sights can be picked from the map or the list, by district. Every card says what the look of the sight rests on and links to the sources. The tour runs in the weather chosen on the title screen and starts over after the last stop.

| Key | Action |
|---|---|
| Right / left arrow | Next / previous sight |
| Space | Pause and go on |
| L | Map and list |
| M | Sound |
| Esc | Leave |

Drag the picture to look around. Buttons do the same with a mouse or a finger. Church bells and their pitches are **invented**.

## The stages

| Stage | Length | What it shows |
|---|---|---|
| **Kaks kindlust** (Two Fortresses) | 2.28 km | From Ivangorod over the road bridge, along the river below the town, round the edge of the Old Town and down to Hermann castle. Fast and open |
| **Vanalinn** (Old Town) | 1.64 km | Suur and Rüütli streets, both big churches and most of the documented houses, to the Town Hall square. Tight and cobbled |
| **Joad ja vabrikud** (Falls and Mills) | 2.39 km | From the Alexander church over the level crossing, down the Kreenholm avenue towards the western fall, under the Joala mill, over the gorge and round the island to a finish facing the eastern fall. The fastest one |
| **Jaamast Jaanilinna** (From the Station to Ivangorod) | 2.77 km | The garden streets and two churches of Joaorg, Peter's market, between the castles and over the river. Many square corners |

## What is real and what is guessed

| Part | Basis |
|---|---|
| Street lines, river, bridge, fortress outlines | Traced by eye from the 1929 plan, scaled from its own scale bar (1.83 m per pixel) |
| Street names | Read on the plan where I could. Fourteen more come from the table of streets on Estonian Wikipedia and were matched by their shape, so a mix-up is possible; Kalda tänav is the weakest match. Vahe tänav could also be read as Vana on the plan, but a photo caption supports Vahe. The enamel plates on corner houses are **invented** |
| Cathedral, St John's | Places from the plan, shapes from period photos and written descriptions. No tower height was found: about 52 m for the cathedral and 64 m for St John's are scaled from one photo, give or take 15 %. St John's was clearly the taller. Backs and roofs no photo shows are **guessed** |
| Peetri market | That it was here, how many sold and what stood in which part follow a description of 1927. Where the entrance was, the stalls, and the places of the pumps and buses are **guessed** |
| Town Hall square | The taxi rank, newspaper kiosk, phone booth and loudspeakers are documented for the years between the wars. Where each stood and what it looked like is **guessed** |
| Poster columns, news stands, notice boards | A photo of the 1920s shows a pale round column with a conical cap at the west end of the bridge, and beside it a wooden kiosk with a gabled roof and a white awning; both stand there. The council put up three newspaper kiosks in 1928: on the Town Hall square, at the corner of Vestervalli and Hermanni, and on Peetri plats. No photo of those was found, so their look is **guessed**, and each stands on the nearest free ground. The other three columns (Town Hall square, Peetri plats, the corner before the station), both notice boards, what the wooden kiosk sold, and that the column still stood in 1939 are **guesses**. All posters are **invented**: general kinds of event, no real people or films |
| Bastions, Pimeaed | The Victoria and Pax bastions stand where the plan has them. The ground gives Victoria's front its written height of about 16 m, but most of it is a grass slope here with a lower wall on top. Wall details, bandstand and the look of the fountain are **guessed** |
| Hahn's staircase | 93 steps and six landings, built in 1875, are documented. Its line was not found; the end of Mäe street is a **guess** from a shape on the plan |
| Road bridge | Timber arches on stone piers, granite icebreakers, planks laid lengthwise, raised footways, pale iron railings with scrolls, one curved lamp on each side over a pier, and two obelisks at each end: photos of the 1920s in the archive of the University of Tartu, and a note that concrete was used only for the underwater part of the piers. **Guessed**: five spans (the photos show at least five), all measures, details of the railing, colours, and that the planks were still there in 1939, since no dated photo of the deck from the 1930s was found |
| Hermann Castle | Outline from the plan. Four wings, courtyard with gallery, corner turret, privy tower and Great Stone Hall follow written descriptions and photos. Window positions, wall heights and yard buildings are **guessed** |
| Ivangorod (Jaanilinn) | Outline from the plan. Round towers with low metal roofs, gun slits, inner wall, two churches and the wall down to the river follow photos taken before the war. Tower sizes and which tower stands where are **approximate** |
| Twenty-two buildings and the churchyard front | Modelled from period photos or descriptions, see the next section |
| Named shops, cinemas and hotels on Suur, Rüütli, Peetri plats and Vestervalli | The businesses and addresses are documented, mostly for the 1920s up to about 1930. That they still traded in 1939 is **inferred**. Sign lettering, colours and which house front carries a number are **guessed** |
| All other houses, including the rest of Suur and Rüütli | **Invented**, see "The invented houses". Individual houses are not accurate |
| Land outside the town | The river's course is traced from the plan. Fields, forests and the heights outside the area of the height data are **invented** |
| Joaorg (the southern suburb) | Streets, street names that can be read and the places of both churches are traced from the plan. The Alexander church (1881–84) and the Resurrection cathedral (1890–96) have their known general shapes, simplified; details and sizes are **approximate**. The houses, gardens and fences are **invented** |
| Kreenholm mills | Places and outlines from the plan; roofs, dormers, towers and rows of windows from an aerial photo of the 1930s; storeys from written sources where I found them. **From modern photos** on Wikimedia Commons: the brown-red brick and large small-paned windows of the Joala mill, and on the Old mill the whitewashed limestone ground floor, its thick red brick window heads, the plastered floors above, and the brick towers with three arches a side, hipped roofs and small lanterns. A view of 1886 shows towers of the same shape and pale walls, so the plaster is pale here. The two pairs of heavy square towers on the Georgi mill also follow a photo of 1922/24. The exact colours, window counts, small details of the Georgi towers and most chimneys are **guessed**, and so is the look of the mills on the east bank |
| Kreenholm settlement | The hospital (1913), clock and water tower (1897), director's villa (1893), head office (1901) and red-brick barracks (about 1901) stand on their places on the plan, with sizes from present-day map data. **From modern photos** on Wikimedia Commons: brick and limestone colours, arched windows, string courses and toothed cornices, windows in threes at the ends of the newer barracks, the limestone barrack with brick window heads on Kalda street, the tiers and clocks of the tower, the villa's iron porch, and the white panels on the head office. Later changes to the buildings are left out where I knew of them. For the hospital I saw a photo of one wing only. **Guessed**: three storeys for the barracks of 1901, the height of the clock tower, and where the villa's porch stands. Kulgu tee is the name the plan's lettering seems to give the tree-lined road |
| Kreenholm yards | Rails into the works, some of the sheds and the footbridge over the western fall are on the plan; a photo of 1922/24 shows it as a suspension bridge. That cotton came in and coal was burnt fits a steam- and water-driven cotton mill, but where things lay is **guessed**: the bales, coal heaps, carts, crates, wagons, sidings, poles with wires and workers. The works gate and its lodge with stepped gables are also **guessed** in place and shape; only the style follows a modern photo of a brick lodge by the Joala mill |
| Two links in the works | The road across the works yard between the sheds, and the one across the island to the bank by the eastern fall, are **guesses**: the plan shows only rails or open ground there |
| Waterfalls | Places from the plan and map data. The western fall is 60 m wide and stepped, the eastern over 100 m wide and sheer, about 7 m high. A photo of 1922/24 in the archive of the University of Tartu shows a low, wide, ragged step with foam from bank to bank, broken water far downstream and driftwood on the edge. How much water ran over each in 1939 is **not known**: both are shown running full. The run of the ledges, dry rocks, boulders, place of the driftwood and winter ice are **guessed**. The plan draws a path round the north of the island, where the stage ends; its cobbles, the low strip of bank beside it and the gaps in the trees that open the view of both falls are **guessed**. The canals are simplified, and the sluice is a **guess** |
| Railway | Line, level crossing, bridge and station stand where the plan has them. The bridge is known from postcards as a steel through truss with a curved top; two equal spans are a **guess**, because the photos do not settle it. No photo of the 1922 station was found, so its look is **invented**, as are signals, gates, siding and the keeper's hut |
| The train | In general a Russian O class engine with wooden carriages. That one ran here in the summer of 1939 is a **guess**. It is always held at the signal until the rally car has crossed |
| River | Banks and the line of the current are traced from the plan. The steamer harbour's landing stage stands where the plan marks Laevasadam (no. 98); its form, the other landing stages, the boats, stones and reeds are **invented**. Depth is **guessed** |
| Jaanilinn suburb | Streets, the cemetery and the larger buildings are traced from the plan, as are the main sheds of the Silva sawmill (no. 81). The look of the sawmill, its boiler house, chimney and timber stacks, the wooden houses on the lots, fences, gardens and hay are **invented**. The church of the Sign (Snamenia, no. 32) stands in its place on the plan, but its shape is **guessed** |
| Ivangorod moat | The plan marks a slope before the walls. A shallow dry ditch is a **guess**, and the path to the gate is only partly after the plan |
| Heights | The plan has none, so they come from **today's ground**: elevation data of the Land and Spatial Development Board (Maa- ja Ruumiamet), read from three X-GIS relief maps with contours every 2.5 m and laid over the plan. The fit is good to about 14 m sideways, so a scarp may stand that far from its true place. **Corrected for 1939** where the plan or a source shows a change: the way down to the old bridge, the river road, the low ground of Joaorg and the falls. Those corrections, the lane down between the bastions and the ground under the lost Old Town are partly **guesses**, since rubble and building work after 1944 have changed the ground. The maps give no figures for the Kreenholm island and the bank east of the gorge: those heights are **estimated**, and so are the heights in Ivangorod. The river falls 9 m from the foot of the falls to the town, after the heights of the rock in the Estonian klint guide; how the drop is spread along the gorge is a **guess** |
| Trees and gardens | Photos show a bare grass slope above Hermanni street, young trees on its north side, trees behind the bastion walls, a clipped row above the river and many trees on the Ivangorod bank. The garden before the gate of Hermann Castle (path, hedges, benches, trees) is a **guess**, and it goes against the bare slope in the photo. So are all other places, and all kinds of tree: linden, maple, birch, willow, alder, apple and lilac. Orchards, hay meadows and flowers are **invented** |
| Back yards | Coped yard walls with small doors and wide gates, arched openings and pale board fences are seen in photos of Narva. Which house has a gateway, gate or alley is **guessed**. No source was found for what stood in the yards: sheds, firewood, dry toilets, wells, pumps, coops and vegetable beds are **inferred** from how such houses were usually kept. Documented houses got no gateway that is not in their sources |
| Street widths | Approximate and adjusted for driving |
| Road surfaces | Most streets were cobbles or split stone with potholes, and 46.5 x 5 m on Joala street were set in cement in 1934 (engineering paper of 1935; the spot on the street is **guessed**). Photos of the 1920s and 30s give the small even cobbles on Suur, Turu and the Town Hall square, the coarse cobbles with a gutter down the middle and big flags on Koidu, cobbles on Rahu and Hermanni, the second with a pavement on the north side only, and a pale road without stones east of the bridge. **Guessed**: setts on Rüütli and Viru, split stone, macadam, gravel, sand and earth on all other streets and where they change, stone colours, crossings, rows along the kerbs, gutter on Mäe, repairs, potholes, dung, straw and gratings. No source mentions asphalt, so there is none |
| The first car | A late-1930s saloon in general. Not a copy of one make; weight, engine and gearing are typical values, not measured |
| The DKW F8 | **Documented** for the Meisterklasse: 3.99 x 1.49 x 1.48 m, wheelbase 2.60 m, track 1.19 and 1.25 m, 750 kg, water-cooled two-cylinder two-stroke of 692 cc with 20 PS at 3500 rpm, three gears worked by a crooked lever, front-wheel drive, 85 km/h, wooden body covered in artificial leather, and a freewheel with a lock for icy roads (German Wikipedia). 49 Nm at 2500 rpm is given too, but not clearly for this version. DKW was the fifth most common make in Estonia on 1 January 1940, 178 of 3618 cars. That an F8 was in Narva in the summer of 1939 is a **guess**. The shape was drawn by eye after photos of surviving cars; the maker's badge is left off. **Guessed**: gear ratios, the rest of the torque curve, weight on the front wheels, springs, brakes, tyre size, 140 kg of crew, a little more grip than the heavy car, chains on the front wheels in winter, exhaust haze, interior and crew. Its medal times are a first proposal from test-driver runs |
| Number plates | From April 1939 to March 1940 Estonian plates were white on black: letter, hyphen, number, with a small 39 above the hyphen. E stood for Narva (E-34, E-42, E-43 and E-45 are known). E-29 and E-31, the lettering and the plate size are **invented** |
| The rally | Fictional |

## The real buildings

To see them, pick stage 2, **Vanalinn (Old Town)**. It passes most of the buildings in the table below, shows each one's name and address as you drive by, and marks them as yellow squares on the map. While the stage is selected, the title screen shows them one at a time.

The other stages show names too: the mills, the falls and the settlement on stage 3, the churches of Joaorg and the station on stage 4, and the castles on stages 1 and 4. Those are simpler shapes, and the table does not cover them.

The last column says what the shape rests on: **photo** means a whole front was seen, **partial** only a part, such as the portal, with the rest invented, and **description** that there was only text. `NR.SIGHTS` in `js/data.js` holds the same grade for every sight, and `js/stories.js` has a short story with its sources for each, in English and Estonian. The guided tour shows both, and the stories of the sights you passed are listed after a stage and in the pause menu.

Window counts, portals, gables, oriels and signs follow the photos. **Colours are guesses**: the photos are black and white. Except for the Poorten house, sizes are estimated from the plan's lots and the photos. Sides and backs that no photo shows are guessed.

| Building | Address | Position rests on | Shape rests on |
|---|---|---|---|
| Town Hall | Rüütli 9 | Numbered on the plan, still standing | Photos |
| Exchange (Börs) | Suur 26 | South side of the square; the replica college stands there today | 1936 postcard, front |
| Weigh House | Rüütli 16 | Photos show it joined to the pharmacy | Front photo |
| Old Pharmacy | Rüütli 18 | Address, square photos | Several photos |
| Hans Fonne's house, with oriel | Suur 21 | Photos: across Suur from the pharmacy, with the number plate | Photos of two sides |
| Valdmann's café | Suur 19 | Address, sign in a photo. Its full length is not visible | Partial photo |
| Poorten house | Rüütli 24 | 37 m lot ending at a side street, matching the drawing and a photo | Measured façade drawing, 35 m wide |
| Peter I's house | Rüütli 21 | Address, photos at the river end of the street | Photos of two sides |
| Lavretsov house (museum) | Rüütli 28 | Address, photo with Peter's house opposite | One partial photo. Most of the front is guessed |
| Hotel Peterburg | Suur 9 / Viru 13 | Corner address. Which side the photo shows is inferred | 1935 photo, front |
| Suur 1 | Suur 1 | Inferred from a "Meie Elu" newspaper sign and that paper's address | One partial photo |
| Cathedral gate and shop row | Suur / Viru corner | Photos with the round tower behind | Photos |
| Gödert Hartmann's house | Rüütli 12 | Address. The side of the street is inferred | Photo of the 1930s |
| Heinrich Brüning's house | Rüütli 13 | Address | Partial: photo of the portal |
| Jakob Portaeus's house | Rüütli 19 | Address, corner of Koidu | Description |
| "Persian house" | Rüütli 26 | Address, between 24 and 28 | Partial: photo of the portal |
| P. Hoffmann's house | Suur 2 | Address, corner of Eha | Partial: photo of the side |
| Eesti Pank | Suur 4 | Address, corner of Eha; the plan marks the bank close by | Partial: photo of the side |
| Kress house | Suur 20 | Address, opposite the cathedral | Photo of the 1930s |
| Schramm's house | Vahe 3 | Address | Photo of 1924 |
| Poorhouse | Vaestemaja 21 | Address; the plan marks a poorhouse there | Photo of the 1930s |
| Grammar school | Kraavi 12 | Address; the plan marks the school there | Photo of 1929 |
| Staël von Holstein house | Koidu 3 | Address | Photo |

Rüütli 17 is left out, because nothing was found about it. Some of the new houses stand up to about 9 plan pixels (16 m) from the spot worked out for them, to fit between their neighbours. The Peter I obelisk is not shown, since 1930s photos of the square don't have it.

The 1929 plan and the written addresses disagree on where the cinemas Koit and Skating stood. The game follows the written addresses.

## Weather and time of day

The rally is set in the summer of 1939, on no particular date, so no weather here is a record of a real day. Winter is an extra: the rally would not have been run then. The sun's directions are chosen for the look, not worked out for a date. Night is a northern summer night, with a glow left on the horizon.

The street lamps are guessed: about every 31 m, on a bracket where there is a house front and on a wooden post where there is none. No source for their real places or shape was used. They are shown only in the evening and at night. Which windows are lit is random, and the grip on wet and snowy paving is an estimate.

## The invented houses

Seven types, mixed by street: steep-roofed merchant houses with stone portals, some with stepped or curved gables; classicist houses; three-floor tenements with balconies; mansard houses; low lane houses; red-brick warehouses; and wooden houses. The stone types follow photos of Narva. The wooden ones, mostly across the river and on the edges, borrow from other Estonian towns, such as Tartu's Karlova and Tallinn's Kalamaja. How many of each stood on a given street is a guess.

Twelve houses carry signs with a joke. All twelve are invented; TAPA VORSTID on Suur 12 is documented and gave the idea (Tapa is a town, and also means "kill").

| Sign | The joke |
|---|---|
| J. KUKK · kanad ja munad | Mr Rooster sells hens and eggs |
| M. NÖÖP · rätsep | Mr Button, tailor |
| J. HILINE · kellassepp | Mr Late, watchmaker |
| KARU JA POEG · habemeajajad | Bear & Son, barbers |
| H. VIHM · vihmavarjud | Mr Rain, umbrellas |
| K. NÄLG · söögimaja | Mr Hunger's eating house |
| J. TANG · hambaarst | Mr Pliers, dentist |
| P. PALJASJALG · kingsepp | Mr Barefoot, shoemaker |
| L. KÜLM · ahjud ja pliidid | Mr Cold, stoves and ranges |
| K. MUST · pesumaja | Laundry; the surname Must means "black" and also "dirty" |
| A. MAGUS · silgud ja soolakala | Mr Sweet sells salted fish |
| KOERU VORSTID · suitsuvorst ja sült | Sausages from the town of Koeru, which starts with "dog" (koer) |

The other shops and signs, horse carts, parked cars, back yards and people are invented too. Along the rally route people stand at doors and shop fronts and step back when the car comes close. You cannot hit them.

The horse carts waiting beside the routes and the free boats on the river are **guesses** too.

## How it looks, drives and sounds

- **Materials** are computed at start-up, with no photographs: stone, plaster, tiles, straw and grass each have colour, relief, gloss and shading. Loading took about 8.5 seconds on the development computer, and about 20 the first time a browser opens the game.
- **Light** comes from the sun and from the sky itself, which also shows up in paint, chrome, windows and puddles. Sky light and light bounced off walls and ground are worked out at start-up for a grid of points 3 m apart, so lanes and courtyards are darker than open ground, and a sunlit wall warms the shade opposite. This works because the sun stands still during a stage. The grid covers the Old Town and Jaanilinn; south of them the shade gets plain sky light. Shadow edges soften with distance from what casts them, and shadows reach across the whole town. People, bales, parked cars and the rally car are lit by this light but do not change it.
- **Sky**: air, sun and two layers of cloud are computed into one panorama picture, redrawn strip by strip as the clouds drift. The dome, reflections, haze and baked light all follow from it, so they agree with each other. All settings for sun, cloud and haze stand together at the top of `js/sky.js`; `NR.debug.setAir({ ... })` in the console tries others, for example `{ sun: [-.9, .1, .3], light: 2.2, lightColor: [1, .45, .18] }`.
- **Weather** is a table of settings in `js/weather.js`. All materials read the same few levels, such as wetness, snow and lamp light, so nothing is rebuilt; choosing another kind bakes the light again, which takes about half a second on the development computer. Lamp light is one picture of the whole town from above. `NR.debug.weather('rain')` in the console changes it at once.
- **River**: a map of depth and current is worked out from the traced banks and midline in `js/data.js`, so a longer river only needs more points. Ripples travel with the current, eddies trail behind the bridge piers, and the far bank and bridge are mirrored by a small second picture, drawn only while water is in view and not on Low. The river above the falls is a separate, higher sheet of water. The falls are curtains over a stair of rock blocks, a ribbon of waves carried off by the current below each, and drifting spray; all of it is computed.
- **Physics**: a sprung body on four wheels, each with its own load, spin and tyre slip. A V8 torque curve drives the rear wheels through a three-speed box. The DKW drives its front wheels: it runs wide under power, tightens its line when you lift, and rolls on without engine braking because of the freewheel. In the model it needs 20 s to 60 km/h and tops out at 84. Each surface has its own grip and roughness. On level setts the model gives 0 to 100 km/h in 12.3 s and stops from 100 km/h in about 49 m.
- **Collisions**: the Jolt physics engine handles straw bales, crates, barrels and milk churns, which the car can knock about, and takes over the car itself if it tips too far. A car left lying is put back on the road after a moment, +5 s. If Jolt cannot start, the game runs without it and loose things stay put.
- **Speed**: buildings are drawn in blocks so that those out of view are skipped, distant trees and people use simple shapes, and things that never move are not updated every frame. The ground, houses and trees south of the Old Town are joined into large pieces and left out where they cannot be seen.
- **Keyboard help**: full steer means the front tyres at their peak grip, and the wheels follow a slide when you let go. The throttle eases off when the rear wheels spin.
- **Sound**: the engines are simulations of single exhaust pulses through a pipe. The two-stroke of the DKW runs smoother at idle than a real one would, because single pops were tiring to hear. Road noise, sliding, gears, wind, waterfalls, the train and echo are computed too. The spectators make single sounds as the car comes past, not a murmur: most clap, some shout a word (hei, hurraa, ohoo, elagu, jaa), a few whistle. The shouts are built like speech, from irregular vocal-cord pulses sent through five gliding resonances. Their levels and spectra were checked, but not by ear. The town has sounds of its own, each from its place: bells at four churches, a smith on Sepa (Smith) street, crates and barrows at the market on Peetri plats, hens in the yards, small waves along the river; at night only the bells and the water. The churches stand where the plan has them; the smithy, the hens, the notes of the bells and when they ring are **guesses**, and nobody has listened to these sounds either. No recordings are used.

## Known faults and gaps

- Nobody has listened to the engine of the DKW, the shouts of the spectators or the sounds of the town
- Speed has been measured on one computer only. The first start in a browser takes about twice as long as later ones
- Tested in Edge. Not tested in Firefox or Safari, on a phone or with a gamepad. There are no touch controls for driving; the guided tour works by touch
- Medal times come from a test driver that uses the keyboard, not from people
- The Estonian texts should be read through by a native speaker

## Code

- `js/data.js`: traced streets, river, heights and stages, in pixel coordinates of the scan; the south is in `NR.SOUTH`
- `js/lang.js`: the words of menus, dials and messages in Estonian and English, spoken pace notes, and the language switch
- `js/stories.js`: stories and sources of the sights, in English and Estonian
- `js/about.js`: the About page, in Estonian and English
- `js/world.js`: terrain, shared building parts, stage corridor and pace notes
- `js/churches.js`: the Transfiguration cathedral and St John's
- `js/keybuildings.js`: the other real buildings, and the painted signs, posters and street plates
- `js/squares.js`: Peetri market, Town Hall square, bastion walls, Pimeaed, Hahn's staircase
- `js/paving.js`: what every street is paved with, its grip, roughness and sound
- `js/bridge.js`: the road bridge
- `js/town.js`: the invented houses and street life
- `js/green.js`: which trees stand where, hay, meadows, the garden before Hermann Castle
- `js/signs.js`: poster columns, news stands, notice boards, their posters, and the funny shop signs
- `js/yards.js`: gateways, yard walls, gates and alleys, and what stands in the back yards
- `js/castles.js`: Hermann Castle and Ivangorod
- `js/textures.js`: surface materials
- `js/nature.js`: trees, grass, spectators, straw bales, horses, chimney smoke, birds
- `js/sky.js`: sun, sky, clouds and haze, with all weather settings in one place
- `js/suburb.js`: Jaanilinn: sawmill, moat, side streets and plain houses
- `js/south.js`: Joaorg and everything south of the Old Town: ground, streets, houses, the two churches
- `js/kreenholm.js`: the mills, the settlement and the gorge
- `js/works.js`: the works yards, the gate and the footbridge
- `js/falls.js`: the waterfalls, the white water below them and the river above
- `js/rail.js`: railway, level crossing, bridge, station and the train
- `js/land.js`: the country round the town, out to the horizon
- `js/river.js`: water, mirror image, banks, landing stages and boats
- `js/post.js`: camera effects
- `js/gpu.js`: starts the renderer, turns the shader code into three.js node materials
- `js/weather.js`: weather and time of day, wet and snowy surfaces, lamps, lit windows, rain
- `js/lod.js`: joining, cutting up and simplifying meshes for speed
- `js/light.js`: baked sky and bounce light, sun shadows
- `js/car.js`: driving physics
- `js/physics.js`: Jolt: loose objects and rollovers
- `js/carmodel.js`: the first car
- `js/dkw.js`: the DKW F8
- `js/twostroke.js`: its engine sound
- `js/cars.js`: figures of the DKW, choice of car, its texts in English and Estonian, medal factors
- `js/tour.js`: the guided tour: camera, cards, map and list, in English and Estonian
- `js/game.js`: stages, timing, ghost, cameras, HUD
- `js/audio.js`: synthesised sound

`tools/test.mjs` tests the game in a hidden browser; its options stand at the top of the file. `--checks` compares the drawn road with what the wheels feel along every stage, looks for solid things on the line, loads times in the old format and clicks on the map of the tour. `--texts` checks that every text exists in both languages, that neither shows up on the screens of the other, and that texts fit their screens and signs.

`index.html?auto` lets the test driver drive. `NR.sim(0)` in the console runs a stage instantly.

`vendor/` holds three.js and Jolt repackaged as ordinary scripts, because browsers refuse to load modules from a page opened from disk. To rebuild it, download the files named at the end of `tools/bundle.pl` into one folder and run `perl tools/bundle.pl <folder>`:

- `three@0.188.0`: the minified core, WebGPU, nodes and TSL builds, and the GLSL to TSL transpiler from `examples/jsm/transpiler/`, each saved with `tr_` in front of its name
- `jolt-physics@1.1.2`: the `wasm-compat` build, saved as `jolt.js`

## Sources

- F. Kabanov, *Narva linna plaan*, 1929, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Narva_linna_plaan,_1929.jpg), listed as CC BY-SA 3.0, uploaded to Picasa Web Albums by Ilia (`reference/narva-1929.jpg`)
- Heights: elevation data (X-GIS, extracted 25.12.2026): Republic of Estonia Land and Spatial Development Board (Maa- ja Ruumiamet), under its [Open Data License](https://geoportaal.maaruum.ee/opendata-licence). River below the falls: [Estonian klint guide](https://looduskalender.ee/klint/eng/8.html)
- Looked at for style, not copied or included: Fjodor Šantsõn's model at [Narva Museum](https://narvamuuseum.ee/est/muuseum/vana-narva-makett/), [ERR's exhibition gallery](https://news.err.ee/1608985904), and period photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Old_Town_(Narva))
- Addresses: O. Burdakova and J. Nõmm in *Mäetagused* [92 (Suur street)](https://www.folklore.ee/tagused/nr92/burdakova_nomm.pdf) and [93 (the squares)](https://www.folklore.ee/tagused/nr93/burdakova_nomm.pdf), which also give the businesses, and [Rüütli tänav](https://et.wikipedia.org/wiki/R%C3%BC%C3%BCtli_t%C3%A4nav_(Narva)) on Estonian Wikipedia
- Building photos: Wikimedia Commons, [Rüütli tänav](https://commons.wikimedia.org/wiki/Category:R%C3%BC%C3%BCtli_t%C3%A4nav_(Narva)) and [Town Hall Square](https://commons.wikimedia.org/wiki/Category:Town_Hall_Square_(Narva)); University of Tartu: [Poorten façade drawing](https://dspace.ut.ee/handle/10062/35928), [Old Pharmacy](https://dspace.ut.ee/bitstreams/3b0946c4-eb4d-464c-a525-afa1d65d6287/download). None are included in the game
- Churches, streets and single buildings: Estonian Wikipedia on the [Transfiguration cathedral](https://et.wikipedia.org/wiki/Narva_Issanda_Muutmise_peakirik), [St John's](https://et.wikipedia.org/wiki/Narva_Jaani_kirik), the [Portaeus house](https://et.wikipedia.org/wiki/Jakob_Portaeusi_maja), the [Old Town's streets](https://et.wikipedia.org/wiki/Narva_vanalinn) and [Pimeaed](https://et.wikipedia.org/wiki/Pimeaed); Narva Museum on the [grammar school](https://narvamuuseum.ee/en/muuseum/historical-blog/novosti-33550/), [bridge](https://narvamuuseum.ee/en/muuseum/historical-blog/novosti-33551/) and [Hahn's staircase](https://narvamuuseum.ee/en/muuseum/historical-blog/novosti-33559/); University of Tartu photos [35798](https://hdl.handle.net/10062/35798), [35838](https://hdl.handle.net/10062/35838), [35852](https://hdl.handle.net/10062/35852), [35920](https://hdl.handle.net/10062/35920), [35937](https://hdl.handle.net/10062/35937), [35942](https://hdl.handle.net/10062/35942), [36458](https://hdl.handle.net/10062/36458), [36491](https://hdl.handle.net/10062/36491), [37130](https://hdl.handle.net/10062/37130) and [37133](https://hdl.handle.net/10062/37133). None are included in the game. `NR.SOURCES` in `js/stories.js` lists the source of every story
- Castles: [Medieval Heritage on Hermann Castle](https://medievalheritage.eu/en/main-page/heritage/estonia/narva-hermann-castle/), Wikipedia on [Hermann Castle](https://en.wikipedia.org/wiki/Hermann_Castle) and [Ivangorod Fortress](https://en.wikipedia.org/wiki/Ivangorod_Fortress), [Northern Fortress on Ivangorod](https://www.nortfort.ru/ivangorod/index_e/), and the prewar photos RM Fn 1040-314, RM Fn 1040-315 and ERM Fk 214:6 on Wikimedia Commons. None are included in the game
- Kreenholm and the railway: Estonian Wikipedia on the [Narva falls](https://et.wikipedia.org/wiki/Narva_juga) and [Narva station](https://et.wikipedia.org/wiki/Narva_raudteejaam), Wikipedia on the [Kreenholm company](https://en.wikipedia.org/wiki/Kreenholm_Manufacturing_Company), [Visit Narva](https://qr.visitnarva.ee) on the single buildings, an undated history of the works and a book of 1957 in the University of Tartu repository ([1](https://dspace.ut.ee/bitstreams/8c53c7a1-c689-4f93-ad6e-1303233bdeaf/download), [2](https://dspace.ut.ee/bitstreams/de1a5a1b-2bc8-4b22-b7c6-d5d5922424b1/download)), an [aerial photo of the 1930s](https://tellis.ucoz.ru/2021/keenh.jpg), modern photos of the buildings on [Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Kreenholmi&ns6=1), a [photo of 1922/24](https://hdl.handle.net/10062/69299) and postcards of the railway bridge in [DIGAR](https://digar.ee/arhiiv/en/graphics/1482). None are included in the game
- Places and sizes of buildings that still stand in Kreenholm and Joaorg were checked against [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL
- Wooden houses: [study of Karlova's tenements](https://journals.vilniustech.lt/index.php/JAU/article/view/5620), [History Files on Estonian houses](https://www.historyfiles.co.uk/FeaturesEurope/HousesEstonia/HousesEstonia2022_01.html), [Kalamaja](https://www.arrivalguides.com/en/Travelguide/TALLINN/thecity/kalamaja-32309)
- The DKW F8 and number plates: German Wikipedia on the [DKW F 8](https://de.wikipedia.org/wiki/DKW_F_8), photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:DKW_F8) (looked at, not copied), and [Eesti vanatehnika](http://eag.vanatehnika.ee/) for cars registered in Estonia and plate letters
- [three.js](https://threejs.org) r188 and [Jolt Physics](https://github.com/jrouwe/JoltPhysics.js) 1.1.2, both MIT licence (`vendor/`)

## Licence

The code is under the [MIT licence](LICENSE). The map data traced from the 1929 plan is under [CC BY-SA 3.0](LICENSE-MAP.md).
