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
  'showcase-ancient': ['Pismo i mechanika', 'Writing and Mechanics'],
  'showcase-industrial': ['Przemysł i transport', 'Industry and Transport'],
  'showcase-computing': ['Nowoczesne komputerowe', 'Modern Computing'],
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
    for (const event of track.events) {
      delete event.mediaIds
    }
  }
  for (const [trackId, eventIds] of Object.entries(eventMedia)) {
    const track = data.project.tracks.find((item) => item.id === trackId)
    if (eventIds && typeof eventIds === 'object' && !Array.isArray(eventIds)) {
      for (const [eventId, mediaIds] of Object.entries(eventIds)) {
        const event = track?.events.find((item) => item.id === eventId)
        if (event) event.mediaIds = Array.isArray(mediaIds) ? mediaIds : [mediaIds]
      }
    } else {
      const eventIdList = Array.isArray(eventIds) ? eventIds : [eventIds]
      for (const eventId of eventIdList) {
        const event = track?.events.find((item) => item.id === eventId)
        if (event) event.mediaIds = [`commons-${trackId}`]
      }
    }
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
    commonsMedia('commons-jupiter-moons', 'Jupiter_and_moons_from_Mars.jpg', 'Jowisz i jego księżyce', 'Jupiter and its moons', 'NASA / JPL', 'Public domain'),
    commonsMedia('commons-life-medicine', 'DNA_Double_Helix.png', 'Podwójna helisa DNA', 'DNA double helix', 'Apers0n', 'Public domain'),
    commonsMedia('commons-chemistry', 'Periodic_table_large.png', 'Układ okresowy pierwiastków', 'Periodic table', 'Wikimedia Commons contributors', 'CC0 / Public domain'),
    commonsMedia('commons-telephone', 'Northern_Electric_N415H_02.jpg', 'Historyczny telefon', 'Historical telephone', 'Wikimedia Commons contributors', 'CC BY-SA 4.0'),
    commonsMedia('commons-bulb', 'Edison_light_bulb_with_plate.jpg', 'Żarówka Thomasa Edisona', 'Thomas Edison light bulb', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-space', 'Sputnik_asm.jpg', 'Replika Sputnika 1', 'Sputnik 1 replica', 'Wikimedia Commons contributors', 'CC BY-SA 3.0'),
    commonsMedia('commons-gagarin', 'Gagarin_in_Sweden.jpg', 'Jurij Gagarin', 'Yuri Gagarin', 'Wikimedia Commons contributors', 'CC BY-SA 3.0'),
  ],
  {
    'physics-cosmos': {
      copernicus: ['commons-physics-cosmos'],
      'jupiter-moons': ['commons-jupiter-moons'],
    },
    'life-medicine': {
      dna: ['commons-life-medicine'],
    },
    chemistry: {
      periodic: ['commons-chemistry'],
    },
    'tech-computing': {
      telephone: ['commons-telephone'],
      bulb: ['commons-bulb'],
    },
    space: {
      sputnik: ['commons-space'],
      gagarin: ['commons-gagarin'],
    },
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
    commonsMedia('commons-parthenon', 'The_Parthenon_in_Athens.jpg', 'Partenon w Atenach', 'The Parthenon in Athens', 'Wikimedia Commons contributors', 'CC BY-SA 4.0'),
    commonsMedia('commons-last-supper', 'The_Last_Supper_-_Leonardo_Da_Vinci_-_High_Resolution_32x16.jpg', 'Ostatnia Wieczerza — Leonardo da Vinci', 'The Last Supper — Leonardo da Vinci', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-night-watch', 'The_Night_Watch_-_HD.jpg', 'Straż nocna — Rembrandt', 'The Night Watch — Rembrandt', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-taj-mahal', 'Taj_Mahal_in_March_2004.jpg', 'Taj Mahal', 'Taj Mahal', 'Wikimedia Commons contributors', 'CC BY-SA 3.0'),
    commonsMedia('commons-meninas', 'Las_Meninas,_by_Diego_Velázquez,_from_Prado_in_Google_Earth.jpg', 'Las Meninas — Diego Velázquez', 'Las Meninas — Diego Velázquez', 'Wikimedia Commons contributors', 'Public domain'),
  ],
  {
    ART: {
      parthenon: ['commons-parthenon'],
      'last-supper': ['commons-last-supper'],
      'night-watch': ['commons-night-watch'],
      'taj-mahal': ['commons-taj-mahal'],
      meninas: ['commons-meninas'],
    },
  },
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
    commonsMedia('commons-med-africa', 'Bundesarchiv_Bild_101I-785-0293-17,_Tobruk,_motorisierte_deutscher_Truppen.jpg', 'Niemieckie oddziały zmotoryzowane w Tobruku', 'German motorized troops in Tobruk', 'German Federal Archives', 'Public domain'),
    commonsMedia('commons-torch', 'Operation_Torch.jpg', 'Operacja Torch', 'Operation Torch', 'US government', 'Public domain'),
    commonsMedia('commons-holocaust-crimes', 'Auschwitz_Liberated_January_1945.jpg', 'Wyzwolenie obozu Auschwitz', 'Liberation of Auschwitz', 'Wikimedia Commons contributors', 'Public domain'),
    commonsMedia('commons-diplomacy', 'Yalta_Conference_(Churchill,_Roosevelt,_Stalin)_(B&W).jpg', 'Konferencja jałtańska — Wielka Trójka', 'Yalta Conference — The Big Three', 'US government photographer', 'Public domain'),
  ],
  {
    'poland-1939': {
      westerplatte: ['commons-poland-1939'],
    },
    'western-europe': {
      normandy: ['commons-western-europe'],
    },
    'eastern-front': {
      stalingrad: ['commons-eastern-front'],
    },
    pacific: {
    },
    'med-africa': {
      'el-alamein-2': ['commons-med-africa'],
    },
    'holocaust-crimes': {
      'auschwitz-liberation': ['commons-holocaust-crimes'],
    },
    diplomacy: {
      yalta: ['commons-diplomacy'],
    },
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
  {
    'poland-modern': {
      ind: ['commons-poland-modern'],
    },
  },
  {
    ind: ['Odzyskanie niepodległości', 'Regaining independence'],
    solidarity: ['Rejestracja „Solidarności”', 'Registration of “Solidarity”'],
  },
)

enrich(
  'showcase-tracks.json',
  {
    topicPl: 'Wynalazki',
    topicEn: 'Inventions',
    periodPl: 'ok. 3000 p.n.e.–dziś',
    periodEn: 'c. 3000 BCE–present',
    scopePl: 'Kamienie milowe wynalazków w piśmie, mechanice, energii, transportie i informatyce.',
    scopeEn: 'A focused timeline of milestones in writing, mechanics, energy, transport and computing.',
    projectTitlePl: 'Historia wynalazków',
    projectTitleEn: 'The History of Inventions',
  },
  [
  ],
  {},
  {},
)
