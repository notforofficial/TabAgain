import { describe, expect, it } from "vitest";
import { applicationMenuLabels } from "../src/main/menu-labels";

describe("application menu localization", () => {
  it("follows the preferred system language", () => {
    expect(applicationMenuLabels("system", "zh-Hans-CN").settings).toBe("设置…");
    expect(applicationMenuLabels("system", "ja-JP").help).toBe("ヘルプ");
  });

  it("uses an explicit app language over the system language", () => {
    const labels = applicationMenuLabels("fr", "zh-Hans-CN");
    expect(labels.settings).toBe("Réglages…");
    expect(labels.checkUpdates).toBe("Rechercher les mises à jour");
  });
});
