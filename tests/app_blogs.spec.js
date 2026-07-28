import { test, expect, describe, beforeEach } from '@playwright/test';
import { login, createBlog, selectOrderedBlogs } from './helper.js';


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

    test('The creator of a blog can see the delete button', async ({ page }) => {
      // Escucha la respuesta del POST antes de que ocurra
      const responsePromise = page.waitForResponse(
        response => response.url().includes('/api/blogs') && response.request().method() === 'POST'
      );
      await createBlog(page, 'Blog To Delete', 'Delete Author', 'http://deleteme.com');

      const response = await responsePromise;
      const body = await response.json();
      console.log('STATUS:', response.status());
      console.log('RESPONSE BODY:', JSON.stringify(body, null, 2));
      const blog = await page.locator('.blog').first();
      const blogItem = await page.getByTestId('blog-title-Blog To Delete');
      const viewButton = await blogItem.locator('.blog-buttons').getByRole('button', { name: 'view' });
      if (await viewButton.isVisible()) {
        await viewButton.click();
      }

      const html = await page.locator('.blog').first().evaluate(el => el.outerHTML);
      console.log('BLOG HTML:', html);
      const blogBodyContainer = await blog.locator('.bodyBlogItem');
      await expect(blogBodyContainer.locator('.blog-delete-button')).toBeVisible();
    });

    test('Only the creator can see the delete button', async ({ page, request }) => {
      // Create a second user
      await request.post('http://localhost:3001/api/users', {
        data: {
          name: 'otheruser',
          username: 'otheruser',
          password: 'OtherPassword123'
        }
      });

      // testuser creates the blog
      await createBlog(page, 'Creator Only Blog', 'Some Author', 'http://creatoronly.com');

      // Verify creator (testuser) sees the remove button
      const blogContainer = page.locator('.blog').filter({
        has: page.getByTestId('blog-title-Creator Only Blog')
      });
      const viewButton = blogContainer.getByRole('button', { name: 'view' });
      if (await viewButton.isVisible()) {
        await viewButton.click();
      }
      await expect(blogContainer.getByRole('button', { name: 'remove' })).toBeVisible();

      // Logout testuser
      await page.getByTestId('logout-button').click();

      // Login as otheruser
      await login(page, 'otheruser', 'OtherPassword123');

      // Expand the same blog and verify remove button is NOT visible
      const blogContainerOther = page.locator('.blog').filter({
        has: page.getByTestId('blog-title-Creator Only Blog')
      });
      const viewButtonOther = blogContainerOther.getByRole('button', { name: 'view' });
      if (await viewButtonOther.isVisible()) {
        await viewButtonOther.click();
      }
      await expect(blogContainerOther.getByRole('button', { name: 'remove' })).not.toBeVisible();
    })


    test('The creator of a blog can delete it', async ({ page }) => {
      await createBlog(page, 'Blog To Delete', 'Delete Author', 'http://deleteme.com');

      const blogItem = await page.getByTestId('blog-title-Blog To Delete');
      const viewButton = await blogItem.locator('.blog-buttons').getByRole('button', { name: 'view' });
      await viewButton.click();

      const blogBodyContainer = await page.getByTestId(`blog-details-Blog To Delete`);
      if (!await blogBodyContainer.isVisible()) {
        console.log('Blog details container is not visible. Attempting to click the view button again.');
        await viewButton.click();
      }
      page.once('dialog', dialog => dialog.accept());
      await blogBodyContainer.locator('.blog-delete-button').getByRole('button', { name: 'remove' }).click();

      await expect(page.getByTestId('blog-list')).not.toContainText('Blog To Delete');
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


    // Test for checking the order of blogs based on likes
    test('Blogs are ordered by likes', async ({ page }) => {
      await createBlog(page, 'Least Liked Blog', 'Author A', 'http://leastliked.com');
      await createBlog(page, 'Most Liked Blog', 'Author B', 'http://mostliked.com');

      const leastLikedBlog = page.locator('.blog').filter({
        has: page.getByTestId('blog-title-Least Liked Blog')
      });
      const mostLikedBlog = page.locator('.blog').filter({
        has: page.getByTestId('blog-title-Most Liked Blog')
      });

      await leastLikedBlog.getByRole('button', { name: 'view' }).click();
      await leastLikedBlog.locator('.blog-likes').getByRole('button', { name: 'like' }).click();

      await mostLikedBlog.getByRole('button', { name: 'view' }).click();
      await mostLikedBlog.locator('.blog-likes').getByRole('button', { name: 'like' }).click();
      // Wait for the first like to be reflected before clicking again
      await expect(mostLikedBlog.locator('.blog-likes')).toContainText('Likes: 1');
      await mostLikedBlog.locator('.blog-likes').getByRole('button', { name: 'like' }).click();
      await expect(mostLikedBlog.locator('.blog-likes')).toContainText('Likes: 2');

      // Obtener el segundo elemento del blog e imprimir el html
      const html = await page.locator('.blog').nth(1).evaluate(el => el.outerHTML);
      console.log('BLOG HTML:', html);

      await selectOrderedBlogs(page, 'likes');
      await expect(page.getByTestId('blog-list').locator('.blog')).toHaveCount(2);

      const blogs = await page.getByTestId('blog-list').locator('.blog').allTextContents();
      expect(blogs[0]).toContain('Most Liked Blog');
      expect(blogs[1]).toContain('Least Liked Blog');
    });

  });

})