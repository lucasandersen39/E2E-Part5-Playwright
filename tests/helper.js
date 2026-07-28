
const login = async (page, username, password) => {
  await page.getByTestId('username').fill(username);
  await page.getByTestId('password').fill(password);
  await page.getByTestId('login-button').click();
}

const createBlog = async (page, title, author, url) => {
  const btnCreate = await page.getByTestId('blog-form-toggle').click();

  await page.getByTestId('title-input').fill(title);
  await page.getByTestId('author-input').fill(author);
  await page.getByTestId('url-input').fill(url);
  await page.getByTestId('submit-blog-button').click();
  await page.getByTestId(`blog-title-${title}`).waitFor();
}

const selectOrderedBlogs = async (page, value) => {
  const containerSelect = await page.getByTestId('order-by-select');
  const selectElement = await containerSelect.locator('select');
  await selectElement.selectOption(value);

}

export { login, createBlog, selectOrderedBlogs };