'use strict';

const path = require('node:path');
const { execFileSync } = require('node:child_process');

let cachedToken;
let cachedDispatchToken;
let cachedScheduleToken;
function loadWindowsCredential(scope = 'ReadOnly') {
  const script = path.resolve(__dirname, '../scripts/github-credential.ps1');
  try {
    // Secret travels only through this local child process's stdout pipe, not via command arguments.
    // No shell, no logging, and a short bounded timeout.
    return execFileSync('powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
        '-File', script, '-Action', 'read', '-Scope', scope],
      { encoding: 'utf8', stdio: ['ignore','pipe','pipe'], timeout: 8000, maxBuffer: 8192 }
    ).trim() || null;
  } catch (_error) {
    // Public repository reads can still proceed anonymously. Never log credential errors,
    // which could inadvertently contain sensitive process details.
    return null;
  }
}

function getGitHubToken(options = {}) {
  const env = options.env || process.env;
  if (env.GITHUB_TOKEN) return env.GITHUB_TOKEN;
  const platform = options.platform || process.platform;
  if (platform !== 'win32') return null;
  if (options.loader) return options.loader();
  if (cachedToken === undefined) cachedToken = loadWindowsCredential();
  return cachedToken;
}

function getGitHubDispatchToken(options = {}) {
  const env = options.env || process.env;
  if (env.GITHUB_DISPATCH_TOKEN) return env.GITHUB_DISPATCH_TOKEN;
  const platform = options.platform || process.platform;
  if (platform !== 'win32') return null;
  if (options.loader) return options.loader('Dispatch');
  if (cachedDispatchToken === undefined) cachedDispatchToken = loadWindowsCredential('Dispatch');
  return cachedDispatchToken;
}

function getGitHubScheduleToken(options = {}) {
  const env = options.env || process.env;
  if (env.GITHUB_SCHEDULE_TOKEN) return env.GITHUB_SCHEDULE_TOKEN;
  const platform = options.platform || process.platform;
  if (platform !== 'win32') return null;
  if (options.loader) return options.loader('Schedule');
  if (cachedScheduleToken === undefined) cachedScheduleToken = loadWindowsCredential('Schedule');
  return cachedScheduleToken;
}
module.exports = { getGitHubToken, getGitHubDispatchToken, getGitHubScheduleToken };
