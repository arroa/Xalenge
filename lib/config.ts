/**
 * Configuración de la aplicación
 */

export const isDevelopment = process.env.NODE_ENV === "development";
export const isTestMode = process.env.TEST_MODE === "true";
export const bypassAuth = process.env.BYPASS_AUTH === "true" && isDevelopment;

/**
 * En modo test, usar OTP fijo para facilitar testing automatizado
 * Esto permite probar con múltiples emails sin exponer OTPs en respuestas
 */
export const TEST_OTP_CODE = process.env.TEST_OTP_CODE || "123456";

/**
 * En modo desarrollo/test, permite mostrar OTPs en consola (pero NO en respuestas)
 * Las respuestas de la API nunca incluyen OTPs por seguridad
 */
export const logOTPInConsole = isDevelopment || isTestMode;


