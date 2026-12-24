const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const SCANNER_PORT = 8765;

/** Start the answer sheet scanner (model/green/serve.py) together with `expo start`, and stop it with Expo. */
function startScanner() {
  const folder = path.join(__dirname, 'model', 'green');
  const python = path.join(
    __dirname,
    'model',
    '.venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'
  );
  if (!existsSync(python)) {
    console.warn('Scanner not started: model/.venv is missing. See model/green/README.md');
    return;
  }

  const socket = net.connect(SCANNER_PORT, '127.0.0.1');
  socket.on('connect', () => {
    socket.destroy();
    console.log(`Scanner is already running on port ${SCANNER_PORT}`);
  });
  socket.on('error', () => {
    const scanner = spawn(python, ['serve.py', '--quiet', '--port', String(SCANNER_PORT)], {
      cwd: folder,
      stdio: ['ignore', 'inherit', 'inherit'],
    });
    scanner.on('error', (error) => console.warn(`Scanner not started: ${error.message}`));
    scanner.on('exit', (code) => {
      if (code) console.warn(`Scanner stopped (code ${code}). Restart Expo to start it again.`);
    });
    process.on('exit', () => scanner.kill());
  });
}

// This file is also read by builds and exports, which do not need the scanner
if (process.argv.includes('start') && !process.env.SCANNER_URL && !globalThis.isScannerStarted) {
  globalThis.isScannerStarted = true;
  startScanner();
}

module.exports = getDefaultConfig(__dirname);
