import { defineConfig, devices } from '@playwright/test';

/**
 * Configuración de Playwright para Xalenge
 * 
 * Para ejecutar los tests:
 * - npx playwright test
 * - npx playwright test --ui (modo interactivo)
 * - npx playwright test --headed (ver el navegador)
 */
export default defineConfig({
  testDir: './tests',
  
  /* Ejecutar tests en paralelo */
  fullyParallel: true,
  
  /* Fallar el build si hay tests fallidos */
  forbidOnly: !!process.env.CI,
  
  /* Reintentar en CI */
  retries: process.env.CI ? 2 : 0,
  
  /* Timeout para cada test */
  timeout: 30 * 1000,
  
  /* Opciones para expect */
  expect: {
    timeout: 5000
  },
  
  /* Configurar para cada proyecto */
  use: {
    baseURL: process.env.TEST_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  /* Proyectos para diferentes navegadores */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Descomentar para probar en otros navegadores
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],

  /* Servidor de desarrollo */
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});


