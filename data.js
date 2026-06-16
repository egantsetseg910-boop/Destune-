/**
 * Destune - Mock Database & Shared Configurations
 * Stores mock songs, artists, similar users, and system metadata.
 */

const DESTUNE_DATA = {
  // 48 high-quality mock songs with synth styles, BPMs, and keys for Web Audio API synthesis
  songs: [
    // K-pop
    { id: 1, title: "Ditto", artist: "NewJeans", genres: ["K-pop"], moods: ["Emotional", "Calm"], tempo: 110, key: "F#m", style: "pad", duration: "3:05", releaseYear: 2022 },
    { id: 2, title: "Hype Boy", artist: "NewJeans", genres: ["K-pop"], moods: ["Exciting"], tempo: 120, key: "C", style: "synth", duration: "2:59", releaseYear: 2022 },
    { id: 3, title: "Lilac", artist: "IU", genres: ["K-pop"], moods: ["Exciting", "Emotional"], tempo: 115, key: "Ab", style: "synth", duration: "3:34", releaseYear: 2021 },
    { id: 4, title: "Through the Night", artist: "IU", genres: ["K-pop"], moods: ["Calm", "Emotional"], tempo: 78, key: "C", style: "piano", duration: "4:13", releaseYear: 2017 },
    { id: 5, title: "Dynamite", artist: "BTS", genres: ["K-pop"], moods: ["Exciting"], tempo: 114, key: "C#m", style: "synth", duration: "3:19", releaseYear: 2020 },
    { id: 6, title: "Spring Day", artist: "BTS", genres: ["K-pop"], moods: ["Emotional", "Sad"], tempo: 83, key: "G", style: "pad", duration: "4:34", releaseYear: 2017 },
    
    // Pop
    { id: 7, title: "Cruel Summer", artist: "Taylor Swift", genres: ["Pop"], moods: ["Exciting"], tempo: 170, key: "A", style: "synth", duration: "2:58", releaseYear: 2019 },
    { id: 8, title: "As It Was", artist: "Harry Styles", genres: ["Pop"], moods: ["Exciting", "Emotional"], tempo: 174, key: "A", style: "synth", duration: "2:47", releaseYear: 2022 },
    { id: 9, title: "Stay", artist: "The Kid LAROI & Justin Bieber", genres: ["Pop", "Hip-hop"], moods: ["Exciting"], tempo: 170, key: "C#m", style: "synth", duration: "2:21", releaseYear: 2021 },
    { id: 10, title: "Bad Guy", artist: "Billie Eilish", genres: ["Pop", "Electronic"], moods: ["Focused"], tempo: 135, key: "Gm", style: "lofi", duration: "3:14", releaseYear: 2019 },
    { id: 11, title: "Starboy", artist: "The Weeknd", genres: ["Pop", "R&B"], moods: ["Focused", "Exciting"], tempo: 186, key: "Am", style: "synth", duration: "3:50", releaseYear: 2016 },
    { id: 12, title: "Flowers", artist: "Miley Cyrus", genres: ["Pop"], moods: ["Exciting", "Calm"], tempo: 118, key: "Am", style: "synth", duration: "3:20", releaseYear: 2023 },

    // Indie
    { id: 13, title: "Tomboy", artist: "Hyukoh", genres: ["Indie", "Rock"], moods: ["Emotional", "Sad"], tempo: 85, key: "D", style: "pad", duration: "4:01", releaseYear: 2017 },
    { id: 14, title: "Wi ing Wi ing", artist: "Hyukoh", genres: ["Indie"], moods: ["Calm", "Focused"], tempo: 92, key: "E", style: "lofi", duration: "3:14", releaseYear: 2014 },
    { id: 15, title: "Way Back Home", artist: "SHAUN", genres: ["Indie", "K-pop"], moods: ["Exciting", "Emotional"], tempo: 105, key: "F", style: "synth", duration: "3:34", releaseYear: 2018 },
    { id: 16, title: "instagram", artist: "DEAN", genres: ["Indie", "R&B"], moods: ["Sad", "Calm"], tempo: 84, key: "D#m", style: "lofi", duration: "4:15", releaseYear: 2017 },
    { id: 17, title: "How can I love the heartbreak", artist: "AKMU", genres: ["Indie", "K-pop"], moods: ["Sad", "Emotional"], tempo: 74, key: "Db", style: "piano", duration: "4:50", releaseYear: 2019 },
    { id: 18, title: "Give Love", artist: "AKMU", genres: ["Indie", "K-pop"], moods: ["Exciting"], tempo: 98, key: "A", style: "synth", duration: "2:57", releaseYear: 2014 },

    // Jazz
    { id: 19, title: "Fly Me to the Moon", artist: "Frank Sinatra", genres: ["Jazz"], moods: ["Calm", "Emotional"], tempo: 118, key: "C", style: "piano", duration: "2:27", releaseYear: 1964 },
    { id: 20, title: "Take Five", artist: "Dave Brubeck", genres: ["Jazz"], moods: ["Focused", "Calm"], tempo: 174, key: "Ebm", style: "piano", duration: "5:24", releaseYear: 1959 },
    { id: 21, title: "Blue Bossa", artist: "Dexter Gordon", genres: ["Jazz"], moods: ["Focused"], tempo: 130, key: "Cm", style: "lofi", duration: "7:26", releaseYear: 1963 },
    { id: 22, title: "So What", artist: "Miles Davis", genres: ["Jazz"], moods: ["Focused", "Calm"], tempo: 135, key: "Dm", style: "lofi", duration: "9:22", releaseYear: 1959 },
    { id: 23, title: "Autumn Leaves", artist: "Bill Evans Trio", genres: ["Jazz"], moods: ["Calm", "Sad"], tempo: 80, key: "Gm", style: "piano", duration: "5:58", releaseYear: 1960 },
    { id: 24, title: "My Funny Valentine", artist: "Chet Baker", genres: ["Jazz"], moods: ["Sad", "Emotional"], tempo: 65, key: "Cm", style: "piano", duration: "2:18", releaseYear: 1954 },

    // Classical
    { id: 25, title: "Gymnopédie No. 1", artist: "Erik Satie", genres: ["Classical"], moods: ["Calm", "Focused"], tempo: 60, key: "G", style: "piano", duration: "3:07", releaseYear: 1888 },
    { id: 26, title: "Clair de Lune", artist: "Claude Debussy", genres: ["Classical"], moods: ["Calm", "Emotional"], tempo: 68, key: "Db", style: "piano", duration: "5:05", releaseYear: 1905 },
    { id: 27, title: "Nocturne Op. 9 No. 2", artist: "Frédéric Chopin", genres: ["Classical"], moods: ["Calm", "Emotional"], tempo: 62, key: "Eb", style: "piano", duration: "4:30", releaseYear: 1832 },
    { id: 28, title: "Canon in D", artist: "Johann Pachelbel", genres: ["Classical"], moods: ["Emotional", "Calm"], tempo: 80, key: "D", style: "piano", duration: "5:10", releaseYear: 1680 },
    { id: 29, title: "River Flows in You", artist: "Yiruma", genres: ["Classical", "New Age"], moods: ["Calm", "Focused"], tempo: 72, key: "A", style: "piano", duration: "3:08", releaseYear: 2001 },
    { id: 30, title: "Moonlight Sonata (1st Mov)", artist: "Ludwig van Beethoven", genres: ["Classical"], moods: ["Sad", "Focused"], tempo: 54, key: "C#m", style: "piano", duration: "6:00", releaseYear: 1801 },

    // J-pop
    { id: 31, title: "Night Dancer", artist: "imase", genres: ["J-pop"], moods: ["Exciting"], tempo: 118, key: "Fm", style: "synth", duration: "3:30", releaseYear: 2022 },
    { id: 32, title: "Lemon", artist: "Kenshi Yonezu", genres: ["J-pop"], moods: ["Emotional", "Sad"], tempo: 87, key: "Abm", style: "pad", duration: "4:15", releaseYear: 2018 },
    { id: 33, title: "Gurenge", artist: "LiSA", genres: ["J-pop", "Rock"], moods: ["Exciting"], tempo: 135, key: "Em", style: "synth", duration: "3:56", releaseYear: 2019 },
    { id: 34, title: "Sparkle", artist: "Radwimps", genres: ["J-pop", "Rock"], moods: ["Emotional", "Calm"], tempo: 124, key: "B", style: "pad", duration: "8:54", releaseYear: 2016 },
    { id: 35, title: "Dry Flower", artist: "Yuuri", genres: ["J-pop"], moods: ["Sad", "Emotional"], tempo: 76, key: "G", style: "pad", duration: "4:40", releaseYear: 2020 },
    { id: 36, title: "Stay With Me", artist: "Miki Matsubara", genres: ["J-pop", "Pop"], moods: ["Exciting", "Emotional"], tempo: 108, key: "Fm", style: "synth", duration: "5:12", releaseYear: 1979 },

    // Rock
    { id: 37, title: "Bohemian Rhapsody", artist: "Queen", genres: ["Rock"], moods: ["Emotional", "Exciting"], tempo: 72, key: "Bb", style: "piano", duration: "5:55", releaseYear: 1975 },
    { id: 38, title: "Fix You", artist: "Coldplay", genres: ["Rock"], moods: ["Emotional", "Sad"], tempo: 70, key: "Eb", style: "pad", duration: "4:55", releaseYear: 2005 },
    { id: 39, title: "Viva La Vida", artist: "Coldplay", genres: ["Rock", "Pop"], moods: ["Exciting", "Emotional"], tempo: 138, key: "Ab", style: "pad", duration: "4:02", releaseYear: 2008 },
    { id: 40, title: "Numb", artist: "Linkin Park", genres: ["Rock"], moods: ["Exciting", "Sad"], tempo: 110, key: "F#m", style: "synth", duration: "3:07", releaseYear: 2003 },
    { id: 41, title: "Smells Like Teen Spirit", artist: "Nirvana", genres: ["Rock"], moods: ["Exciting"], tempo: 117, key: "Fm", style: "synth", duration: "5:01", releaseYear: 1991 },

    // R&B / Hip-hop
    { id: 42, title: "D (Half Moon)", artist: "DEAN", genres: ["R&B"], moods: ["Calm", "Emotional"], tempo: 88, key: "Ab", style: "lofi", duration: "3:51", releaseYear: 2016 },
    { id: 43, title: "Hype Boy (R&B ver)", artist: "NewJeans", genres: ["R&B", "K-pop"], moods: ["Calm"], tempo: 95, key: "C", style: "lofi", duration: "3:02", releaseYear: 2022 },
    { id: 44, title: "Some", artist: "Bol4", genres: ["Indie", "R&B"], moods: ["Exciting", "Emotional"], tempo: 92, key: "D", style: "synth", duration: "3:01", releaseYear: 2017 },
    { id: 45, title: "Sicko Mode", artist: "Travis Scott", genres: ["Hip-hop"], moods: ["Exciting", "Focused"], tempo: 155, key: "G#m", style: "synth", duration: "5:12", releaseYear: 2018 },
    { id: 46, title: "God's Plan", artist: "Drake", genres: ["Hip-hop"], moods: ["Focused"], tempo: 77, key: "Am", style: "lofi", duration: "3:18", releaseYear: 2018 },
    { id: 47, title: "Lose Yourself", artist: "Eminem", genres: ["Hip-hop", "Rock"], moods: ["Exciting", "Focused"], tempo: 86, key: "D", style: "synth", duration: "5:26", releaseYear: 2002 },
    { id: 48, title: "Red Flavor", artist: "Red Velvet", genres: ["K-pop"], moods: ["Exciting"], tempo: 125, key: "A", style: "synth", duration: "3:11", releaseYear: 2017 }
  ],

  // Mock Artists profile information
  artists: [
    { name: "IU", genre: "K-pop", bio: "The nation's sweetheart, known for deep vocal colors and emotive storytelling.", similar: ["NewJeans", "AKMU", "DEAN"] },
    { name: "NewJeans", genre: "K-pop", bio: "Rising global group with Y2K R&B vibes and easy-listening synth pop.", similar: ["IU", "DEAN", "imase"] },
    { name: "BTS", genre: "K-pop", bio: "Global icons bringing energetic performances, dynamic rap, and message-filled pop.", similar: ["IU", "BLACKPINK", "Drake"] },
    { name: "Taylor Swift", genre: "Pop", bio: "One of the most decorated songwriters of her generation, charting pop, country, and indie folk.", similar: ["Harry Styles", "Miley Cyrus", "Coldplay"] },
    { name: "Harry Styles", genre: "Pop", bio: "Charismatic performer delivering retro pop-rock and sensitive ballads.", similar: ["Taylor Swift", "Miley Cyrus", "Coldplay"] },
    { name: "Billie Eilish", genre: "Pop", bio: "Grammy-winning pioneer of moody, whisper-pop, indie-electro, and dark soundscapes.", similar: ["The Weeknd", "DEAN", "Travis Scott"] },
    { name: "The Weeknd", genre: "R&B", bio: "Canadian visionary crafting dark alternative R&B and retro synthwave hits.", similar: ["Billie Eilish", "DEAN", "Travis Scott"] },
    { name: "Hyukoh", genre: "Indie", bio: "Leading Korean indie band combining bluesy rock, warm lo-fi, and youth-centered lyrics.", similar: ["AKMU", "DEAN", "Coldplay"] },
    { name: "AKMU", genre: "Indie", bio: "Genius sibling duo renowned for unique acoustic folk, witty lyrics, and harmonies.", similar: ["IU", "Hyukoh", "Bol4"] },
    { name: "Frank Sinatra", genre: "Jazz", bio: "Legendary lounge vocalist who defined the swing and jazz standards era.", similar: ["Bill Evans Trio", "Chet Baker"] },
    { name: "Bill Evans Trio", genre: "Jazz", bio: "Master pianist who shaped modal jazz with sensitive, harmonic touch.", similar: ["Frank Sinatra", "Chet Baker", "Erik Satie"] },
    { name: "Erik Satie", genre: "Classical", bio: "Eccentric avant-garde composer who pioneered ambient furniture music.", similar: ["Claude Debussy", "Frédéric Chopin", "Bill Evans Trio"] },
    { name: "Claude Debussy", genre: "Classical", bio: "Impressionist composer who painted musical pictures with dreamy, rich harmony.", similar: ["Erik Satie", "Frédéric Chopin", "Yiruma"] },
    { name: "imase", genre: "J-pop", bio: "Breakout city-pop artist known for viral, groovy, high-falsetto tunes.", similar: ["NewJeans", "Kenshi Yonezu", "Yuuri"] },
    { name: "Kenshi Yonezu", genre: "J-pop", bio: "Genius multi-instrumentalist blending vocaloid roots with rich J-rock/pop textures.", similar: ["imase", "Radwimps", "Yuuri"] },
    { name: "Coldplay", genre: "Rock", bio: "Stellar arena-rock outfit specializing in uplifting melodies, piano rock, and grand choruses.", similar: ["Taylor Swift", "Hyukoh", "Queen"] },
    { name: "DEAN", genre: "R&B", bio: "Alternative R&B trendsetter, layering smooth vocals, hip-hop beats, and lo-fi aesthetics.", similar: ["IU", "NewJeans", "Billie Eilish"] }
  ],

  // Similar users that user can match with
  users: [
    {
      id: "user_minji",
      name: "김민지",
      avatar: "🎧",
      intro: "노래 들으며 산책하는 걸 좋아해요. 뉴진스랑 아이유 광팬입니다!",
      favGenres: ["K-pop", "Pop", "Indie"],
      favArtists: ["NewJeans", "IU", "DEAN"],
      moodPref: "Calm",
      playlists: [
        { title: "비오는 날 듣는 센치한 곡들", tracks: [1, 4, 13, 16], desc: "비올 때 방구석에서 들으면 너무 좋은 플레이리스트" },
        { title: "출근길 하이프 충전 ⚡", tracks: [2, 3, 5, 8], desc: "아침 출근길에 활기를 돋우는 비트감 있는 노래들" }
      ],
      chatResponses: {
        hello: "안녕하세요! 매칭된 프로필 보고 메시지 보냈어요. 어떤 음악 장르 자주 들으세요?",
        genre: "오! 저도 그 장르 되게 좋아해요. 혹시 뉴진스 노래도 들어보셨나요? 진짜 제 인생 곡들이 많아요 ㅎㅎ",
        recommend: "제가 요즘 푹 빠진 곡인데, 플레이리스트에 있는 'Ditto' 한번 들어보세요! 감성이 장난 아니에요.",
        bye: "오늘 즐거웠어요! 마이 라이브러리에 저장된 플레이리스트도 언제든 편하게 들어보세요~",
        default: "와, 그렇군요! 음악 취향이 저랑 통하는 부분이 많아서 신기해요. 플레이리스트 추천 공유해요!"
      }
    },
    {
      id: "user_jiwoo",
      name: "이지우",
      avatar: "🎹",
      intro: "공부하거나 책 읽을 때 클래식이나 조용한 재즈만 들어요.",
      favGenres: ["Classical", "Jazz"],
      favArtists: ["Erik Satie", "Bill Evans Trio", "Claude Debussy"],
      moodPref: "Focused",
      playlists: [
        { title: "집중을 위한 백색소음 클래식", tracks: [25, 27, 29, 30], desc: "공부할 때나 독서할 때 집중력을 올려주는 피아노 선율" },
        { title: "새벽 감성 재즈 바", tracks: [19, 20, 23, 24], desc: "어두운 밤, 따뜻한 위스키 한잔과 어울리는 재즈 선율" }
      ],
      chatResponses: {
        hello: "반갑습니다~ 주로 어떤 분위기 노래 좋아하시나요? 전 차분한 분위기를 즐겨요.",
        genre: "그렇군요. 재즈나 피아노 연주곡 좋아하시면 에릭 사티의 'Gymnopédie' 꼭 추천드려요. 머리가 편해져요.",
        recommend: "제 플레이리스트 중 '새벽 감성 재즈 바'에 Chet Baker 곡을 담아봤는데 마음에 드실 거예요.",
        bye: "또 연락주세요! 편안한 하루 되시길 바랍니다.",
        default: "클래식과 재즈는 들을 때마다 마음에 평안을 주는 것 같아요. 취향이 비슷해서 기쁘네요."
      }
    },
    {
      id: "user_sarah",
      name: "Sarah Jenkins",
      avatar: "🎸",
      intro: "Indie rock and alternative pop are my soul. Love Coldplay and Taylor Swift!",
      favGenres: ["Rock", "Pop", "Indie"],
      favArtists: ["Coldplay", "Taylor Swift", "Harry Styles"],
      moodPref: "Emotional",
      playlists: [
        { title: "Late Night Drive Hits", tracks: [7, 8, 12, 39], desc: "Perfect tunes for windows-down night drives." },
        { title: "Indie Rock Comfort", tracks: [13, 34, 38, 40], desc: "Melancholic and beautiful rock tracks to comfort you." }
      ],
      chatResponses: {
        hello: "Hey there! Always excited to meet music lovers. What's your current go-to song?",
        genre: "Awesome taste! Coldplay's 'Fix You' is my absolute favorite song. It heals me every time.",
        recommend: "Check out my 'Late Night Drive Hits' playlist, it will match your mood perfectly!",
        bye: "Catch you later! Keep rockin'!",
        default: "That's cool! Music has no language barrier indeed. Glad we connected!"
      }
    },
    {
      id: "user_yuki",
      name: "Sato Yuki",
      avatar: "🌸",
      intro: "J-popとシティーポップが大好きです。よろしくお願いします！",
      favGenres: ["J-pop", "Pop"],
      favArtists: ["imase", "Kenshi Yonezu", "Radwimps"],
      moodPref: "Exciting",
      playlists: [
        { title: "J-Pop Essential Grooves", tracks: [31, 33, 36, 15], desc: "신나고 청량한 시티팝과 J-pop 모음" },
        { title: "감성 돋는 일본 애니 OST", tracks: [32, 34, 35, 6], desc: "들으면 아련해지는 애니메이션 테마곡 모음" }
      ],
      chatResponses: {
        hello: "안녕하세요! 일본 음악이나 시티팝 좋아하시나요? 반가워요!",
        genre: "그렇군요! 혹시 이마세(imase)의 'Night Dancer' 아시나요? 요즘 듣기에 최고로 신나는 곡이에요.",
        recommend: "제 플레이리스트에 있는 'Stay With Me'를 추천해요! 시티팝의 명곡이랍니다.",
        bye: "또 이야기 나눠요! 좋은 하루 보내세요(良い一日を)!",
        default: "음악 취향이 잘 맞아서 대화하기 너무 편해요. 추천곡들 꼭 들어보세요!"
      }
    },
    {
      id: "user_hyunwoo",
      name: "박현우",
      avatar: "🔥",
      intro: "힙합 없인 못 삽니다. 드레이크, 에미넴, 트래비스 스캇 즐겨 들어요.",
      favGenres: ["Hip-hop", "R&B"],
      favArtists: ["Drake", "The Weeknd", "Billie Eilish"],
      moodPref: "Focused",
      playlists: [
        { title: "헬스장 동기부여 비트 🏋️", tracks: [45, 47, 9, 41], desc: "파워 운동할 때 아드레날린 분비시키는 폭발적 비트" },
        { title: "Lofi R&B Chillout", tracks: [16, 42, 43, 46], desc: "힙합 비트에 얹어진 나른한 감성 사운드" }
      ],
      chatResponses: {
        hello: "Yo! 비트 쪼개는 음악 좋아하십니까? 반가워요.",
        genre: "크으, 힙합 들을 줄 아시는군요. 트래비스 스캇의 'Sicko Mode' 비트 체인지 부분은 언제 들어도 소름 돋죠.",
        recommend: "운동할 때 제 플레이리스트 '헬스장 동기부여 비트' 틀어놓고 쇠질해 보세요. 능률이 수직상승합니다.",
        bye: "피스 ✌️ 다음에 또 봬요.",
        default: "좋은 힙합 곡 있으면 언제든 저한테도 추천 때려주세요. 항상 새 비트를 찾고 있습니다!"
      }
    }
  ]
};
