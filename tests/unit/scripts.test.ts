import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BACKUP_COLLECTIONS, HISTORY_PARENTS } from "../../src/domain/backupFormat";

describe("scripts de sauvegarde", () => {
  it("sauvegardent les mêmes collections que l'application", () => {
    const script = readFileSync("scripts/backup.mjs", "utf8");
    const list = (name: string) => JSON.parse(script.match(new RegExp(`const ${name} = (\\[[^\\]]*\\]);`))?.[1] ?? "[]") as string[];
    expect(list("BACKUP_COLLECTIONS")).toEqual([...BACKUP_COLLECTIONS]);
    expect(list("HISTORY_PARENTS")).toEqual([...HISTORY_PARENTS]);
  });
});
