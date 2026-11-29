import { expect, test } from "@playwright/test";
import {
  expectValidHtml,
  expectNoAccessibilityViolations,
} from "../support/assertions";

test.describe("Style guide - stoolball data section", { tag: "@Production" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/style-guide/?alttemplate=styleguidestoolballdata");
  });

  test("Validates", async ({ page }) => {
    await expectValidHtml(page, {
      rules: {
        "input-missing-label": "off", // not smart enough to realise fields are labelled by table headers
      },
    });
  });

  test("Passes AXE", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });

  test("Adding an over enables the new row when its bowler is filled in", async ({
    page,
  }) => {
    // The bowling scorecard editor requires authentication on its own page, so test it here
    const overs = page.locator(".bowling-scorecard-editor__over");
    const addOver = page.getByRole("button", { name: "Add an over" });
    await expect(overs).toHaveCount(1);
    const firstBowler = await overs
      .nth(0)
      .locator(".scorecard__player-name")
      .inputValue();
    expect(firstBowler).toBeTruthy();

    // The second over has no bowler to copy, so only its bowler field is enabled
    await addOver.click();
    await expect(overs.nth(1).locator(".scorecard__balls")).toBeDisabled();
    await overs
      .nth(1)
      .locator(".scorecard__player-name")
      .pressSequentially("Example bowler");

    // The third over copies its bowler from the first
    await addOver.click();
    const newOver = overs.nth(2);
    await expect(newOver.locator(".scorecard__player-name")).toBeFocused();
    await expect(newOver.locator(".scorecard__player-name")).toHaveValue(
      firstBowler,
    );
    await expect(newOver.locator("input[type='number']:enabled")).toHaveCount(4);

    await page.keyboard.press("Tab");
    await expect(newOver.locator(".scorecard__balls")).toBeFocused();
  });
});
