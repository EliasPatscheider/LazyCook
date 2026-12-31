import test from "node:test";
import assert from "node:assert/strict";
import { deploy } from "../scripts/android.mjs";

test("build alone never accesses a phone", () => {
  const calls = [];
  deploy((_, args) => {
    assert.deepEqual(args.slice(1, 5), ["run", "tauri", "--", "android"]);
    calls.push(args[5]);
  }, {init:true, install:false, syncIcons: () => calls.push("icons")});
  assert.deepEqual(calls, ["init", "icons", "build"]);
});

const connected = "List of devices attached\r\npixel._adb-tls-connect._tcp\tdevice\r\n\r\n";

test("Wi-Fi update targets the same device after the build", () => {
  const calls = [];
  deploy((_, args) => { calls.push(args); return connected; }, {install:true, adb:"adb", syncIcons() {}});
  assert.deepEqual(calls[0], ["devices"]);
  assert.equal(calls[1][5], "build");
  assert.deepEqual(calls[2].slice(0,4), ["-s", "pixel._adb-tls-connect._tcp", "install", "-r"]);
});

test("dev starts the network server without a standalone build", () => {
  const calls = [];
  deploy((_, args) => { calls.push(args); return connected; }, {dev:true, adb:"adb", syncIcons: () => calls.push("icons")});
  assert.equal(calls.length, 3);
  assert.equal(calls[1], "icons");
  assert.deepEqual(calls[2].slice(5), ["dev", "--host"]);
});

test("reject absent, unauthorized, offline and ambiguous targets", () => {
  for (const [rows, message] of [
    ["", /Kein Android-Gerät/],
    ["a\tunauthorized", /Freigabe fehlt/],
    ["a\toffline", /offline/],
    ["a\tdevice\nb\tdevice", /2 Verbindungen/]
  ]) {
    assert.throws(() => deploy(() => "List of devices attached\n" + rows,
      {install:true, adb:"adb"}), message);
  }
});

test("build failure prevents installation", () => {
  let count = 0;
  assert.throws(() => deploy(() => { if (++count === 2) throw Error("build"); return connected; },
    {install:true, adb:"adb", syncIcons() {}}), /build/);
  assert.equal(count, 2);
});
