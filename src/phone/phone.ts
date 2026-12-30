import { expect } from "@playwright/test";
import { remote } from "webdriverio";
import { parsePageSource, silentControls } from "../lib/page-source.ts";
import { adb, shell, succeeds } from "./adb.ts";

export type Driver = Awaited<ReturnType<typeof remote>>;

export const APP_PACKAGE = "com.khushkelowna.flakytestradar";
/** The app is built to call this address, which is the computer's own 127.0.0.1 seen from the emulator. */
export const SERVER_PORT = 4010;
const HOST_FROM_EMULATOR = "10.0.2.2";

/** Appium drives the screen. The app itself is installed once by scripts/run-android.sh. */
export async function connect(): Promise<Driver> {
  const driver = await remote({
    hostname: "127.0.0.1",
    port: Number(process.env.APPIUM_PORT ?? 4723),
    logLevel: "warn",
    connectionRetryTimeout: 240_000,
    capabilities: {
      platformName: "Android",
      "appium:automationName": "UiAutomator2",
      "appium:autoLaunch": false,
      "appium:noReset": true,
      "appium:newCommandTimeout": 600,
      "appium:uiautomator2ServerLaunchTimeout": 120_000,
      "appium:adbExecTimeout": 120_000,
    },
  });
  // A spinner never lets the screen go idle, so do not wait the default 10 seconds for it.
  await driver.updateSettings({ waitForIdleTimeout: 500 });
  return driver;
}

/** Everything the tests do to the phone itself, rather than to the app's screens (REQ-PHONE). */
export class Phone {
  constructor(readonly driver: Driver) {}

  /** A phone that has just installed the app: nothing saved, online, normal text size. */
  async reset(): Promise<void> {
    await shell("settings put system font_scale 1.0");
    await this.goOnline();
    await shell(`pm clear ${APP_PACKAGE}`);
    await adb("logcat", "-b", "main,system,crash", "-c");
  }

  async openApp(): Promise<void> {
    await shell(`am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${APP_PACKAGE}/.MainActivity`);
  }

  async openLink(url: string): Promise<void> {
    await shell(`am start -W -a android.intent.action.VIEW -d '${url}' ${APP_PACKAGE}`);
  }

  /** Leaves the app for the home screen, then ends its process, as Android does when memory runs low. */
  async androidEndsTheApp(): Promise<void> {
    await this.goHome();
    await expect
      .poll(async () => {
        await shell(`am kill ${APP_PACKAGE}`);
        return this.appProcess();
      })
      .toBe("");
  }

  async goHome(): Promise<void> {
    await shell("input keyevent KEYCODE_HOME");
    await expect.poll(() => this.isInFront()).toBe(false);
  }

  async pressBack(): Promise<void> {
    await shell("input keyevent KEYCODE_BACK");
  }

  /** The app's process id, or "" when it is not running. A crash changes or clears it. */
  async appProcess(): Promise<string> {
    return (await shell(`pidof ${APP_PACKAGE} || true`)).trim();
  }

  async isInFront(): Promise<boolean> {
    return (await this.driver.getCurrentPackage()) === APP_PACKAGE;
  }

  async goOffline(): Promise<void> {
    await shell("cmd connectivity airplane-mode enable");
    await expect.poll(() => this.reachesServer(), { timeout: 30_000 }).toBe(false);
  }

  async goOnline(): Promise<void> {
    await shell("cmd connectivity airplane-mode disable");
    await expect.poll(() => this.reachesServer(), { timeout: 60_000 }).toBe(true);
  }

  /** `scale` 1 is normal. 2 is the largest text Android 14 offers. */
  async setTextSize(scale: number): Promise<void> {
    await shell(`settings put system font_scale ${scale}`);
  }

  async pullToRefresh(): Promise<void> {
    const { width, height } = await this.driver.getWindowSize();
    const x = Math.round(width / 2);
    await shell(`input swipe ${x} ${Math.round(height * 0.4)} ${x} ${Math.round(height * 0.85)} 600`);
  }

  async silentControls(): Promise<string[]> {
    return silentControls(parsePageSource(await this.driver.getPageSource()), APP_PACKAGE);
  }

  /** What Android says about the app and its own launches, for a failed test (REQ-RUN-004). */
  async stateReport(): Promise<string> {
    const parts: [string, string][] = [
      ["windows", "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|isKeyguardShowing|mAwake'"],
      ["activities", "dumpsys activity activities | grep -E 'ResumedActivity|\\* Hist|\\* Task' | head -20"],
      ["processes", `ps -A -o PID,STAT,ETIME,NAME | grep -E 'flakytestradar|system_server|launcher'`],
      ["not responding", "dumpsys activity lastanr | head -40"],
      ["log", "logcat -d -b main,system,crash -v time ActivityTaskManager:I ActivityManager:I WindowManager:W ReactNativeJS:V ReactNative:W AndroidRuntime:E '*:S' | tail -60"],
    ];
    const lines: string[] = [];
    for (const [name, command] of parts) lines.push(`--- ${name}`, (await shell(`${command} || true`)).trim());
    return lines.join("\n");
  }

  private reachesServer(): Promise<boolean> {
    return succeeds(`ping -c 1 -W 1 ${HOST_FROM_EMULATOR}`);
  }
}
