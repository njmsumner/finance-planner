export function PopupUtils() {
  const popupUtils = {
    SCROLL_WIDTH: 24,
    contents: '',
    categories: {},
    titles: { contents: 'Contents' },

    openPopup: function (id) {
      const popup = document.getElementById('popup');

      if (!popup) {
        console.warn('Popup does not exist');
        return;
      }

      this.currentOpener = document.activeElement;
      popup.style.top = '4px';
      popup.style.left = '4px';
      popup.style.width = window.innerWidth - PopupUtils().SCROLL_WIDTH + 'px';
      popup.style.height = window.innerHeight - PopupUtils().SCROLL_WIDTH + 'px';

      this.getHtml(id, true);
    },

    handleErrors: function (response) {
      if (!response.ok) {
        throw Error(response.statusText);
      }
      return response;
    },

    getHtml: function (id, display) {
      if (id !== 'contents' && this.contents === '') {
        this.getHtml('contents', false); // to load the categories
      }

      const fileName = `${import.meta.env.BASE_URL}html/help/${id}.html`;
      fetch(fileName)
        .then(this.handleErrors)
        .then((responseText) => responseText.text())
        .then((html) => this.loadHtml(id, html, display));
    },

    loadHtml: function (id, html, display) {
      const popup_title = document.getElementById('popup_title');
      const popup_content = document.getElementById('popup_content');

      let body = this.getBody(html);
      if (!body) return;

      body = body.trim();
      if (body.indexOf('<noscript>') > -1) {
        body = '<h3>File not found</h3>';
      }

      if (id === 'contents' && this.contents === '') {
        this.contents = body;
        this.loadCategories(body);
      }

      if (!display) return;

      // create breadcrumbs
      const breadcrumbs = this.getBreadcrumbs(id);
      let breadcrumbHtml = breadcrumbs.join(' | ');
      breadcrumbHtml = '<p><a href="#" data-href="contents">Contents</a>' + breadcrumbHtml + '</p><hr>';

      popup_title.innerHTML = 'Help';
      popup_content.innerHTML = breadcrumbHtml + body;

      this.addEventToLinks();
      window.dispatchEvent(
        new CustomEvent('planner:help-popup-open', {
          detail: { opener: this.currentOpener, title: 'Help', content: popup_content.innerHTML },
        }),
      );
    },

    getBreadcrumbs: function (id) {
      const breadcrumbs = [''];

      if (id !== 'contents') {
        if (this.categories[id] !== '') {
          const cat = this.categories[id];
          const txt = this.titles[cat];
          if (!txt) {
            console.warn('txt not found ' + id + ' - ' + cat);
          }
          const link = '<a href="#" data-href="' + cat + '">' + this.titles[cat] + '</a>';
          breadcrumbs.push(link);
        }
      }
      return breadcrumbs;
    },

    loadCategories: function (html) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const list = doc.querySelectorAll('a');

      list.forEach((item) => {
        let id = item.getAttribute('href');
        id = id.replace('#', '');
        id = id.replace('.html', '');

        this.titles[id] = item.innerHTML;

        let parentUL = item.parentElement.parentElement;
        if (parentUL.nodeName === 'UL') {
          const cat = parentUL.dataset.category;
          this.categories[id] = cat;
        }
      });
    },

    getBody: function (html) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      let docBody = doc.querySelector('body');

      this.addDataToLinks(docBody);

      return docBody.innerHTML;
    },

    addDataToLinks: function (doc) {
      let links = doc.querySelectorAll('a');
      links.forEach((link) => {
        let href = link.getAttribute('href');
        if (href && href.indexOf('#') === -1) {
          link.setAttribute('data-href', href.replace('.html', ''));
          link.setAttribute('href', '#' + href);
        }
      });
    },

    addEventToLinks: function () {
      let links = document.querySelectorAll('a[data-href]');
      links.forEach((link) => {
        link.onclick = this.clickLink;
      });

      let anchors = document.querySelectorAll('a[href="#popup_top"]');
      anchors.forEach((anchor) => {
        anchor.onclick = this.goTop;
      });
    },

    goTop: function () {
      let popup_content = document.getElementById('popup_content');
      popup_content.scrollTop = 0;
    },

    clickLink: function (e) {
      e.preventDefault();

      let id = e.target.dataset.href;
      if (!id) return;

      popupUtils.getHtml(id, true);
    },
  };

  return popupUtils;
}
