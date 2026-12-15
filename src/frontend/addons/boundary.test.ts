import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

/**
 * R2: the add-on boundary is a lint error, so a breach fails the build.
 * Lints real file paths with replaced text, so the real config and resolver
 * decide.
 */
const eslint = new ESLint();

async function boundaryErrors(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === "import-x/no-restricted-paths");
}

describe("add-on boundary (R2)", () => {
  it("R2: core can't import an add-on", async () => {
    const errors = await boundaryErrors(
      "src/frontend/core/addons/addons.ts",
      'import { registry } from "@/addons/registry";\nexport const r = registry;\n',
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].severity).toBe(2);
  }, 60_000);

  it("R2: an add-on can't import core directly, but can import the SDK", async () => {
    const direct = await boundaryErrors(
      "src/frontend/addons/example/listing.tsx",
      'import { cn } from "@/lib/utils";\nexport const c = cn;\n',
    );
    expect(direct).toHaveLength(1);
    const viaSdk = await boundaryErrors(
      "src/frontend/addons/example/listing.tsx",
      'import { CardArtFrame } from "@/addons/sdk";\nexport const c = CardArtFrame;\n',
    );
    expect(viaSdk).toEqual([]);
  }, 60_000);
});
