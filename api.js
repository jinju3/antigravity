/**
 * Booky API Emulator & Local Database Layer
 * Simulates a backend server and database using browser's localStorage.
 * Includes network delay emulation for premium loading experiences.
 */

const DELAY_MS = 250; // Emulate network latency

const delay = (ms = DELAY_MS) => new Promise(resolve => setTimeout(resolve, ms));

// Helper for generating unique IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// DB Helper functions
const getDB = (key) => JSON.parse(localStorage.getItem(key)) || [];
const setDB = (key, data) => localStorage.setItem(key, JSON.stringify(data));

// Dynamic Cover Generator using Canvas
function generateBookCover(title, author = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  
  // Set beautiful gradient background based on character codes
  let charCodeSum = 0;
  for (let i = 0; i < title.length; i++) {
    charCodeSum += title.charCodeAt(i);
  }
  const hue1 = charCodeSum % 360;
  const hue2 = (hue1 + 50) % 360;
  
  const grad = ctx.createLinearGradient(0, 0, 300, 420);
  grad.addColorStop(0, `hsl(${hue1}, 50%, 25%)`);
  grad.addColorStop(1, `hsl(${hue2}, 60%, 10%)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 300, 420);
  
  // Decorative borders
  ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
  ctx.lineWidth = 6;
  ctx.strokeRect(15, 15, 270, 390);
  
  ctx.strokeStyle = 'rgba(255, 215, 0, 0.15)';
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, 256, 376);
  
  // Draw Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Noto Sans KR, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const maxLineWidth = 220;
  const words = title.split(' ');
  let lines = [];
  let currentLine = '';
  
  for (let word of words) {
    let testLine = currentLine + (currentLine ? ' ' : '') + word;
    let metrics = ctx.measureText(testLine);
    if (metrics.width > maxLineWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  lines.push(currentLine);
  lines = lines.slice(0, 4); // Limit to 4 lines
  
  let startY = 160 - ((lines.length - 1) * 16);
  lines.forEach((line, index) => {
    ctx.fillText(line, 150, startY + (index * 32));
  });
  
  // Draw Author
  if (author) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '500 14px Noto Sans KR, sans-serif';
    ctx.fillText(author, 150, 310);
  }
  
  // Draw Watermark
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.font = '600 11px Outfit, sans-serif';
  ctx.fillText('BOOKY CLASSIC', 150, 370);
  
  return canvas.toDataURL('image/png');
}

// Local mock database of 50+ famous classic and representative books
const FAMOUS_BOOKS = [
  { title: '페스트', author: '알베르 카뮈', publisher: '민음사', publishYear: '1947' },
  { title: '이방인', author: '알베르 카뮈', publisher: '민음사', publishYear: '1942' },
  { title: '데미안', author: '헤르만 헤세', publisher: '민음사', publishYear: '1919' },
  { title: '수레바퀴 아래서', author: '헤르만 헤세', publisher: '민음사', publishYear: '1906' },
  { title: '정의란 무엇인가', author: '마이클 샌델', publisher: '와이즈베리', publishYear: '2010' },
  { title: '공정하다는 착각', author: '마이클 샌델', publisher: '와이즈베리', publishYear: '2020' },
  { title: '사피엔스', author: '유발 하라리', publisher: '김영사', publishYear: '2011' },
  { title: '호모 데우스', author: '유발 하라리', publisher: '김영사', publishYear: '2015' },
  { title: '총 균 쇠', author: '재레드 다이아몬드', publisher: '문학사상', publishYear: '1997' },
  { title: '총균쇠', author: '재레드 다이아몬드', publisher: '문학사상', publishYear: '1997' },
  { title: '코스모스', author: '칼 세이건', publisher: '사이언스북스', publishYear: '1980' },
  { title: '이기적 유전자', author: '리처드 도킨스', publisher: '을유문화사', publishYear: '1976' },
  { title: '1984', author: '조지 오웰', publisher: '민음사', publishYear: '1949' },
  { title: '동물농장', author: '조지 오웰', publisher: '민음사', publishYear: '1945' },
  { title: '어린 왕자', author: '앙투안 드 생텍쥐페리', publisher: '더스토리', publishYear: '1943' },
  { title: '어린왕자', author: '앙투안 드 생텍쥐페리', publisher: '더스토리', publishYear: '1943' },
  { title: '인간 실격', author: '다자이 오사무', publisher: '민음사', publishYear: '1948' },
  { title: '인간실격', author: '다자이 오사무', publisher: '민음사', publishYear: '1948' },
  { title: '변신', author: '프란츠 카프카', publisher: '민음사', publishYear: '1915' },
  { title: '죄와 벌', author: '표도르 도스토옙스키', publisher: '민음사', publishYear: '1866' },
  { title: '죄와벌', author: '표도르 도스토옙스키', publisher: '민음사', publishYear: '1866' },
  { title: '카라마조프 가의 형제들', author: '표도르 도스토옙스키', publisher: '민음사', publishYear: '1880' },
  { title: '채식주의자', author: '한강', publisher: '창비', publishYear: '2007' },
  { title: '소년이 온다', author: '한강', publisher: '창비', publishYear: '2014' },
  { title: '흰', author: '한강', publisher: '문학동네', publishYear: '2016' },
  { title: '작별하지 않는다', author: '한강', publisher: '문학동네', publishYear: '2021' },
  { title: '토지', author: '박경리', publisher: '마로니에북스', publishYear: '1969' },
  { title: '광장', author: '최인훈', publisher: '문학과지성사', publishYear: '1960' },
  { title: '아몬드', author: '손원평', publisher: '창비', publishYear: '2017' },
  { title: '불편한 편의점', author: '김호연', publisher: '나무옆의자', publishYear: '2021' },
  { title: '달러구트 꿈 백화점', author: '이미예', publisher: '팩토리나인', publishYear: '2020' },
  { title: '미움받을 용기', author: '기시미 이치로', publisher: '인플루엔셜', publishYear: '2014' },
  { title: '나미야 잡화점의 기적', author: '히가시노 게이고', publisher: '현대문학', publishYear: '2012' },
  { title: '지적 대화를 위한 넓고 얕은 지식', author: '채사장', publisher: '웨일북', publishYear: '2014' },
  { title: '역사의 쓸모', author: '최태성', publisher: '다산초당', publishYear: '2019' },
  { title: '설민석의 조선왕조실록', author: '설민석', publisher: '세계사', publishYear: '2016' },
  { title: '부자 아빠 가난한 아빠', author: '로버트 기요사키', publisher: '민음인', publishYear: '1997' },
  { title: '돈의 속성', author: '김승호', publisher: '스노우폭스북스', publishYear: '2020' },
  { title: '아토믹 해빗', author: '제임스 클리어', publisher: '비즈니스북스', publishYear: '2018' },
  { title: '그릿', author: '앤절라 더크워스', publisher: '비즈니스북스', publishYear: '2016' },
  { title: '원씽', author: '게리 켈러', publisher: '비즈니스북스', publishYear: '2013' },
  { title: '도둑맞은 집중력', author: '요한 하리', publisher: '어크로스', publishYear: '2023' },
  { title: '생각에 관한 생각', author: '대니얼 카너먼', publisher: '김영사', publishYear: '2011' },
  { title: '해리 포터와 마법사의 돌', author: 'J.K. 롤링', publisher: '문학수첩', publishYear: '1997' },
  { title: '해리 포터', author: 'J.K. 롤링', publisher: '문학수첩', publishYear: '1997' },
  { title: '해리포터', author: 'J.K. 롤링', publisher: '문학수첩', publishYear: '1997' },
  { title: '연금술사', author: '파울로 코엘료', publisher: '문학동네', publishYear: '1988' },
  { title: '노인과 바다', author: '어니스트 헤밍웨이', publisher: '민음사', publishYear: '1952' },
  { title: '삼국지', author: '나관중 (이문열 평역)', publisher: '민음사', publishYear: '2002' },
  { title: '목민심서', author: '정약용', publisher: '창비', publishYear: '1818' },
  { title: '난중일기', author: '이순신', publisher: '서해문집', publishYear: '1592' },
  { title: '국가란 무엇인가', author: '유시민', publisher: '돌베개', publishYear: '2011' }
];

// Initialize Database with Demo Data if Empty
function initDatabase() {
  const users = getDB('booky_users');
  const books = getDB('booky_books');
  const records = getDB('booky_records');

  // Add demo user if no users exist
  if (users.length === 0) {
    const demoUser = {
      id: 'demo-user',
      email: 'demo@booky.com',
      password: 'password123',
      nickname: '책벌레 데모',
      created_at: new Date(new Date().setMonth(new Date().getMonth() - 2)).toISOString()
    };
    users.push(demoUser);
    setDB('booky_users', users);

    // Add some demo books for this demo user
    const demoBooks = [
      {
        id: 'book-1',
        user_id: 'demo-user',
        title: '데미안',
        author: '헤르만 헤세',
        publisher: '민음사',
        thumbnail: generateBookCover('데미안', '헤르만 헤세'),
        status: 'reading',
        total_pages: 240,
        current_page: 156,
        start_date: new Date(new Date().setDate(new Date().getDate() - 10)).toISOString(),
        complete_date: null,
        rating: 0
      },
      {
        id: 'book-2',
        user_id: 'demo-user',
        title: '사피엔스',
        author: '유발 하라리',
        publisher: '김영사',
        thumbnail: generateBookCover('사피엔스', '유발 하라리'),
        status: 'read',
        total_pages: 636,
        current_page: 636,
        start_date: new Date(new Date().setDate(new Date().getDate() - 40)).toISOString(),
        complete_date: new Date(new Date().setDate(new Date().getDate() - 25)).toISOString(),
        rating: 5
      },
      {
        id: 'book-3',
        user_id: 'demo-user',
        title: '나의 라임오렌지나무',
        author: '조제 마우루 드 바스콘셀루스',
        publisher: '동녘',
        thumbnail: generateBookCover('나의 라임오렌지나무', '조제 마우루 드 바스콘셀루스'),
        status: 'read',
        total_pages: 280,
        current_page: 280,
        start_date: new Date(new Date().setDate(new Date().getDate() - 15)).toISOString(),
        complete_date: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString(),
        rating: 4
      },
      {
        id: 'book-4',
        user_id: 'demo-user',
        title: '도둑맞은 집중력',
        author: '요한 하리',
        publisher: '어크로스',
        thumbnail: generateBookCover('도둑맞은 집중력', '요한 하리'),
        status: 'reading',
        total_pages: 392,
        current_page: 45,
        start_date: new Date(new Date().setDate(new Date().getDate() - 3)).toISOString(),
        complete_date: null,
        rating: 0
      }
    ];
    setDB('booky_books', demoBooks);

    // Add some demo records
    const demoRecords = [
      {
        id: 'rec-1',
        book_id: 'book-1',
        user_id: 'demo-user',
        page: 45,
        sentence: '내 속에서 솟아 나오려는 것, 바로 그것을 나는 살아보려고 했다. 왜 그것이 그토록 어려웠을까.',
        content: '인생의 나침반이 흔들릴 때마다 꺼내보게 되는 구절이다. 내 내면의 목소리에 더 귀를 기울여야겠다고 다짐해본다.',
        created_at: new Date(new Date().setDate(new Date().getDate() - 8)).toISOString()
      },
      {
        id: 'rec-2',
        book_id: 'book-1',
        user_id: 'demo-user',
        page: 120,
        sentence: '새는 알을 깨고 나오려고 투쟁한다. 알은 세계다. 태어나려는 자는 하나의 세계를 깨뜨려야 한다.',
        content: '드디어 아프락사스를 향한 알깨기가 시작된다. 헤세가 그리는 치열한 자아 성장의 흔적이 고스란히 담겨 있어 큰 소름을 돋게 했다.',
        created_at: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString()
      },
      {
        id: 'rec-3',
        book_id: 'book-2',
        user_id: 'demo-user',
        page: 150,
        sentence: '상상의 질서는 언제나 붕괴할 위험에 처해 있다. 왜냐하면 그것은 공동의 신화에 의존하고 있기 때문이다.',
        content: '인류의 거대 문명이 결국 상상의 공유 속에서만 유지된다는 작가의 통찰이 깊이 와닿았다. 돈, 국가, 법 모두 상상의 산물이라는 관점이 흥미롭다.',
        created_at: new Date(new Date().setDate(new Date().getDate() - 35)).toISOString()
      },
      {
        id: 'rec-4',
        book_id: 'book-3',
        user_id: 'demo-user',
        page: 250,
        sentence: '아무것도 없었어요. 뽀르뚜가. 내가 당신을 아주 많이 사랑한다는 것밖에는요.',
        content: '제제의 외로움과 상실감이 절절히 느껴져 마지막 챕터에서 눈물이 멈추지 않았다. 어른이 된다는 것의 아픔을 보여주는 명작.',
        created_at: new Date(new Date().setDate(new Date().getDate() - 6)).toISOString()
      }
    ];
    setDB('booky_records', demoRecords);
  }
}

// Run DB Initialization
initDatabase();

// Get Currently Authenticated User ID from session storage
const getSession = () => {
  const session = JSON.parse(sessionStorage.getItem('booky_session')) || 
                  JSON.parse(localStorage.getItem('booky_session')); // Support "Remember Me"
  if (session && new Date(session.expires_at) > new Date()) {
    return session.user_id;
  }
  return null;
};

// Global API Object
window.api = {
  // --- AUTHENTICATION ---
  auth: {
    async signup(email, password, nickname) {
      await delay(400);
      const users = getDB('booky_users');
      
      // Email duplicate check
      const duplicate = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (duplicate) {
        throw new Error('이미 사용 중인 이메일 주소입니다.');
      }

      const newUser = {
        id: 'user-' + generateId(),
        email: email.trim(),
        password: password,
        nickname: nickname.trim(),
        created_at: new Date().toISOString()
      };

      users.push(newUser);
      setDB('booky_users', users);
      return { success: true, message: '회원가입이 완료되었습니다.' };
    },

    async login(email, password, rememberMe = false) {
      await delay(400);
      const users = getDB('booky_users');
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

      if (!user) {
        throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.');
      }

      const session = {
        user_id: user.id,
        token: 'token-' + generateId() + '-' + generateId(),
        expires_at: new Date(new Date().getTime() + (rememberMe ? 14 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000)).toISOString()
      };

      if (rememberMe) {
        localStorage.setItem('booky_session', JSON.stringify(session));
      } else {
        sessionStorage.setItem('booky_session', JSON.stringify(session));
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname
        }
      };
    },

    async logout() {
      await delay(200);
      sessionStorage.removeItem('booky_session');
      localStorage.removeItem('booky_session');
      return { success: true };
    },

    async me() {
      const userId = getSession();
      if (!userId) return null;

      await delay(100);
      const users = getDB('booky_users');
      const user = users.find(u => u.id === userId);
      if (!user) return null;

      return {
        id: user.id,
        email: user.email,
        nickname: user.nickname
      };
    }
  },

  // --- EXTERNAL BOOK SEARCH ---
  books: {
    generateCover: generateBookCover,
    async search(query) {
      if (!query || !query.trim()) return [];
      
      const queryUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`;
      let data = null;
      
      // Method 1: Try Google Books direct fetch
      try {
        console.log('Trying Google Books direct fetch...');
        const response = await fetch(queryUrl);
        if (response.ok) {
          data = await response.json();
        }
      } catch (e) {
        console.warn('Google Books direct fetch failed (likely CORS on file://):', e);
      }
      
      // Method 2: Try Google Books via CORS Proxy (corsproxy.io)
      if (!data) {
        try {
          console.log('Trying Google Books via corsproxy.io...');
          const response = await fetch(`https://corsproxy.io/?${queryUrl}`);
          if (response.ok) {
            data = await response.json();
          }
        } catch (e) {
          console.warn('Google Books corsproxy.io proxy failed:', e);
        }
      }
      
      // Process and return Google Books search results if successful
      try {
        if (data && data.items) {
          return data.items.map(item => {
            const info = item.volumeInfo;
            let thumbnail = info.imageLinks?.thumbnail || '';
            if (thumbnail && thumbnail.startsWith('http://')) {
              thumbnail = thumbnail.replace('http://', 'https://');
            }
            let publishYear = '';
            if (info.publishedDate) {
              publishYear = info.publishedDate.substring(0, 4);
            }
            return {
              title: info.title || '제목 없음',
              author: info.authors ? info.authors.join(', ') : '저자 미상',
              publisher: info.publisher || '출판사 없음',
              thumbnail: thumbnail || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400',
              publishYear: publishYear
            };
          });
        }
      } catch (err) {
        console.error('Error parsing Google Books response data:', err);
      }

      // Method 3: Try Open Library Search API (CORS-friendly, no-key public API)
      console.log('Trying Open Library API direct fetch...');
      try {
        const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=15`;
        const olResponse = await fetch(olUrl);
        if (olResponse.ok) {
          const olData = await olResponse.json();
          if (olData.docs && olData.docs.length > 0) {
            console.log('Open Library search successful');
            return olData.docs.map(doc => {
              const coverUrl = doc.cover_i 
                ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` 
                : 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400';
              return {
                title: doc.title || '제목 없음',
                author: doc.author_name ? doc.author_name.join(', ') : '저자 미상',
                publisher: doc.publisher ? doc.publisher[0] : '출판사 없음',
                thumbnail: coverUrl,
                publishYear: doc.first_publish_year ? doc.first_publish_year.toString() : ''
              };
            });
          }
        }
      } catch (e) {
        console.warn('Open Library API search failed:', e);
      }
      
      // Method 4: Try Google Books via CORS Proxy 2 (allorigins.win)
      console.log('Trying Google Books via allorigins.win...');
      try {
        const response = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(queryUrl)}`);
        if (response.ok) {
          const alloriginsData = await response.json();
          if (alloriginsData && alloriginsData.items) {
            return alloriginsData.items.map(item => {
              const info = item.volumeInfo;
              let thumbnail = info.imageLinks?.thumbnail || '';
              if (thumbnail && thumbnail.startsWith('http://')) {
                thumbnail = thumbnail.replace('http://', 'https://');
              }
              let publishYear = '';
              if (info.publishedDate) {
                publishYear = info.publishedDate.substring(0, 4);
              }
              return {
                title: info.title || '제목 없음',
                author: info.authors ? info.authors.join(', ') : '저자 미상',
                publisher: info.publisher || '출판사 없음',
                thumbnail: thumbnail || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400',
                publishYear: publishYear
              };
            });
          }
        }
      } catch (e) {
        console.warn('allorigins.win proxy failed:', e);
      }
      
      // Method 5: Offline mock DB fallback (returns matching mock books or offline placeholder)
      console.warn('All API fetch methods failed. Using local mock search.');
      await delay(300);
      
      const lowerQuery = query.toLowerCase().trim();
      
      // Try to find in FAMOUS_BOOKS
      const filteredMocks = FAMOUS_BOOKS.filter(b => 
        b.title.toLowerCase().includes(lowerQuery) || 
        b.author.toLowerCase().includes(lowerQuery)
      );

      if (filteredMocks.length > 0) {
        return filteredMocks.map(b => ({
          ...b,
          thumbnail: generateBookCover(b.title, b.author)
        }));
      }

      // If not found, intelligently parse title and author from the search query
      let parsedTitle = query;
      let parsedAuthor = '지은이 미상';
      const words = query.trim().split(/\s+/);
      
      if (words.length > 1) {
        const lastWord = words[words.length - 1];
        // If last word is 2 to 4 Korean characters, guess it as author
        if (lastWord.length >= 2 && lastWord.length <= 4 && /^[가-힣]+$/.test(lastWord)) {
          parsedAuthor = lastWord;
          parsedTitle = words.slice(0, -1).join(' ');
        }
      }

      return [
        {
          title: parsedTitle,
          author: parsedAuthor,
          publisher: '북이 라이브러리',
          thumbnail: generateBookCover(parsedTitle, parsedAuthor),
          publishYear: new Date().getFullYear().toString()
        }
      ];
    },

    // --- MY LIBRARY CRUD ---
    async list() {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(200);
      const books = getDB('booky_books');
      return books.filter(b => b.user_id === userId);
    },

    async add(bookData) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(300);
      const books = getDB('booky_books');
      
      const newBook = {
        id: 'book-' + generateId(),
        user_id: userId,
        title: bookData.title,
        author: bookData.author,
        publisher: bookData.publisher,
        thumbnail: bookData.thumbnail,
        status: bookData.status || 'reading',
        total_pages: parseInt(bookData.total_pages) || 100,
        current_page: bookData.status === 'read' ? parseInt(bookData.total_pages) : (parseInt(bookData.current_page) || 0),
        start_date: new Date().toISOString(),
        complete_date: bookData.status === 'read' ? new Date().toISOString() : null,
        rating: parseInt(bookData.rating) || 0
      };

      books.push(newBook);
      setDB('booky_books', books);
      return newBook;
    },

    async updateProgress(bookId, currentPage) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(250);
      const books = getDB('booky_books');
      const bookIndex = books.findIndex(b => b.id === bookId && b.user_id === userId);
      
      if (bookIndex === -1) throw new Error('책을 찾을 수 없습니다.');

      const book = books[bookIndex];
      const page = Math.min(Math.max(0, parseInt(currentPage)), book.total_pages);
      
      book.current_page = page;
      
      if (page === book.total_pages) {
        book.status = 'read';
        if (!book.complete_date) {
          book.complete_date = new Date().toISOString();
        }
      } else {
        book.status = 'reading';
        book.complete_date = null;
      }

      books[bookIndex] = book;
      setDB('booky_books', books);
      return book;
    },

    async complete(bookId) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(200);
      const books = getDB('booky_books');
      const bookIndex = books.findIndex(b => b.id === bookId && b.user_id === userId);
      
      if (bookIndex === -1) throw new Error('책을 찾을 수 없습니다.');

      const book = books[bookIndex];
      book.status = 'read';
      book.current_page = book.total_pages;
      book.complete_date = new Date().toISOString();

      books[bookIndex] = book;
      setDB('booky_books', books);
      return book;
    },

    async rate(bookId, rating) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(200);
      const books = getDB('booky_books');
      const bookIndex = books.findIndex(b => b.id === bookId && b.user_id === userId);
      
      if (bookIndex === -1) throw new Error('책을 찾을 수 없습니다.');

      const book = books[bookIndex];
      book.rating = Math.min(Math.max(0, parseInt(rating)), 5);

      books[bookIndex] = book;
      setDB('booky_books', books);
      return book;
    },

    async delete(bookId) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(250);
      let books = getDB('booky_books');
      books = books.filter(b => !(b.id === bookId && b.user_id === userId));
      setDB('booky_books', books);

      let records = getDB('booky_records');
      records = records.filter(r => r.book_id !== bookId || r.user_id !== userId);
      setDB('booky_records', records);

      return { success: true };
    }
  },

  // --- READING RECORDS (THOUGHTS) ---
  records: {
    async add(bookId, page, sentence, content) {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(300);
      const records = getDB('booky_records');
      const books = getDB('booky_books');
      
      const book = books.find(b => b.id === bookId && b.user_id === userId);
      if (!book) throw new Error('해당 책을 찾을 수 없습니다.');

      const newRecord = {
        id: 'rec-' + generateId(),
        book_id: bookId,
        user_id: userId,
        page: parseInt(page) || book.current_page || 0,
        sentence: sentence.trim(),
        content: content.trim(),
        created_at: new Date().toISOString()
      };

      records.push(newRecord);
      setDB('booky_records', records);

      if (parseInt(page) > book.current_page) {
        await api.books.updateProgress(bookId, page);
      }

      return newRecord;
    },

    async getTimeline() {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(250);
      const records = getDB('booky_records');
      const books = getDB('booky_books');

      const userRecords = records.filter(r => r.user_id === userId);
      const userBooks = books.filter(b => b.user_id === userId);

      const timeline = userRecords.map(rec => {
        const book = userBooks.find(b => b.id === rec.book_id);
        return {
          ...rec,
          book_title: book ? book.title : '삭제된 책',
          book_author: book ? book.author : '알 수 없음',
          book_thumbnail: book ? book.thumbnail : ''
        };
      });

      return timeline.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
  },

  // --- STATS & ANALYTICS ---
  stats: {
    async getDashboardStats() {
      const userId = getSession();
      if (!userId) throw new Error('인증이 필요합니다.');

      await delay(300);
      const books = getDB('booky_books').filter(b => b.user_id === userId);
      const records = getDB('booky_records').filter(r => r.user_id === userId);

      const totalBooks = books.length;
      const readingBooks = books.filter(b => b.status === 'reading').length;
      const readBooks = books.filter(b => b.status === 'read').length;

      const totalPagesRead = books.reduce((acc, b) => acc + (b.current_page || 0), 0);

      const ratedBooks = books.filter(b => b.status === 'read' && b.rating > 0);
      const averageRating = ratedBooks.length > 0 
        ? (ratedBooks.reduce((acc, b) => acc + b.rating, 0) / ratedBooks.length).toFixed(1)
        : '0.0';

      const currentYear = new Date().getFullYear();
      const monthlyData = Array(12).fill(0);
      
      books.forEach(book => {
        if (book.status === 'read' && book.complete_date) {
          const compDate = new Date(book.complete_date);
          if (compDate.getFullYear() === currentYear) {
            const month = compDate.getMonth();
            monthlyData[month] += 1;
          }
        }
      });

      const quotes = records
        .filter(r => r.sentence && r.sentence.length > 0)
        .map(r => {
          const b = books.find(book => book.id === r.book_id);
          return {
            sentence: r.sentence,
            book_title: b ? b.title : '알 수 없음',
            book_author: b ? b.author : ''
          };
        });

      return {
        totalBooks,
        readingBooks,
        readBooks,
        totalPagesRead,
        averageRating,
        recordsCount: records.length,
        monthlyData,
        quotes
      };
    }
  }
};
