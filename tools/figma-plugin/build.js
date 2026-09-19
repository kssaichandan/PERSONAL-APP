#!/usr/bin/env node
// Concatenates src/*.js (in filename order) into the single code.js file that
// manifest.json points at. Figma plugins get no module loader, so the sources
// are kept separate for readability and joined here.
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.js')).sort();

const banner = `// GENERATED FILE — do not edit directly.
// Built from figma/src/*.js by \`node figma/build.js\`.
// Sources, in order: ${files.join(', ')}
`;

const body = files
  .map((f) => `\n// ${'='.repeat(77)}\n// SOURCE: src/${f}\n// ${'='.repeat(77)}\n\n${fs.readFileSync(path.join(srcDir, f), 'utf8')}`)
  .join('\n');

fs.writeFileSync(path.join(__dirname, 'code.js'), banner + body);
console.log(`Built code.js from ${files.length} sources (${(banner + body).length} bytes).`);
