// Drive an interactive forge command through node-pty on Windows.
// Usage: node scripts/forge-tty.cjs -- <forge args> [--answer "PATTERN=RESPONSE"]
const pty = require('node-pty');

const args = process.argv.slice(2);
const sep = args.indexOf('--');
const cliArgs = sep === -1 ? args : args.slice(0, sep);
const answerArgs = sep === -1 ? [] : args.slice(sep + 1);

const answers = [];
for (let i = 0; i < answerArgs.length; i++) {
  if (answerArgs[i] === '--answer' && answerArgs[i + 1]) {
    const [pattern, ...rest] = answerArgs[i + 1].split('=');
    answers.push({ pattern: new RegExp(pattern, 'i'), response: rest.join('=') });
    i++;
  }
}

const forgeJs = 'C:\\Users\\mukes\\bin\\npm-global\\node_modules\\@forge\\cli\\out\\bin\\cli.js';
const nodeExe = 'C:\\Program Files\\nodejs\\node.exe';

const child = pty.spawn(nodeExe, [forgeJs, ...cliArgs], {
  name: 'xterm-256color',
  cwd: process.cwd(),
  env: { ...process.env, FORCE_COLOR: '0' },
});

let buffer = '';
let finished = false;
const pendingAnswers = [...answers];

const timer = setTimeout(() => {
  console.error('\n[forge-tty] timeout waiting for prompts');
  child.kill();
  process.exit(2);
}, 300000);

child.onData((data) => {
  buffer += data;
  process.stdout.write(data);
  for (const a of pendingAnswers.splice(0)) {
    if (a.pattern.test(buffer)) {
      child.write(a.response + '\r');
    } else {
      pendingAnswers.push(a);
    }
  }
});

process.stdin.on('data', (d) => child.write(d.toString()));
process.stdin.resume();

child.onExit(({ exitCode }) => {
  clearTimeout(timer);
  process.exit(exitCode);
});
