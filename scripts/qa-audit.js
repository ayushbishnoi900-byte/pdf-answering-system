const fs = require('fs');
const path = require('path');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const installedDeps = new Set([
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.devDependencies || {}),
  'fs', 'path', 'http', 'https', 'url', 'crypto', 'stream', 'buffer', 'os', 'util', 'events', 'next/server'
]);

function scanDir(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      if (item !== 'node_modules' && item !== '.next' && !item.startsWith('.')) {
        files.push(...scanDir(full));
      }
    } else if (full.endsWith('.js') || full.endsWith('.jsx') || full.endsWith('.mjs')) {
      files.push(full);
    }
  }
  return files;
}

const allFiles = [...scanDir('app'), ...scanDir('components'), ...scanDir('lib')];
console.log('Total source files scanned:', allFiles.length);

let errors = 0;
for (const file of allFiles) {
  const content = fs.readFileSync(file, 'utf8');
  // Match import x from '...' and require('...') and import('...')
  const regex = /(?:from\s+['"]([^'"]+)['"]|require\(['"]([^'"]+)['"]\)|import\(['"]([^'"]+)['"]\))/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const importPath = match[1] || match[2] || match[3];
    if (importPath.startsWith('.')) {
      // Relative import
      const resolved = path.resolve(path.dirname(file), importPath);
      const exists = fs.existsSync(resolved) ||
                     fs.existsSync(resolved + '.js') ||
                     fs.existsSync(resolved + '.jsx') ||
                     fs.existsSync(path.join(resolved, 'index.js')) ||
                     fs.existsSync(resolved + '.css');
      if (!exists) {
        console.error(`❌ [BROKEN RELATIVE IMPORT] in ${file}: "${importPath}"`);
        errors++;
      }
    } else if (importPath.startsWith('@/')) {
      // Alias import
      const resolved = path.resolve('.', importPath.slice(2));
      const exists = fs.existsSync(resolved) ||
                     fs.existsSync(resolved + '.js') ||
                     fs.existsSync(resolved + '.jsx') ||
                     fs.existsSync(path.join(resolved, 'index.js')) ||
                     fs.existsSync(resolved + '.css');
      if (!exists) {
        console.error(`❌ [BROKEN ALIAS IMPORT] in ${file}: "${importPath}"`);
        errors++;
      }
    } else {
      // Package import
      const rootPkg = importPath.startsWith('@')
        ? importPath.split('/').slice(0, 2).join('/')
        : importPath.split('/')[0];
      if (!installedDeps.has(rootPkg)) {
        console.error(`❌ [MISSING DEPENDENCY] in ${file}: "${importPath}" (root: ${rootPkg})`);
        errors++;
      }
    }
  }
}

if (errors === 0) {
  console.log('✅ ALL IMPORTS AND DEPENDENCIES AUDITED SUCCESSFULLY (0 errors)');
} else {
  console.error(`Found ${errors} import/dependency errors!`);
  process.exit(1);
}
