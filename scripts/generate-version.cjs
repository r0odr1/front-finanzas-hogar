const fs = require('node:fs');
const path = require('node:path');

const { version } = require('../package.json');

const outputPath = path.join(__dirname, '../src/app/core/config/app-version.ts');

fs.mkdirSync(path.dirname(outputPath), {
  recursive: true,
});

fs.writeFileSync(outputPath, `// Archivo generado automáticamente.\nexport const APP_VERSION = ${JSON.stringify(version)};\n`, 'utf8');

console.log(`Centya - Versión ${version}`);