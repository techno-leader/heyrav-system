#!/usr/bin/env node
// heyrav - the package's one command.   npx heyrav theme my-theme.json -o my-theme.css
import { themeCli } from '../scripts/theme.mjs';

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'theme') process.exitCode = themeCli(args, 'npx heyrav theme');
else {
  console.error('usage: npx heyrav theme <theme.json> [-o <theme.css>] [--scope <selector>]\n\nCompiles a product theme and checks its contrast. Guide: https://system.heyrav.in/theming/');
  process.exitCode = cmd && !/^(-h|--help|help)$/.test(cmd) ? 2 : 0;
}
