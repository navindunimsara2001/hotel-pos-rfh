import { test, expect } from "@playwright/test";

test.describe("Customer Management", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/customers");
	});

	test("should open add customer dialog when clicking Add Customer button", async ({ page }) => {
		await page.getByRole("button", { name: /Add Customer/ }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(page.getByRole("heading", { name: /Add Customer/ })).toBeVisible();
	});

	test("should create a new customer with valid data", async ({ page }) => {
		await page.getByRole("button", { name: /Add Customer/ }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.locator('input[name="fullName"]').fill("John Doe");
		await page.locator('input[name="phone"]').fill("+1 555-0100");
		await page.locator('input[name="email"]').fill("john.doe@example.com");
		await page.locator('input[name="nicPassport"]').fill("AB1234567");
		await page.locator('input[name="nationality"]').fill("American");
		await page.locator('input[name="address"]').fill("123 Main Street");
		await page.locator('xpath=//label[contains(text(), "Customer Type")]/parent::div//button').click();
		await page.getByRole("option", { name: "WALK_IN" }).click();

		await page.getByRole("button", { name: /Create Customer/ }).click();

		// Dialog should close after successful creation
		await expect(page.getByRole("dialog")).not.toBeVisible();

		// Customer should appear in the table
		await expect(page.getByRole("cell", { name: "John Doe" })).toBeVisible();
		await expect(page.getByRole("cell", { name: "+1 555-0100" })).toBeVisible();
		await expect(page.getByRole("cell", { name: "john.doe@example.com" })).toBeVisible();
	});

	test("should show validation errors for required fields", async ({ page }) => {
		await page.getByRole("button", { name: /Add Customer/ }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		// Try to submit without filling required fields
		await page.getByRole("button", { name: /Create Customer/ }).click();

		// Full name is required
		await expect(page.getByText("Full name is required")).toBeVisible();
	});

	test("should edit an existing customer", async ({ page }) => {
		// First add a customer
		await page.getByRole("button", { name: /Add Customer/ }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.locator('input[name="fullName"]').fill("Jane Smith");
		await page.locator('input[name="phone"]').fill("+1 555-0101");
		await page.locator('input[name="email"]').fill("jane.smith@example.com");
		await page.locator('input[name="nicPassport"]').fill("CD9876543");
		await page.locator('input[name="nationality"]').fill("British");
		await page.locator('input[name="address"]').fill("456 Oak Avenue");
		await page.locator('xpath=//label[contains(text(), "Customer Type")]/parent::div//button').click();
		await page.getByRole("option", { name: "RESIDENT" }).click();
		await page.getByRole("button", { name: /Create Customer/ }).click();

		await expect(page.getByRole("dialog")).not.toBeVisible();
		await expect(page.getByRole("cell", { name: "Jane Smith" })).toBeVisible();

		// Click Edit button for the customer (first button in the row)
		await page.locator('tr:has-text("Jane Smith") button').first().click();

		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(page.getByRole("heading", { name: /Edit Customer/ })).toBeVisible();

		// Update the customer name
		await page.locator('input[name="fullName"]').fill("Jane Smith Updated");
		await page.getByRole("button", { name: /Save Changes/ }).click();

		await expect(page.getByRole("dialog")).not.toBeVisible();
		await expect(page.getByRole("cell", { name: "Jane Smith Updated" })).toBeVisible();
	});

	test("should delete a customer", async ({ page }) => {
		// First add a customer
		await page.getByRole("button", { name: /Add Customer/ }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.locator('input[name="fullName"]').fill("To Delete");
		await page.locator('input[name="phone"]').fill("+1 555-0102");
		await page.locator('input[name="email"]').fill("delete@example.com");
		await page.locator('input[name="nicPassport"]').fill("EF1111111");
		await page.locator('input[name="nationality"]').fill("Canadian");
		await page.locator('input[name="address"]').fill("789 Pine Road");
		await page.locator('xpath=//label[contains(text(), "Customer Type")]/parent::div//button').click();
		await page.getByRole("option", { name: "WALK_IN" }).click();
		await page.getByRole("button", { name: /Create Customer/ }).click();

		await expect(page.getByRole("cell", { name: "To Delete" })).toBeVisible();

		// Click Delete button (second button in the row) - triggers browser confirm dialog
		page.on("dialog", (dialog) => dialog.accept());
		await page.locator('tr:has-text("To Delete") button').nth(1).click();

		// Customer should be removed from the table
		await expect(page.getByRole("cell", { name: "To Delete" })).not.toBeVisible();
	});
});
