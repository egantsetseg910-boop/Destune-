/**
 * Destune - Core Application Logic
 * Implements Single Page App routing, state management, Web Audio synthesizer,
 * recommendation system, chat bot, playlist CRUD, and local storage sync.
 */

// Global State
const state = {
  currentUser: null,
  activeView: "welcome", // welcome, survey, analyzing, dashboard
  activeTab: "home", // home, explore, matching, library
  surveyStep: 1,
  surveyData: {
    ageRange: "",
    gender: "",
    genres: [],
    artists: [],
    mood: ""
  },
  currentPlayingTrack: null,
  isPlaying: false,
  favorites: {
    songs: [],
    artists: []
  },
  customPlaylists: [],
  history: [],
  selectedMatchUserId: null,
  chatLogs: {}, // key: matchUserId, value: array of messages
  recommendations: {
    songs: [],
    artists: []
  },
  currentEmotionFilter: "all", // "all", "행복", "우울", "집중", "설렘"
  selectedPlaylistDetail: null // holds currently viewed playlist
};

// Web Audio API Synthesizer Context
let audioCtx = null;
let synthIntervalId = null;
let synthTimeouts = [];
let playbackStartTime = 0;
let trackDurationSeconds = 0;
let trackElapsedSeconds = 0;
let timelineIntervalId = null;
let currentOscillators = [];
let gainNode = null;

// Initialize Audio Context on user interaction
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); // default volume 30%
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

// Map Korean emotions to English DB moods
const EMOTION_MAP = {
  "행복": ["Exciting"],
  "우울": ["Sad", "Emotional"],
  "집중": ["Focused", "Calm"],
  "설렘": ["Exciting", "Emotional"]
};

// Map Korean time zones
function getTimePeriod() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return { code: "morning", name: "아침 (Morning)", moods: ["Calm", "Exciting"] };
  if (hour >= 12 && hour < 18) return { code: "afternoon", name: "오후 (Afternoon)", moods: ["Exciting", "Focused"] };
  if (hour >= 18 && hour < 24) return { code: "evening", name: "저녁/밤 (Evening)", moods: ["Calm", "Emotional"] };
  return { code: "dawn", name: "새벽 (Dawn)", moods: ["Emotional", "Sad", "Calm"] };
}

// ----------------------------------------------------
// Local Storage Management
// ----------------------------------------------------
function loadStateFromStorage() {
  const savedUser = localStorage.getItem("destune_user");
  if (savedUser) {
    state.currentUser = JSON.parse(savedUser);
    
    const savedFavorites = localStorage.getItem(`destune_fav_${state.currentUser.id}`);
    if (savedFavorites) {
      state.favorites = JSON.parse(savedFavorites);
    }
    
    const savedPlaylists = localStorage.getItem(`destune_playlists_${state.currentUser.id}`);
    if (savedPlaylists) {
      state.customPlaylists = JSON.parse(savedPlaylists);
    } else {
      // Default empty playlist
      state.customPlaylists = [];
    }

    const savedHistory = localStorage.getItem(`destune_history_${state.currentUser.id}`);
    if (savedHistory) {
      state.history = JSON.parse(savedHistory);
    }

    const savedChats = localStorage.getItem(`destune_chats_${state.currentUser.id}`);
    if (savedChats) {
      state.chatLogs = JSON.parse(savedChats);
    }

    const savedSurvey = localStorage.getItem(`destune_survey_${state.currentUser.id}`);
    if (savedSurvey) {
      state.surveyData = JSON.parse(savedSurvey);
      calculateRecommendations();
    }
    
    // Auto redirect to dashboard
    navigateScreen("dashboard");
    renderSidebarProfile();
    renderTabContent();
  } else {
    navigateScreen("welcome");
  }
}

function saveStateToStorage() {
  if (!state.currentUser) return;
  localStorage.setItem("destune_user", JSON.stringify(state.currentUser));
  localStorage.setItem(`destune_fav_${state.currentUser.id}`, JSON.stringify(state.favorites));
  localStorage.setItem(`destune_playlists_${state.currentUser.id}`, JSON.stringify(state.customPlaylists));
  localStorage.setItem(`destune_history_${state.currentUser.id}`, JSON.stringify(state.history));
  localStorage.setItem(`destune_chats_${state.currentUser.id}`, JSON.stringify(state.chatLogs));
  localStorage.setItem(`destune_survey_${state.currentUser.id}`, JSON.stringify(state.surveyData));
}

// ----------------------------------------------------
// Navigation / Routing
// ----------------------------------------------------
function navigateScreen(screenId) {
  state.activeView = screenId;
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });
  const activeScreen = document.getElementById(`${screenId}-screen`);
  if (activeScreen) {
    activeScreen.classList.add("active");
  }

  // Handle side-effects on screen navigation
  if (screenId === "survey") {
    state.surveyStep = 1;
    updateSurveyUI();
  }
}

function switchTab(tabId) {
  state.activeTab = tabId;
  state.selectedPlaylistDetail = null; // reset playlist view
  
  document.querySelectorAll(".menu-link").forEach(link => {
    link.classList.remove("active");
    if (link.dataset.tab === tabId) {
      link.classList.add("active");
    }
  });

  renderTabContent();
}

// ----------------------------------------------------
// Welcome / Login / Signup logic
// ----------------------------------------------------
function initWelcomeForm() {
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const toggleToSignup = document.getElementById("toggle-to-signup");
  const toggleToLogin = document.getElementById("toggle-to-login");
  
  toggleToSignup.addEventListener("click", (e) => {
    e.preventDefault();
    loginForm.style.display = "none";
    signupForm.style.display = "block";
    document.querySelector(".brand-tagline").textContent = "Create an account to discover your tune";
  });

  toggleToLogin.addEventListener("click", (e) => {
    e.preventDefault();
    signupForm.style.display = "none";
    loginForm.style.display = "block";
    document.querySelector(".brand-tagline").textContent = "Find the music that fits your soul";
  });

  // Avatar choosing in Signup
  const avatarOptions = document.querySelectorAll(".avatar-option");
  let selectedAvatar = "🎵";
  avatarOptions.forEach(opt => {
    opt.addEventListener("click", () => {
      avatarOptions.forEach(o => o.classList.remove("selected"));
      opt.classList.add("selected");
      selectedAvatar = opt.textContent;
    });
  });

  // Handle Sign Up Submission
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    initAudio();
    const email = document.getElementById("signup-email").value;
    const id = document.getElementById("signup-id").value;
    const pw = document.getElementById("signup-pw").value;
    const pwConfirm = document.getElementById("signup-pw-confirm").value;

    if (!email || !id || !pw) {
      alert("모든 필드를 입력해 주세요.");
      return;
    }
    if (pw !== pwConfirm) {
      alert("비밀번호가 일치하지 않습니다.");
      return;
    }

    // Register user (simulate db save)
    state.currentUser = {
      id: id,
      email: email,
      avatar: selectedAvatar,
      registeredAt: new Date().toISOString()
    };
    
    saveStateToStorage();
    renderSidebarProfile();
    navigateScreen("survey");
  });

  // Handle Login Submission
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    initAudio();
    const id = document.getElementById("login-id").value;
    const pw = document.getElementById("login-pw").value;

    if (!id || !pw) {
      alert("아이디와 비밀번호를 입력해 주세요.");
      return;
    }

    // Mock successful login
    state.currentUser = {
      id: id,
      email: `${id}@destune.com`,
      avatar: "🎧",
      registeredAt: new Date().toISOString()
    };

    saveStateToStorage();
    renderSidebarProfile();
    
    // Check if survey data exists, if not go to survey
    const savedSurvey = localStorage.getItem(`destune_survey_${state.currentUser.id}`);
    if (savedSurvey) {
      state.surveyData = JSON.parse(savedSurvey);
      calculateRecommendations();
      navigateScreen("dashboard");
      switchTab("home");
    } else {
      navigateScreen("survey");
    }
  });
}

function handleLogout() {
  stopPlaying();
  state.currentUser = null;
  state.surveyData = { ageRange: "", gender: "", genres: [], artists: [], mood: "" };
  state.favorites = { songs: [], artists: [] };
  state.customPlaylists = [];
  state.history = [];
  state.chatLogs = {};
  state.recommendations = { songs: [], artists: [] };
  
  localStorage.removeItem("destune_user");
  navigateScreen("welcome");
}

function renderSidebarProfile() {
  if (!state.currentUser) return;
  const avatarEl = document.querySelector(".sidebar-profile-avatar");
  const nameEl = document.querySelector(".sidebar-profile-name");
  
  if (avatarEl) avatarEl.textContent = state.currentUser.avatar;
  if (nameEl) nameEl.textContent = state.currentUser.id;
}

// ----------------------------------------------------
// Survey controller
// ----------------------------------------------------
function initSurveyController() {
  const prevBtn = document.getElementById("survey-prev");
  const nextBtn = document.getElementById("survey-next");
  const searchInput = document.getElementById("artist-search");
  const resultsDropdown = document.getElementById("search-results");
  const selectedArtistsContainer = document.getElementById("selected-artists");

  // step 1 inputs
  const ageSelect = document.getElementById("survey-age");
  const genderSelect = document.getElementById("survey-gender");

  // Step 2 cards (Genres)
  document.querySelectorAll(".genre-card").forEach(card => {
    card.addEventListener("click", () => {
      const genre = card.dataset.genre;
      if (state.surveyData.genres.includes(genre)) {
        state.surveyData.genres = state.surveyData.genres.filter(g => g !== genre);
        card.classList.remove("selected");
      } else {
        state.surveyData.genres.push(genre);
        card.classList.add("selected");
      }
    });
  });

  // Step 3 (Artist Search Auto-suggest)
  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
      resultsDropdown.style.display = "none";
      return;
    }

    // Filter artists from DESTUNE_DATA.artists
    const matches = DESTUNE_DATA.artists.filter(art => 
      art.name.toLowerCase().includes(query) || art.genre.toLowerCase().includes(query)
    );

    if (matches.length > 0) {
      resultsDropdown.innerHTML = "";
      matches.forEach(match => {
        const item = document.createElement("div");
        item.className = "search-result-item";
        item.textContent = `${match.name} (${match.genre})`;
        item.addEventListener("click", () => {
          addArtistTag(match.name);
          searchInput.value = "";
          resultsDropdown.style.display = "none";
        });
        resultsDropdown.appendChild(item);
      });
      resultsDropdown.style.display = "block";
    } else {
      // Allow adding custom artist if not found
      resultsDropdown.innerHTML = `<div class="search-result-item" style="font-style:italic;color:var(--text-muted)">'${e.target.value}' 직접 추가하기</div>`;
      resultsDropdown.style.display = "block";
      
      const item = resultsDropdown.querySelector(".search-result-item");
      item.addEventListener("click", () => {
        addArtistTag(e.target.value);
        searchInput.value = "";
        resultsDropdown.style.display = "none";
      });
    }
  });

  // Close suggestions on outside click
  document.addEventListener("click", (e) => {
    if (e.target !== searchInput && e.target !== resultsDropdown) {
      resultsDropdown.style.display = "none";
    }
  });

  function addArtistTag(name) {
    if (!name.trim()) return;
    if (state.surveyData.artists.includes(name)) return;
    
    state.surveyData.artists.push(name);
    
    const tag = document.createElement("div");
    tag.className = "artist-tag";
    tag.innerHTML = `
      <span>${name}</span>
      <span class="artist-tag-remove" data-name="${name}">&times;</span>
    `;
    
    tag.querySelector(".artist-tag-remove").addEventListener("click", () => {
      state.surveyData.artists = state.surveyData.artists.filter(a => a !== name);
      tag.remove();
    });
    
    selectedArtistsContainer.appendChild(tag);
  }

  // Step 4 cards (Moods)
  document.querySelectorAll(".mood-card").forEach(card => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".mood-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      state.surveyData.mood = card.dataset.mood;
    });
  });

  // Navigation handlers
  prevBtn.addEventListener("click", () => {
    if (state.surveyStep > 1) {
      state.surveyStep--;
      updateSurveyUI();
    }
  });

  nextBtn.addEventListener("click", () => {
    // Validate inputs per step
    if (state.surveyStep === 1) {
      if (!ageSelect.value) {
        alert("연령대를 선택해 주세요.");
        return;
      }
      state.surveyData.ageRange = ageSelect.value;
      state.surveyData.gender = genderSelect.value;
      state.surveyStep++;
      updateSurveyUI();
    } else if (state.surveyStep === 2) {
      if (state.surveyData.genres.length === 0) {
        alert("선호하는 장르를 최소 1개 이상 선택해 주세요.");
        return;
      }
      state.surveyStep++;
      updateSurveyUI();
    } else if (state.surveyStep === 3) {
      if (state.surveyData.artists.length === 0) {
        alert("즐겨 듣는 아티스트를 입력해 주세요.");
        return;
      }
      state.surveyStep++;
      updateSurveyUI();
    } else if (state.surveyStep === 4) {
      if (!state.surveyData.mood) {
        alert("현재 선호하는 음악 분위기를 선택해 주세요.");
        return;
      }
      
      // Save details and enter analysis screen
      saveStateToStorage();
      triggerAnalysis();
    }
  });
}

function updateSurveyUI() {
  const steps = document.querySelectorAll(".survey-step");
  const progressFill = document.querySelector(".survey-progress-fill");
  const prevBtn = document.getElementById("survey-prev");
  const nextBtn = document.getElementById("survey-next");

  steps.forEach((step, idx) => {
    step.classList.remove("active");
    if (idx + 1 === state.surveyStep) {
      step.classList.add("active");
    }
  });

  progressFill.style.width = `${state.surveyStep * 25}%`;

  if (state.surveyStep === 1) {
    prevBtn.style.visibility = "hidden";
  } else {
    prevBtn.style.visibility = "visible";
  }

  if (state.surveyStep === 4) {
    nextBtn.textContent = "취향 분석 시작";
  } else {
    nextBtn.innerHTML = `다음 <span>&rarr;</span>`;
  }
}

// Trigger Analysis Animation
function triggerAnalysis() {
  navigateScreen("analyzing");
  const statusEl = document.getElementById("loading-status");
  
  const steps = [
    "장르별 선호도 점수 계산 중...",
    "아티스트 유사성 분석 중...",
    "선호 분위기 필터 가중치 적용 중...",
    "맞춤 음악 추천 리스트 생성 중...",
    "유사한 음악 취향 사용자 매칭 중...",
    "개인 맞춤형 프로필 로드 완료!"
  ];

  let currentStep = 0;
  statusEl.textContent = steps[0];

  const interval = setInterval(() => {
    currentStep++;
    if (currentStep < steps.length) {
      statusEl.textContent = steps[currentStep];
    } else {
      clearInterval(interval);
      calculateRecommendations();
      navigateScreen("dashboard");
      switchTab("home");
    }
  }, 900);
}

// ----------------------------------------------------
// Music Recommendation Algorithm
// ----------------------------------------------------
function calculateRecommendations() {
  const { mood, genres, artists } = state.surveyData;
  const timePeriod = getTimePeriod();

  // Score each song from database
  const scoredSongs = DESTUNE_DATA.songs.map(song => {
    let score = 0;
    let reasons = [];

    // 1. Genre score (+30 max)
    const genreOverlap = song.genres.filter(g => genres.includes(g));
    if (genreOverlap.length > 0) {
      score += 30;
      reasons.push(`${genreOverlap[0]} 장르 선호`);
    }

    // 2. Artist score (+30 max)
    if (artists.includes(song.artist)) {
      score += 30;
      reasons.push(`선호 아티스트 ${song.artist}`);
    } else {
      // Check similar artists
      const isSimilar = artists.some(prefArtist => {
        const matchingArtistObj = DESTUNE_DATA.artists.find(a => a.name === prefArtist);
        return matchingArtistObj && matchingArtistObj.similar.includes(song.artist);
      });
      if (isSimilar) {
        score += 15;
        reasons.push(`좋아하는 아티스트와 비슷한 스타일`);
      }
    }

    // 3. Mood score (+30 max)
    if (song.moods.includes(mood)) {
      score += 30;
      reasons.push(`현재 선호 분위기 (${mood}) 일치`);
    }

    // 4. Time of Day score (+10 max)
    const timeMatch = song.moods.some(m => timePeriod.moods.includes(m));
    if (timeMatch) {
      score += 10;
      reasons.push(`${timePeriod.name} 시간대에 적합`);
    }

    // Add a tiny randomness for organic variety
    score += Math.random() * 5;

    // Pick primary recommendation reason
    let primaryReason = "맞춤 추천곡";
    if (reasons.length > 0) {
      primaryReason = reasons[0];
      if (reasons.length > 1) {
        primaryReason += ` & ${reasons[1]}`;
      }
    }

    return { ...song, score, primaryReason };
  });

  // Sort and select top 10 recommended songs
  scoredSongs.sort((a, b) => b.score - a.score);
  state.recommendations.songs = scoredSongs.slice(0, 10);

  // Derive top 5 recommended artists based on recommended songs
  const recommendedArtistNames = [...new Set(state.recommendations.songs.map(s => s.artist))];
  const matchedArtists = recommendedArtistNames.map(name => {
    return DESTUNE_DATA.artists.find(a => a.name === name) || { name, genre: "Genre", bio: "Talented artist" };
  });
  
  // Fill up to 5 if needed
  if (matchedArtists.length < 5) {
    const remaining = DESTUNE_DATA.artists.filter(a => !matchedArtists.some(m => m.name === a.name));
    matchedArtists.push(...remaining.slice(0, 5 - matchedArtists.length));
  }
  
  state.recommendations.artists = matchedArtists.slice(0, 5);
}

// ----------------------------------------------------
// Dashboard Tabs Renderers
// ----------------------------------------------------
function renderTabContent() {
  const tab = state.activeTab;
  
  // Hide all tabs
  document.querySelectorAll(".dashboard-tab").forEach(tabEl => {
    tabEl.classList.remove("active");
  });

  // Show active tab
  const activeTabEl = document.getElementById(`${tab}-tab`);
  if (activeTabEl) {
    activeTabEl.classList.add("active");
  }

  // Render tab-specific UI
  if (tab === "home") {
    renderHomeTab();
  } else if (tab === "explore") {
    renderExploreTab();
  } else if (tab === "matching") {
    renderMatchingTab();
  } else if (tab === "library") {
    renderLibraryTab();
  }
}

// 1. Home Tab Render
function renderHomeTab() {
  const bannerTitle = document.getElementById("banner-title");
  const bannerDesc = document.getElementById("banner-desc");
  const bannerPill = document.getElementById("banner-pill");
  const songListContainer = document.getElementById("home-song-list");
  const artistGridContainer = document.getElementById("home-artist-grid");

  const timePeriod = getTimePeriod();
  
  // Filter recommendations based on Emotion selection (행복, 우울, 집중, 설렘)
  let filteredSongs = [...state.recommendations.songs];
  if (state.currentEmotionFilter !== "all") {
    const englishMoods = EMOTION_MAP[state.currentEmotionFilter] || [];
    filteredSongs = DESTUNE_DATA.songs
      .map(song => {
        let score = song.moods.filter(m => englishMoods.includes(m)).length * 40;
        if (state.surveyData.genres.some(g => song.genres.includes(g))) score += 20;
        return { ...song, score, primaryReason: `${state.currentEmotionFilter} 감성에 스며드는 곡` };
      })
      .filter(s => s.score > 0)
      .sort((a,b) => b.score - a.score)
      .slice(0, 10);
  }

  // Update Dynamic Banner
  bannerPill.innerHTML = `<span>🕒</span> ${timePeriod.name}`;
  if (state.currentEmotionFilter === "all") {
    bannerTitle.textContent = `오늘의 맞춤 뮤직 테라피`;
    bannerDesc.textContent = `회원님의 선호 장르(${state.surveyData.genres.join(", ")})와 아티스트를 바탕으로, ${timePeriod.name} 시간대에 듣기 편안한 맞춤곡을 추천합니다.`;
  } else {
    bannerTitle.textContent = `'${state.currentEmotionFilter}' 감성 큐레이션`;
    bannerDesc.textContent = `현재 '${state.currentEmotionFilter}' 감정에 어울리는 음악을 실시간으로 매칭해 드립니다.`;
  }

  // Render Song Rows
  songListContainer.innerHTML = "";
  if (filteredSongs.length === 0) {
    songListContainer.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-muted)">해당 조건에 만족하는 음악이 없습니다.</div>`;
  } else {
    filteredSongs.forEach((song, idx) => {
      const row = createSongRow(song, idx + 1);
      songListContainer.appendChild(row);
    });
  }

  // Render Artist Cards
  artistGridContainer.innerHTML = "";
  state.recommendations.artists.forEach(artist => {
    const card = createArtistCard(artist);
    artistGridContainer.appendChild(card);
  });

  // Highlight active emotion button
  document.querySelectorAll(".control-pill").forEach(pill => {
    pill.classList.remove("active");
    if (pill.dataset.emotion === state.currentEmotionFilter) {
      pill.classList.add("active");
    }
  });
}

function initHomeControls() {
  document.querySelectorAll(".control-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      state.currentEmotionFilter = pill.dataset.emotion;
      renderHomeTab();
    });
  });
}

// Helper: Create HTML Song Row
function createSongRow(song, rank) {
  const isPlaying = state.currentPlayingTrack && state.currentPlayingTrack.id === song.id && state.isPlaying;
  
  const row = document.createElement("div");
  row.className = `song-row ${isPlaying ? 'playing' : ''}`;
  row.dataset.id = song.id;

  const isLiked = state.favorites.songs.includes(song.id);
  const isDisliked = state.history.some(h => h.id === song.id && h.feedback === "dislike");

  // Create cover visual style
  const gradientSeed = (song.id * 35) % 360;
  const coverGradient = `linear-gradient(${gradientSeed}deg, var(--accent-purple), var(--accent-cyan))`;

  row.innerHTML = `
    <div class="song-art-container" style="background: ${coverGradient}">
      🎵
      <div class="song-art-overlay">
        <svg viewBox="0 0 24 24"><path d="${isPlaying ? 'M6 19h4V5H6v14zm8-14v14h4V5h-4z' : 'M8 5v14l11-7z'}"/></svg>
      </div>
    </div>
    <div class="song-info">
      <span class="song-title">${song.title}</span>
      <span class="song-artist">${song.artist}</span>
    </div>
    <div class="song-genre-badge">${song.genres.join(", ")}</div>
    <div class="song-reason">${song.primaryReason || '회원님 취향 매칭'}</div>
    <div class="song-actions">
      <button class="song-btn add-playlist-btn" title="플레이리스트에 추가">➕</button>
      <button class="song-btn like-btn ${isLiked ? 'liked' : ''}" title="좋아요">${isLiked ? '❤️' : '🤍'}</button>
      <button class="song-btn dislike-btn ${isDisliked ? 'disliked' : ''}" title="별로예요">👎</button>
    </div>
  `;

  // Play Event
  row.addEventListener("click", (e) => {
    // Prevent play if clicked on buttons
    if (e.target.closest(".song-btn")) return;
    playSong(song);
  });

  // Action Buttons
  row.querySelector(".add-playlist-btn").addEventListener("click", () => {
    openAddPlaylistModal(song.id);
  });

  row.querySelector(".like-btn").addEventListener("click", () => {
    toggleLikeSong(song.id);
  });

  row.querySelector(".dislike-btn").addEventListener("click", () => {
    toggleDislikeSong(song.id);
  });

  return row;
}

// Helper: Create HTML Artist Card
function createArtistCard(artist) {
  const isFav = state.favorites.artists.includes(artist.name);
  const card = document.createElement("div");
  card.className = "artist-card";
  card.innerHTML = `
    <div class="artist-photo">🎤</div>
    <div class="artist-card-name">${artist.name}</div>
    <div class="artist-card-genre">${artist.genre}</div>
    <button class="artist-fav-btn ${isFav ? 'active' : ''}">${isFav ? '구독 중' : '구독'}</button>
  `;

  card.querySelector(".artist-fav-btn").addEventListener("click", () => {
    toggleFavArtist(artist.name);
  });

  return card;
}

// 2. Explore Tab Render
function renderExploreTab() {
  const searchInput = document.getElementById("explore-search");
  const filterGenre = document.getElementById("explore-filter-genre");
  const filterMood = document.getElementById("explore-filter-mood");
  const resultsContainer = document.getElementById("explore-results");

  function performSearch() {
    const query = searchInput.value.toLowerCase().trim();
    const selectedGenre = filterGenre.value;
    const selectedMood = filterMood.value;

    let filtered = DESTUNE_DATA.songs.filter(song => {
      const matchQuery = song.title.toLowerCase().includes(query) || song.artist.toLowerCase().includes(query);
      const matchGenre = selectedGenre === "all" || song.genres.includes(selectedGenre);
      const matchMood = selectedMood === "all" || song.moods.includes(selectedMood);
      return matchQuery && matchGenre && matchMood;
    });

    resultsContainer.innerHTML = "";
    if (filtered.length === 0) {
      resultsContainer.innerHTML = `<div style="text-align:center;grid-column:1/-1;padding:40px;color:var(--text-muted)">검색 결과가 없습니다.</div>`;
    } else {
      filtered.forEach((song, idx) => {
        const row = createSongRow(song, idx + 1);
        resultsContainer.appendChild(row);
      });
    }
  }

  // Bind events if not already done
  if (!searchInput.dataset.bound) {
    searchInput.addEventListener("input", performSearch);
    filterGenre.addEventListener("change", performSearch);
    filterMood.addEventListener("change", performSearch);
    searchInput.dataset.bound = true;
  }

  performSearch();
}

// 3. Matching Tab Render
function renderMatchingTab() {
  const listContainer = document.getElementById("matching-users-list");
  const detailContainer = document.getElementById("matching-detail-view");

  listContainer.innerHTML = "";

  // Calculate similarity scores for all mock users
  const scoredUsers = DESTUNE_DATA.users.map(u => {
    let score = 0;
    
    // Genre overlap (max 40)
    const genreOverlap = u.favGenres.filter(g => state.surveyData.genres.includes(g));
    score += (genreOverlap.length / Math.max(state.surveyData.genres.length, 1)) * 40;

    // Artist overlap (max 40)
    const artistOverlap = u.favArtists.filter(a => state.surveyData.artists.includes(a));
    score += (artistOverlap.length / Math.max(state.surveyData.artists.length, 1)) * 40;

    // Mood match (max 20)
    if (u.moodPref === state.surveyData.mood) {
      score += 20;
    }

    // Baseline minimum to keep matching % look high and nice
    const percent = Math.min(98, Math.round(55 + (score * 0.43)));

    return { ...u, percent };
  });

  scoredUsers.sort((a, b) => b.percent - a.percent);

  scoredUsers.forEach(user => {
    const item = document.createElement("div");
    item.className = `matching-item ${state.selectedMatchUserId === user.id ? 'active' : ''}`;
    item.innerHTML = `
      <div class="matching-avatar">${user.avatar}</div>
      <div class="matching-info">
        <div class="matching-name">${user.name}</div>
        <div class="matching-desc">${user.intro}</div>
      </div>
      <div class="matching-score">
        ${user.percent}%
        <span>유사도</span>
      </div>
    `;

    item.addEventListener("click", () => {
      state.selectedMatchUserId = user.id;
      renderMatchingTab();
    });

    listContainer.appendChild(item);
  });

  // Render detail view (Chat / Profile)
  if (state.selectedMatchUserId) {
    const user = scoredUsers.find(u => u.id === state.selectedMatchUserId);
    if (user) {
      renderChatDetail(user);
    }
  } else {
    detailContainer.innerHTML = `
      <div class="matching-detail-placeholder">
        <svg viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
        <p>왼쪽 목록에서 나와 취향이 비슷한 사용자를 선택해 주세요.</p>
        <p style="font-size: 13px; margin-top: 8px;">실시간 매칭 및 음악 추천 플레이리스트를 공유할 수 있습니다.</p>
      </div>
    `;
  }
}

function renderChatDetail(user) {
  const detailContainer = document.getElementById("matching-detail-view");
  
  detailContainer.innerHTML = `
    <div class="matching-detail-header">
      <div class="chat-user-info">
        <div class="matching-avatar" style="width: 38px; height: 38px; font-size: 22px;">${user.avatar}</div>
        <div>
          <div class="chat-user-name">${user.name}</div>
          <div class="chat-user-status">온라인 • 취향 유사도 ${user.percent}%</div>
        </div>
      </div>
      <button class="btn btn-secondary load-playlist-btn" style="width:auto; padding: 8px 14px; font-size: 12px;">공유 플레이리스트</button>
    </div>
    <div class="chat-box" id="chat-box-messages"></div>
    <div class="chat-input-area">
      <input type="text" class="chat-input" id="chat-message-input" placeholder="음악 취향에 대해 대화를 나눠보세요...">
      <button class="chat-send-btn" id="chat-send-btn">
        <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
      </button>
    </div>
  `;

  // Render previous chat messages
  const chatMessages = state.chatLogs[user.id] || [
    { sender: "them", text: user.chatResponses.hello, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }
  ];
  state.chatLogs[user.id] = chatMessages; // Save default greeting

  const chatBox = document.getElementById("chat-box-messages");
  chatBox.innerHTML = "";
  chatMessages.forEach(msg => {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${msg.sender === 'me' ? 'outgoing' : 'incoming'}`;
    bubble.textContent = msg.text;
    chatBox.appendChild(bubble);
  });
  chatBox.scrollTop = chatBox.scrollHeight;

  // Bind send event
  const input = document.getElementById("chat-message-input");
  const sendBtn = document.getElementById("chat-send-btn");

  function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    // Append user message
    const timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const userMsgObj = { sender: "me", text: text, time: timestamp };
    chatMessages.push(userMsgObj);
    state.chatLogs[user.id] = chatMessages;
    saveStateToStorage();

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble outgoing";
    bubble.textContent = text;
    chatBox.appendChild(bubble);
    chatBox.scrollTop = chatBox.scrollHeight;
    input.value = "";

    // Bot Response trigger
    setTimeout(() => {
      let replyText = user.chatResponses.default;
      const lowerText = text.toLowerCase();

      if (lowerText.includes("안녕") || lowerText.includes("하이") || lowerText.includes("hello") || lowerText.includes("반가")) {
        replyText = user.chatResponses.hello;
      } else if (lowerText.includes("장르") || lowerText.includes("힙합") || lowerText.includes("재즈") || lowerText.includes("클래식") || lowerText.includes("팝") || lowerText.includes("노래") || lowerText.includes("곡")) {
        replyText = user.chatResponses.genre;
      } else if (lowerText.includes("추천") || lowerText.includes("플레이리스트") || lowerText.includes("플리") || lowerText.includes("목록")) {
        replyText = user.chatResponses.recommend;
      } else if (lowerText.includes("잘가") || lowerText.includes("바이") || lowerText.includes("종료") || lowerText.includes("수고")) {
        replyText = user.chatResponses.bye;
      }

      const botMsgObj = { sender: "them", text: replyText, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) };
      chatMessages.push(botMsgObj);
      state.chatLogs[user.id] = chatMessages;
      saveStateToStorage();

      const botBubble = document.createElement("div");
      botBubble.className = "chat-bubble incoming";
      botBubble.textContent = replyText;
      chatBox.appendChild(botBubble);
      chatBox.scrollTop = chatBox.scrollHeight;
    }, 1200);
  }

  sendBtn.addEventListener("click", sendMessage);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  // Display user's playlists in a modal style
  detailContainer.querySelector(".load-playlist-btn").addEventListener("click", () => {
    openSharedPlaylistsModal(user);
  });
}

function openSharedPlaylistsModal(user) {
  const modal = document.getElementById("playlist-add-modal");
  const modalTitle = modal.querySelector(".modal-title");
  const listContainer = modal.querySelector(".playlist-modal-list");

  modalTitle.textContent = `${user.name} 님의 플레이리스트`;
  modal.classList.add("active");

  listContainer.innerHTML = "";
  user.playlists.forEach(pl => {
    const item = document.createElement("div");
    item.className = "playlist-card";
    item.style.padding = "12px";
    item.style.marginBottom = "8px";
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    
    item.innerHTML = `
      <div>
        <div style="font-weight:700; font-size:14px; margin-bottom:4px;">${pl.title}</div>
        <div style="font-size:11px; color:var(--text-secondary)">${pl.tracks.length}곡 수록</div>
      </div>
      <button class="btn btn-primary import-pl-btn" style="width:auto; padding:6px 12px; font-size:12px;">라이브러리에 저장</button>
    `;

    item.querySelector(".import-pl-btn").addEventListener("click", () => {
      // Import into customPlaylists
      const importedPlaylist = {
        id: "imported_" + Date.now(),
        title: pl.title,
        desc: `${user.name} 님으로부터 공유받은 리스트: ${pl.desc}`,
        tracks: [...pl.tracks],
        coverStyle: "gradient_" + ((Math.random()*5)|0),
        isPublic: false
      };
      state.customPlaylists.push(importedPlaylist);
      saveStateToStorage();
      alert(`'${pl.title}' 플레이리스트가 내 라이브러리에 저장되었습니다.`);
      modal.classList.remove("active");
    });

    listContainer.appendChild(item);
  });
}

// 4. Library Tab Render
function renderLibraryTab() {
  const viewDetailContainer = document.getElementById("playlist-detail-view");
  const mainLibraryView = document.getElementById("library-main-view");

  if (state.selectedPlaylistDetail) {
    // Render detailed playlist view
    mainLibraryView.style.display = "none";
    viewDetailContainer.style.display = "block";
    renderPlaylistDetail(state.selectedPlaylistDetail);
  } else {
    // Render main library view
    mainLibraryView.style.display = "block";
    viewDetailContainer.style.display = "none";
    renderLibraryMain();
  }
}

function renderLibraryMain() {
  const customGrid = document.getElementById("lib-custom-playlists");
  const favSongsContainer = document.getElementById("lib-fav-songs");
  const favArtistsContainer = document.getElementById("lib-fav-artists");

  // Custom playlists
  customGrid.innerHTML = `
    <div class="playlist-card" id="btn-create-playlist-trigger" style="display:flex; flex-direction:column; align-items:center; justify-content:center; border: 2px dashed var(--border-glass);">
      <span style="font-size:32px; margin-bottom:8px;">➕</span>
      <span style="font-weight:700; font-size:13px;">새 플레이리스트 생성</span>
    </div>
  `;

  document.getElementById("btn-create-playlist-trigger").addEventListener("click", () => {
    openCreatePlaylistModal();
  });

  state.customPlaylists.forEach(pl => {
    const card = document.createElement("div");
    card.className = "playlist-card";
    const gradientSeed = pl.title.charCodeAt(0) * 15;
    const coverGradient = `linear-gradient(${gradientSeed}deg, var(--accent-indigo), var(--accent-pink))`;

    card.innerHTML = `
      <div class="playlist-cover" style="background: ${coverGradient}">
        💿
        <div class="playlist-cover-overlay">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
        </div>
      </div>
      <div class="playlist-title">${pl.title}</div>
      <div class="playlist-info">
        <span>${pl.tracks.length}곡 수록</span>
        <span style="color:var(--accent-cyan); font-weight:600;">${pl.isPublic ? '공개' : '비공개'}</span>
      </div>
    `;

    card.addEventListener("click", () => {
      state.selectedPlaylistDetail = pl;
      renderLibraryTab();
    });

    customGrid.appendChild(card);
  });

  // Favorite Songs
  favSongsContainer.innerHTML = "";
  if (state.favorites.songs.length === 0) {
    favSongsContainer.innerHTML = `<div style="padding:20px; color:var(--text-muted); text-align:center;">저장된 곡이 없습니다.</div>`;
  } else {
    state.favorites.songs.forEach((songId, idx) => {
      const song = DESTUNE_DATA.songs.find(s => s.id === songId);
      if (song) {
        const row = createSongRow(song, idx + 1);
        favSongsContainer.appendChild(row);
      }
    });
  }

  // Favorite Artists
  favArtistsContainer.innerHTML = "";
  if (state.favorites.artists.length === 0) {
    favArtistsContainer.innerHTML = `<div style="padding:20px; color:var(--text-muted); text-align:center;">구독 중인 아티스트가 없습니다.</div>`;
  } else {
    state.favorites.artists.forEach(artistName => {
      const artist = DESTUNE_DATA.artists.find(a => a.name === artistName) || { name: artistName, genre: "장르", bio: "소개" };
      const card = createArtistCard(artist);
      favArtistsContainer.appendChild(card);
    });
  }
}

// ----------------------------------------------------
// Playlist Detail & CRUD
// ----------------------------------------------------
function renderPlaylistDetail(playlist) {
  const detailContainer = document.getElementById("playlist-detail-view");
  const gradientSeed = playlist.title.charCodeAt(0) * 15;
  const coverGradient = `linear-gradient(${gradientSeed}deg, var(--accent-indigo), var(--accent-pink))`;

  detailContainer.innerHTML = `
    <button class="detail-back-btn" id="playlist-detail-back"><span>&larr;</span> 라이브러리로 돌아가기</button>
    <div class="detail-header">
      <div class="detail-cover" style="background:${coverGradient}">💿</div>
      <div class="detail-info">
        <span class="detail-tag">${playlist.isPublic ? 'Public Playlist' : 'Private Playlist'}</span>
        <h1 class="detail-title">${playlist.title}</h1>
        <p class="detail-desc">${playlist.desc || '설명이 없습니다.'}</p>
        <div class="detail-metadata">총 ${playlist.tracks.length}곡 • 생성자: ${state.currentUser.id}</div>
      </div>
    </div>
    <div class="detail-actions">
      <button class="btn btn-secondary" id="playlist-edit-btn" style="width:auto;">정보 수정</button>
      <button class="btn btn-secondary" id="playlist-delete-btn" style="width:auto; color:var(--accent-pink)">삭제</button>
      <button class="btn btn-secondary" id="playlist-share-btn" style="width:auto;">링크 공유</button>
    </div>
    <div class="song-list" id="playlist-detail-song-list"></div>
  `;

  // Back action
  document.getElementById("playlist-detail-back").addEventListener("click", () => {
    state.selectedPlaylistDetail = null;
    renderLibraryTab();
  });

  // Edit action
  document.getElementById("playlist-edit-btn").addEventListener("click", () => {
    openEditPlaylistModal(playlist);
  });

  // Delete action
  document.getElementById("playlist-delete-btn").addEventListener("click", () => {
    if (confirm("정말로 이 플레이리스트를 삭제하시겠습니까?")) {
      state.customPlaylists = state.customPlaylists.filter(pl => pl.id !== playlist.id);
      saveStateToStorage();
      state.selectedPlaylistDetail = null;
      renderLibraryTab();
    }
  });

  // Share action
  document.getElementById("playlist-share-btn").addEventListener("click", () => {
    navigator.clipboard.writeText(window.location.href);
    alert("플레이리스트 링크가 클립보드에 복사되었습니다! (데모 링크)");
  });

  // Render tracks
  const songList = document.getElementById("playlist-detail-song-list");
  songList.innerHTML = "";
  
  if (playlist.tracks.length === 0) {
    songList.innerHTML = `<div style="padding:40px; text-align:center; color:var(--text-muted)">플레이리스트가 비어 있습니다. 탐색 탭에서 곡을 추가해 보세요!</div>`;
  } else {
    playlist.tracks.forEach((songId, idx) => {
      const song = DESTUNE_DATA.songs.find(s => s.id === songId);
      if (song) {
        // We create custom rows for playlist containing up/down ordering and delete track btn
        const isPlaying = state.currentPlayingTrack && state.currentPlayingTrack.id === song.id && state.isPlaying;
        const row = document.createElement("div");
        row.className = `song-row ${isPlaying ? 'playing' : ''}`;
        row.style.gridTemplateColumns = "48px 2fr 1.5fr 100px 140px";
        
        row.innerHTML = `
          <div class="song-art-container" style="background: ${coverGradient}">
            🎵
            <div class="song-art-overlay">
              <svg viewBox="0 0 24 24"><path d="${isPlaying ? 'M6 19h4V5H6v14zm8-14v14h4V5h-4z' : 'M8 5v14l11-7z'}"/></svg>
            </div>
          </div>
          <div class="song-info">
            <span class="song-title">${song.title}</span>
            <span class="song-artist">${song.artist}</span>
          </div>
          <div class="song-genre-badge">${song.genres.join(", ")}</div>
          <div style="display:flex; gap:8px;">
            <button class="song-btn order-up" title="위로">▲</button>
            <button class="song-btn order-down" title="아래로">▼</button>
          </div>
          <div class="song-actions">
            <button class="song-btn remove-track-btn" style="color:var(--accent-pink)" title="삭제">삭제</button>
          </div>
        `;

        row.addEventListener("click", (e) => {
          if (e.target.closest(".song-btn")) return;
          playSong(song);
        });

        // Up/Down reordering logic
        row.querySelector(".order-up").addEventListener("click", () => {
          if (idx > 0) {
            const temp = playlist.tracks[idx];
            playlist.tracks[idx] = playlist.tracks[idx - 1];
            playlist.tracks[idx - 1] = temp;
            saveStateToStorage();
            renderPlaylistDetail(playlist);
          }
        });

        row.querySelector(".order-down").addEventListener("click", () => {
          if (idx < playlist.tracks.length - 1) {
            const temp = playlist.tracks[idx];
            playlist.tracks[idx] = playlist.tracks[idx + 1];
            playlist.tracks[idx + 1] = temp;
            saveStateToStorage();
            renderPlaylistDetail(playlist);
          }
        });

        // Remove track logic
        row.querySelector(".remove-track-btn").addEventListener("click", () => {
          playlist.tracks.splice(idx, 1);
          saveStateToStorage();
          renderPlaylistDetail(playlist);
        });

        songList.appendChild(row);
      }
    });
  }
}

// ----------------------------------------------------
// Playlists Modals Controllers
// ----------------------------------------------------
function openCreatePlaylistModal() {
  const modal = document.getElementById("playlist-create-modal");
  const form = document.getElementById("playlist-create-form");
  
  modal.querySelector(".modal-title").textContent = "새 플레이리스트 생성";
  document.getElementById("playlist-edit-id").value = ""; // blank means create
  document.getElementById("playlist-title-input").value = "";
  document.getElementById("playlist-desc-input").value = "";
  document.getElementById("playlist-public-input").checked = false;

  modal.classList.add("active");
}

function openEditPlaylistModal(playlist) {
  const modal = document.getElementById("playlist-create-modal");
  
  modal.querySelector(".modal-title").textContent = "플레이리스트 정보 수정";
  document.getElementById("playlist-edit-id").value = playlist.id;
  document.getElementById("playlist-title-input").value = playlist.title;
  document.getElementById("playlist-desc-input").value = playlist.desc;
  document.getElementById("playlist-public-input").checked = playlist.isPublic;

  modal.classList.add("active");
}

function initPlaylistModalForms() {
  const modal = document.getElementById("playlist-create-modal");
  const form = document.getElementById("playlist-create-form");
  const cancelBtn = document.getElementById("playlist-create-cancel");
  const closeBtn = modal.querySelector(".modal-close");

  function closeModal() {
    modal.classList.remove("active");
  }

  cancelBtn.addEventListener("click", closeModal);
  closeBtn.addEventListener("click", closeModal);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("playlist-edit-id").value;
    const title = document.getElementById("playlist-title-input").value.trim();
    const desc = document.getElementById("playlist-desc-input").value.trim();
    const isPublic = document.getElementById("playlist-public-input").checked;

    if (!title) {
      alert("제목을 입력해 주세요.");
      return;
    }

    if (id) {
      // Edit mode
      const playlist = state.customPlaylists.find(pl => pl.id === id);
      if (playlist) {
        playlist.title = title;
        playlist.desc = desc;
        playlist.isPublic = isPublic;
      }
    } else {
      // Create mode
      const newPlaylist = {
        id: "playlist_" + Date.now(),
        title: title,
        desc: desc,
        tracks: [],
        coverStyle: "gradient_" + ((Math.random()*5)|0),
        isPublic: isPublic
      };
      state.customPlaylists.push(newPlaylist);
    }

    saveStateToStorage();
    closeModal();
    renderLibraryTab();
  });
}

// Add Song to Playlist Modal
function openAddPlaylistModal(songId) {
  const modal = document.getElementById("playlist-add-modal");
  const listContainer = modal.querySelector(".playlist-modal-list");
  const modalTitle = modal.querySelector(".modal-title");

  modalTitle.textContent = "플레이리스트에 노래 추가";
  modal.classList.add("active");

  listContainer.innerHTML = "";

  if (state.customPlaylists.length === 0) {
    listContainer.innerHTML = `
      <div style="padding:20px; text-align:center; color:var(--text-muted)">
        생성된 플레이리스트가 없습니다.<br>
        <button class="btn btn-primary" id="modal-create-pl-btn" style="margin-top:12px; width:auto; font-size:12px; padding:8px 16px;">새 플레이리스트 만들기</button>
      </div>
    `;
    listContainer.querySelector("#modal-create-pl-btn").addEventListener("click", () => {
      modal.classList.remove("active");
      openCreatePlaylistModal();
    });
    return;
  }

  state.customPlaylists.forEach(pl => {
    const item = document.createElement("div");
    item.className = "playlist-card";
    item.style.padding = "12px";
    item.style.marginBottom = "8px";
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    
    const isAlreadyAdded = pl.tracks.includes(songId);

    item.innerHTML = `
      <div>
        <div style="font-weight:700; font-size:14px; margin-bottom:4px;">${pl.title}</div>
        <div style="font-size:11px; color:var(--text-secondary)">${pl.tracks.length}곡 수록</div>
      </div>
      <button class="btn btn-primary add-track-btn" style="width:auto; padding:6px 12px; font-size:12px;" ${isAlreadyAdded ? 'disabled style="background:var(--text-muted);"' : ''}>
        ${isAlreadyAdded ? '추가됨' : '추가'}
      </button>
    `;

    if (!isAlreadyAdded) {
      item.querySelector(".add-track-btn").addEventListener("click", () => {
        pl.tracks.push(songId);
        saveStateToStorage();
        modal.classList.remove("active");
        renderLibraryTab();
      });
    }

    listContainer.appendChild(item);
  });
}

function initPlaylistAddModal() {
  const modal = document.getElementById("playlist-add-modal");
  modal.querySelector(".modal-close").addEventListener("click", () => {
    modal.classList.remove("active");
  });
}

// ----------------------------------------------------
// Favorites & Feedback Logic
// ----------------------------------------------------
function toggleLikeSong(songId) {
  const idx = state.favorites.songs.indexOf(songId);
  if (idx > -1) {
    state.favorites.songs.splice(idx, 1);
  } else {
    state.favorites.songs.push(songId);
    // Remove from dislikes if it was there
    state.history = state.history.filter(h => !(h.id === songId && h.feedback === "dislike"));
  }
  
  saveStateToStorage();
  
  // Refresh views
  if (state.activeTab === "home") renderHomeTab();
  if (state.activeTab === "explore") renderExploreTab();
  if (state.activeTab === "library") renderLibraryTab();
}

function toggleDislikeSong(songId) {
  const existing = state.history.find(h => h.id === songId);
  if (existing && existing.feedback === "dislike") {
    state.history = state.history.filter(h => h.id !== songId);
  } else {
    // Save dislike feedback
    state.history = state.history.filter(h => h.id !== songId);
    state.history.push({ id: songId, feedback: "dislike", date: new Date().toISOString() });
    
    // Remove from likes
    state.favorites.songs = state.favorites.songs.filter(id => id !== songId);
    
    // Re-curate recommendations so dislike is immediately incorporated
    calculateRecommendations();
  }

  saveStateToStorage();
  
  // Refresh views
  if (state.activeTab === "home") renderHomeTab();
  if (state.activeTab === "explore") renderExploreTab();
  if (state.activeTab === "library") renderLibraryTab();
}

function toggleFavArtist(artistName) {
  const idx = state.favorites.artists.indexOf(artistName);
  if (idx > -1) {
    state.favorites.artists.splice(idx, 1);
  } else {
    state.favorites.artists.push(artistName);
  }
  
  saveStateToStorage();
  
  if (state.activeTab === "home") renderHomeTab();
  if (state.activeTab === "library") renderLibraryTab();
}

// ----------------------------------------------------
// Persistent Audio Player & Web Audio Synth Loops
// ----------------------------------------------------
function playSong(song) {
  initAudio();
  
  const wasPlaying = state.currentPlayingTrack && state.currentPlayingTrack.id === song.id;

  if (wasPlaying) {
    togglePlayPause();
    return;
  }

  stopPlaying();
  
  state.currentPlayingTrack = song;
  state.isPlaying = true;

  // Render bottom bar details
  document.getElementById("player-song-title").textContent = song.title;
  document.getElementById("player-song-artist").textContent = song.artist;
  document.getElementById("player-play-btn-icon").setAttribute("d", "M6 19h4V5H6v14zm8-14v14h4V5h-4z"); // pause icon
  document.getElementById("player-art-disc").classList.add("playing");
  
  const [min, sec] = song.duration.split(":");
  trackDurationSeconds = parseInt(min) * 60 + parseInt(sec);
  document.getElementById("player-duration").textContent = song.duration;
  
  trackElapsedSeconds = 0;
  document.getElementById("player-current-time").textContent = "0:00";
  updateProgressBar(0);

  // Parse key and pitch frequency
  const baseFreq = getPitchFrequency(song.key);

  // Trigger synth loop
  startSynthLoop(song.style, baseFreq, song.tempo);

  // Start timeline ticker
  playbackStartTime = audioCtx.currentTime;
  timelineIntervalId = setInterval(() => {
    if (state.isPlaying) {
      trackElapsedSeconds++;
      if (trackElapsedSeconds >= trackDurationSeconds) {
        skipTrack(1); // Auto-play next track
      } else {
        document.getElementById("player-current-time").textContent = formatTime(trackElapsedSeconds);
        updateProgressBar(trackElapsedSeconds / trackDurationSeconds);
      }
    }
  }, 1000);

  // Sync rows in the dashboard lists
  syncSongRowHighlight();
}

function togglePlayPause() {
  if (!state.currentPlayingTrack) return;
  initAudio();

  if (state.isPlaying) {
    // Pause synth
    state.isPlaying = false;
    document.getElementById("player-play-btn-icon").setAttribute("d", "M8 5v14l11-7z"); // play icon
    document.getElementById("player-art-disc").classList.remove("playing");
    if (audioCtx.state === "running") {
      audioCtx.suspend();
    }
  } else {
    // Resume synth
    state.isPlaying = true;
    document.getElementById("player-play-btn-icon").setAttribute("d", "M6 19h4V5H6v14zm8-14v14h4V5h-4z"); // pause icon
    document.getElementById("player-art-disc").classList.add("playing");
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }
  syncSongRowHighlight();
}

function stopPlaying() {
  state.isPlaying = false;
  state.currentPlayingTrack = null;
  
  document.getElementById("player-play-btn-icon").setAttribute("d", "M8 5v14l11-7z"); // play icon
  document.getElementById("player-art-disc").classList.remove("playing");

  if (synthIntervalId) {
    clearInterval(synthIntervalId);
    synthIntervalId = null;
  }
  if (timelineIntervalId) {
    clearInterval(timelineIntervalId);
    timelineIntervalId = null;
  }
  synthTimeouts.forEach(clearTimeout);
  synthTimeouts = [];

  // Stop active oscillators
  currentOscillators.forEach(osc => {
    try { osc.stop(); } catch(e){}
  });
  currentOscillators = [];

  updateProgressBar(0);
  document.getElementById("player-current-time").textContent = "0:00";
  document.getElementById("player-duration").textContent = "0:00";
  document.getElementById("player-song-title").textContent = "노래를 선택하세요";
  document.getElementById("player-song-artist").textContent = "선택된 곡 없음";
  
  syncSongRowHighlight();
}

function skipTrack(direction) {
  // Try to find current track list context
  let currentList = state.recommendations.songs;
  if (state.activeTab === "library" && state.selectedPlaylistDetail) {
    // Use playlist tracks
    currentList = state.selectedPlaylistDetail.tracks.map(id => DESTUNE_DATA.songs.find(s => s.id === id)).filter(Boolean);
  } else if (state.activeTab === "explore") {
    // Use list from search output if we want, but default to recommendations
  }

  if (currentList.length === 0) return;

  let currentIndex = currentList.findIndex(s => s.id === state.currentPlayingTrack?.id);
  if (currentIndex === -1) {
    playSong(currentList[0]);
    return;
  }

  let nextIndex = currentIndex + direction;
  if (nextIndex >= currentList.length) nextIndex = 0;
  if (nextIndex < 0) nextIndex = currentList.length - 1;

  playSong(currentList[nextIndex]);
}

// Sync playlist song highlights in lists
function syncSongRowHighlight() {
  document.querySelectorAll(".song-row").forEach(row => {
    const rowId = parseInt(row.dataset.id);
    if (state.currentPlayingTrack && rowId === state.currentPlayingTrack.id && state.isPlaying) {
      row.classList.add("playing");
      const icon = row.querySelector(".song-art-overlay svg path");
      if (icon) icon.setAttribute("d", "M6 19h4V5H6v14zm8-14v14h4V5h-4z"); // Pause
    } else {
      row.classList.remove("playing");
      const icon = row.querySelector(".song-art-overlay svg path");
      if (icon) icon.setAttribute("d", "M8 5v14l11-7z"); // Play
    }
  });
}

// ----------------------------------------------------
// Web Audio Synthesis Core Engine
// ----------------------------------------------------
function getPitchFrequency(keyName) {
  // Map typical music keys to frequencies
  const keyMap = {
    "C": 261.63, "C#m": 277.18, "Db": 277.18, "D": 293.66, "D#m": 311.13, 
    "Eb": 311.13, "E": 329.63, "Ebm": 311.13, "Em": 329.63, "F": 349.23, 
    "F#m": 369.99, "Fm": 349.23, "G": 392.00, "G#m": 415.30, "Ab": 415.30, 
    "Abm": 415.30, "A": 440.00, "Am": 440.00, "Bb": 466.16, "B": 493.88
  };
  return keyMap[keyName] || 261.63; // C4 default
}

function startSynthLoop(style, baseFreq, bpm) {
  const beatDuration = 60 / bpm; // duration of 1 beat in seconds
  
  if (style === "piano") {
    // Calm/Classical slow arpeggiated piano chords
    const chordProgression = [
      [1.0, 1.25, 1.5], // I (C major pentatonic style ratios)
      [1.33, 1.66, 2.0], // IV
      [1.5, 1.875, 2.25], // V
      [1.2, 1.5, 1.8] // vi
    ];
    let chordIdx = 0;

    const playChordPattern = () => {
      const ratios = chordProgression[chordIdx];
      chordIdx = (chordIdx + 1) % chordProgression.length;

      ratios.forEach((ratio, noteIdx) => {
        const timeout = setTimeout(() => {
          if (state.isPlaying) {
            triggerSineNote(baseFreq * ratio, 1.2, 0.15); // gentle decay sine note
          }
        }, noteIdx * beatDuration * 1000 * 0.5); // 8th note stagger
        synthTimeouts.push(timeout);
      });
    };

    playChordPattern();
    synthIntervalId = setInterval(playChordPattern, beatDuration * 1000 * 4); // chord every 4 beats

  } else if (style === "pad") {
    // Sad/Emotional slow minor synth pads
    const chordProgression = [
      [1.0, 1.2, 1.5], // minor i
      [1.33, 1.6, 2.0], // minor iv
      [1.2, 1.5, 1.8], // VI major
      [1.5, 1.8, 2.25] // v minor
    ];
    let chordIdx = 0;

    const playPadPattern = () => {
      const ratios = chordProgression[chordIdx];
      chordIdx = (chordIdx + 1) % chordProgression.length;
      
      // Stop previous pads
      currentOscillators.forEach(osc => {
        try { osc.stop(); } catch(e){}
      });
      currentOscillators = [];

      ratios.forEach(ratio => {
        if (state.isPlaying) {
          const osc = triggerPadNote(baseFreq * ratio, beatDuration * 3.8);
          if (osc) currentOscillators.push(osc);
        }
      });
    };

    playPadPattern();
    synthIntervalId = setInterval(playPadPattern, beatDuration * 1000 * 4);

  } else if (style === "synth") {
    // Exciting fast synth arpeggio
    const pentatonicRatios = [1.0, 1.125, 1.25, 1.5, 1.66, 2.0];
    let step = 0;

    const playSynthPattern = () => {
      const ratio = pentatonicRatios[step % pentatonicRatios.length];
      step++;
      
      // Simple arpeggio melody
      triggerTriangleNote(baseFreq * ratio, 0.25, 0.2);
      
      // Simple kick beat simulation every 4th step
      if (step % 4 === 0) {
        triggerKick();
      }
    };

    playSynthPattern();
    synthIntervalId = setInterval(playSynthPattern, beatDuration * 1000 * 0.5); // 8th notes

  } else {
    // "lofi" - Focused steady mellow arpeggio and beat
    const chordProgression = [
      [1.0, 1.25, 1.5, 1.875], // major 7th
      [1.2, 1.44, 1.8, 2.16]   // minor 7th
    ];
    let step = 0;

    const playLofiPattern = () => {
      const chord = chordProgression[Math.floor(step / 8) % chordProgression.length];
      const ratio = chord[step % chord.length];
      
      // Trigger soft triangle note (electric piano style)
      triggerTriangleNote(baseFreq * ratio * 0.5, 0.6, 0.12);

      // Trigger soft lofi brush snare on backbeats (2 and 4)
      if (step % 8 === 2 || step % 8 === 6) {
        triggerSnareNoise();
      }
      
      step = (step + 1) % 16;
    };

    playLofiPattern();
    synthIntervalId = setInterval(playLofiPattern, beatDuration * 1000 * 0.5); // 8th note grid
  }
}

// Synth oscillators triggers
function triggerSineNote(freq, duration, velocity = 0.2) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  noteGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  noteGain.gain.linearRampToValueAtTime(velocity, audioCtx.currentTime + 0.05);
  noteGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(noteGain);
  noteGain.connect(gainNode);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration);
}

function triggerTriangleNote(freq, duration, velocity = 0.2) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  noteGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  noteGain.gain.linearRampToValueAtTime(velocity, audioCtx.currentTime + 0.02);
  noteGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(noteGain);
  noteGain.connect(gainNode);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration);
}

function triggerPadNote(freq, duration) {
  if (!audioCtx) return null;
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  // Soft low pass filter to make it sound warm
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(600, audioCtx.currentTime);

  noteGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  noteGain.gain.linearRampToValueAtTime(0.06, audioCtx.currentTime + 0.5); // slow attack
  noteGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(filter);
  filter.connect(noteGain);
  noteGain.connect(gainNode);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration);
  return osc;
}

// Simple analog kick drum synthesis
function triggerKick() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();

  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);

  noteGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  noteGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);

  osc.connect(noteGain);
  noteGain.connect(gainNode);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.2);
}

// Soft lofi snare noise synthesis
function triggerSnareNoise() {
  if (!audioCtx) return;
  
  // Create buffer filled with noise
  const bufferSize = audioCtx.sampleRate * 0.12; // 0.12 seconds
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noiseNode = audioCtx.createBufferSource();
  noiseNode.buffer = buffer;

  // Bandpass filter to make it sound like a snare wire
  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1000;

  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);

  noiseNode.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(gainNode);

  noiseNode.start(audioCtx.currentTime);
}

// ----------------------------------------------------
// UI Player Bar Elements Sync
// ----------------------------------------------------
function initPlayerBar() {
  const playBtn = document.getElementById("player-play-btn");
  const stopBtn = document.getElementById("player-stop-btn");
  const prevBtn = document.getElementById("player-prev-btn");
  const nextBtn = document.getElementById("player-next-btn");
  const volSlider = document.getElementById("player-vol-slider");
  const progressBarContainer = document.getElementById("player-progress-container");

  playBtn.addEventListener("click", togglePlayPause);
  stopBtn.addEventListener("click", stopPlaying);
  prevBtn.addEventListener("click", () => skipTrack(-1));
  nextBtn.addEventListener("click", () => skipTrack(1));

  volSlider.addEventListener("input", (e) => {
    const vol = parseFloat(e.target.value);
    if (gainNode) {
      gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
    }
  });

  // Timeline seeking
  progressBarContainer.addEventListener("click", (e) => {
    if (!state.currentPlayingTrack) return;
    const rect = progressBarContainer.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    
    // Jump track elapsed seconds
    trackElapsedSeconds = Math.round(percent * trackDurationSeconds);
    document.getElementById("player-current-time").textContent = formatTime(trackElapsedSeconds);
    updateProgressBar(percent);
    
    // Restart audio synth triggers immediately
    stopPlaying();
    playSong(state.currentPlayingTrack);
  });
}

function updateProgressBar(percent) {
  const fill = document.getElementById("player-progress-fill");
  if (fill) {
    fill.style.width = `${percent * 100}%`;
  }
}

// Formatting helpers
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

// ----------------------------------------------------
// App Bootstrap & Event Bindings
// ----------------------------------------------------
function bootstrap() {
  loadStateFromStorage();

  // Sidebar link actions
  document.querySelectorAll(".menu-link").forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const tabId = link.dataset.tab;
      if (tabId) {
        switchTab(tabId);
      }
    });
  });

  // Profile Logout Trigger
  const logoutBtn = document.getElementById("sidebar-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleLogout);
  }

  // Initialize modular features
  initWelcomeForm();
  initSurveyController();
  initHomeControls();
  initPlaylistModalForms();
  initPlaylistAddModal();
  initPlayerBar();
}

window.addEventListener("DOMContentLoaded", bootstrap);
