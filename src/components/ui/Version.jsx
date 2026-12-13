import { version as reactVersion } from 'react';
import packageInfo from '../../../package.json';

const DEFAULT_BASE_URL = '/';
const DEFAULT_PACKAGE_NAME = 'Finance Planner';
const LOGO_ALT_TEXT = 'React';
const LOGO_FILE_NAME = 'logo192.png';
const UNKNOWN_VERSION = 'unknown';

function getNonEmptyString(value, fallback) {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function getLogoUrl(baseUrl) {
  const normalizedBaseUrl = getNonEmptyString(baseUrl, DEFAULT_BASE_URL)
    .trim()
    .replace(/\/+$/, '');

  return `${normalizedBaseUrl}/${LOGO_FILE_NAME}`;
}

const LOGO_URL = getLogoUrl(import.meta.env?.BASE_URL);
const REACT_VERSION = getNonEmptyString(reactVersion, UNKNOWN_VERSION);
const PACKAGE_NAME = getNonEmptyString(packageInfo?.name, DEFAULT_PACKAGE_NAME);
const PACKAGE_VERSION = getNonEmptyString(packageInfo?.version, UNKNOWN_VERSION);

function Version() {
  return (
    <div>
      <img className="logo" width="30" src={LOGO_URL} alt={LOGO_ALT_TEXT} />
      &nbsp; React {REACT_VERSION} - {PACKAGE_NAME} {PACKAGE_VERSION}
    </div>
  );
}

export default Version;

