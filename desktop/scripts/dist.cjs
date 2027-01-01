const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const templatePath = path.join(root, 'node_modules', 'app-builder-lib', 'templates', 'nsis', 'portable.nsi');
const customTemplatePath = path.join(root, 'build', 'portable.nsi');
const cli = path.join(root, 'node_modules', 'electron-builder', 'cli.js');

// electron-builder no permite script/include para el target portable; se
// reemplaza su plantilla solo durante el build y se restaura siempre.
const originalTemplate = fs.readFileSync(templatePath);
let status = 1;
try {
  fs.writeFileSync(templatePath, fs.readFileSync(customTemplatePath));
  const result = spawnSync(process.execPath, [cli, '--win', ...process.argv.slice(2)], {
    cwd: root,
    stdio: 'inherit',
  });
  status = result.status ?? 1;
} finally {
  fs.writeFileSync(templatePath, originalTemplate);
}
process.exit(status);
