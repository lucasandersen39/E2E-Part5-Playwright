import { test, expect, describe, beforeEach } from '@playwright/test';
import { login, createBlog } from './helper.js';


describe('Blog app', () => {
  test.describe.configure({ mode: 'serial' });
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
      await login(page, 'testuser', 'PasswordTest123');
      await expect(page.getByTestId('main-content')).toBeVisible();
    })

    test('fails with wrong credentials', async ({ page }) => {
      await login(page, 'testuser', 'wrongpassword');
      const notification = await page.getByTestId('notification');
      const errorDiv = await notification.locator('.error');
      await expect(errorDiv).toBeVisible();
      await expect(errorDiv).toContainText('invalid username or password');
    })
  })

  // suite for testing blog creation and other functionalities when logged in
  describe('When logged in', () => {
    beforeEach(async ({ page }) => {
      await login(page, 'testuser', 'PasswordTest123');
    });

    // Test for creating a new blog
    test('A blog can be created', async ({ page }) => {
      await createBlog(page, 'Test Blog Title', 'Test Author', 'http://testblog.com');
      const blogList = await page.getByTestId('blog-list');
      await expect(blogList).toContainText('Test Blog Title');
    })

    // Test for update blog information
    test('A blog can be updated', async ({ page }) => {
      await createBlog(page, 'Initial Blog Title', 'Initial Author', 'http://initialblog.com');

      const blogItem = await page.getByTestId(`blog-title-Initial Blog Title`);
      const viewButton = blogItem.getByRole('button', { name: 'view' });
      if (await viewButton.isVisible()) {
        await viewButton.click();
      }
      await blogItem.getByRole('button', { name: 'Edit' }).click();

      const titleInput = await page.getByTestId('title-input');
      const authorInput = await page.getByTestId('author-input');
      const urlInput = await page.getByTestId('url-input');

      await expect(titleInput).toHaveValue('Initial Blog Title');
      await expect(authorInput).toHaveValue('Initial Author');
      await expect(urlInput).toHaveValue('http://initialblog.com');
      await page.getByTestId('title-input').fill('Updated Blog Title');
      await page.getByRole('button', { name: 'save' }).click();
      await expect(page.getByTestId('blog-list')).toContainText('Updated Blog Title');
    })
  });
})