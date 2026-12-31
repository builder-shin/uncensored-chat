const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const domains = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'];
const excludes = domains.map((d) => `    <exclude domain="${d}" path="."/>`).join('\n');
// allowBackup=false만으로는 Android 12 이상의 기기 간 이전을 막지 못한다.
const rules = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${excludes}
  </cloud-backup>
  <device-transfer>
${excludes}
  </device-transfer>
</data-extraction-rules>
`;

module.exports = (config, { cleartext }) => {
  config = withDangerousMod(config, [
    'android',
    (c) => {
      const dir = join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'private_data_rules.xml'), rules);
      return c;
    },
  ]);
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0].$;
    app['android:allowBackup'] = 'false';
    app['android:dataExtractionRules'] = '@xml/private_data_rules';
    app['android:usesCleartextTraffic'] = String(cleartext);
    return c;
  });
};
