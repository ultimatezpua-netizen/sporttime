#!/usr/bin/env node

const { spawnSync } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node scripts/run-python.js <script.py> [args...]');
  process.exit(1);
}

const scriptPath = path.resolve(process.cwd(), args[0]);
const scriptArgs = args.slice(1);

const run = (command, commandArgs) => {
  const result = spawnSync(command, commandArgs, {
    cwd: process.cwd(),
    stdio: 'inherit',
    shell: false,
    env: {
      ...process.env,
      PYTHONUTF8: '1',
      PYTHONIOENCODING: 'utf-8',
    },
  });

  if (result.error) {
    return { error: result.error };
  }

  return { status: result.status ?? 1 };
};

const candidates = [];

const addCandidate = (command, commandArgs) => {
  if (command) {
    candidates.push([command, commandArgs]);
  }
};

if (process.env.PYTHON) {
  addCandidate(process.env.PYTHON, [scriptPath, ...scriptArgs]);
}
if (process.env.PYTHON3) {
  addCandidate(process.env.PYTHON3, [scriptPath, ...scriptArgs]);
}

if (process.platform === 'win32') {
  addCandidate('py', ['-3', scriptPath, ...scriptArgs]);
  addCandidate('python', [scriptPath, ...scriptArgs]);
  addCandidate('python3', [scriptPath, ...scriptArgs]);
} else {
  addCandidate('python3', [scriptPath, ...scriptArgs]);
  addCandidate('python', [scriptPath, ...scriptArgs]);
}

for (const [command, commandArgs] of candidates) {
  const result = run(command, commandArgs);
  if (!result.error) {
    process.exit(result.status);
  }
}

console.error('Python interpreter not found. Install Python 3 and make sure "python", "python3", or "py -3" is on PATH.');
process.exit(1);
