import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PopupUtils } from '../utils/popup-utils.js';

// Helper to create DOM element with id
function createElement(id, attrs = {}) {
  const el = document.createElement('div');
  el.id = id;
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

// Reset global dom before each test
beforeEach(() => {
  // reset DOM
  document.body.innerHTML = '';
  // set viewport dimensions – writable in jsdom
  global.window.innerWidth = 800;
  global.window.innerHeight = 600;
});

describe('PopupUtils', () => {
  it('openPopup should initialize popup and call getHtml', () => {
    const popup = createElement('popup');
    document.body.appendChild(popup);
    const pu = PopupUtils();
    const mockGetHtml = vi.spyOn(pu, 'getHtml').mockImplementation(() => {});
    pu.openPopup('foo');
    expect(popup.style.display).toBe('block');
    expect(popup.style.top).toBe('4px');
    expect(popup.style.left).toBe('4px');
    expect(popup.style.width).toBe(String(window.innerWidth - pu.SCROLL_WIDTH) + 'px');
    expect(popup.style.height).toBe(String(window.innerHeight - pu.SCROLL_WIDTH) + 'px');
    expect(mockGetHtml).toHaveBeenCalledWith('foo', true);
    mockGetHtml.mockRestore();
  });

  it('openPopup warns and does not load help when the popup is missing', () => {
    const pu = PopupUtils();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const getHtml = vi.spyOn(pu, 'getHtml');

    pu.openPopup('foo');

    expect(warn).toHaveBeenCalledWith('Popup does not exist');
    expect(getHtml).not.toHaveBeenCalled();
    warn.mockRestore();
    getHtml.mockRestore();
  });

  it('loadCategories should extract categories from UL data-category', () => {
    const html = `<ul data-category="cat1"><li><a href="a.html">Alpha</a></li><li><a href="b.html">Beta</a></li></ul>`;
    const pu = PopupUtils();
    pu.loadCategories(html);
    expect(pu.titles['a']).toBe('Alpha');
    expect(pu.titles['b']).toBe('Beta');
    expect(pu.categories['a']).toBe('cat1');
    // both links fall under the same UL, so both get the category
    expect(pu.categories['b']).toBe('cat1');
  });

  it('getBreadcrumbs uses categories to build links', () => {
    const pu = PopupUtils();
    pu.titles['foo'] = 'Foo Title';
    pu.categories['bar'] = 'foo';
    const breadcrumbs = pu.getBreadcrumbs('bar');
    expect(breadcrumbs.length).toBe(2);
    expect(breadcrumbs[1]).toBe('<a href="#" data-href="foo">Foo Title</a>');
  });

  it('getBreadcrumbs returns an empty breadcrumb entry for the contents page', () => {
    const pu = PopupUtils();

    expect(pu.getBreadcrumbs('contents')).toEqual(['']);
  });

  it('addDataToLinks sets data-href and href for plain anchors', () => {
    const pu = PopupUtils();
    const div = document.createElement('div');
    div.innerHTML = '<a href="page.html">Link</a> <a href="#already">NoChange</a> <a>No href</a>';
    pu.addDataToLinks(div);
    const links = div.querySelectorAll('a');
    expect(links[0].getAttribute('data-href')).toBe('page');
    expect(links[0].getAttribute('href')).toBe('#page.html');
    expect(links[1].getAttribute('data-href')).toBe(null);
    expect(links[1].getAttribute('href')).toBe('#already');
    expect(links[2].getAttribute('data-href')).toBe(null);
    expect(links[2].getAttribute('href')).toBe(null);
  });

  it('getBody returns innerHTML after processing', () => {
    const pu = PopupUtils();
    const html = `<html><body><p>Test <a href="link.html">Link</a></p></body></html>`;
    const body = pu.getBody(html);
    expect(body).toContain('Test');
    expect(body).toContain('<p>Test <a href="#link.html" data-href="link">Link</a></p>');
  });

  it('loadHtml renders breadcrumbs and processed body links', () => {
    const pu = PopupUtils();
    const main = document.createElement('main');
    const title = document.createElement('h2');
    title.id = 'popup_title';
    const content = document.createElement('div');
    content.id = 'popup_content';
    main.append(title, content);
    document.body.appendChild(main);

    pu.titles.overview = 'Overview';
    pu.categories.article = 'overview';
    pu.loadHtml('article', '<p>Content <a href="next.html">Next page</a></p>', true);

    expect(title.textContent).toBe('Help');
    expect(content.textContent).toContain('Contents');
    expect(content.textContent).toContain('Overview');
    expect(content.querySelector('hr + p')?.textContent).toBe('Content Next page');
    const nextLink = content.querySelector('a[data-href="next"]');
    expect(nextLink?.getAttribute('href')).toBe('#next.html');
    expect(nextLink?.onclick).toBe(pu.clickLink);
  });
});
