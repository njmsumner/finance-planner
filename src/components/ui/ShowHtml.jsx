import { useEffect, useState } from 'react';
import { readJson } from '../../utils/storage.js';

function ShowHtml({ filename }) {
  const storageKey = `html_${filename}`;
  const fileUrl = `${import.meta.env.BASE_URL}html/${filename}.html`;
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const stored = readJson(storageKey, null);
    const savedHtml = stored?.extHTML ?? stored?.html;

    if (typeof savedHtml === 'string') {
      const documentContent = new DOMParser().parseFromString(savedHtml, 'text/html').body.innerHTML;
      setContent(documentContent);
      return () => { isCurrent = false; };
    }

    fetch(fileUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load ${filename} help content`);
        return response.text();
      })
      .then((html) => {
        if (isCurrent) setContent(new DOMParser().parseFromString(html, 'text/html').body.innerHTML);
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError.message);
      });

    return () => { isCurrent = false; };
  }, [fileUrl, filename, storageKey]);

  if (error) return <p role="status">{error}</p>;
  return <div dangerouslySetInnerHTML={{ __html: content }} />;
}

export default ShowHtml;

