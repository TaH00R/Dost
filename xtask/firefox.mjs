// Makes the add-on for Firefox from the extension for Chrome: node xtask/firefox.mjs dist/extension dist/firefox 1.0.0
// The code is the same. Only the manifest and some words on the pages are different.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, to, version] = process.argv.slice(2);
if (!from || !to) throw new Error('Give the folder of the extension and the new folder.');
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
const change = (file, edit) => writeFileSync(join(to, file), edit(readFileSync(join(to, file), 'utf8')));

change('manifest.json', (text) => {
  const manifest = JSON.parse(text);
  const { side_panel: panel, minimum_chrome_version: _, commands, ...rest } = manifest;
  delete commands.talk.global;
  return JSON.stringify({
    ...rest,
    version: version ?? manifest.version,
    background: { scripts: [manifest.background.service_worker], type: 'module' },
    sidebar_action: { default_title: 'Dost', default_panel: panel.default_path, default_icon: manifest.icons, open_at_install: false },
    permissions: manifest.permissions.filter((name) => name !== 'sidePanel'),
    commands,
    browser_specific_settings: {
      gecko: {
        id: 'dost@r1ftz',
        strict_min_version: '142.0',
        // What goes to Sarvam for a task: docs/PRIVACY.md.
        data_collection_permissions: { required: ['websiteContent', 'browsingActivity', 'personalCommunications', 'searchTerms'] },
      },
    },
  }, null, 2);
});
change('extension/setup/setup.html', (text) => text
  .replace('Chrome asks one time.', 'Firefox asks one time. Tick "Remember this decision", because the sidebar cannot ask again.')
  .replaceAll('Chrome', 'Firefox'));
