const SCROLL_WIDTH = 24;
const POPUP_ELEMENT_ID = 'popup';
const POPUP_TITLE_ID = 'popup_title';
const POPUP_CONTENT_ID = 'popup_content';
const DATA_HREF_ATTRIBUTE = 'data-href';
const HREF_PREFIX = '#';
const HELP_BASE_PATH = `${import.meta.env.BASE_URL}html/help/`;

export function PopupUtils() {
  const popupUtils = {
    // Constants
    SCROLL_WIDTH,

    // State
    contents: '',
    categories: {},
    titles: { contents: 'Contents' },

    // Current opener reference
    currentOpener: null,

    openPopup(id) {
      if (!id || typeof id !== 'string') {
        console.warn('openPopup called with invalid id');
        return;
      }

      const popup = document.getElementById(POPUP_ELEMENT_ID);
      if (!popup) {
        console.warn('Popup does not exist');
        return;
      }

      // Store the element that triggered the popup
      this.currentOpener = document.activeElement || null;

      // Position and size
      popup.style.top = '4px';
      popup.style.left = '4px';
      popup.style.width = `${window.innerWidth - this.SCROLL_WIDTH}px`;
      popup.style.height = `${window.innerHeight - this.SCROLL_WIDTH}px`;

      this.getHtml(id, true);
    },

    handleErrors(response) {
      if (!response || typeof response.ok !== 'boolean') {
        console.warn('Invalid response object', response);
        throw new Error('Invalid network response');
      }
      if (!response.ok) {
        throw new Error(response.statusText);
      }
      return response;
    },

    getHtml(id, display) {
      if (typeof id !== 'string') {
        console.warn('getHtml called with invalid id');
        return;
      }
      // Ensure categories are loaded before fetching non-content pages
      if (id !== 'contents' && this.contents === '') {
        this.getHtml('contents', false);
      }

      const fileName = `${HELP_BASE_PATH}${id}.html`;
      fetch(fileName)
        .then(this.handleErrors)
        .then((response) => response.text())
        .then((html) => this.loadHtml(id, html, display))
        .catch((err) => {
          console.warn('Failed to load help content:', err);
        });
    },

    loadHtml(id, html, display) {
      if (!html || typeof html !== 'string') {
        console.warn('loadHtml received invalid html');
        return;
      }

      const popupTitle = document.getElementById(POPUP_TITLE_ID);
      const popupContent = document.getElementById(POPUP_CONTENT_ID);
      if (!popupTitle || !popupContent) {
        console.warn('Popup title/content elements missing');
        return;
      }

      let body = this.getBody(html);
      if (!body) {
        return;
      }

      body = body.trim();
      if (body.includes('<noscript>')) {
        body = '<h3>File not found</h3>';
      }

      if (id === 'contents' && this.contents === '') {
        this.contents = body;
        this.loadCategories(body);
      }

      if (!display) {
        return;
      }

      // Create breadcrumbs
      const breadcrumbs = this.getBreadcrumbs(id);
      let breadcrumbHtml = breadcrumbs.join(' | ');
      breadcrumbHtml = `<p><a href="#" ${DATA_HREF_ATTRIBUTE}="contents">Contents</a>${breadcrumbHtml}</p><hr>`;

      popupTitle.innerHTML = 'Help';
      popupContent.innerHTML = breadcrumbHtml + body;

      this.addEventToLinks();
      window.dispatchEvent(
        new CustomEvent('planner:help-popup-open', {
          detail: {
            opener: this.currentOpener,
            title: 'Help',
            content: popupContent.innerHTML,
          },
        }),
      );
    },

    getBreadcrumbs(id) {
      const breadcrumbs = [''];
      if (id !== 'contents') {
        const cat = this.categories[id];
        if (cat) {
          const txt = this.titles[cat];
          if (!txt) {
            console.warn(`txt not found ${id} - ${cat}`);
          }
          const link = `<a href="#" ${DATA_HREF_ATTRIBUTE}="${cat}">${txt}</a>`;
          breadcrumbs.push(link);
        }
      }
      return breadcrumbs;
    },

    loadCategories(html) {
      if (!html || typeof html !== 'string') {
        console.warn('loadCategories received invalid html');
        return;
      }
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const list = doc.querySelectorAll('a');

      list.forEach((item) => {
        let id = item.getAttribute('href');
        if (!id) return;
        id = id.replace('#', '').replace('.html', '');

        this.titles[id] = item.innerHTML;

        const parentUL = item.parentElement?.parentElement;
        if (parentUL && parentUL.nodeName === 'UL') {
          const cat = parentUL.dataset.category;
          this.categories[id] = cat;
        }
      });
    },

    getBody(html) {
      if (!html || typeof html !== 'string') {
        console.warn('getBody received invalid html');
        return null;
      }
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const docBody = doc.querySelector('body');
      if (!docBody) {
        console.warn('No <body> element found in help HTML');
        return null;
      }

      this.addDataToLinks(docBody);
      return docBody.innerHTML;
    },

    addDataToLinks(doc) {
      if (!doc) {
        console.warn('addDataToLinks received null doc');
        return;
      }
      const links = doc.querySelectorAll('a');
      links.forEach((link) => {
        const href = link.getAttribute('href');
        if (href && !href.includes('#')) {
          link.setAttribute(DATA_HREF_ATTRIBUTE, href.replace('.html', ''));
          link.setAttribute('href', `${HREF_PREFIX}${href}`);
        }
      });
    },

    addEventToLinks() {
      const links = document.querySelectorAll(`a[${DATA_HREF_ATTRIBUTE}]`);
      links.forEach((link) => {
        link.onclick = this.clickLink;
      });

      const anchors = document.querySelectorAll(`a[href="${HREF_PREFIX}popup_top"]`);
      anchors.forEach((anchor) => {
        anchor.onclick = this.goTop;
      });
    },

    goTop() {
      const popupContent = document.getElementById(POPUP_CONTENT_ID);
      if (popupContent) {
        popupContent.scrollTop = 0;
      }
    },

    clickLink(e) {
      if (!e || !e.preventDefault) {
        console.warn('clickLink received invalid event');
        return;
      }
      e.preventDefault();

      const target = e.target.closest(`[${DATA_HREF_ATTRIBUTE}]`);
      if (!target) {
        return;
      }
      const id = target.dataset.href;
      if (!id) return;

      popupUtils.getHtml(id, true);
    },
  };

  return popupUtils;
}
