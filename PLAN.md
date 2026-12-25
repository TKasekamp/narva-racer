# Feature plan

Goal: publish the game as a showcase of historic Narva.

Today there are four stages, two cars, seven kinds of weather in three sets of times, a guided tour, and the interface in Estonian and English. The tables below the first list are the older plan; much of it is done. The game needs no server.

**Size** is the amount of work: S is one small change, M is a feature, L is several connected features.

## Must implement

**All 18 are done** and ticked (25 December 2026). The list is kept as it was asked for.

Left out at the owner's wish: the extras for people in item 7 (better figures and movement). The people are simple figures.

Still open:

- Listening to the crowd and the town sounds
- A native speaker reading the Estonian texts, above all the rally terms
- Other browsers, phones, a weaker laptop and a gamepad; touch controls for driving
- Medal times tried by people instead of the test driver
- Choosing where to host it, and the link preview (title, description, picture)

Asked for on 25 December 2026. The numbers are names, not the order. **Build order:**

- **First, the stages:** 6 (review and rebuild) with 1 (broken road) and 14 (times by road condition). Aim for 3 or 4 stages in all, each showing a different side of the city. Commit new routes early, so they can be driven and judged, with provisional medal times.
- **Then what lies along the chosen routes:** 4 with 13 (road surfaces, bridge deck), 16 (back yards), 5 (trees), 2 (Kreenholm), 3 (waterfalls). Spend detail only where the routes pass.
- **Then:** 7 with 15, 17 and 18 (look and sound), 8 (second car), 9 (tour), 10 (Estonian), 11 (about page), 12 (loose ends, final medal times).


1. ✅ **Road at the start of Kreenholmi tee.** The road drops and looks broken. Find the cause and fix it, and check every other stage for the same fault.
2. ✅ **Kreenholm from modern pictures.** Work out how the mills, gate, barracks, hospital and villas looked from present-day photos of the surviving buildings, and rebuild ours to match. Leave out later changes. The Georgi mill standing today is a replacement, so it can't be used.
3. ✅ **Waterfalls.** Real falling white water, and the eastern fall must be visible too.
4. ✅ **Road surfaces.** More variety. Research which streets had asphalt, setts, cobbles, macadam, gravel, flagstones or bare earth in the 1930s, then add wear, repairs, tracks, gutters and crossings.
5. ✅ **More trees.** Overall, and above all by the entrance to Hermann castle, which looks barren.
6. ✅ **Stages.** Review all five and condense or rebuild them so that together they show the city at its best. This changes routes, so new medal times are needed and old best times no longer apply.
7. ✅ **Look and sound.** People, rooms behind windows, river life, town sounds.
8. ✅ **Second car.** E- number plates (Narva's letter) in place of N-. A DKW F8 was built too, then taken out again: too slow to be fun. In its place: a racing roadster in the manner of the BMW 328, faster than the saloon.
9. ✅ **Guided tour.** Uses the stories in `js/data/stories.js`, which nothing shows yet.
10. ✅ **Estonian language.** With an ET / EN switch, Estonian as default.
11. ✅ **About page.** Licence, sources, what is guessed.
12. ✅ **Loose ends from the weather.** Slow switching on WebGL 2, too many draw calls in the evening, rough medal times.
13. ✅ **Narva bridge deck.** Was it really wooden planks? Our timber deck is only inferred: photo captions call the bridge wooden, the museum calls it concrete. Research the 1920s-30s bridge (deck, structure, railings, name) and rebuild it to match. Do this together with the road surfaces (4). If the deck changes, its grip and sound change too.
14. ✅ **Times by road condition, not by weather.** Keep only three sets of times, ghosts and medals: dry (clear, overcast, mist, evening, night), wet (rain) and snow (winter). Every dry condition must then have the same grip, so mist loses its small grip penalty. Clear-day times carry over; for other dry conditions the best time is kept. Do this with the stages (6).
15. ✅ **Crowd sound.** The murmur sounds too strange. Replace it with something that reads as people: separate voices, calls, clapping and cheers as the car passes, quiet otherwise. If it can't be made convincing, keep only the clapping and cheers. Do this with look and sound (7).
16. ✅ **Back yards.** Houses had yards with firewood sheds and outhouses, reached through a gate or passage. Check how many of ours have a yard and a way into it, research how it was in Narva, and add carriage gateways through the front, side gates, alleys, sheds, woodpiles and outhouses where missing. Do this before the trees (5).
17. ✅ **Announcement columns and news stands.** Round poster columns (kuulutustetulp) at squares and wide corners, where they don't narrow the road. Research first whether Narva had them: look at period photos of the Town Hall square, Peetri plats and the station. If there is no evidence, add only a few and list them as guessed. Posters: cinema programmes, concerts in Pimeaed, the rally, a circus, a market day. News stands: the kiosk on the Town Hall square is documented (1928) and exists; add others only at likely places such as the station and Peetri plats. Do this with look and sound (7).
18. ✅ **Funny shop signs.** Like "Tapa vorstid", a documented shop that can also be read as "kill the sausages". Look for more real ones first, then add a few invented ones on invented houses only, for example a shoemaker called Paljasjalg (Barefoot), a barber called Karu (Bear), J. Kukk (Rooster) selling chickens and eggs, a tailor called Nööp (Button). Keep them believable for the period and list them as invented. Do this with look and sound (7).

Not wanted: comparisons with 1944 or today.

## Recommended order

1. **Ready to publish**: Estonian, a way to look around without racing, facts about the buildings, touch controls, credits and licence
2. **Publish** a first version and collect corrections from people who know Narva
3. **Weather**: rain first, then the others if rain turns out well
4. **More of the real town**, building by building, as sources turn up

A showcase needs step 1 more than weather. A visitor who wants to see old Narva currently has to drive a rally to do it.

## 1. Needed before publishing

| Feature | What changes | Size |
|---|---|---|
| **Estonian language** | All menus, messages, captions and results in Estonian, with an ET / EN switch. Estonian is the default and the choice is remembered. You should proofread it, especially the rally terms | M |
| **Estonian co-driver** | The voice comes from the browser, and many computers have no Estonian voice. Best result: a person records the short list of pace-note phrases. Until then: Estonian text on screen, and speech only where an Estonian voice exists | S, plus a recording |
| **Explore mode** | Walk or drive slowly through the town with no clock, bales or rally crowd | M |
| **Building cards** | Stop at a real building to read its story: when it was built, what it was in the 1930s, what stands there now, and links to photos | M, mostly research |
| **Real or invented?** | A key that tints buildings by evidence: modelled from photos, approximate, or invented. Most houses are invented, and visitors should be able to tell | S |
| **Phones and tablets** | Touch steering and pedals, landscape layout and a lighter graphics level. There are no touch controls today | M |
| **Graphics settings** | Low, medium and high, chosen automatically at first start. Speed has only been measured on this computer | S |
| **Loading screen** | Real progress in place of a still text. Loading takes roughly 5 to 12 seconds | S |
| **About page** | Sources, what is guessed, credits, and how to send corrections | S |
| **Licence** | See "Before it goes online" | S |
| **Link preview** | Title, description and picture for when the link is shared, plus a tab icon | S |
| **Browser testing** | Firefox, Safari, Edge, a weaker laptop, a phone and a gamepad | S |

## 2. Weather and time of day

The light is worked out at start-up for one fixed sun. Each new weather therefore needs its own light, calculated when you choose it, which adds loading time. Weather would be picked before a stage, with separate best times, since grip changes.

| Weather | What it adds | Worth it? | Size |
|---|---|---|---|
| **Rain** | Wet reflective setts, more puddles, drops, spray, wipers, umbrellas, less grip, its own sound | **Yes, do this first.** Wet cobbles suit the town and change the driving | L |
| **Overcast** | Soft grey light, no hard shadows | **Yes.** Rain needs it anyway, and it looks closest to the old photos | M |
| **Morning mist** | Low sun, haze over the river, castles fading in | **Yes.** Strong mood for little work | S to M |
| **Winter** | Snow on roofs and streets, ice on the river, bare trees, chimney smoke, very low grip | Good second step. It touches nearly every material | L |
| **Evening** | Low golden sun, then street lamps and lit windows | Good for screenshots. Lamps need new lighting work | L |
| **Changing weather** | Rain starting during a stage | No. It conflicts with the fixed light, for little gain | L |

I suggest building overcast and rain as a trial and comparing them with today's look before going further.

## 3. More historic Narva

| Feature | What changes | Size |
|---|---|---|
| **Missing buildings on Suur and Rüütli** | Rüütli 12, 13, 17, 19 and 26, Suur 4 (Eesti Pank) and Suur 20 (Kress house). Blocked until I have a usable photo or position | S each |
| **Cathedral and St John's** | Rebuilt in detail from photos. Both are simplified today, and they dominate the skyline | M |
| **More real streets** | Viru, Hermanni and the riverside, wherever photos exist | L |
| **Real shops and signs** | Replace invented shop names with businesses from 1930s address books or newspaper adverts | M, mostly research |
| **Then and now** | The same viewpoint as a period photo and as today's street. Needs photos with permission | M |
| **1944 and after** | A short, sober page on how the Old Town was destroyed and what was rebuilt | S |
| **Street names** | Fill in the unnamed streets and check spellings against a second source | S |
| **Heights** | ✅ Done with today's elevation data (Maa- ja Ruumiamet), corrected for 1939. Still estimated: Kreenholm island, the east bank and Ivangorod | M |
| **Kreenholm** | The mill district and waterfalls. Outside the current map, so practically a second town | L |

**The most useful help would be from Narva Museum or a local historian**: photos, corrections, and permission to use pictures.

## 4. Game

| Feature | What changes | Size |
|---|---|---|
| **Guided tour** | An automatic drive with captions, for visitors who don't play. It could also run unattended on an exhibition screen | S to M |
| **Photo mode** | Free camera, hidden interface, save a picture | S |
| **Replay** | Watch your run from roadside cameras | M |
| **Learning stage** | A short, wide stage that teaches the handbrake and pace notes | S |
| **More cars** | A lighter small car and a slow lorry or bus, with different handling | M each |
| **Steering help** | Easier settings for children and first-time players | S |
| **Volume and key settings** | Separate volume for engine, crowd and co-driver, and your own keys | S |
| **Accessibility** | Less camera shake, larger text, stronger contrast | S |
| **Daily challenge** | One stage and weather per day, the same for everybody | S |
| **Shared leaderboard** | Times from all players. Needs a server, protection against cheating and a privacy notice | L |

## 5. Look and sound

| Feature | What changes | Size |
|---|---|---|
| **People** | Better figures and movement. They are the weakest models up close | M |
| **Interiors behind windows** | A hint of rooms, curtains and lamps | S |
| **River life** | Boats, moving water, fishermen | S to M |
| **Town sounds** | Church bells, horses, gulls, market voices | S |
| **Period music** | On the title screen. Needs a free recording or a new piece | S |
| **Damage and dirt** | Dents, mud and dust on the car | M |

## Before it goes online

- **Map licence: decided.** The data traced from the 1929 plan is under CC BY-SA 3.0, like the plan on Wikimedia Commons (`LICENSE-MAP.md`).
- **Code licence: decided.** MIT (`LICENSE`).
- **Photos.** None are in the game today. Building cards should link to them until permission is confirmed for each picture.
- **Wording.** Say plainly that the rally is fictional, most houses are invented and colours are guesses.
- **Where to host.** Any static host works. GitHub Pages fits because the project is already in git, and itch.io would bring in players. Both can be used.

## Not planned

- Multiplayer: a lot of work, and it adds little to a history showcase
- Crashes that hurt people: spectators keep stepping aside
- Photo textures: they would make the game much larger and bring licence questions
