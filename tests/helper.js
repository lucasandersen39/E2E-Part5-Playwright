
const login = async (page, username, password) => {
  await page.getByTestId('username').fill(username);
  await page.getByTestId('password').fill(password);
  await page.getByTestId('login-button').click();
}

const createBlog = async (page, title, author, url) => {
  await page.getByRole('button', { name: 'Create new blog' }).click();
  await page.getByTestId('title-input').fill(title);
  await page.getByTestId('author-input').fill(author);
  await page.getByTestId('url-input').fill(url);
  await page.getByTestId('submit-blog-button').click();
}

export { login, createBlog };