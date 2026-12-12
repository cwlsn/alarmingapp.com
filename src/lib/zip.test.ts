import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { crc32, zip } from "./zip";

test("crc32 matches the standard check value", () => {
  expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
});

test("unzip reads the archive back", () => {
  const dir = mkdtempSync(join(tmpdir(), "zip-test-"));
  const archive = join(dir, "kit.zip");
  writeFileSync(
    archive,
    zip([
      { name: "a.txt", data: new TextEncoder().encode("hello") },
      { name: "folder/b.txt", data: new TextEncoder().encode("world") },
    ]),
  );
  execFileSync("unzip", ["-q", archive, "-d", join(dir, "out")]);
  expect(readFileSync(join(dir, "out/a.txt"), "utf8")).toBe("hello");
  expect(readFileSync(join(dir, "out/folder/b.txt"), "utf8")).toBe("world");
  expect(execFileSync("unzip", ["-tq", archive]).toString()).toContain("No errors");
});
