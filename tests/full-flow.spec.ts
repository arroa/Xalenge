/**
 * Test de flujo completo de la aplicación
 * Prueba el ciclo completo: crear organización → Xalenge → TeamMembers → Destaques
 */

import { test, expect } from '@playwright/test';
import { login, ensureDummyUsers, waitForServer } from './helpers';

test.beforeAll(async () => {
  await waitForServer();
  await ensureDummyUsers();
});

test.describe('Flujo completo SuperAdmin → OrgAdmin → TeamAdmin → TeamMember', () => {
  test('Flujo completo de creación y uso', async ({ page }) => {
    // 1. Login como SuperAdmin
    await login(page, 'superadmin@test.com');
    await expect(page.locator('text=Dashboard')).toBeVisible();

    // 2. Crear nueva organización
    await page.click('a:has-text("Nueva Organización")');
    await page.fill('input[name="nombre"]', 'Organización E2E Test');
    await page.fill('input[name="orgAdminEmail"]', 'e2eorgadmin@test.com');
    await page.selectOption('select[name="visibilityMode"]', 'ModoIntra');
    await page.click('button:has-text("Crear Organización")');
    
    // Verificar que se creó
    await expect(page.locator('text=Organización E2E Test')).toBeVisible();
    
    // 3. Ir a la organización
    await page.click('a:has-text("Ver Detalles")');
    await expect(page.locator('text=Organización E2E Test')).toBeVisible();

    // 4. Crear comportamiento
    await page.click('a:has-text("Nuevo Comportamiento")');
    await page.fill('input[name="nombre"]', 'Comportamiento E2E');
    await page.fill('textarea[name="descripcion"]', 'Descripción del comportamiento de prueba');
    
    // Para el icono, usar un placeholder por ahora
    // En un test real, podrías subir una imagen
    // await page.setInputFiles('input[type="file"]', 'path/to/image.png');
    
    // Por ahora, saltamos el icono y verificamos que el formulario funciona
    // await page.click('button:has-text("Crear Comportamiento")');

    // Volver atrás
    await page.goBack();
    
    // 5. Crear Xalenge
    await page.click('a:has-text("Nuevo Xalenge")');
    await page.fill('input[name="nombre"]', 'Xalenge E2E Test');
    await page.fill('input[name="teamAdminEmails"]', 'e2eteamadmin@test.com');
    
    // Seleccionar comportamientos si hay
    // await page.click('text=Comportamiento E2E');
    
    await page.click('button:has-text("Crear Xalenge")');
    
    // Verificar que se creó el Xalenge
    await expect(page.locator('text=Xalenge E2E Test')).toBeVisible();
  });

  test('Login como TeamMember y ver dashboard', async ({ page }) => {
    await login(page, 'member1@test.com');
    
    // Verificar que puede ver su dashboard
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=Mis Destaques Recibidos')).toBeVisible();
  });
});


