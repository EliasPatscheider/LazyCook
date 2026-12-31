import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync } from "node:fs";
import { delimiter, join } from "node:path";

class DeviceError extends Error {}

function selectDevice(output) {
  const devices = output.split(/\r?\n/).slice(1).map(line => line.trim()).filter(Boolean);
  if (!devices.length) {
    throw new DeviceError("Kein Android-Gerät verbunden. Aktiviere USB-Debugging oder verbinde das Handy über WLAN-Debugging. Nach dem Koppeln muss die Verbindung aktiv sein.");
  }
  if (devices.length > 1) {
    throw new DeviceError(`ADB meldet ${devices.length} Verbindungen. Trenne weitere Geräte und Emulatoren. Nutze für dasselbe Handy nur USB oder WLAN.`);
  }
  const [serial, status] = devices[0].split(/\s+/);
  if (status === "unauthorized") {
    throw new DeviceError("Freigabe fehlt. Entsperre dein Handy und bestätige die Debugging-Anfrage dieses Computers.");
  }
  if (status !== "device") {
    throw new DeviceError(`Gerät nicht bereit (${status ?? "unbekannt"}). Stecke das USB-Kabel neu ein oder stelle die WLAN-Debugging-Verbindung erneut her.`);
  }
  return serial;
}

export function deploy(run, { init, install, dev, adb, syncIcons }) {
  // Gradle calls the active npm script back for android-studio-script.
  const tauri = (...args) => run(process.execPath, [process.env.npm_execpath, "run", "tauri", "--", "android", ...args]);
  let serial;
  if (install || dev) {
    serial = selectDevice(run(adb, ["devices"], {encoding:"utf8"}));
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
  const options = {
    syncIcons: () => cpSync("src-tauri/icons/android", "src-tauri/gen/android/app/src/main/res", {recursive:true}),
    init: !existsSync("src-tauri/gen/android/gradlew"),
    install: process.argv.includes("--install"),
    dev: process.argv.includes("--dev"),
    adb: join(platformTools, process.platform === "win32" ? "adb.exe" : "adb")
  };
  try {
    deploy((file, args, opts) => execFileSync(file, args, opts ?? {stdio:"inherit"}), options);
  } catch (error) {
    if (!(error instanceof DeviceError)) throw error;
    console.error(`\nLazyCook · Android\n${error.message}\n`);
    process.exitCode = 1;
  }
}
