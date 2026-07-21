import { test, expect, describe, beforeEach } from '@playwright/test';

describe('Blog app', () => {
  beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    const logoutButton = await page.getByTestId('logout-button');
    if (await logoutButton.isVisible()) {
      await logoutButton.click();
    }
  })

  test('login form is shown', async ({ page }) => {
    await expect(page.getByTestId('login-button')).toBeVisible();
  })

  test('user can login', async ({ page }) => {
    await page.getByTestId('username').fill('Lucas');
    await page.getByTestId('password').fill('asdfwe');
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('logout-button')).toBeVisible();
  })
})