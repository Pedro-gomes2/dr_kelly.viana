import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Navegar até o dashboard (assumindo autenticação)
    await page.goto('/dashboard');
  });

  test('deve carregar o dashboard sem erros', async ({ page }) => {
    // Verificar que a página carregou
    await expect(page).toHaveTitle(/Painel/);

    // Verificar que elemento principal existe
    await expect(page.getByRole('heading', { name: /Painel/i })).toBeVisible();
  });

  test('deve exibir KPIs principais', async ({ page }) => {
    // Verificar que pelo menos um KPI está visível
    const kpiCards = page.locator('[class*="grid"] [class*="glass"]');
    await expect(kpiCards.first()).toBeVisible();
  });

  test('deve navegar para financeiro', async ({ page }) => {
    // Clicar no link de financeiro na sidebar
    await page.getByRole('link', { name: /Financeiro/i }).click();

    // Verificar que navegou
    await expect(page).toHaveURL(/\/financeiro/);
  });

  test('deve navegar para CRM', async ({ page }) => {
    // Clicar no link de CRM
    await page.getByRole('link', { name: /Funil/i }).click();

    // Verificar que navegou
    await expect(page).toHaveURL(/\/crm/);
  });
});

test.describe('IA Gerencial Dashboard', () => {
  test('deve carregar o dashboard de IA', async ({ page }) => {
    await page.goto('/ia-gerencial');

    // Verificar que carregou
    await expect(page.getByRole('heading', { name: /IA Gerencial/i })).toBeVisible();
  });

  test('deve exibir os três pilares', async ({ page }) => {
    await page.goto('/ia-gerencial');

    // Verificar que as abas dos pilares existem
    await expect(page.getByRole('tab', { name: /Produtividade/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Financeiro/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Comercial/i })).toBeVisible();
  });

  test('deve trocar entre abas dos pilares', async ({ page }) => {
    await page.goto('/ia-gerencial');

    // Clicar na aba Financeiro
    await page.getByRole('tab', { name: /Financeiro/i }).click();

    // Verificar que mudou de aba
    await expect(page.getByRole('tab', { name: /Financeiro/i })).toHaveAttribute('data-state', 'active');
  });
});

test.describe('Court Integration', () => {
  test('deve carregar o dashboard de tribunal', async ({ page }) => {
    await page.goto('/court-integration');

    // Verificar que carregou
    await expect(page.getByRole('heading', { name: /Tribunal/i })).toBeVisible();
  });

  test('deve exibir as três abas do tribunal', async ({ page }) => {
    await page.goto('/court-integration');

    // Verificar que as abas existem
    await expect(page.getByRole('tab', { name: /Dashboard/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Documentos/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Timeline/i })).toBeVisible();
  });
});
