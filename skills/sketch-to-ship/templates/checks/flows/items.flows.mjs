// @ts-check
// Named end-to-end flows for items. Each flow proves one acceptance criterion
// (`spec`) and lists the modes it runs in. A flow that runs in "real" mode
// must only rely on the seeded backend, not on mock scenarios.

/** @type {import("../flows.spec.mjs").Flow[]} */
export const flows = [
  {
    name: "add an item and see it at the top of the list",
    spec: "AC-1",
    modes: ["mock", "real"],
    scenario: { as: "member" },
    async run({ page, expect, goto }) {
      await goto("/items");
      await page.getByRole("button", { name: "Add item" }).click();
      const dialog = page.getByRole("dialog", { name: "Add item" });
      await dialog.getByLabel("Name").fill("Flow check item");
      await dialog.getByLabel("Source").fill("platform-web@0123456789abcdef0123456789abcdef01234567");
      await dialog.getByRole("button", { name: "Add", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("listitem").first()).toContainText("Flow check item");
    },
  },
  {
    name: "a reserved name shows a field error and keeps the dialog open",
    spec: "AC-3",
    modes: ["mock"],
    scenario: { as: "member" },
    async run({ page, expect, goto }) {
      await goto("/items");
      await page.getByRole("button", { name: "Add item" }).click();
      const dialog = page.getByRole("dialog", { name: "Add item" });
      await dialog.getByLabel("Name").fill("reserved");
      await dialog.getByLabel("Source").fill("mobile:src/index.ts");
      await dialog.getByRole("button", { name: "Add", exact: true }).click();
      await expect(dialog.getByText("This name is reserved")).toBeVisible();
      await expect(dialog).toBeVisible();
    },
  },
  {
    name: "delete rolls back when the server refuses",
    spec: "AC-4",
    modes: ["mock"],
    scenario: { as: "admin", net: "items.remove:write-fails" },
    async run({ page, expect, goto }) {
      await goto("/items");
      const first = page.getByRole("listitem").first();
      const name = (await first.getByRole("link").textContent()) ?? "";
      await first.getByRole("button", { name: "Delete" }).click();
      await expect(page.getByText(`Couldn't delete "${name}"`)).toBeVisible();
      await expect(page.getByRole("listitem").first()).toContainText(name);
    },
  },
  {
    name: "an export finishes and offers a download",
    spec: "AC-5",
    modes: ["mock"],
    scenario: { as: "member" },
    async run({ page, expect, goto }) {
      await goto("/items");
      await page.getByRole("button", { name: "Export CSV" }).click();
      await expect(page.getByRole("button", { name: /Exporting/ })).toBeVisible();
      await page.getByRole("button", { name: "Advance 1 min" }).click();
      await page.getByRole("button", { name: "Download export" }).click();
      await expect(page.getByText("Demo: would download items.csv")).toBeVisible();
    },
  },
  {
    name: "a viewer sees no add or delete controls",
    spec: "AC-6",
    modes: ["mock"],
    scenario: { as: "viewer" },
    async run({ page, expect, goto }) {
      await goto("/items");
      await expect(page.getByRole("listitem").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Add item" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
    },
  },
];
