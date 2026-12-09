import { platform } from './platform.ts';
const settings = await Bun.file(new URL('../../../disposabl.json', import.meta.url)).json();
const app = await Bun.file(new URL('../../../apps/apps/app.json', import.meta.url)).json();
if (settings.name !== app.name || settings.name !== app.app.name || settings.short_name !== app.short_name) {
  throw new Error('Disposabl and Exact app names differ');
}
if (!platform.web) throw new Error('Super Milo World requires the web build for static hosting');
const output = new URL('../../backend/platforms.generated.json', new URL('./platform.ts', import.meta.url));
await Bun.write(output, JSON.stringify({ web: platform.web, mobile: platform.mobile }, null, 2) + '\n');
console.log(`Enabled targets: ${['web', ...platform.mobile].join(', ')}`);
