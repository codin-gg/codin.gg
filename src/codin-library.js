const UI_STRINGS = {
  en: {
    searchPlaceholder: 'Search title, author, or category...',
    sortAria: 'Sort books',
    categoriesAria: 'Book categories',
    newest: 'Newest First',
    oldest: 'Oldest First',
    rating: 'Highest Rated',
    all: 'All',
    loading: 'Loading library data...',
    empty: 'No books found matching your search.',
    by: 'by',
    starsAria: (r) => `${r} out of 5 stars`,
    categories: {}
  },
  it: {
    searchPlaceholder: 'Cerca titolo, autore o categoria...',
    sortAria: 'Ordina libri',
    categoriesAria: 'Categorie libri',
    newest: 'Più recenti',
    oldest: 'Meno recenti',
    rating: 'Più votati',
    all: 'Tutti',
    loading: 'Caricamento libreria...',
    empty: 'Nessun libro trovato per questa ricerca.',
    by: 'di',
    starsAria: (r) => `${r} su 5 stelle`,
    categories: {
      Craftsmanship: 'Artigianato',
      'Agile & XP': 'Agile & XP',
      Architecture: 'Architettura',
      'Engineering Culture': 'Cultura Ingegneristica',
      'Culture & Philosophy': 'Cultura & Filosofia',
      'Consulting & Strategy': 'Consulenza & Strategia',
      'Systems Thinking': 'Pensiero Sistemico',
      'Languages & Systems': 'Linguaggi & Sistemi'
    }
  },
  de: {
    searchPlaceholder: 'Titel, Autor oder Kategorie suchen...',
    sortAria: 'Bücher sortieren',
    categoriesAria: 'Buchkategorien',
    newest: 'Neueste zuerst',
    oldest: 'Älteste zuerst',
    rating: 'Beste Bewertung',
    all: 'Alle',
    loading: 'Bibliothek wird geladen...',
    empty: 'Keine Bücher für diese Suche gefunden.',
    by: 'von',
    starsAria: (r) => `${r} von 5 Sternen`,
    categories: {
      Craftsmanship: 'Handwerk',
      'Agile & XP': 'Agile & XP',
      Architecture: 'Architektur',
      'Engineering Culture': 'Engineering-Kultur',
      'Culture & Philosophy': 'Kultur & Philosophie',
      'Consulting & Strategy': 'Beratung & Strategie',
      'Systems Thinking': 'Systemdenken',
      'Languages & Systems': 'Sprachen & Systeme'
    }
  }
}

class CodinLibrary extends HTMLElement {
  constructor () {
    super()
    this.attachShadow({ mode: 'open' })
    this.allBooks = []
    this.filteredBooks = []
    this.activeCategory = 'all'
    this.lang = 'en'
  }

  t () {
    return UI_STRINGS[this.lang] || UI_STRINGS.en
  }

  translateCategory (cat) {
    return this.t().categories[cat] || cat
  }

  getBookNotes (book) {
    if (this.lang === 'it' && book.notes_it) return book.notes_it
    if (this.lang === 'de' && book.notes_de) return book.notes_de
    return book.notes
  }

  async connectedCallback () {
    this.lang = document.documentElement.lang || 'en'
    this.base = this.getAttribute('base') || ''
    const ui = this.t()
    const embedded = document.getElementById('library-data')
    const source = this.getAttribute('data')

    this.shadowRoot.innerHTML = this.getStyles() + `
      <div class="toolbar">
        <input type="text" id="searchInput" placeholder="${ui.searchPlaceholder}">
        <select id="sortSelect" aria-label="${ui.sortAria}">
          <option value="newest">${ui.newest}</option>
          <option value="oldest">${ui.oldest}</option>
          <option value="rating">${ui.rating}</option>
        </select>
      </div>
      <div id="categories" class="categories" role="tablist" aria-label="${ui.categoriesAria}"></div>
      <div id="grid" class="grid"><p style="opacity: 0.5;">${ui.loading}</p></div>
    `

    this.shadowRoot.getElementById('searchInput').addEventListener('input', () => this.applyFilters())
    this.shadowRoot.getElementById('sortSelect').addEventListener('change', () => this.applyFilters())

    if (embedded) {
      this.allBooks = JSON.parse(embedded.textContent || '[]')
    } else if (source) {
      try {
        const response = await fetch(source)
        this.allBooks = await response.json()
      } catch {
        this.allBooks = []
      }
    }

    this.renderCategories()
    this.applyFilters()
  }

  renderCategories () {
    const ui = this.t()
    const container = this.shadowRoot.getElementById('categories')
    const categories = [...new Set(this.allBooks.map((b) => b.category).filter(Boolean))]
    if (categories.length === 0) return

    const chips = ['all', ...categories]
    container.innerHTML = chips.map((cat) => {
      const label = cat === 'all' ? `${ui.all} (${this.allBooks.length})` : this.translateCategory(cat)
      const active = this.activeCategory === cat ? ' active' : ''
      return `<button type="button" class="chip${active}" data-category="${cat}">${label}</button>`
    }).join('')

    container.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.category
        this.renderCategories()
        this.applyFilters()
      })
    })
  }

  applyFilters () {
    const query = this.shadowRoot.getElementById('searchInput').value.toLowerCase()
    const sortMethod = this.shadowRoot.getElementById('sortSelect').value

    this.filteredBooks = this.allBooks.filter((book) => {
      const matchesCategory = this.activeCategory === 'all' || book.category === this.activeCategory
      const localizedCat = book.category ? this.translateCategory(book.category).toLowerCase() : ''
      const matchesQuery =
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        (book.category && book.category.toLowerCase().includes(query)) ||
        localizedCat.includes(query)
      return matchesCategory && matchesQuery
    })

    this.sortData(sortMethod)
    this.renderGrid()
  }

  sortData (method) {
    this.filteredBooks.sort((a, b) => {
      if (method === 'newest') {
        const dateA = a.readDate ? new Date(a.readDate).getTime() : 0
        const dateB = b.readDate ? new Date(b.readDate).getTime() : 0
        return dateB - dateA
      }
      if (method === 'oldest') {
        const dateA = a.readDate ? new Date(a.readDate).getTime() : 9999999999999
        const dateB = b.readDate ? new Date(b.readDate).getTime() : 9999999999999
        return dateA - dateB
      }
      if (method === 'rating') {
        return (b.rating || 0) - (a.rating || 0)
      }
      return 0
    })
  }

  resolveImage (src) {
    if (!src) return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='
    if (src.startsWith('http') || src.startsWith('/') || src.startsWith('data:')) return src
    return `${this.base}${src}`
  }

  renderGrid () {
    const ui = this.t()
    const grid = this.shadowRoot.getElementById('grid')

    if (this.filteredBooks.length === 0) {
      grid.innerHTML = `<p style="opacity: 0.5;">${ui.empty}</p>`
      return
    }

    grid.innerHTML = this.filteredBooks.map((book) => {
      const stars = book.rating ? '★'.repeat(book.rating) + '☆'.repeat(5 - book.rating) : ''
      const amazonUrl = book?.affiliate?.amazon && book.affiliate.amazon !== '#' ? book.affiliate.amazon : null
      const notes = this.getBookNotes(book)
      return `
        <div class="book-item">
          <img src="${this.resolveImage(book.image)}" alt="${book.title}" width="90" height="135" loading="lazy" decoding="async" class="book-cover" onerror="this.style.opacity='0.2'">
          <div class="book-info">
            <div class="book-meta">
              <span class="book-category">${this.translateCategory(book.category || 'Engineering')}</span>
              ${stars ? `<span class="book-stars" aria-label="${ui.starsAria(book.rating)}">${stars}</span>` : ''}
            </div>
            <h3 class="book-title">${book.title}</h3>
            <p class="book-author">${ui.by} ${book.author}</p>
            ${notes ? `<p class="book-notes">"${notes}"</p>` : ''}
            ${amazonUrl ? `<a href="${amazonUrl}" target="_blank" rel="noopener noreferrer" class="book-link">View on Amazon ↗</a>` : ''}
          </div>
        </div>
      `
    }).join('')
  }

  getStyles () {
    return `
      <style>
        :host { display: block; color: var(--text-color, #2B3331); font-family: var(--font-main, sans-serif); }

        .toolbar { display: flex; gap: 15px; margin-bottom: 16px; flex-wrap: wrap; }
        input, select {
          font-family: var(--font-sans); font-size: 0.85rem;
          background: transparent; border: 1px solid rgba(43, 51, 49, 0.2);
          color: var(--text-color, #2B3331); padding: 10px 15px; border-radius: 4px; outline: none;
          transition: border-color 0.2s;
        }
        input:focus, select:focus { border-color: var(--accent-yellow, #F4D03F); }
        input { flex-grow: 1; min-width: 200px; }

        select {
          appearance: none;
          -webkit-appearance: none;
          -moz-appearance: none;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232B3331' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 15px center;
          background-size: 14px;
          padding-right: 40px;
          cursor: pointer;
        }

        .categories {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 32px;
        }

        .chip {
          font-family: var(--font-sans);
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--text-muted, #6b7280);
          background: rgba(43, 51, 49, 0.06);
          border: 1px solid transparent;
          border-radius: 100px;
          padding: 5px 12px;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        }

        .chip:hover {
          color: var(--text-main, #1a1a1a);
          background: rgba(43, 51, 49, 0.11);
        }

        .chip.active {
          color: var(--text-main, #1a1a1a);
          background: var(--accent, #f4d03f);
          border-color: rgba(0, 0, 0, 0.06);
        }

        .grid { display: flex; flex-direction: column; gap: 40px; }
        .book-item { display: flex; gap: 25px; align-items: flex-start; }
        .book-cover { width: 90px; height: 135px; object-fit: cover; border-radius: 3px; box-shadow: 0 4px 12px rgba(43, 51, 49, 0.15); background-color: rgba(43, 51, 49, 0.05); flex-shrink: 0; }
        .book-info { display: flex; flex-direction: column; }
        .book-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-sans);
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted, #6b7280);
          margin-bottom: 6px;
        }
        .book-category {
          background: rgba(43, 51, 49, 0.07);
          padding: 2px 8px;
          border-radius: 4px;
        }
        .book-stars {
          color: #c89d12;
          font-size: 0.85rem;
          letter-spacing: 0.06em;
        }
        .book-title { font-size: 1.25rem; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -0.01em; }
        .book-author { font-size: 0.95rem; font-weight: 500; opacity: 0.8; margin: 0 0 12px 0; }
        .book-notes { font-size: 0.95rem; line-height: 1.5; font-style: italic; opacity: 0.8; border-left: 2px solid var(--accent-yellow, #F4D03F); padding-left: 12px; margin: 0; }
        .book-link { font-family: var(--font-sans); font-size: 0.8rem; font-weight: 700; color: var(--text-color, #2B3331); text-decoration: none; align-self: flex-start; border-bottom: 2px solid var(--accent-yellow, #F4D03F); padding-bottom: 2px; margin-top: 15px; transition: opacity 0.2s; }
        .book-link:hover { opacity: 0.7; }
        @media (max-width: 600px) {
          .book-item { gap: 15px; }
          .toolbar { flex-direction: column; }
          .book-notes { display: none; }
          input { width: 100%; box-sizing: border-box; }
        }
      </style>
    `
  }
}

customElements.define('codin-library', CodinLibrary)
