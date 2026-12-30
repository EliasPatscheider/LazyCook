import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync } from "node:fs";
import { delimiter, join } from "node:path";

export function deploy(run, { init, install, dev, adb, syncIcons }) {
  // Gradle calls the active npm script back for android-studio-script.
  const tauri = (...args) => run(process.execPath, [process.env.npm_execpath, "run", "tauri", "--", "android", ...args]);
  let serial;
  if (install || dev) {
    const devices = run(adb, ["devices"], {encoding:"utf8"})
      .split(/\r?\n/).slice(1).filter(line => line.trim());
    if (devices.length !== 1 || !/\sdevice\s*$/.test(devices[0])) {
      throw Error("Connect exactly one authorized Android device via Wi-Fi or USB.");
    }
    serial = devices[0].split(/\s/)[0];
  }
  if (init) tauri("init", "--ci");
  syncIcons();
  if (dev) return tauri("dev", "--host");
  tauri("build", "--apk", "--debug", "--target", "aarch64", "--ci");
  if (install) run(adb, ["-s", serial, "install", "-r",
    "src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk"]);
}

if (import.meta.main) {
  const env = process.env;
  env.ANDROID_HOME ||= env.ANDROID_SDK_ROOT || join(env.LOCALAPPDATA, "Android", "Sdk");
  if (!env.NDK_HOME) {
    const base = join(env.ANDROID_HOME, "ndk");
    const versions = readdirSync(base).filter(v => existsSync(join(base, v, "source.properties")));
    if (!versions.length) throw Error("Install Android NDK or set NDK_HOME");
    env.NDK_HOME = join(base, versions.sort((a,b) => a.localeCompare(b, "en", {numeric:true})).at(-1));
  }
  const platformTools = join(env.ANDROID_HOME, "platform-tools");
  env.PATH = platformTools + delimiter + env.PATH;
  deploy((file, args, options) => execFileSync(file, args, options ?? {stdio:"inherit"}), {
    syncIcons: () => cpSync("src-tauri/icons/android", "src-tauri/gen/android/app/src/main/res", {recursive:true}),
    init: !existsSync("src-tauri/gen/android/gradlew"),
    install: process.argv.includes("--install"),
    dev: process.argv.includes("--dev"),
    adb: join(platformTools, process.platform === "win32" ? "adb.exe" : "adb")
  });
}
