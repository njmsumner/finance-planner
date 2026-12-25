import { useEffect, useState } from 'react';
import { readJson } from '../../utils/storage.js';

const INVALID_FILENAME_ERROR = 'Could not load help content: filename is required';

function getDocumentBody(html) {
  return new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
}

function getSavedHtml(stored) {
  return [stored?.extHTML, stored?.html].find((value) => typeof value === 'string');
}

function ShowHtml({ filename }) {
  const [result, setResult] = useState({
    filename: null,
    content: '',
    error: '',
  });

  useEffect(() => {
    let isCurrent = true;
    setResult({ filename, content: '', error: '' });

    if (typeof filename !== 'string' || filename.trim() === '') {
      setResult({ filename, content: '', error: INVALID_FILENAME_ERROR });
      return () => {
        isCurrent = false;
      };
    }

    const storageKey = `html_${filename}`;
    const stored = readJson(storageKey, null);
    const savedHtml = getSavedHtml(stored);

    if (typeof savedHtml === 'string') {
      setResult({ filename, content: getDocumentBody(savedHtml), error: '' });
      return () => {
        isCurrent = false;
      };
    }

    const fileUrl = `${import.meta.env.BASE_URL}html/${encodeURIComponent(filename)}.html`;
    fetch(fileUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load ${filename} help content`);
        return response.text();
      })
      .then((html) => {
        if (isCurrent) setResult({ filename, content: getDocumentBody(html), error: '' });
      })
      .catch((loadError) => {
        if (isCurrent) {
          const error =
            loadError instanceof Error && loadError.message
              ? loadError.message
              : `Could not load ${filename} help content`;
          setResult({ filename, content: '', error });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [filename]);

  const currentResult = result.filename === filename ? result : { content: '', error: '' };
  if (currentResult.error) {
    return (
      <p role="alert" aria-live="assertive">
        {currentResult.error}
      </p>
    );
  }
  return <div dangerouslySetInnerHTML={{ __html: currentResult.content }} />;
}

export default ShowHtml;
