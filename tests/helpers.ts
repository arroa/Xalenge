/**
 * Helpers reutilizables para tests de Playwright
 */

import { Page } from '@playwright/test';

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';
// OTP fijo para modo test (debe coincidir con TEST_OTP_CODE en .env.local)
const TEST_OTP = process.env.TEST_OTP_CODE || '123456';

/**
 * Obtiene el OTP para un email
 * En modo test, usa OTP fijo. Si no está disponible, intenta obtenerlo del endpoint de testing.
 */
export async function getOTP(email: string): Promise<string> {
  // Si hay TEST_OTP_CODE configurado, usarlo directamente (más rápido y seguro)
  if (TEST_OTP && TEST_OTP !== '123456' || process.env.TEST_MODE === 'true') {
    return TEST_OTP;
  }
  
  // Fallback: obtener del endpoint de testing
  try {
    const response = await fetch(`${BASE_URL}/api/test/get-otp?email=${email}`);
    if (response.ok) {
      const data = await response.json();
      return data.code;
    }
  } catch (error) {
    // Si falla, usar OTP fijo por defecto en desarrollo
    console.warn(`⚠️ No se pudo obtener OTP del endpoint, usando OTP fijo: ${TEST_OTP}`);
    return TEST_OTP;
  }
  
  return TEST_OTP;
}

/**
 * Hace login completo con un email
 */
export async function login(page: Page, email: string): Promise<void> {
  await page.goto(`${BASE_URL}/auth/login`);
  
  // Solicitar OTP
  await page.fill('input[type="email"]', email);
  await page.click('button:has-text("Solicitar Clave de Acceso")');
  
  // Esperar a que aparezca el campo de OTP o el mensaje de éxito
  await page.waitForSelector('input[type="text"]', { timeout: 10000 });
  
  // Obtener OTP del endpoint de testing
  const code = await getOTP(email);
  
  // Ingresar OTP
  await page.fill('input[type="text"]', code);
  await page.click('button:has-text("Verificar Código")');
  
  // Esperar a que redirija al dashboard
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
}

/**
 * Crea usuarios dummy si no existen
 */
export async function ensureDummyUsers(): Promise<void> {
  try {
    const response = await fetch(`${BASE_URL}/api/test/create-dummy-users`, {
      method: 'POST',
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Usuarios dummy listos:', data.users);
    } else if (response.status === 403) {
      console.warn('⚠️ Endpoints de testing no disponibles. Asegúrate de tener TEST_MODE=true o NODE_ENV=development');
    }
  } catch (error) {
    console.warn('⚠️ No se pudieron crear usuarios dummy:', error);
  }
}

/**
 * Espera a que el servidor esté listo
 */
export async function waitForServer(maxAttempts = 10): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await fetch(`${BASE_URL}/api/auth/me`);
      // Si responde (aunque sea 401), el servidor está listo
      return;
    } catch (error) {
      if (i === maxAttempts - 1) {
        throw new Error(`Servidor no disponible después de ${maxAttempts} intentos`);
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}


