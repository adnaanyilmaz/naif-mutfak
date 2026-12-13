import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { validateDeployment } from '../src/validators/deployment.ts';

const file = 'wrangler.jsonc';
const parsed = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
const errors = parsed.error ? ['wrangler.jsonc okunamadı.'] : validateDeployment(parsed.config);
if (errors.length) {
  console.error('Üretim dağıtımı durduruldu.\n' + errors.join('\n'));
  process.exitCode = 1;
}
