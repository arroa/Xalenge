/**
 * Ejemplo de tests con Playwright para Xalenge
 * 
 * Para ejecutar:
 * 1. npm install -D @playwright/test
 * 2. npx playwright install
 * 3. npm run test (o npx playwright test)
 */

import { test, expect } from '@playwright/test';
import { login, ensureDummyUsers, waitForServer } from './helpers';

// Setup global antes de todos los tests
test.beforeAll(async () => {
  await waitForServer();
  await ensureDummyUsers();
});


test.describe('Autenticación', () => {
  test('Login como SuperAdmin', async ({ page }) => {
    await login(page, 'superadmin@test.com');
    
    // Verificar que está en el dashboard
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=SuperAdmin')).toBeVisible();
  });

  test('Login como OrgAdmin', async ({ page }) => {
    await login(page, 'orgadmin@test.com');
    
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('Login como TeamAdmin', async ({ page }) => {
    await login(page, 'teamadmin@test.com');
    
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('Login como TeamMember', async ({ page }) => {
    await login(page, 'member1@test.com');
    
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });
});

test.describe('SuperAdmin - Gestión de Organizaciones', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'superadmin@test.com');
  });

  test('Crear nueva organización', async ({ page }) => {
    await page.click('a:has-text("Nueva Organización")');
    
    await page.fill('input[name="nombre"]', 'Organización Test E2E');
    await page.fill('input[name="orgAdminEmail"]', 'neworgadmin@test.com');
    
    await page.click('button:has-text("Crear Organización")');
    
    // Verificar que se creó
    await expect(page.locator('text=Organización Test E2E')).toBeVisible();
  });

  test('Ver lista de organizaciones', async ({ page }) => {
    await expect(page.locator('text=Organizaciones')).toBeVisible();
  });
});

test.describe('OrgAdmin - Gestión de Xalenges', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'orgadmin@test.com');
  });

  test('Ver organización', async ({ page }) => {
    // Asumiendo que hay una organización creada
    await page.click('a:has-text("Ver Detalles")');
    await expect(page.locator('text=Organización')).toBeVisible();
  });
});

test.describe('TeamMember - Destaques', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'member1@test.com');
  });

  test('Ver destaques recibidos', async ({ page }) => {
    await expect(page.locator('text=Mis Destaques Recibidos')).toBeVisible();
  });
});

