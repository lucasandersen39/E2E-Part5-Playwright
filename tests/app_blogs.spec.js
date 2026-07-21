import { test, expect, describe, beforeEach } from '@playwright/test';

describe('Blog app', () => {
  beforeEach(async ({ page, request }) => {
    // Database reset
    await request.post('http://localhost:3001/api/testing/reset')
    await request.post('http://localhost:3001/api/users', {
      data: {
        name: 'testuser',
        username: 'testuser',
        password: 'PasswordTest123'
      }
    })


    await page.goto('http://localhost:5173');
    const logoutButton = await page.getByTestId('logout-button');
    if (await logoutButton.isVisible()) {
      await logoutButton.click();
    }
  })

  test('login form is shown', async ({ page }) => {
    await expect(page.getByTestId('login-button')).toBeVisible();
  })
  describe('Login', () => {
    test('user can login', async ({ page }) => {
      await page.getByTestId('username').fill('testuser');
      await page.getByTestId('password').fill('PasswordTest123');
      await page.getByTestId('login-button').click();
      await expect(page.getByTestId('main-content')).toBeVisible();
    })

    test('fails with wrong credentials', async ({ page }) => {
      await page.getByTestId('username').fill('testuser');
      await page.getByTestId('password').fill('wrong');
      await page.getByTestId('login-button').click();
      const notification = await page.getByTestId('notification');
      const errorDiv = await notification.locator('.error');
      await expect(errorDiv).toBeVisible();
      await expect(errorDiv).toContainText('invalid username or password');
    })
  })
})