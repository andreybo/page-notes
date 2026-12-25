import { spawn } from 'node:child_process';

/** Shows a folder in the file manager of this computer. Rejects when there is none to start. */
export function openFolder(folder) {
  // Explorer splits an unquoted path at its commas, and Node quotes only those with spaces.
  const [command, path, options] = process.platform === 'win32' ? ['explorer.exe', `"${folder}"`, { windowsVerbatimArguments: true }]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', folder, {}];
  return new Promise((done, fail) => {
    const child = spawn(command, [path], { ...options, detached: true, stdio: 'ignore' });
    child.once('error', fail);
    // The exit code is not looked at: Explorer ends with 1 even when all went well.
    child.once('spawn', () => { child.unref(); done(); });
  });
}
