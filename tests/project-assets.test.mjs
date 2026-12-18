import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Compare the actual directory entries, even on case-insensitive macOS volumes.
const assets = new Set(readdirSync(new URL("../public", import.meta.url), { recursive: true }));
const read = file => readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
function project(name) {
  const js = ts.transpileModule(read("utils/floorMap" + name + ".js"), {
    fileName: "floorMap.jsx",
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, require: createRequire(import.meta.url) });
  return exports;
}

test("all published floor and unit images use exact asset names", () => {
  const missing = new Set();
  for (const name of ["Rudraksh", "Kedar", "Ashoka"]) {
    const { floorData, FLOOR_PATHS } = project(name);
    for (const [index, floor] of floorData.entries()) {
      const paths = FLOOR_PATHS.filter(path => path.id === index);
      if (!floor.planImage) {
        assert.ok(paths.length > 0 && paths.every(p => p.wing && floor["planImageWing" + p.wing]), floor.title);
      }
      for (const item of [floor, ...floor.units]) {
        for (const path of Object.values(item)) {
          if (typeof path === "string" && path.startsWith("/floorPlans/") &&
              /\.(png|webp|jpe?g|svg)$/i.test(path) && !assets.has(path.slice(1))) missing.add(path);
        }
      }
    }
  }
  assert.deepEqual([...missing], []);
});

test("Ashoka 304 B1 and B2 retain distinct unit plans", () => {
  const floor = project("Ashoka").floorData.find(f => f.title === "Third Floor");
  for (const n of [1, 2]) {
    const unit = floor.units.find(u => u.details.number.endsWith("304 B" + n));
    assert.ok(unit.unitImage.endsWith("/304b" + n + ".png"));
  }
});

test("Mukund Sadan uses the existing map marker", () => {
  const marker = read("app/mukund-sadan/page.tsx").match(/customMarkerImage="\/([^"]+)"/)?.[1];
  assert.equal(marker, "icons/mapIcons/sadanIcon.svg");
  assert.ok(assets.has(marker));
});
