#!/usr/bin/env node
// Concatenates src/*.js (in filename order) into the single code.js file that
// manifest.json points at. Figma plugins get no module loader, so the sources
// are kept separate for readability and joined here.
//
// The icon glyphs are copied from the website itself (website/js/icons.js),
// so the boards always use exactly the icons the real site shows.
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const iconsFile = path.join(__dirname, '..', '..', 'website', 'js', 'icons.js');
const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.js')).sort();

const iconsSrc = fs.readFileSync(iconsFile, 'utf8')
  .replace('window.ICONS =', 'var WEB_ICONS =')
  .replace('window.HABIT_ICON_KEYS =', 'var HABIT_ICON_KEYS =');
if (/window\./.test(iconsSrc)) throw new Error('website/js/icons.js has an unexpected shape');

const banner = `// GENERATED FILE — do not edit directly.
// Built from src/*.js and ../../website/js/icons.js by \`node build.js\`.
// Sources, in order: website/js/icons.js, ${files.join(', ')}
`;

const section = (name, text) => `\n// ${'='.repeat(77)}\n// SOURCE: ${name}\n// ${'='.repeat(77)}\n\n${text}`;
const body = section('website/js/icons.js', iconsSrc) +
  files.map((f) => section('src/' + f, fs.readFileSync(path.join(srcDir, f), 'utf8'))).join('\n');

fs.writeFileSync(path.join(__dirname, 'code.js'), banner + body);
console.log(`Built code.js from icons + ${files.length} sources (${(banner + body).length} bytes).`);
