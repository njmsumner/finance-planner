import { version as reactVersion } from 'react';
import packageInfo from '../../../package.json';

function Version() {
  const logoUrl = `${import.meta.env.BASE_URL}logo192.png`;

  return (
    <div>
      <img className="logo" width="30" src={logoUrl} alt="React" />
      &nbsp; React {reactVersion} - {packageInfo.name} {packageInfo.version}
    </div>
  );
}

export default Version;

