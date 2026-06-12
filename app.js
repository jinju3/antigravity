// app.js - Booky Controller

// ==========================================================================
// STATE MANAGEMENT
// ==========================================================================
const state = {
  currentUser: null,
  activeTab: 'dashboard',
  searchQuery: '',
  searchResults: [],
  libraryFilter: 'all',
  selectedBookForAdd: null,
  ratingSelected: 0, // Temp star rating for add-modal
  directRatingSelected: 0, // Temp star rating for direct-add-modal
  charts: {
    monthly: null,
    status: null
  }
};

// Wise quotes array for the Dashboard Banner
const WISE_QUOTES = [
  { quote: "책 읽는 습관을 기르는 것은 인생의 모든 슬픔으로부터 자신을 지킬 피난처를 만드는 것이다.", author: "서머싯 몸" },
  { quote: "남들의 규정에 얽매이지 않고 세상을 넓게 보려면 오직 책을 읽는 방법밖에 없다.", author: "데카르트" },
  { quote: "좋은 책을 읽는 것은 과거의 가장 훌륭한 사람들과 대화를 나누는 것과 같다.", author: "데카르트" },
  { quote: "한 권의 책을 읽음으로써 자신의 삶에 새 시대를 여는 독자가 있다.", author: "헨리 데이비드 소로" },
  { quote: "책 없는 방은 영혼 없는 육체와 같다.", author: "키케로" },
  { quote: "하루라도 책을 읽지 않으면 입안에 가시가 돋는다.", author: "안중근" },
  { quote: "책 속에 길이 있다. 나는 책을 읽으며 세상을 배웠고 인생을 설계했다.", author: "빌 게이츠" },
  { quote: "독서는 정신의 음악이다.", author: "소크라테스" }
];

// ==========================================================================
// CORE APP INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', async () => {
  // Display current date on Dashboard
  updateCurrentDate();
  
  // Set up event listeners
  setupEventListeners();
  
  // Check user authentication session
  await checkAuth();
});

// Update today's date indicator in dashboard
function updateCurrentDate() {
  const dateEl = document.getElementById('current-date-string');
  if (dateEl) {
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' };
    dateEl.textContent = new Date().toLocaleDateString('ko-KR', options);
  }
}

// Check Authentication Session
async function checkAuth() {
  showSpinner('세션을 확인하고 있습니다...');
  try {
    const user = await api.auth.me();
    if (user) {
      state.currentUser = user;
      showAppScreen();
    } else {
      showAuthScreen();
    }
  } catch (err) {
    console.error('Auth verification failed:', err);
    showAuthScreen();
  } finally {
    hideSpinner();
  }
}

// Show Login / Sign Up UI
function showAuthScreen() {
  document.getElementById('app-wrapper').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  resetAuthForms();
}

// Show Main Dashboard Application UI
function showAppScreen() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-wrapper').classList.remove('hidden');
  
  // Load profile details
  document.getElementById('user-nickname').textContent = state.currentUser.nickname;
  document.getElementById('user-email').textContent = state.currentUser.email;
  document.getElementById('dashboard-user-name').textContent = state.currentUser.nickname;
  
  // Navigate to default tab
  switchTab(state.activeTab);
}

// ==========================================================================
// NAVIGATION & SPA TAB SWITCHING
// ==========================================================================
function switchTab(tabId) {
  state.activeTab = tabId;
  
  // Update sidebar active states
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.getAttribute('data-tab') === tabId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
  
  // Toggle main panel visibility
  document.querySelectorAll('.tab-panel').forEach(panel => {
    if (panel.id === `tab-${tabId}`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });

  // Render content depending on selected tab
  triggerTabRender(tabId);
}

function triggerTabRender(tabId) {
  switch (tabId) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'search':
      renderSearch();
      break;
    case 'library':
      renderLibrary(state.libraryFilter);
      break;
    case 'thoughts':
      renderThoughts();
      break;
    case 'stats':
      renderStats();
      break;
  }
}

// ==========================================================================
// EVENT LISTENERS
// ==========================================================================
function setupEventListeners() {
  // Navigation sidebar buttons click
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  // Quick navigation triggers (e.g. from buttons on dashboard)
  document.body.addEventListener('click', (e) => {
    const trigger = e.target.closest('.nav-trigger');
    if (trigger) {
      const tabId = trigger.getAttribute('data-tab');
      if (tabId) switchTab(tabId);
    }
  });

  // Toggle Login/Signup view
  document.getElementById('link-show-signup').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('signup-form').classList.remove('hidden');
    document.getElementById('auth-subtitle').textContent = '책벌레 서재에 가입하기';
  });

  document.getElementById('link-show-login').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('signup-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('auth-subtitle').textContent = '나만의 독서 습관 메이트';
  });

  // Check duplicate email (Signup form)
  document.getElementById('btn-check-email').addEventListener('click', async () => {
    const emailInput = document.getElementById('signup-email');
    const msgEl = document.getElementById('email-check-msg');
    const email = emailInput.value.trim();

    if (!email || !validateEmail(email)) {
      msgEl.textContent = '올바른 이메일 주소를 입력하세요.';
      msgEl.className = 'validation-msg error';
      return;
    }

    try {
      showSpinner('중복 이메일을 검증 중입니다...');
      const users = JSON.parse(localStorage.getItem('booky_users')) || [];
      const duplicate = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      
      await new Promise(r => setTimeout(r, 200)); // Short simulation
      
      if (duplicate) {
        msgEl.textContent = '이미 가입된 이메일입니다.';
        msgEl.className = 'validation-msg error';
      } else {
        msgEl.textContent = '사용 가능한 이메일입니다.';
        msgEl.className = 'validation-msg success';
      }
    } catch (err) {
      console.error(err);
    } finally {
      hideSpinner();
    }
  });

  // Login Form Submission
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const rememberMe = document.getElementById('login-remember').checked;

    showSpinner('로그인 중입니다...');
    try {
      const res = await api.auth.login(email, password, rememberMe);
      if (res.success) {
        state.currentUser = res.user;
        showToast('성공적으로 로그인했습니다.', 'success');
        showAppScreen();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });

  // Signup Form Submission
  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const nickname = document.getElementById('signup-nickname').value;
    const password = document.getElementById('signup-password').value;
    const passwordConfirm = document.getElementById('signup-password-confirm').value;

    if (password.length < 6) {
      showToast('비밀번호는 최소 6자 이상이어야 합니다.', 'error');
      return;
    }

    if (password !== passwordConfirm) {
      showToast('비밀번호 확인이 일치하지 않습니다.', 'error');
      return;
    }

    showSpinner('회원가입 처리 중...');
    try {
      const res = await api.auth.signup(email, password, nickname);
      if (res.success) {
        showToast('가입되었습니다! 로그인해주세요.', 'success');
        document.getElementById('link-show-login').click();
        resetAuthForms();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });

  // Logout Button
  document.getElementById('btn-logout').addEventListener('click', async () => {
    if (confirm('로그아웃 하시겠습니까?')) {
      showSpinner('로그아웃 처리 중...');
      await api.auth.logout();
      state.currentUser = null;
      hideSpinner();
      showToast('로그아웃 되었습니다.', 'info');
      showAuthScreen();
    }
  });

  // Book Search Submit
  document.getElementById('book-search-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('search-input').value.trim();
    if (!query) return;

    state.searchQuery = query;
    showSpinner(`'${query}' 검색 중...`);
    try {
      const books = await api.books.search(query);
      state.searchResults = books;
      renderSearchResults(books);
    } catch (err) {
      showToast('도서 검색에 실패했습니다.', 'error');
    } finally {
      hideSpinner();
    }
  });

  // Add Book Modal - Status change listener (to toggle page inputs & rating)
  document.getElementById('add-book-status').addEventListener('change', (e) => {
    const status = e.target.value;
    const ratingGroup = document.getElementById('add-rating-group');
    const currentPageGroup = document.getElementById('add-current-page-group');
    const curPageInput = document.getElementById('add-book-current-page');

    if (status === 'read') {
      ratingGroup.classList.remove('hidden');
      currentPageGroup.classList.add('hidden');
    } else {
      ratingGroup.classList.add('hidden');
      currentPageGroup.classList.remove('hidden');
      curPageInput.value = 0;
    }
  });

  // Star rating selector in Add Book Modal
  document.querySelectorAll('#add-book-rating-selector i').forEach(star => {
    star.addEventListener('click', () => {
      const rating = parseInt(star.getAttribute('data-rating'));
      state.ratingSelected = rating;
      updateStarSelector(rating, '#add-book-rating-selector i');
    });
  });

  // Add Book Modal Confirmation Submission
  document.getElementById('add-book-confirm-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.selectedBookForAdd) return;

    const status = document.getElementById('add-book-status').value;
    const totalPages = parseInt(document.getElementById('add-book-total-pages').value);
    const currentPage = parseInt(document.getElementById('add-book-current-page').value) || 0;

    if (currentPage > totalPages) {
      showToast('현재 페이지가 전체 페이지보다 클 수 없습니다.', 'error');
      return;
    }

    const bookData = {
      ...state.selectedBookForAdd,
      status,
      total_pages: totalPages,
      current_page: status === 'read' ? totalPages : currentPage,
      rating: status === 'read' ? state.ratingSelected : 0
    };

    showSpinner('서재에 추가하는 중...');
    try {
      await api.books.add(bookData);
      showToast('서재에 도서가 등록되었습니다.', 'success');
      closeModal('add-book-modal');
      switchTab('library');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });

  // Modal Closes
  document.getElementById('btn-close-add-modal').addEventListener('click', () => closeModal('add-book-modal'));
  document.getElementById('btn-close-progress-modal').addEventListener('click', () => closeModal('progress-modal'));

  // Progress Update Submission
  document.getElementById('progress-update-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const bookId = document.getElementById('progress-book-id').value;
    const pageInput = document.getElementById('progress-page-input');
    const errorEl = document.getElementById('progress-modal-error');
    const newPage = parseInt(pageInput.value);
    const totalPages = parseInt(document.getElementById('progress-modal-total').textContent);

    if (newPage < 0 || newPage > totalPages) {
      errorEl.textContent = `페이지는 0부터 ${totalPages} 사이로 입력해야 합니다.`;
      return;
    }
    errorEl.textContent = '';

    showSpinner('독서 진도를 변경하고 있습니다...');
    try {
      await api.books.updateProgress(bookId, newPage);
      showToast('진도가 업데이트되었습니다.', 'success');
      closeModal('progress-modal');
      
      // Re-render current view
      if (state.activeTab === 'library') {
        renderLibrary(state.libraryFilter);
      } else {
        renderDashboard();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });

  // Library Filter Buttons
  document.querySelectorAll('.library-filters .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.library-filters .filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.libraryFilter = btn.getAttribute('data-filter');
      renderLibrary(state.libraryFilter);
    });
  });

  // Reading Record / Thoughts Form Submission
  document.getElementById('record-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const bookId = document.getElementById('record-book-select').value;
    const page = document.getElementById('record-page').value;
    const sentence = document.getElementById('record-sentence').value;
    const content = document.getElementById('record-content').value;

    if (!bookId) {
      showToast('기록할 책을 선택해주세요.', 'error');
      return;
    }

    showSpinner('기록을 보관하고 있습니다...');
    try {
      await api.records.add(bookId, page, sentence, content);
      showToast('새로운 독서 노트가 저장되었습니다.', 'success');
      
      // Reset form
      document.getElementById('record-form').reset();
      
      // Refresh timeline
      renderThoughts();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });

  // --- DIRECT BOOK REGISTRATION EVENTS ---
  
  // Open Direct Modal
  document.getElementById('btn-open-direct-modal').addEventListener('click', () => {
    openDirectBookModal();
  });

  // Close Direct Modal
  document.getElementById('btn-close-direct-modal').addEventListener('click', () => {
    closeModal('direct-book-modal');
  });

  // Toggle Cover Type (Auto vs URL)
  document.getElementById('direct-cover-type').addEventListener('change', (e) => {
    const type = e.target.value;
    const urlGroup = document.getElementById('direct-cover-url-group');
    if (type === 'url') {
      urlGroup.classList.remove('hidden');
    } else {
      urlGroup.classList.add('hidden');
      document.getElementById('direct-cover-url').value = '';
    }
  });

  // Toggle Status (Reading vs Read)
  document.getElementById('direct-status').addEventListener('change', (e) => {
    const status = e.target.value;
    const ratingGroup = document.getElementById('direct-rating-group');
    const currentPageGroup = document.getElementById('direct-current-page-group');
    const curPageInput = document.getElementById('direct-current-page');

    if (status === 'read') {
      ratingGroup.classList.remove('hidden');
      currentPageGroup.classList.add('hidden');
    } else {
      ratingGroup.classList.add('hidden');
      currentPageGroup.classList.remove('hidden');
      curPageInput.value = 0;
    }
  });

  // Star Rating Selector
  document.querySelectorAll('#direct-book-rating-selector i').forEach(star => {
    star.addEventListener('click', () => {
      const rating = parseInt(star.getAttribute('data-rating'));
      state.directRatingSelected = rating;
      updateStarSelector(rating, '#direct-book-rating-selector i');
    });
  });

  // Submit Direct Book
  document.getElementById('direct-book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('direct-title').value.trim();
    const author = document.getElementById('direct-author').value.trim();
    const publisher = document.getElementById('direct-publisher').value.trim();
    const status = document.getElementById('direct-status').value;
    const totalPages = parseInt(document.getElementById('direct-total-pages').value);
    const currentPage = parseInt(document.getElementById('direct-current-page').value) || 0;
    const coverType = document.getElementById('direct-cover-type').value;
    const coverUrl = document.getElementById('direct-cover-url').value.trim();

    if (currentPage > totalPages) {
      showToast('현재 페이지가 전체 페이지보다 클 수 없습니다.', 'error');
      return;
    }

    let thumbnail = '';
    if (coverType === 'url' && coverUrl) {
      thumbnail = coverUrl;
    } else {
      thumbnail = api.books.generateCover(title, author);
    }

    const bookData = {
      title,
      author,
      publisher: publisher || '직접 등록 출판',
      status,
      total_pages: totalPages,
      current_page: status === 'read' ? totalPages : currentPage,
      rating: status === 'read' ? state.directRatingSelected : 0,
      thumbnail
    };

    showSpinner('서재에 등록하는 중...');
    try {
      await api.books.add(bookData);
      showToast('도서가 직접 서재에 등록되었습니다.', 'success');
      closeModal('direct-book-modal');
      switchTab('library');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideSpinner();
    }
  });
}

// Reset authentication screens fields
function resetAuthForms() {
  document.getElementById('login-form').reset();
  document.getElementById('signup-form').reset();
  document.getElementById('email-check-msg').textContent = '';
  document.getElementById('email-check-msg').className = 'validation-msg';
}

// Helper Star rating rendering utility
function updateStarSelector(rating, selectorsStr) {
  document.querySelectorAll(selectorsStr).forEach((star, index) => {
    if (index < rating) {
      star.className = 'fas fa-star active';
    } else {
      star.className = 'far fa-star';
    }
  });
}

// Modal management helpers
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.add('hidden');
  modal.style.display = 'none';
  
  // Specific resets
  if (modalId === 'add-book-modal') {
    state.selectedBookForAdd = null;
    state.ratingSelected = 0;
    updateStarSelector(0, '#add-book-rating-selector i');
    document.getElementById('add-book-confirm-form').reset();
    document.getElementById('add-rating-group').classList.add('hidden');
    document.getElementById('add-current-page-group').classList.remove('hidden');
  } else if (modalId === 'direct-book-modal') {
    state.directRatingSelected = 0;
    updateStarSelector(0, '#direct-book-rating-selector i');
    document.getElementById('direct-book-form').reset();
    document.getElementById('direct-rating-group').classList.add('hidden');
    document.getElementById('direct-current-page-group').classList.remove('hidden');
    document.getElementById('direct-cover-url-group').classList.add('hidden');
  }
}

// Open and Pre-fill Direct Book Modal
function openDirectBookModal() {
  const titleInput = document.getElementById('direct-title');
  const authorInput = document.getElementById('direct-author');
  
  if (state.searchQuery) {
    titleInput.value = state.searchQuery;
    
    // Heuristic query parser: check if user wrote title and author
    let parsedTitle = state.searchQuery;
    let parsedAuthor = '';
    const words = state.searchQuery.trim().split(/\s+/);
    if (words.length > 1) {
      const lastWord = words[words.length - 1];
      if (lastWord.length >= 2 && lastWord.length <= 4 && /^[가-힣]+$/.test(lastWord)) {
        parsedAuthor = lastWord;
        parsedTitle = words.slice(0, -1).join(' ');
      }
    }
    titleInput.value = parsedTitle;
    authorInput.value = parsedAuthor;
  } else {
    titleInput.value = '';
    authorInput.value = '';
  }
  
  openModal('direct-book-modal');
}

// ==========================================================================
// RENDER FUNCTIONS - TAB BY TAB
// ==========================================================================

// --- TAB: DASHBOARD ---
async function renderDashboard() {
  try {
    const stats = await api.stats.getDashboardStats();
    
    // Set Quick Stats
    document.getElementById('stat-total-books').textContent = stats.totalBooks;
    document.getElementById('stat-reading-books').textContent = stats.readingBooks;
    document.getElementById('stat-read-books').textContent = stats.readBooks;
    document.getElementById('stat-records-count').textContent = stats.recordsCount;

    // Load Random Wise Quote
    const randomQuote = WISE_QUOTES[Math.floor(Math.random() * WISE_QUOTES.length)];
    document.getElementById('dashboard-wise-quote').textContent = `"${randomQuote.quote}"`;
    document.getElementById('dashboard-wise-author').textContent = `- ${randomQuote.author}`;

    // Render "Currently Reading" Book Slider
    const readingListContainer = document.getElementById('dashboard-reading-list');
    const books = await api.books.list();
    const readingBooks = books.filter(b => b.status === 'reading');

    if (readingBooks.length === 0) {
      readingListContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-book-reader"></i>
          <p>현재 읽고 있는 책이 없습니다.</p>
          <button class="btn btn-primary btn-sm nav-trigger" data-tab="search">새로운 책 검색하기</button>
        </div>
      `;
    } else {
      readingListContainer.innerHTML = readingBooks.map(book => {
        const pct = book.total_pages > 0 ? Math.round((book.current_page / book.total_pages) * 100) : 0;
        return `
          <div class="quick-book-card animate-up">
            <img src="${book.thumbnail}" alt="${book.title}" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400'">
            <div class="quick-book-info">
              <h4>${escapeHTML(book.title)}</h4>
              <span class="author">${escapeHTML(book.author)}</span>
              <div class="quick-book-progress-wrapper">
                <div class="progress-bar-container">
                  <div class="progress-bar-fill" style="width: ${pct}%"></div>
                </div>
                <div class="progress-metrics">
                  <span>${book.current_page} / ${book.total_pages} p</span>
                  <span class="pct">${pct}%</span>
                </div>
              </div>
            </div>
            <div class="quick-book-actions">
              <button class="btn btn-secondary btn-sm btn-update-progress" data-id="${book.id}" data-title="${escapeHTML(book.title)}" data-current="${book.current_page}" data-total="${book.total_pages}">
                <i class="fas fa-edit"></i> 진도
              </button>
              <button class="btn btn-primary btn-sm btn-complete-book" data-id="${book.id}">
                <i class="fas fa-check"></i> 완독
              </button>
            </div>
          </div>
        `;
      }).join('');

      // Add actions event listeners
      readingListContainer.querySelectorAll('.btn-update-progress').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const title = btn.getAttribute('data-title');
          const current = parseInt(btn.getAttribute('data-current'));
          const total = parseInt(btn.getAttribute('data-total'));
          openProgressModal(id, title, current, total);
        });
      });

      readingListContainer.querySelectorAll('.btn-complete-book').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          if (confirm('이 책을 완독 상태로 변경하시겠습니까?')) {
            showSpinner('상태를 변경하는 중입니다...');
            try {
              await api.books.complete(id);
              showToast('완독을 축하합니다! 별점 평가도 잊지 마세요.', 'success');
              renderDashboard();
            } catch (err) {
              showToast(err.message, 'error');
            } finally {
              hideSpinner();
            }
          }
        });
      });
    }

    // Render "Quotes" feed preview on Dashboard
    const quoteContainer = document.getElementById('dashboard-quotes-container');
    if (stats.quotes.length === 0) {
      quoteContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-comment-dots"></i>
          <p>저장된 독서 감상이나 기록 구절이 없습니다.</p>
        </div>
      `;
    } else {
      // Show up to 3 quotes on Dashboard
      quoteContainer.innerHTML = stats.quotes.slice(0, 3).map(q => `
        <div class="dashboard-quote-card animate-up">
          <p>"${escapeHTML(q.sentence)}"</p>
          <span class="source">- ${escapeHTML(q.book_title)} (${escapeHTML(q.book_author)})</span>
        </div>
      `).join('');
    }

  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- TAB: BOOK SEARCH ---
function renderSearch() {
  const container = document.getElementById('search-results-container');
  if (state.searchResults.length === 0) {
    if (state.searchQuery) {
      container.innerHTML = `
        <div class="search-welcome animate-up">
          <i class="fas fa-search"></i>
          <p>'${escapeHTML(state.searchQuery)}'에 대한 검색 결과가 없습니다.</p>
          <span style="display:block; margin-bottom: 15px;">검색 결과가 만족스럽지 않다면 직접 도서 정보를 작성하여 등록할 수 있습니다!</span>
          <button class="btn btn-primary btn-sm btn-open-direct-from-empty">
            <i class="fas fa-plus-circle"></i> 직접 도서 정보 등록하기
          </button>
        </div>
      `;
      
      const emptyBtn = container.querySelector('.btn-open-direct-from-empty');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
          openDirectBookModal();
        });
      }
    } else {
      container.innerHTML = `
        <div class="search-welcome">
          <i class="fas fa-search-plus"></i>
          <p>검색어를 입력하고 검색 버튼을 눌러주세요.</p>
          <span>Google Books API 데이터를 실시간 조회합니다.</span>
        </div>
      `;
    }
  } else {
    renderSearchResults(state.searchResults);
  }
}

function renderSearchResults(books) {
  const container = document.getElementById('search-results-container');
  container.innerHTML = books.map((book, idx) => `
    <div class="book-card animate-up" style="animation-delay: ${idx * 0.03}s;">
      <div class="book-card-cover">
        <img src="${book.thumbnail}" alt="${escapeHTML(book.title)}" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400'">
      </div>
      <div class="book-card-info">
        <h3>${escapeHTML(book.title)}</h3>
        <span class="author">${escapeHTML(book.author)}</span>
        <span class="publisher">${escapeHTML(book.publisher)} (${book.publishYear})</span>
      </div>
      <div class="book-card-actions">
        <button class="btn btn-primary btn-block btn-sm btn-add-library" data-index="${idx}">
          <i class="fas fa-plus"></i> 내 서재 추가
        </button>
      </div>
    </div>
  `).join('');

  // Add click events to add buttons
  container.querySelectorAll('.btn-add-library').forEach(btn => {
    btn.addEventListener('click', () => {
      const index = parseInt(btn.getAttribute('data-index'));
      const book = state.searchResults[index];
      openAddBookModal(book);
    });
  });
}

function openAddBookModal(book) {
  state.selectedBookForAdd = book;
  
  document.getElementById('modal-book-cover').src = book.thumbnail;
  document.getElementById('modal-book-title').textContent = book.title;
  document.getElementById('modal-book-author').textContent = book.author;
  document.getElementById('modal-book-publisher').textContent = `${book.publisher} (${book.publishYear})`;
  
  openModal('add-book-modal');
}

// --- TAB: MY LIBRARY ---
async function renderLibrary(filter = 'all') {
  const container = document.getElementById('library-books-grid');
  showSpinner('내 서재 책 목록을 불러오고 있습니다...');
  try {
    let books = await api.books.list();
    
    if (filter === 'reading') {
      books = books.filter(b => b.status === 'reading');
    } else if (filter === 'read') {
      books = books.filter(b => b.status === 'read');
    }

    if (books.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-box-open"></i>
          <p>등록된 도서가 없습니다.</p>
          <button class="btn btn-primary nav-trigger" data-tab="search">책 등록하러 가기</button>
        </div>
      `;
    } else {
      container.innerHTML = books.map((book, idx) => {
        const pct = book.total_pages > 0 ? Math.round((book.current_page / book.total_pages) * 100) : 0;
        
        let subContent = '';
        if (book.status === 'reading') {
          subContent = `
            <div class="library-book-progress">
              <div class="progress-bar-container">
                <div class="progress-bar-fill" style="width: ${pct}%"></div>
              </div>
              <div class="progress-metrics">
                <span>${book.current_page} / ${book.total_pages} p</span>
                <span class="pct">${pct}%</span>
              </div>
            </div>
          `;
        } else {
          // Render rating and complete date for read books
          const ratingStars = Array(5).fill(0).map((_, i) => 
            `<i class="${i < book.rating ? 'fas' : 'far'} fa-star"></i>`
          ).join('');
          
          const formattedDate = book.complete_date 
            ? new Date(book.complete_date).toLocaleDateString('ko-KR', { year: '2-digit', month: 'numeric', day: 'numeric' })
            : '';

          subContent = `
            <div class="library-rating" data-id="${book.id}">
              ${ratingStars}
            </div>
            <div class="progress-metrics" style="margin-top: auto;">
              <span style="font-size: 0.75rem; color: var(--text-muted);">완독: ${formattedDate}</span>
            </div>
          `;
        }

        return `
          <div class="library-book-card glass-panel animate-up" style="animation-delay: ${idx * 0.03}s;">
            
            <!-- Floating overlay actions on hover -->
            <div class="card-overlay-actions">
              ${book.status === 'reading' ? `
                <button class="btn btn-icon btn-action-small btn-update-progress" title="진도 변경" data-id="${book.id}" data-title="${escapeHTML(book.title)}" data-current="${book.current_page}" data-total="${book.total_pages}">
                  <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-icon btn-action-small btn-complete-book" title="완독 처리" data-id="${book.id}">
                  <i class="fas fa-check"></i>
                </button>
              ` : ''}
              <button class="btn btn-icon btn-action-small btn-danger btn-delete-book" title="책 삭제" data-id="${book.id}">
                <i class="fas fa-trash-alt"></i>
              </button>
            </div>

            <img class="library-book-cover" src="${book.thumbnail}" alt="${escapeHTML(book.title)}" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400'">
            
            <div class="library-book-details">
              <h3>${escapeHTML(book.title)}</h3>
              <span class="author">${escapeHTML(book.author)}</span>
              
              <span class="status-badge ${book.status}">
                ${book.status === 'reading' ? '읽는 중' : '완독'}
              </span>

              ${subContent}
            </div>
          </div>
        `;
      }).join('');

      // Add actions event listeners
      container.querySelectorAll('.btn-update-progress').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const title = btn.getAttribute('data-title');
          const current = parseInt(btn.getAttribute('data-current'));
          const total = parseInt(btn.getAttribute('data-total'));
          openProgressModal(id, title, current, total);
        });
      });

      container.querySelectorAll('.btn-complete-book').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          if (confirm('이 책을 완독 처리하시겠습니까?')) {
            showSpinner('완독 처리 중...');
            try {
              await api.books.complete(id);
              showToast('책 완독 처리가 완료되었습니다!', 'success');
              renderLibrary(state.libraryFilter);
            } catch (err) {
              showToast(err.message, 'error');
            } finally {
              hideSpinner();
            }
          }
        });
      });

      container.querySelectorAll('.btn-delete-book').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          if (confirm('정말로 이 도서를 서재에서 삭제하시겠습니까?\n등록된 관련 모든 감상 기록도 함께 완전히 삭제됩니다.')) {
            showSpinner('서재 도서 삭제 중...');
            try {
              await api.books.delete(id);
              showToast('책을 성공적으로 삭제했습니다.', 'info');
              renderLibrary(state.libraryFilter);
            } catch (err) {
              showToast(err.message, 'error');
            } finally {
              hideSpinner();
            }
          }
        });
      });

      // Quick rating star modifier on library view
      container.querySelectorAll('.library-rating').forEach(ratingDiv => {
        const bookId = ratingDiv.getAttribute('data-id');
        ratingDiv.querySelectorAll('i').forEach((star, index) => {
          star.style.cursor = 'pointer';
          star.addEventListener('click', async () => {
            const rating = index + 1;
            try {
              await api.books.rate(bookId, rating);
              showToast('책 평점이 업데이트되었습니다.', 'success');
              renderLibrary(state.libraryFilter);
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      });
    }

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

// Progress Modal opener
function openProgressModal(bookId, title, current, total) {
  document.getElementById('progress-book-id').value = bookId;
  document.getElementById('progress-book-title').textContent = title;
  document.getElementById('progress-modal-current').textContent = current;
  document.getElementById('progress-modal-total').textContent = total;
  
  const pageInput = document.getElementById('progress-page-input');
  pageInput.value = current;
  pageInput.max = total;
  
  document.getElementById('progress-modal-error').textContent = '';
  openModal('progress-modal');
}

// --- TAB: THOUGHTS & RECORDS ---
async function renderThoughts() {
  const bookSelect = document.getElementById('record-book-select');
  const timelineContainer = document.getElementById('timeline-list');
  
  showSpinner('기록 정보를 수집하고 있습니다...');
  try {
    // Populate dropdown with currently reading books
    const books = await api.books.list();
    const readingBooks = books.filter(b => b.status === 'reading');
    
    // Save previous selection if exists
    const prevSelected = bookSelect.value;
    
    bookSelect.innerHTML = '<option value="" disabled selected>기록할 책을 고르세요</option>' + 
      readingBooks.map(b => `<option value="${b.id}">${escapeHTML(b.title)} (진행률: ${b.current_page}/${b.total_pages}p)</option>`).join('');
    
    if (prevSelected && readingBooks.some(b => b.id === prevSelected)) {
      bookSelect.value = prevSelected;
    }

    // Render Timeline records
    const records = await api.records.getTimeline();

    if (records.length === 0) {
      timelineContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-quote-left"></i>
          <p>아직 남겨진 독서 기록이 없습니다.</p>
          <span>왼쪽 편집기에서 첫 독서 기록을 작성해보세요!</span>
        </div>
      `;
    } else {
      timelineContainer.innerHTML = records.map((rec, idx) => {
        const formattedDate = new Date(rec.created_at).toLocaleString('ko-KR', {
          year: 'numeric', month: 'numeric', day: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });

        return `
          <div class="timeline-card glass-panel animate-up" style="animation-delay: ${idx * 0.05}s;">
            <img class="timeline-book-thumb" src="${rec.book_thumbnail}" alt="${escapeHTML(rec.book_title)}" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400'">
            
            <div class="timeline-card-content">
              <div class="timeline-card-header">
                <h3 class="timeline-card-title">
                  ${escapeHTML(rec.book_title)}
                  <span>${escapeHTML(rec.book_author)}</span>
                </h3>
                ${rec.page > 0 ? `<span class="timeline-page-badge">${rec.page} p</span>` : ''}
              </div>

              ${rec.sentence ? `
                <div class="timeline-sentence">
                  <i class="fas fa-quote-left" style="font-size: 0.6rem; vertical-align: top; margin-right: 4px; color: var(--accent-cyan);"></i>
                  ${escapeHTML(rec.sentence)}
                </div>
              ` : ''}

              <div class="timeline-body">${escapeHTML(rec.content)}</div>

              <div class="timeline-date">
                <i class="far fa-clock"></i> ${formattedDate}
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

// --- TAB: STATISTICS (CHARTS) ---
async function renderStats() {
  showSpinner('통계 수치를 계산하고 있습니다...');
  try {
    const stats = await api.stats.getDashboardStats();
    
    // Set text counters
    document.getElementById('stats-total-pages').textContent = stats.totalPagesRead.toLocaleString();
    document.getElementById('stats-avg-rating').textContent = stats.averageRating;
    document.getElementById('stats-records-count').textContent = stats.recordsCount;

    // Destroy existing charts to prevent rendering overlapping bug
    if (state.charts.monthly) {
      state.charts.monthly.destroy();
    }
    if (state.charts.status) {
      state.charts.status.destroy();
    }

    // Chart.js Default styling tweaks for dark mode
    Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.08)';
    Chart.defaults.font.family = 'Inter, sans-serif';

    // 1. Render Monthly Reading Bar Chart
    const ctxMonthly = document.getElementById('chart-monthly-books').getContext('2d');
    state.charts.monthly = new Chart(ctxMonthly, {
      type: 'bar',
      data: {
        labels: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
        datasets: [{
          label: '완독한 책 수 (권)',
          data: stats.monthlyData,
          backgroundColor: 'rgba(99, 102, 241, 0.65)',
          borderColor: 'rgba(99, 102, 241, 1)',
          borderWidth: 2,
          borderRadius: 6,
          hoverBackgroundColor: 'rgba(99, 102, 241, 0.85)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            padding: 12,
            backgroundColor: 'rgba(18, 23, 46, 0.95)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 1,
            titleFont: { size: 13, weight: 'bold' },
            bodyFont: { size: 12 }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            }
          }
        }
      }
    });

    // 2. Render Book Status Ratio Doughnut Chart
    const ctxRatio = document.getElementById('chart-status-ratio').getContext('2d');
    state.charts.status = new Chart(ctxRatio, {
      type: 'doughnut',
      data: {
        labels: ['읽는 중', '완독'],
        datasets: [{
          data: [stats.readingBooks, stats.readBooks],
          backgroundColor: [
            'rgba(26, 186, 218, 0.65)',  // cyan
            'rgba(16, 185, 129, 0.65)'   // emerald
          ],
          borderColor: [
            'rgba(26, 186, 218, 1)',
            'rgba(16, 185, 129, 1)'
          ],
          borderWidth: 1.5,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              font: {
                size: 12
              }
            }
          },
          tooltip: {
            padding: 12,
            backgroundColor: 'rgba(18, 23, 46, 0.95)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 1,
            bodyFont: { size: 13 }
          }
        },
        cutout: '65%'
      }
    });

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideSpinner();
  }
}

// ==========================================================================
// UTILITY FUNCTIONS
// ==========================================================================

// Email format regex validation
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Escape HTML tags to protect against XSS injection
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Show loading spinner
function showSpinner(text = '데이터 처리 중...') {
  const spinner = document.getElementById('loading-spinner');
  const spinnerText = document.getElementById('loading-text');
  if (spinnerText) spinnerText.textContent = text;
  if (spinner) spinner.classList.remove('hidden');
}

// Hide loading spinner
function hideSpinner() {
  const spinner = document.getElementById('loading-spinner');
  if (spinner) spinner.classList.add('hidden');
}

// Show floating notification Toast
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast-message');
  const toastText = document.getElementById('toast-text');
  const toastIcon = toast.querySelector('.toast-icon');

  if (!toast) return;

  toastText.textContent = message;
  
  // Apply icon styles depending on message level
  switch (type) {
    case 'success':
      toastIcon.className = 'toast-icon fas fa-check-circle';
      toastIcon.style.color = 'var(--accent-emerald)';
      break;
    case 'error':
      toastIcon.className = 'toast-icon fas fa-exclamation-triangle';
      toastIcon.style.color = 'var(--text-error)';
      break;
    case 'info':
    default:
      toastIcon.className = 'toast-icon fas fa-info-circle';
      toastIcon.style.color = 'var(--primary-light)';
      break;
  }

  toast.classList.remove('hidden');

  // Clear previous timers on the toast if double-triggered
  if (window.toastTimeout) {
    clearTimeout(window.toastTimeout);
  }

  window.toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}
