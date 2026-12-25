import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Runs one adb command on the only connected device and returns what it printed. */
export async function adb(...args: string[]): Promise<string> {
  const { stdout } = await run("adb", args, { timeout: 60_000, maxBuffer: 20 * 1024 * 1024 });
  return stdout;
}

export const shell = (command: string): Promise<string> => adb("shell", command);

/** Like `shell`, for a question whose answer may be "no": a failing command returns false. */
export async function succeeds(command: string): Promise<boolean> {
  try {
    await shell(command);
    return true;
  } catch {
    return false;
  }
}
