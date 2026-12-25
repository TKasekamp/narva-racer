// The About page: what the game is, what is known and what is guessed, sources, credits. Opened from the title screen.
// Every text is a pair, [Estonian, English]; a plain string is the same in both. The page follows <html lang>. README.md is the full record: change both.
(function () {
  window.NR = window.NR || {};

  // Licence of the game itself, chosen by its owner; the full texts are in LICENSE and LICENSE-MAP.md.
  const GAME_LICENCE = [['Programmikood on {a|MIT litsentsiga}: seda võib vabalt kasutada, kui autoriõiguse märge alles jääb. 1929. aasta plaanilt joonistatud kaardiandmed on litsentsiga {b|CC BY-SA 3.0}.', 'The code is under the {a|MIT licence}: free to use as long as the copyright notice stays. The map data traced from the 1929 plan is under {b|CC BY-SA 3.0}.'], { a: 'LICENSE', b: 'https://creativecommons.org/licenses/by-sa/3.0/' }];

  const UI = { button: ['Mängust, allikatest ja litsentsidest', 'About, sources and licences'], title: ['Sellest mängust', 'About this game'], close: ['Sulge', 'Close'], newTab: ['Lingid avanevad uuel vahelehel.', 'Links open in a new tab.'] };

  const WHAT = { head: ['Mis see on?', 'What is this?'], text: [
    ['Ralli, mida kunagi ei toimunud, 1939. aasta suve Narvas. Neli katset viib läbi vanalinna, Hermanni linnuse ja Jaanilinna vahelt üle jõe, Joaorgu ning Kreenholmi vabrikute ja jugade juurde.',
      'A rally that never happened, in the Narva of summer 1939. Four stages lead through the Old Town, between Hermann Castle and Ivangorod over the river, to Joaorg, and out to the Kreenholm mills and the waterfalls.'],
    ['Tänavad on joonistatud 1929. aasta linnaplaani järgi. Üle kahekümne hoone on tehtud vanade fotode või kirjelduste põhjal. Enamik ülejäänud maju on välja mõeldud, kuid Narvale omast laadi. Hoonete värvid on enamasti oletus, sest vanad fotod on mustvalged.',
      'The streets are traced from the city plan of 1929. More than twenty buildings follow old photos or descriptions. Most other houses are invented, in styles that suit Narva. Most colours of buildings are guesses, because the old photos are black and white.']] };

  const KNOWN = { head: ['Mida teame ja mida oletame', 'What is known and what is guessed'], cols: [['Teema', 'Theme'], ['Teada', 'Known'], ['Oletatud või välja mõeldud', 'Guessed or invented']], rows: [
    [['Tänavavõrk', 'Street plan'],
      ['Tänavad, jõgi ja linnuste piirjooned on 1929. aasta plaanilt, mõõtkava plaani enda mõõdujoonelt.', 'Streets, river and castle outlines come from the 1929 plan, scaled from its own scale bar.'],
      ['Kõrgused on võetud tänapäeva maapinnast ja parandatud 1939. aasta järgi. Osa parandusi on oletuslikud. Jaanilinna, Kreenholmi saare ja jõe idakalda kõrgused on hinnangulised. Tänavate laiust on sõitmiseks kohandatud. Mõni tänavanimi võib olla vales kohas.', 'Heights come from today’s ground, corrected for 1939. Some of the corrections are guesses. Heights in Ivangorod, on the Kreenholm island and on the east bank are estimates. Street widths are adjusted for driving. A few street names may be in the wrong place.']],
    [['Tähtsamad hooned', 'Key buildings'],
      ['Raekoda, börs, vaekoda, vana apteek, Poorteni maja, kirikud ja teised: asukoht plaani või aadressi, kuju fotode, joonise või kirjelduse järgi.', 'Town Hall, Exchange, Weigh House, Old Pharmacy, Poorten house, churches and others: place from the plan or address, shape from photos, a drawing or a description.'],
      ['Värvid, suur osa mõõtudest ning küljed, mida ühelgi leitud fotol pole näha. Mõnest majast leidus foto ainult ühest osast, näiteks portaalist.', 'Colours, many of the sizes, and sides that no photo we found shows. For some houses only a part was seen, such as the portal.']],
    [['Tavalised majad', 'Ordinary houses'],
      ['Kivimajade üldine laad on Narva fotodelt.', 'The general style of the stone houses follows photos of Narva.'],
      ['Üksikud majad on välja mõeldud. Puitmajade eeskujud on teistest Eesti linnadest.', 'The individual houses are invented. The wooden ones borrow from other Estonian towns.']],
    [['Linnused', 'Castles'],
      ['Piirjooned plaanilt. Hermanni linnuse tiivad, hoov ja tornid ning Jaanilinna ümartornid ja müürid kirjelduste ja fotode järgi.', 'Outlines from the plan. The wings, courtyard and towers of Hermann Castle, and the round towers and walls of Ivangorod, follow descriptions and photos.'],
      ['Akende kohad, müüride kõrgus ja hoovihooned. Jaanilinna tornide suurus ja paigutus on ligikaudne.', 'Window positions, wall heights and yard buildings. The size and order of the Ivangorod towers are approximate.']],
    [['Maanteesild', 'Road bridge'],
      ['1920. aastate fotodel on puitkaared kivisammastel, jäälõhkujad, pikilaudadest tee, heledad raudpiirded ja obeliskid.', 'Photos of the 1920s show timber arches on stone piers, icebreakers, lengthwise planks, pale iron railings and obelisks.'],
      ['Mõõdud, viis ava ja värvid. Samuti see, et laudtee oli 1939. aastal veel alles.', 'The measures, the five spans and the colours. Also that the planks were still there in 1939.']],
    [['Sillutis', 'Paving'],
      ['Enamik tänavaid oli munakivi- või lõhutud kivist sillutisega ja auklik. Mitme tänava sillutis on fotodelt teada.', 'Most streets were cobbles or split stone, with potholes. Photos show the surface of several streets.'],
      ['Ülejäänud tänavate kate, kivide värv, parandused ja augud.', 'The surface of the other streets, stone colours, repairs and potholes.']],
    [['Puud ja hoovid', 'Trees and yards'],
      ['Fotodel on näha puid bastionidel ja Jaanilinna kaldal, hoovimüüre, väravaid ja plankaedu.', 'Photos show trees on the bastions and on the Ivangorod bank, yard walls, gates and board fences.'],
      ['Enamiku puude kohad ja liigid, linnuseesine aed ning see, mis hoovides seisis: kuurid, puuriidad, kaevud ja peenrad.', 'The place and kind of most trees, the garden before the castle, and what stood in the yards: sheds, firewood, wells and vegetable beds.']],
    [['Kreenholm ja joad', 'Kreenholm and the falls'],
      ['Vabrikute, asula ja jugade kohad on plaanilt. Kuju on 1920.–30. aastate fotodelt, tellis ja paekivi säilinud hoonete uuematelt fotodelt.', 'Mills, settlement and falls stand where the plan has them. Shapes follow photos of the 1920s and 30s; brick and limestone follow modern photos of surviving buildings.'],
      ['Täpsed värvid, akende arv, enamik korstnaid, kraam vabrikuhoovides, kaks ühendusteed ja jugade veehulk.', 'Exact colours, window counts, most chimneys, the goods in the works yards, two linking roads, and how much water ran over the falls.']],
    [['Raudtee', 'Railway'],
      ['Liin, ülesõit, sild ja jaam on plaanil. Silla kaarjas teraskuju on postkaartidelt.', 'Line, level crossing, bridge and station are on the plan. The curved steel bridge is known from postcards.'],
      ['Jaamahoone välimus, signaalid ja rong.', 'The look of the station, the signals and the train.']],
    [['Inimesed', 'People'],
      ['Peetri turg oli olemas ja 1927. aasta kirjeldus räägib, mida kus müüdi.', 'Peter’s market was real, and a description of 1927 tells what was sold where.'],
      ['Kõik inimesed, hobuvankrid, paadid ja pargitud autod.', 'All people, horse carts, boats and parked cars.']],
    [['Sildid ja kioskid', 'Signs and kiosks'],
      ['Paljude poodide, kinode ja hotellide nimed ja aadressid, enamasti 1920. aastatest. Kolm ajalehekioskit aastast 1928.', 'Names and addresses of many shops, cinemas and hotels, mostly from the 1920s. Three newspaper kiosks of 1928.'],
      ['Et need ärid 1939. aastal veel tegutsesid. Siltide kiri ja värvid, kõik plakatid ja kaksteist naljasilti, näiteks „J. Kukk, kanad ja munad“.', 'That these businesses still traded in 1939. Lettering and colours, all posters, and twelve joke signs, such as “J. Kukk”, Mr Rooster, who sells hens and eggs.']],
    [['Helid', 'Sounds'],
      ['Kirikud, kust kellad kostavad, on plaanil.', 'The churches the bells ring from are on the plan.'],
      ['Kõik helid on arvutatud, salvestusi pole. Kellade toonid ja ajad, sepikoda, turuhääled ja publik on oletus.', 'All sounds are computed; there are no recordings. The notes and times of the bells, the smithy, the market and the crowd are guesses.']],
    [['Autod ja ralli', 'Cars and the rally'],
      ['Suur sedaan on üldjoontes 1930. aastate lõpu auto. DKW F8 (1939) on päris mudel: mootor, võimsus, kaal ja esivedu on teada.', 'The big saloon is a car of the late 1930s in general. The DKW F8 (1939) is a real model: engine, power, weight and front-wheel drive are known.'],
      ['Ralli on välja mõeldud. Suure sedaani kaal, mootor ja käigud on tüüpilised väärtused, mitte mõõdetud. DKW ülekanded, vedrustus ja pidamine on oletus. Kas mõni F8 Narvas sõitis, ei ole teada.', 'The rally is fictional. Weight, engine and gears of the big saloon are typical values, not measured ones. Gear ratios, springs and grip of the DKW are guesses. Whether an F8 was ever driven in Narva is not known.']],
    [['Ilm ja valgus', 'Weather and light'],
      ['', ''],
      ['Ilm ei järgi ühtki kindlat päeva. Talv on lisatud lõbu pärast. Tänavalaternate kohad ja kuju on oletus.', 'The weather is of no particular day. Winter is an extra. The places and shape of the street lamps are guesses.']]] };

  const PLAN_URL = 'https://commons.wikimedia.org/wiki/File:Narva_linna_plaan,_1929.jpg', et = (p) => 'https://et.wikipedia.org/wiki/' + p, en = (p) => 'https://en.wikipedia.org/wiki/' + p, cat = (p) => 'https://commons.wikimedia.org/wiki/Category:' + p, ut = (n) => 'https://hdl.handle.net/10062/' + n, mus = (n) => 'https://narvamuuseum.ee/en/muuseum/historical-blog/novosti-' + n + '/', bit = (p) => 'https://dspace.ut.ee/bitstreams/' + p + '/download';
  // Each link: [text, address], then 1 when it belongs to the same archive or site as the one before. All were opened and answered on 25 December 2026.
  const SOURCES = { head: ['Allikad', 'Sources'], text: ['Mängus endas pole ühtki fotot ega teksti nendest allikatest.', 'The game itself contains no photos or text from these sources.'], groups: [
    [['Kaart', 'Map'], [[['F. Kabanov, „Narva linna plaan“, 1929', 'F. Kabanov, “Narva linna plaan” (plan of Narva), 1929'], PLAN_URL], [['Kõrgusandmed (X-GIS, väljavõte 25.12.2026): Maa- ja Ruumiamet, avaandmete litsents', 'Elevation data (X-GIS, extracted 25.12.2026): Republic of Estonia Land and Spatial Development Board, open data licence'], 'https://geoportaal.maaruum.ee/opendata-licence'], [['OpenStreetMap: säilinud hooned Kreenholmis ja Joaorus', 'OpenStreetMap: surviving buildings in Kreenholm and Joaorg'], 'https://www.openstreetmap.org/copyright']]],
    [['Fotokogud', 'Photo archives'], [
      [['Wikimedia Commons: vanalinn', 'Wikimedia Commons: Old Town'], cat('Old_Town_(Narva)')], [['Rüütli tänav', 'Rüütli street'], cat('R%C3%BC%C3%BCtli_t%C3%A4nav_(Narva)'), 1], [['Raekoja plats', 'Town Hall square'], cat('Town_Hall_Square_(Narva)'), 1], [['Kreenholm', 'Kreenholm'], 'https://commons.wikimedia.org/w/index.php?search=Kreenholmi&ns6=1', 1],
      [['Tartu Ülikool: Poorteni maja joonis', 'University of Tartu: drawing of the Poorten house'], 'https://dspace.ut.ee/handle/10062/35928'], [['vana apteek (JPG)', 'Old Pharmacy (JPG)'], bit('3b0946c4-eb4d-464c-a525-afa1d65d6287'), 1], [['gümnaasium', 'grammar school'], ut(35798), 1], [['Schrammi maja', 'Schramm’s house'], ut(35838), 1], [['Hoffmanni maja', 'Hoffmann’s house'], ut(35852), 1], [['vaestemaja', 'poorhouse'], ut(35920), 1], [['Pärsia maja', 'Persian house'], ut(35937), 1], [['Brüningi maja', 'Brüning’s house'], ut(35942), 1], [['Suur 20', 'Suur 20'], ut(36458), 1], [['puitsild', 'timber bridge'], ut(36491), 1], [['Hartmanni maja', 'Hartmann’s house'], ut(37130), 1], [['Fonne maja', 'Fonne’s house'], ut(37133), 1], [['juga ja Joala vabrik', 'waterfall and Joala mill'], ut(69299), 1],
      [['DIGAR: raudteesilla postkaart', 'DIGAR: postcard of the railway bridge'], 'https://digar.ee/arhiiv/en/graphics/1482'], [['Kreenholmi aerofoto, 1930. aastad', 'Aerial photo of Kreenholm, 1930s'], 'https://tellis.ucoz.ru/2021/keenh.jpg']]],
    [['Raamatud ja artiklid', 'Books and articles'], [
      [['O. Burdakova ja J. Nõmm, Suur tänav, „Mäetagused“ 92 (PDF)', 'O. Burdakova and J. Nõmm on Suur street, “Mäetagused” 92 (PDF)'], 'https://www.folklore.ee/tagused/nr92/burdakova_nomm.pdf'], [['samad autorid, väljakud, „Mäetagused“ 93 (PDF)', 'the same authors on the squares, “Mäetagused” 93 (PDF)'], 'https://www.folklore.ee/tagused/nr93/burdakova_nomm.pdf'],
      [['Kreenholmi vabriku ajalugu, aastata (PDF, 23 MB)', 'History of the Kreenholm works, undated (PDF, 23 MB)'], bit('8c53c7a1-c689-4f93-ad6e-1303233bdeaf')], [['Kreenholmi raamat, 1957 (PDF, 218 MB)', 'Book on Kreenholm, 1957 (PDF, 218 MB)'], bit('de1a5a1b-2bc8-4b22-b7c6-d5d5922424b1')], [['Uurimus Eesti puidust üürimajadest', 'Study of wooden tenements in Estonia'], 'https://journals.vilniustech.lt/index.php/JAU/article/view/5620']]],
    [['Muuseum ja makett', 'Museum and scale model'], [
      [['Fjodor Šantsõni vana Narva makett, Narva Muuseum', 'Fjodor Šantsõn’s model of old Narva, Narva Museum'], 'https://narvamuuseum.ee/est/muuseum/vana-narva-makett/'], [['ERR maketi näitusest', 'ERR on the exhibition of the model'], 'https://news.err.ee/1608985904'], [['Narva Muuseumi ajalooblogi: gümnaasium', 'Narva Museum’s history blog: grammar school'], mus(33550)], [['sild', 'bridge'], mus(33551), 1], [['Hahni trepp', 'Hahn’s staircase'], mus(33559), 1]]],
    [['Veebilehed', 'Websites'], [
      [['Vikipeedia: vanalinn', 'Estonian Wikipedia: Old Town'], et('Narva_vanalinn')], [['Rüütli tänav', 'Rüütli street'], et('R%C3%BC%C3%BCtli_t%C3%A4nav_(Narva)'), 1], [['Issanda Muutmise peakirik', 'Transfiguration cathedral'], et('Narva_Issanda_Muutmise_peakirik'), 1], [['Jaani kirik', 'St John’s church'], et('Narva_Jaani_kirik'), 1], [['Portaeuse maja', 'Portaeus house'], et('Jakob_Portaeusi_maja'), 1], [['Pimeaed', 'Pimeaed park'], et('Pimeaed'), 1], [['Narva juga', 'Narva falls'], et('Narva_juga'), 1], [['raudteejaam', 'railway station'], et('Narva_raudteejaam'), 1],
      [['Ingliskeelne Vikipeedia: Hermanni linnus', 'Wikipedia: Hermann Castle'], en('Hermann_Castle')], [['Jaanilinna kindlus', 'Ivangorod Fortress'], en('Ivangorod_Fortress'), 1], [['Kreenholmi manufaktuur', 'Kreenholm company'], en('Kreenholm_Manufacturing_Company'), 1],
      [['Medieval Heritage: Hermanni linnus', 'Medieval Heritage: Hermann Castle'], 'https://medievalheritage.eu/en/main-page/heritage/estonia/narva-hermann-castle/'], [['Northern Fortress: Jaanilinn', 'Northern Fortress: Ivangorod'], 'https://www.nortfort.ru/ivangorod/index_e/'], [['Kreenholmi teemarada, Visit Narva', 'Kreenholm tour, Visit Narva'], 'https://qr.visitnarva.ee'], [['History Files: Eesti majad', 'History Files: houses of Estonia'], 'https://www.historyfiles.co.uk/FeaturesEurope/HousesEstonia/HousesEstonia2022_01.html'], [['ArrivalGuides: Kalamaja', 'ArrivalGuides: Kalamaja'], 'https://www.arrivalguides.com/en/Travelguide/TALLINN/thecity/kalamaja-32309']]]] };

  // {a|text} in a text is a link to the address of that letter.
  const CREDITS = { head: ['Tänud ja litsentsid', 'Credits and licences'], items: [
    [['1929. aasta plaan', 'The 1929 plan'],
      ['{a|„Narva linna plaan, 1929“}, autor F. Kabanov, Picasa veebialbumisse üles laadinud Ilia, Wikimedia Commonsi kaudu, litsents {b|CC BY-SA 3.0}. Muudatused: tänavad, jõgi ja hoonete kohad on plaanilt käsitsi maha joonistatud ja ruumiliseks mudeliks tehtud. Plaani autor ega üleslaadija pole mänguga seotud.',
        '{a|“Narva linna plaan, 1929”} by F. Kabanov, uploaded to Picasa Web Albums by Ilia, via Wikimedia Commons, licensed {b|CC BY-SA 3.0}. Changes: the streets, the river and the places of buildings are traced from it by hand and turned into a 3D model. Neither the author nor the uploader has any part in this game.'], { a: PLAN_URL, b: 'https://creativecommons.org/licenses/by-sa/3.0/' }],
    [['Kaardiandmed', 'Map data'],
      ['Säilinud hoonete kohti ja mõõte Kreenholmis ja Joaorus on võetud OpenStreetMapist või sellega võrreldud. {a|© OpenStreetMapi kaastöölised}, ODbL.', 'Places and sizes of surviving buildings in Kreenholm and Joaorg were taken from or checked against OpenStreetMap. {a|© OpenStreetMap contributors}, ODbL.'], { a: 'https://www.openstreetmap.org/copyright' }],
    [['three.js (r188)', 'three.js (r188)'],
      ['Joonistab pildi. © 2010–2026 three.js authors. MIT litsents: {b|litsentsi tekst}, {a|threejs.org}.', 'Draws the picture. © 2010–2026 three.js authors. MIT licence: {b|licence text}, {a|threejs.org}.'], { a: 'https://threejs.org', b: 'vendor/three.LICENSE' }],
    [['Jolt Physics (1.1.2)', 'Jolt Physics (1.1.2)'],
      ['Arvutab kokkupõrkeid. © 2022–2024 Jorrit Rouwe. MIT litsents: {b|litsentsi tekst}, {a|JoltPhysics.js}.', 'Works out collisions. © 2022–2024 Jorrit Rouwe. MIT licence: {b|licence text}, {a|JoltPhysics.js}.'], { a: 'https://github.com/jrouwe/JoltPhysics.js', b: 'vendor/jolt.LICENSE' }]],
    own: ['Mängu enda litsents', 'Licence of the game itself'] };

  const CSS = `#aboutbtn{font-size:16px;padding:8px 16px;background:#efe3c6e6}
#aboutpage{width:min(980px,94vw);height:min(860px,92vh);height:min(860px,92dvh);max-width:none;max-height:none;margin:auto;padding:0;border:0;color:var(--ink);overflow:hidden}#aboutpage[open]{display:flex;flex-direction:column}#aboutpage::backdrop{background:#2b201888}
#aboutpage header{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:18px 34px 14px;border-bottom:1.5px solid var(--ink)}#aboutpage h2{font:400 38px/1 var(--num);color:var(--red);margin:0}#aboutpage header button{padding:8px 20px;font-size:17px}
#aboutbody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-color:#8a7658 #e2d3b0;padding:6px 34px 34px;font-size:17px;line-height:1.45}#aboutbody:focus-visible,#aboutbody a:focus-visible{outline:3px solid var(--blue);outline-offset:-3px}#aboutbody a:focus-visible{outline-offset:2px}
#aboutbody h3{font:400 28px/1.1 var(--num);margin:28px 0 8px}#aboutbody p{max-width:70ch;margin:0 0 10px}#aboutbody a{color:var(--blue);text-underline-offset:2px;overflow-wrap:anywhere}#aboutbody a:hover{color:var(--red)}
#aboutbody table{border-collapse:collapse;width:100%;font-size:16px}#aboutbody :is(th,td){text-align:left;vertical-align:top;padding:9px 16px 9px 0;border-top:1px solid #2b201844}#aboutbody thead th{border-top:0;border-bottom:1.5px solid var(--ink);font-weight:400;font-style:italic;color:#5c4a37}#aboutbody tbody th{width:17%}#aboutbody td{width:41.5%}
#aboutbody dl{margin:0}#aboutbody dt{font-weight:700;margin-top:12px}#aboutbody dd{margin:2px 0 0;max-width:78ch}#aboutbody dd ul{margin:0;padding:0;list-style:none}#aboutbody li{margin:0 0 5px}
@media(max-width:700px){#aboutpage{width:100vw;height:100vh;height:100dvh}#aboutpage header{padding:12px 18px}#aboutpage h2{font-size:29px}#aboutpage header button{min-height:44px}#aboutbody{padding:2px 18px 28px}#aboutbody :is(table,tbody,tr,th,td){display:block;width:auto!important}#aboutbody thead{display:none}#aboutbody tr{border-top:1px solid #2b201866;padding:10px 0}#aboutbody tbody :is(th,td){border:0;padding:0 0 5px}#aboutbody tbody th{font-size:18px}#aboutbody td::before{content:attr(data-h) ": ";font-style:italic;color:#5c4a37}#aboutbody td:empty{display:none}#aboutbody li{line-height:1.9;margin:0 0 8px}}`;

  const lang = () => document.documentElement.lang === 'et' ? 0 : 1, t = (p) => typeof p === 'string' ? p : p[lang()], link = (url, text) => `<a href="${url.replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${text}</a>`, h3 = (p) => `<h3>${t(p)}</h3>`, item = ([text, url, same], i) => { const m = t(text).match(/^(.+?: )?(.+)$/); return (same ? ', ' : (i ? '</li>' : '') + '<li>' + (m[1] || '')) + link(url, m[2]); };
  const style = document.createElement('style'), box = document.createElement('dialog'), btn = document.getElementById('aboutbtn'); style.textContent = CSS; document.head.append(style); box.id = 'aboutpage'; box.className = 'paper'; box.setAttribute('aria-labelledby', 'abouttitle'); document.body.append(box);

  function html() {
    const cols = KNOWN.cols.map(t);
    return `<header><h2 id="abouttitle">${t(UI.title)}</h2><button class="plain">${t(UI.close)}</button></header><div id="aboutbody" tabindex="0" role="region" aria-labelledby="abouttitle" autofocus>`
      + h3(WHAT.head) + WHAT.text.map(p => `<p>${t(p)}</p>`).join('')
      + h3(KNOWN.head) + `<table><thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${KNOWN.rows.map(([a, b, c]) => `<tr><th scope="row">${t(a)}</th><td data-h="${cols[1]}">${t(b)}</td><td data-h="${cols[2]}">${t(c)}</td></tr>`).join('')}</tbody></table>`
      + h3(SOURCES.head) + `<p>${t(SOURCES.text)} ${t(UI.newTab)}</p><dl>${SOURCES.groups.map(([name, list]) => `<dt>${t(name)}</dt><dd><ul>${list.map(item).join('')}</ul></dd>`).join('')}</dl>`
      + h3(CREDITS.head) + `<dl>${(GAME_LICENCE ? [...CREDITS.items, [CREDITS.own, ...GAME_LICENCE]] : CREDITS.items).map(([name, text, urls]) => `<dt>${t(name)}</dt><dd>${t(text).replace(/\{(\w)\|([^}]+)\}/g, (_, k, s) => link(urls[k], s))}</dd>`).join('')}</dl></div>`;
  }
  // The language switch only has to set <html lang> and call NR.about.refresh().
  function refresh() { btn.textContent = t(UI.button); if (box.open) { const y = box.lastChild ? box.lastChild.scrollTop : 0; box.innerHTML = html(); box.querySelector('button').onclick = () => box.close(); box.lastChild.focus(); box.lastChild.scrollTop = y; } }
  function open() { if (!box.open) { box.textContent = ''; box.showModal(); refresh(); } }
  btn.onclick = open; box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // a click beside the page closes it
  addEventListener('keydown', (e) => { if (box.open) e.stopPropagation(); }, true); // the game must not see these keys: it would start a stage or stop the arrows from scrolling
  NR.about = { open, refresh, close: () => box.close(), text: { UI, WHAT, KNOWN, SOURCES, CREDITS, GAME_LICENCE } }; // text: for the test
  refresh();
})();
