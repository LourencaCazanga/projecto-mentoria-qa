// tests/example.spec.ts
import { test, expect, Page } from '@playwright/test';

/**
 * Reutilizáveis (helpers)
 */
const URL = 'https://www.saucedemo.com/';

async function doLogin(page: Page, username: string | null, password: string | null) {
  // Limpa e preenche (se for null, deixa vazio)
  const user = page.locator('#user-name');
  const pass = page.locator('#password');
  const btn = page.locator('#login-button');

  await user.fill(''); // garante limpeza
  await pass.fill('');

  if (username !== null) await user.fill(username);
  if (password !== null) await pass.fill(password);

  await btn.click();
}

async function expectErrorContains(page: Page, expectedTextPartial: string) {
  // o erro aparece num elemento com data-test="error" ou .error-message-container
  const error = page.locator('[data-test="error"]', { hasText: expectedTextPartial }).first();
  await expect(error).toBeVisible();
  await expect(error).toContainText(expectedTextPartial);
}

async function expectLoggedIn(page: Page) {
  // URL de sucesso: /inventory.html ; e existe .inventory_list
  await expect(page).toHaveURL(/.*inventory.html/);
  const inventory = page.locator('.inventory_list');
  await expect(inventory).toBeVisible();
}

/**
 * Test Suite
 */
test.describe('SauceDemo — Login validation e sucesso', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('Erro quando username está vazio', async ({ page }) => {
    // preenche só password -> espera mensagem de erro sobre username
    await doLogin(page, null, 'anyPassword');
    // Mensagem padrão contém "Epic sadface" e "Username is required"
    await expectErrorContains(page, 'Username is required');
  });

  test('Erro quando password está vazio', async ({ page }) => {
    await doLogin(page, 'standard_user', null);
    await expectErrorContains(page, 'Password is required');
  });

  test('Erro quando username/password inválidos', async ({ page }) => {
    await doLogin(page, 'wrong_user', 'wrong_pass');
    // Mensagem típica: "Epic sadface: Username and password do not match any user in this service"
    await expectErrorContains(page, 'do not match any user');
  });

  test('Conta bloqueada: locked_out_user deve ver mensagem apropriada', async ({ page }) => {
    await doLogin(page, 'locked_out_user', 'secret_sauce');
    // Mensagem típica: "Sorry, this user has been locked out."
    await expectErrorContains(page, 'locked out');
  });

  test('Login com sucesso: standard_user', async ({ page }) => {
    await doLogin(page, 'standard_user', 'secret_sauce');
    await expectLoggedIn(page);
  });

  test('Login com sucesso e logout', async ({ page }) => {
    await doLogin(page, 'standard_user', 'secret_sauce');
    await expectLoggedIn(page);

    // Abre menu e faz logout (reutiliza locais da app)
    const menuBtn = page.locator('#react-burger-menu-btn');
    await menuBtn.click();
    const logout = page.locator('#logout_sidebar_link');
    await logout.click();

    // volta para a página de login
    await expect(page.locator('#login-button')).toBeVisible();
    await expect(page).toHaveURL(URL);
  });
});

