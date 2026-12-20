const fs = require('node:fs')
const path = require('node:path')

const dataDirectory = path.resolve(__dirname, '../src/data')

const translations = {
  'physics-cosmos': ['Fizyka i kosmos', 'Physics and Cosmos'],
  'life-medicine': ['Życie i medycyna', 'Life and Medicine'],
  chemistry: ['Chemia i materiały', 'Chemistry and Materials'],
  'tech-computing': ['Technologia i informatyka', 'Technology and Computing'],
  space: ['Eksploracja kosmosu', 'Space Exploration'],
  ART: ['Sztuka świata', 'World Art'],
  'poland-1939': ['Polska 1939–1945', 'Poland 1939–1945'],
  'western-europe': ['Front zachodni', 'Western Front'],
  'eastern-front': ['Front wschodni', 'Eastern Front'],
  pacific: ['Pacyfik i Azja', 'Pacific and Asia'],
  'med-africa': ['Morze Śródziemne i Afryka', 'Mediterranean and Africa'],
  'holocaust-crimes': ['Holokaust i zbrodnie', 'Holocaust and Atrocities'],
  diplomacy: ['Dyplomacja i polityka', 'Diplomacy and Politics'],
  'sea-air': ['Wojna morska i lotnicza', 'Naval and Air War'],
  'poland-modern': ['Polska 1918–dziś', 'Poland 1918–present'],
}

function commonsMedia(id, filename, captionPl, captionEn, author, license, sourcePage) {
  const pageName = filename.replace(/ /g, '_')
  return {
    id,
    type: 'remote',
    filename,
    mimeType: 'image/jpeg',
    caption: captionEn,
    captionPl,
    captionEn,
    author,
    credit: author,
    license,
    sourcePageUrl: sourcePage || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(pageName)}`,
    url: `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(filename)}`,
    sortOrder: 0,
    isPrimary: true,
  }
}

function enrich(fileName, metadata, trackMedia, eventMedia, eventTitles) {
  const filePath = path.join(dataDirectory, fileName)
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  Object.assign(data, metadata)

  data.project.titlePl = metadata.projectTitlePl
  data.project.titleEn = metadata.projectTitleEn
  for (const track of data.project.tracks) {
    const [titlePl, titleEn] = translations[track.id] || [track.title, track.title]
    track.titlePl = titlePl
    track.titleEn = titleEn
  }
  for (const [trackId, eventId] of Object.entries(eventMedia)) {
    const track = data.project.tracks.find((item) => item.id === trackId)
    const event = track?.events.find((item) => item.id === eventId)
    if (event) event.mediaIds = [`commons-${trackId}`]
  }
  for (const [eventId, titles] of Object.entries(eventTitles || {})) {
    for (const track of data.project.tracks) {
      const event = track.events.find((item) => item.id === eventId)
      if (event) {
        event.titlePl = titles[0]
        event.titleEn = titles[1]
      }
    }
  }
  data.media = trackMedia
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`)
}

enrich(
  'showcase-discoveries.json',
  {
    topicPl: 'Odkrycia',
    topicEn: 'Discoveries',
    periodPl: 'ok. 250 p.n.e.–dziś',
    periodEn: 'c. 250 BCE–present',
    scopePl: 'Najważniejsze odkrycia naukowe, medyczne, chemiczne i technologiczne w dziejach ludzkości.',
    scopeEn: 'Major scientific, medical, chemical and technological breakthroughs across human history.',
    projectTitlePl: 'Największe odkrycia ludzkości',
    projectTitleEn: 'Humanity’s Greatest Discoveries',
  },
  [
    commonsMedia('commons-physics-cosmos', 'PSM_V78_D331_The_solar_system_as_conceived_by_copernicus.png', 'Schemat układu słonecznego według Kopernika', 'Solar system as conceived by Copernicus', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-life-medicine', 'DNA_Double_Helix.png', 'Podwójna helisa DNA', 'DNA double helix', 'Apers0n', 'Public domain'),
    commonsMedia('commons-chemistry', 'Periodic_table_large.png', 'Układ okresowy pierwiastków', 'Periodic table', 'Wikimedia Commons contributors', 'CC0 / Public domain'),
    commonsMedia('commons-tech-computing', 'First_transistor.jpg', 'Pierwszy tranzystor', 'The first transistor', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-space', 'Sputnik_asm.jpg', 'Replika Sputnika 1', 'Sputnik 1 replica', 'Wikimedia Commons contributors', 'CC BY-SA 3.0'),
  ],
  {
    'physics-cosmos': 'copernicus',
    'life-medicine': 'dna',
    chemistry: 'periodic',
    'tech-computing': 'transistor',
    space: 'sputnik',
  },
  {},
)

enrich(
  'showcase-music-art.json',
  {
    topicPl: 'Muzyka i sztuka',
    topicEn: 'Music and art',
    periodPl: 'ok. 1700 p.n.e.–dziś',
    periodEn: 'c. 1700 BCE–present',
    scopePl: 'Przegląd sztuk wizualnych, muzyki klasycznej, opery i teatru.',
    scopeEn: 'A broad starting line across visual art, classical music, opera and stage works.',
    projectTitlePl: 'Muzyka i sztuka — największe dzieła ludzkości',
    projectTitleEn: 'Music and Art — Humanity’s Greatest Works',
  },
  [
    commonsMedia('commons-ART', 'Mona_Lisa,_by_L._da_Vinci,_from_C2RMF_retouched.jpg', 'Mona Lisa — Leonardo da Vinci', 'Mona Lisa — Leonardo da Vinci', 'Wikimedia Commons contributors', 'Public domain'),
  ],
  { ART: 'mona-lisa' },
  {
    'mona-lisa': ['Mona Lisa', 'Mona Lisa'],
    parthenon: ['Partenon', 'Parthenon'],
    'last-supper': ['Ostatnia Wieczerza', 'The Last Supper'],
  },
)

enrich(
  'showcase-world-wars.json',
  {
    topicPl: 'Wojny światowe',
    topicEn: 'World wars',
    periodPl: '1939–1945',
    periodEn: '1939–1945',
    scopePl: 'Porównanie II wojny światowej — państwa, fronty, dyplomacja i zbrodnie.',
    scopeEn: 'A focused comparison of the Second World War across countries, fronts, diplomacy and atrocities.',
    projectTitlePl: 'II wojna światowa 1939–1945',
    projectTitleEn: 'World War II 1939–1945',
  },
  [
    commonsMedia('commons-poland-1939', '00565_Westerplatte_barrakcks_basement.jpg', 'Piwnica wartowni na Westerplatte', 'Westerplatte barracks basement', 'Virtual-Pano', 'CC BY-SA 4.0'),
    commonsMedia('commons-western-europe', 'Into_the_Jaws_of_Death_23-0455M_edit.jpg', 'Desant w Normandii', 'Normandy landings', 'US Coast Guard / Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-eastern-front', 'RIAN_archive_602161_Center_of_Stalingrad_after_liberation.jpg', 'Śródmieście Stalingradu po wyzwoleniu', 'Center of Stalingrad after liberation', 'RIA Novosti', 'Public domain'),
    commonsMedia('commons-pacific', 'USS_Arizona_After_Pearl_Harbor.jpg', 'USS Arizona po ataku na Pearl Harbor', 'USS Arizona after the Pearl Harbor attack', 'US Navy / Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-med-africa', 'Bundesarchiv_Bild_101I-785-0293-17,_Tobruk,_motorisierte_deutscher_Truppen.jpg', 'Niemieckie oddziały zmotoryzowane w Tobruku', 'German motorized troops in Tobruk', 'German Federal Archives', 'Public domain'),
    commonsMedia('commons-holocaust-crimes', 'Auschwitz_Liberated_January_1945.jpg', 'Wyzwolenie obozu Auschwitz', 'Liberation of Auschwitz', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-diplomacy', 'Yalta_Conference_(Churchill,_Roosevelt,_Stalin)_(B&W).jpg', 'Konferencja jałtańska — Wielka Trójka', 'Yalta Conference — The Big Three', 'US government photographer', 'Public domain'),
    commonsMedia('commons-sea-air', 'Battle_of_Britain.jpg', 'Piloci w czasie bitwy o Anglię', 'Pilots during the Battle of Britain', 'Imperial War Museum / Wikimedia Commons contributors', 'Public domain'),
  ],
  {
    'poland-1939': 'westerplatte',
    'western-europe': 'normandy',
    'eastern-front': 'stalingrad',
    pacific: 'pearl-harbor',
    'med-africa': 'el-alamein-2',
    'holocaust-crimes': 'auschwitz-liberation',
    diplomacy: 'yalta',
    'sea-air': 'battle-britain',
  },
  {},
)

enrich(
  'showcase-buildings.json',
  {
    topicPl: 'Nowoczesna historia Polski',
    topicEn: 'Modern history of Poland',
    periodPl: '1918–dziś',
    periodEn: '1918–present',
    scopePl: 'Najważniejsze wydarzenia polityczne, społeczne, gospodarcze i militarne Polski.',
    scopeEn: 'Major political, social, economic and military events in Poland.',
    projectTitlePl: 'Nowoczesna historia Polski 1918–dziś',
    projectTitleEn: 'Modern history of Poland 1918–present',
  },
  [
    commonsMedia('commons-poland-modern', 'Independence_March_2022_-_homophobic_banner.jpg', 'Marsz Niepodległości — współczesna Polska', 'Independence March — contemporary Poland', 'Tomasz Molina', 'CC BY-SA 4.0'),
  ],
  { 'poland-modern': 'ind' },
  {
    ind: ['Odzyskanie niepodległości', 'Regaining independence'],
    solidarity: ['Rejestracja „Solidarności”', 'Registration of “Solidarity”'],
  },
)
