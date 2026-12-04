export type Page = 'discover' | 'myscene' | 'rooms' | 'music' | 'games' | 'lumi'

export type Movie = {
  id: number
  title: string
  year: string
  genre: string
  rating: string
  runtime: string
  poster: string
  backdrop: string
  description: string
  tag: string
  languageCode?: string
  languageName?: string
  accent?: string
  freeAvailable?: boolean
  freeProviders?: string[]
  watchLink?: string
}

export type LanguageOption = {
  iso_639_1: string
  english_name: string
  name: string
}

export type Track = {
  id: string
  title: string
  artist: string
  time: string
  seconds: number
  tone: 'rose' | 'gold' | 'blue' | 'pink'
  addedBy: string
}

export type QuizQuestion = {
  q: string
  opts: string[]
  answer: number
  why: string
  tag?: string
}

export type GameMode = 'trivia' | 'guess' | 'emoji' | 'connections'

export const defaultLanguages: LanguageOption[] = [
  { iso_639_1: 'en', english_name: 'English', name: 'English' },
  { iso_639_1: 'zh', english_name: 'Chinese', name: '中文' },
  { iso_639_1: 'ms', english_name: 'Malay', name: 'Bahasa Melayu' },
  { iso_639_1: 'ta', english_name: 'Tamil', name: 'தமிழ்' },
  { iso_639_1: 'ko', english_name: 'Korean', name: '한국어' },
  { iso_639_1: 'ja', english_name: 'Japanese', name: '日本語' },
  { iso_639_1: 'hi', english_name: 'Hindi', name: 'हिन्दी' },
]

export const sampleMovies: Movie[] = [
  {
    id: 1,
    title: 'Past Lives',
    year: '2023',
    genre: 'Romance · Drama',
    rating: '8.0',
    runtime: '1h 45m',
    poster: 'https://image.tmdb.org/t/p/w500/k3waqVXSnvCZWfJYNtdamTgTtTA.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/k3waqVXSnvCZWfJYNtdamTgTtTA.jpg',
    description: 'Two deeply connected childhood friends are wrested apart after one family emigrates from South Korea.',
    tag: 'THE FEEL-EVERYTHING PICK',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 2,
    title: 'Dune: Part Two',
    year: '2024',
    genre: 'Sci-fi · Adventure',
    rating: '8.5',
    runtime: '2h 46m',
    poster: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    description: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    tag: 'BIG SCREEN ENERGY',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 3,
    title: 'The Grand Budapest Hotel',
    year: '2014',
    genre: 'Comedy · Adventure',
    rating: '8.1',
    runtime: '1h 39m',
    poster: 'https://image.tmdb.org/t/p/w500/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg',
    description: 'A legendary concierge and his protégé become tangled in the theft of a priceless painting.',
    tag: 'A LITTLE WHIMSICAL',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 4,
    title: 'Spider-Man: Across the Spider-Verse',
    year: '2023',
    genre: 'Animation · Action',
    rating: '8.6',
    runtime: '2h 20m',
    poster: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    description: 'Miles Morales catapults across the multiverse, where he encounters a team of Spider-People.',
    tag: 'VISUAL FEAST',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 5,
    title: 'Everything Everywhere All at Once',
    year: '2022',
    genre: 'Sci-fi · Comedy',
    rating: '7.8',
    runtime: '2h 19m',
    poster: 'https://image.tmdb.org/t/p/w500/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg',
    description: 'An exhausted Chinese American woman is swept up in an insane adventure across the multiverse.',
    tag: 'CHAOS, BUT MAKE IT ART',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 6,
    title: 'Knives Out',
    year: '2019',
    genre: 'Mystery · Comedy',
    rating: '7.9',
    runtime: '2h 10m',
    poster: 'https://image.tmdb.org/t/p/w500/pThyQovXQrw2m0s9x82twj48Jq4.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w1280/pThyQovXQrw2m0s9x82twj48Jq4.jpg',
    description: 'A detective investigates the death of a patriarch at a wildly dysfunctional family gathering.',
    tag: 'PLOT TWIST CENTRAL',
    languageCode: 'en',
    languageName: 'English',
  },
  {
    id: 101,
    title: 'In the Mood for Love',
    year: '2000',
    genre: 'Romance · Drama',
    rating: '8.1',
    runtime: '1h 38m',
    poster: 'https://images.fandango.com/ImageRenderer/0/0/redesign/static/img/default_poster--dark-mode.png/0/images/masterrepository/Fandango/20832/in_the_mood_for_love.jpg',
    backdrop: 'https://images.fandango.com/ImageRenderer/0/0/redesign/static/img/default_poster--dark-mode.png/0/images/masterrepository/Fandango/20832/in_the_mood_for_love.jpg',
    description: 'Two neighbours in 1962 Hong Kong form an intimate bond after suspecting extramarital activities of their spouses.',
    tag: 'CHINESE CINEMA CLASSIC',
    languageCode: 'zh',
    languageName: 'Chinese',
    accent: '#7a2f3f',
  },
  {
    id: 102,
    title: 'Ne Zha',
    year: '2019',
    genre: 'Animation · Action',
    rating: '7.9',
    runtime: '1h 50m',
    poster: 'https://cmc-pictures.com/wp-content/uploads/2021/06/%E5%93%AA%E5%90%92-553x793-1.jpg',
    backdrop: 'https://cmc-pictures.com/wp-content/uploads/2021/06/%E5%93%AA%E5%90%92-553x793-1.jpg',
    description: 'Born with unique powers and feared as a demon, a rebellious boy fights against his own destiny to save his village.',
    tag: 'ANIMATED BLOCKBUSTER',
    languageCode: 'zh',
    languageName: 'Chinese',
    accent: '#8a4826',
  },
  {
    id: 103,
    title: 'Ola Bola',
    year: '2016',
    genre: 'Drama · Action',
    rating: '8.0',
    runtime: '1h 53m',
    poster: 'https://iluminasi.com/img/upload/ola-bola.jpg',
    backdrop: 'https://iluminasi.com/img/upload/ola-bola.jpg',
    description: 'A multicultural Malaysian football squad battles odds, division, and self-doubt on the road to the 1980 Olympics.',
    tag: 'MALAYSIAN CROWD-PLEASER',
    languageCode: 'ms',
    languageName: 'Malay',
    accent: '#2c5c4b',
  },
  {
    id: 104,
    title: 'Sepet',
    year: '2004',
    genre: 'Romance · Comedy',
    rating: '7.8',
    runtime: '1h 44m',
    poster: 'https://astrokentico.s3.amazonaws.com/rojakdaily/media/iylia/entertainment/sepet.jpg',
    backdrop: 'https://astrokentico.s3.amazonaws.com/rojakdaily/media/iylia/entertainment/sepet.jpg',
    description: 'A tender cross-cultural love story blooms between a Chinese VCD seller and a Malay schoolgirl in Ipoh.',
    tag: 'BELOVED MALAY CLASSIC',
    languageCode: 'ms',
    languageName: 'Malay',
    accent: '#544675',
  },
  {
    id: 105,
    title: 'Vikram',
    year: '2022',
    genre: 'Action · Thriller',
    rating: '8.3',
    runtime: '2h 55m',
    poster: 'https://www.behindwoods.com/uploads/629e0cb8ee0a2.jpeg',
    backdrop: 'https://www.behindwoods.com/uploads/629e0cb8ee0a2.jpeg',
    description: 'A black-ops investigator uncovers a ruthless syndicate while chasing masked vigilantes across Tamil Nadu.',
    tag: 'HIGH-OCTANE TAMIL THRILLER',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#7c5c24',
  },
  {
    id: 106,
    title: '96',
    year: '2018',
    genre: 'Romance · Drama',
    rating: '8.5',
    runtime: '2h 38m',
    poster: 'https://flxt.tmsimg.com/assets/p15911775_p_v8_ab.jpg',
    backdrop: 'https://flxt.tmsimg.com/assets/p15911775_p_v8_ab.jpg',
    description: 'Two high-school sweethearts reunite after twenty-two years at their class reunion for one unforgettable night.',
    tag: 'PURE TAMIL NOSTALGIA',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#2c4f6b',
  },
  {
    id: 107,
    title: 'Better Days',
    year: '2019',
    genre: 'Drama · Romance',
    rating: '8.2',
    runtime: '2h 15m',
    poster: 'https://onemoviefiveviews.files.wordpress.com/2021/04/better-days-poster.jpg',
    backdrop: 'https://onemoviefiveviews.files.wordpress.com/2021/04/better-days-poster.jpg',
    description: 'A bullied student and a streetwise young man form an unexpected bond while navigating pressure and uncertainty.',
    tag: 'CHINESE COMING-OF-AGE DRAMA',
    languageCode: 'zh',
    languageName: 'Chinese',
    accent: '#344b5c',
  },
  {
    id: 108,
    title: 'Hero',
    year: '2002',
    genre: 'Action · Drama',
    rating: '7.9',
    runtime: '1h 39m',
    poster: 'https://i.imgur.com/rV5o8ki.jpg',
    backdrop: 'https://i.imgur.com/rV5o8ki.jpg',
    description: 'A warrior recounts how he came to confront a powerful ruler in ancient China.',
    tag: 'WUXIA CINEMA CLASSIC',
    languageCode: 'zh',
    languageName: 'Chinese',
    accent: '#78352f',
  },
  {
    id: 109,
    title: 'Mat Kilau',
    year: '2022',
    genre: 'Action · History',
    rating: '6.5',
    runtime: '1h 57m',
    poster: 'https://static.titlovi.com/img/0310/310377-tt11347146.jpg',
    backdrop: 'https://static.titlovi.com/img/0310/310377-tt11347146.jpg',
    description: 'A group of local fighters resist colonial rule in Pahang in the late nineteenth century.',
    tag: 'MALAYSIAN HISTORICAL EPIC',
    languageCode: 'ms',
    languageName: 'Malay',
    accent: '#73533a',
  },
  {
    id: 110,
    title: 'Munafik',
    year: '2016',
    genre: 'Horror · Thriller',
    rating: '6.3',
    runtime: '1h 38m',
    poster: 'https://cdns.klimg.com/kapanlagi.com/p/munafik2015jpg1.jpg',
    backdrop: 'https://cdns.klimg.com/kapanlagi.com/p/munafik2015jpg1.jpg',
    description: 'A religious healer struggles with grief while confronting a disturbing case in his village.',
    tag: 'MALAY SUPERNATURAL THRILLER',
    languageCode: 'ms',
    languageName: 'Malay',
    accent: '#4c3438',
  },
  {
    id: 111,
    title: 'Super Deluxe',
    year: '2019',
    genre: 'Drama · Comedy',
    rating: '7.7',
    runtime: '2h 56m',
    poster: 'https://m.media-amazon.com/images/M/MV5BYWFjYmVhZWYtYTQzOS00ZjczLWE4ZGUtYjBkNzVlMmEzMDg3XkEyXkFqcGc%40._V1_.jpg',
    backdrop: 'https://m.media-amazon.com/images/M/MV5BYWFjYmVhZWYtYTQzOS00ZjczLWE4ZGUtYjBkNzVlMmEzMDg3XkEyXkFqcGc%40._V1_.jpg',
    description: 'Several seemingly unrelated lives collide over one unpredictable day in Chennai.',
    tag: 'BOLD TAMIL ENSEMBLE FILM',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#356d70',
  },
  {
    id: 112,
    title: 'Soorarai Pottru',
    year: '2020',
    genre: 'Drama',
    rating: '8.7',
    runtime: '2h 33m',
    poster: 'https://m.media-amazon.com/images/M/MV5BNGFhNDEyM2EtNDc5Zi00ZDAtYzNlY2VlMDhlOTBiXkEyXkFqcGc%40._V1_.jpg',
    backdrop: 'https://m.media-amazon.com/images/M/MV5BNGFhNDEyM2EtNDc5Zi00ZDAtYzNlY2VlMDhlOTBiXkEyXkFqcGc%40._V1_.jpg',
    description: 'An ambitious man works to make air travel accessible to ordinary people despite formidable obstacles.',
    tag: 'INSPIRING TAMIL DRAMA',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#536b78',
  },
  {
    id: 113,
    title: 'Jai Bhim',
    year: '2021',
    genre: 'Crime · Drama',
    rating: '8.7',
    runtime: '2h 44m',
    poster: 'https://akm-img-a-in.tosshub.com/indiatoday/images/photo_gallery/202409/jai_bhim.jpg',
    backdrop: 'https://akm-img-a-in.tosshub.com/indiatoday/images/photo_gallery/202409/jai_bhim.jpg',
    description: 'A lawyer takes on a difficult case involving a tribal couple and the search for justice.',
    tag: 'POWERFUL TAMIL COURTROOM DRAMA',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#806b4d',
  },
  {
    id: 114,
    title: 'Kaithi',
    year: '2019',
    genre: 'Action · Thriller',
    rating: '8.4',
    runtime: '2h 25m',
    poster: 'https://m.media-amazon.com/images/M/MV5BODQyM2EzNGQtYTlhNC00MTk4LWEzOGYtMzIyMjNlYzU0MzYxXkEyXkFqcGc%40._V1_.jpg',
    backdrop: 'https://m.media-amazon.com/images/M/MV5BODQyM2EzNGQtYTlhNC00MTk4LWEzOGYtMzIyMjNlYzU0MzYxXkEyXkFqcGc%40._V1_.jpg',
    description: 'A recently released prisoner races through one night to help a group of officers reach safety.',
    tag: 'ONE-NIGHT TAMIL THRILLER',
    languageCode: 'ta',
    languageName: 'Tamil',
    accent: '#3d5067',
  },

]

export const genreLabels: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
}

export const vibeGenreIds: Record<string, number> = {
  Drama: 18,
  Comedy: 35,
  'Sci-fi': 878,
  Animation: 16,
  Mystery: 9648,
  Romance: 10749,
  Action: 28,
  Thriller: 53,
}

export const initialTracks: Track[] = [
  { id: 't1', title: 'Sweet Disposition', artist: 'The Temper Trap', time: '3:54', seconds: 234, tone: 'rose', addedBy: 'ADDED BY YOU' },
  { id: 't2', title: 'The Less I Know The Better', artist: 'Tame Impala', time: '3:36', seconds: 216, tone: 'gold', addedBy: 'PARI ADDED' },
  { id: 't3', title: 'Space Song', artist: 'Beach House', time: '5:20', seconds: 320, tone: 'blue', addedBy: 'SHAFIYA ADDED' },
]

export const extraTracks: Track[] = [
  { id: 't4', title: 'Glue Song', artist: 'beabadoobee', time: '2:13', seconds: 133, tone: 'pink', addedBy: 'ADDED BY YOU' },
  { id: 't5', title: 'Midnight City', artist: 'M83', time: '4:03', seconds: 243, tone: 'blue', addedBy: 'ADDED BY YOU' },
  { id: 't6', title: 'Dreams', artist: 'Fleetwood Mac', time: '4:17', seconds: 257, tone: 'gold', addedBy: 'ADDED BY YOU' },
  { id: 't7', title: 'Electric Feel', artist: 'MGMT', time: '3:49', seconds: 229, tone: 'rose', addedBy: 'ADDED BY YOU' },
]

export const gameDecks: Record<GameMode, { title: string; subtitle: string; questions: QuizQuestion[] }> = {
  trivia: {
    title: 'SCENE IT? · TRIVIA',
    subtitle: 'Five questions. One winner. Eternal bragging rights.',
    questions: [
      {
        q: 'Which film features the fictional country of Wakanda?',
        opts: ['Dune', 'Black Panther', 'Tenet', 'Arrival'],
        answer: 1,
        why: 'Wakanda is the hidden, technologically advanced nation at the heart of Black Panther.',
      },
      {
        q: 'Who directed the film “Get Out”?',
        opts: ['Jordan Peele', 'Ari Aster', 'Ryan Coogler', 'Greta Gerwig'],
        answer: 0,
        why: 'Get Out was the 2017 directorial debut of Jordan Peele.',
      },
      {
        q: 'In “Finding Nemo”, what kind of fish is Dory?',
        opts: ['Clownfish', 'Angelfish', 'Blue tang', 'Butterflyfish'],
        answer: 2,
        why: 'Dory is a regal blue tang, voiced by Ellen DeGeneres.',
      },
      {
        q: 'Which movie features the quote “Why so serious?”',
        opts: ['Joker', 'The Dark Knight', 'Heat', 'Inception'],
        answer: 1,
        why: 'The line is associated with Heath Ledger’s Joker in The Dark Knight.',
      },
      {
        q: 'What is the name of the kingdom in Frozen?',
        opts: ['Corona', 'Arendelle', 'Genovia', 'Narnia'],
        answer: 1,
        why: 'The story of Frozen takes place in the kingdom of Arendelle.',
      },
    ],
  },
  guess: {
    title: 'GUESS THE MOVIE',
    subtitle: 'Decode the plot clue in one shot.',
    questions: [
      {
        q: '“A concierge and a lobby boy go on the run after a priceless Renaissance painting goes missing.”',
        opts: ['Knives Out', 'The Grand Budapest Hotel', 'Ocean’s Eleven', 'Glass Onion'],
        answer: 1,
        why: 'Wes Anderson’s The Grand Budapest Hotel follows Gustave H. and Zero after the theft of Boy with Apple.',
      },
      {
        q: '“A laundromat owner discovers she must connect with parallel-universe versions of herself to save existence.”',
        opts: ['Doctor Strange', 'Past Lives', 'Everything Everywhere All at Once', 'Arrival'],
        answer: 2,
        why: 'Evelyn Quan Wang jumps through the multiverse in Everything Everywhere All at Once.',
      },
      {
        q: '“A famed detective is anonymously hired to investigate a crime novelist’s death on his 85th birthday.”',
        opts: ['Knives Out', 'Clue', 'Murder on the Orient Express', 'Zodiac'],
        answer: 0,
        why: 'Benoit Blanc investigates Harlan Thrombey’s death in Rian Johnson’s Knives Out.',
      },
    ],
  },
  emoji: {
    title: 'EMOJI CHALLENGE',
    subtitle: 'Films, but make it emojis.',
    questions: [
      {
        q: '🏜️🪱👑🗡️',
        opts: ['Mad Max: Fury Road', 'Dune: Part Two', 'Lawrence of Arabia', 'The Mummy'],
        answer: 1,
        why: 'Desert planet, sandworms, prophecy, and crysknife — Dune: Part Two!',
      },
      {
        q: '🕷️🎨🌌👟',
        opts: ['Spider-Man: Across the Spider-Verse', 'Guardians of the Galaxy', 'Tron: Legacy', 'Big Hero 6'],
        answer: 0,
        why: 'Spider-Verse blends Miles’s street style, graffiti art, and the multiverse.',
      },
      {
        q: '✈️🇰🇷🗽💔',
        opts: ['Lost in Translation', 'Minari', 'Past Lives', 'Before Sunrise'],
        answer: 2,
        why: 'Seoul to New York across decades — Celine Song’s Past Lives.',
      },
    ],
  },
  connections: {
    title: 'ACTOR CONNECTIONS',
    subtitle: 'Six degrees of cinema.',
    questions: [
      {
        q: 'Which actor stars in both Dune: Part Two and Little Women (2019)?',
        opts: ['Timothée Chalamet', 'Oscar Isaac', 'Austin Butler', 'Paul Mescal'],
        answer: 0,
        why: 'Timothée Chalamet played Paul Atreides in Dune and Laurie in Greta Gerwig’s Little Women.',
      },
      {
        q: 'Which actor appears in both Everything Everywhere All at Once and Crazy Rich Asians?',
        opts: ['Awkwafina', 'Michelle Yeoh', 'Sandra Oh', 'Gemma Chan'],
        answer: 1,
        why: 'Michelle Yeoh starred in both films (and won the Oscar for Everything Everywhere All at Once).',
      },
      {
        q: 'Daniel Craig plays detective Benoit Blanc in Knives Out and also starred as which iconic spy?',
        opts: ['Ethan Hunt', 'Jason Bourne', 'James Bond', 'Harry Hart'],
        answer: 2,
        why: 'Daniel Craig portrayed James Bond across five films from Casino Royale to No Time to Die.',
      },
    ],
  },
}

export const pastNights = [
  { date: 'Last Friday', title: 'Spider-Man: Across the Spider-Verse', votes: '4 / 4 loved it', rating: '9.2 crew score' },
  { date: '2 weeks ago', title: 'Knives Out', votes: '4 / 4 voted in', rating: '8.8 crew score' },
  { date: 'Last month', title: 'Everything Everywhere All at Once', votes: '3 / 4 voted in', rating: '9.0 crew score' },
]

export function buildLumiReply(input: string, mood: string, availableCatalog: Movie[]): string {
  const q = input.toLowerCase()
  const findByKeyword = (kw: string) =>
    availableCatalog.find(
      (m) =>
        m.title.toLowerCase().includes(kw) ||
        m.genre.toLowerCase().includes(kw) ||
        (m.languageName || '').toLowerCase().includes(kw),
    )

  if (q.includes('tamil')) {
    const pick = findByKeyword('tamil') ?? sampleMovies[10]
    return `For Tamil cinema night, try “${pick.title}” (${pick.year}) — ${pick.description}`
  }
  if (q.includes('malay')) {
    const pick = findByKeyword('malay') ?? sampleMovies[8]
    return `For a great Malay pick, put “${pick.title}” (${pick.year}) on the table — ${pick.description}`
  }
  if (q.includes('chinese') || q.includes('mandarin') || q.includes('cantonese')) {
    const pick = findByKeyword('chinese') ?? sampleMovies[6]
    return `For Chinese cinema, I’d queue “${pick.title}” (${pick.year}) — ${pick.description}`
  }
  if (q.includes('plot twist') || q.includes('mystery') || q.includes('detective')) {
    const pick = findByKeyword('mystery') ?? sampleMovies[5]
    return `For a sharp plot-twist night, put “${pick.title}” (${pick.year}) on the table — ${pick.description} Everyone gets to play detective.`
  }
  if (q.includes('4 people') || q.includes('agree') || q.includes('group') || q.includes('crowd')) {
    const pick = findByKeyword('comedy') ?? sampleMovies[2]
    return `With a mixed group of 4, go for high crowd-pleaser energy like “${pick.title}” or “Ola Bola” — fast pacing, big personality, zero awkward lulls.`
  }
  if (q.includes('cry') || q.includes('feel') || q.includes('romance') || mood === 'Feel all the feelings') {
    const pick = findByKeyword('romance') ?? findByKeyword('drama') ?? sampleMovies[0]
    return `If you want all the feelings, queue “${pick.title}” (${pick.year}). Quiet, devastatingly human, and guaranteed to spark a 30-minute debrief afterwards.`
  }
  if (q.includes('laugh') || q.includes('funny') || mood === 'Make us laugh') {
    const pick = findByKeyword('comedy') ?? sampleMovies[2]
    return `Comedy pick: “${pick.title}” — witty, stylish, and easy for everyone in the room to lock into within the first ten minutes.`
  }
  if (q.includes('mind') || q.includes('sci-fi') || q.includes('chaos') || mood === 'Mind-bending') {
    const pick = findByKeyword('sci-fi') ?? sampleMovies[4]
    return `Mind-bending pick: “${pick.title}” (${pick.year}) — big ideas, wild visual momentum, and tons to unpack together.`
  }
  const fallback = availableCatalog[0] ?? sampleMovies[1]
  return `For “${input}” (${mood.toLowerCase()}), I’d start with “${fallback.title}” (${fallback.year}) — ${fallback.genre}. Want something lighter, spookier, or in Chinese, Malay, or Tamil?`
}
