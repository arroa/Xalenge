/**
 * Script para generar un JWT Secret seguro
 * Ejecutar: node scripts/generate-secret.js
 */

const crypto = require('crypto');

const secret = crypto.randomBytes(32).toString('hex');

console.log('\n✅ JWT Secret generado:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(secret);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n📋 Copia este valor en tu .env.local como:');
console.log(`NEXTAUTH_SECRET=${secret}\n`);

