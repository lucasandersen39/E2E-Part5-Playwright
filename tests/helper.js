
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

export { login, createBlog };