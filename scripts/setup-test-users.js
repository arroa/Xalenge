/**
 * Script para crear usuarios dummy para testing
 * Ejecutar: node scripts/setup-test-users.js
 */

const http = require('http');

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';
const ENDPOINT = `${BASE_URL}/api/test/create-dummy-users`;

function checkServer() {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port || 3000,
        path: '/',
        method: 'GET',
        timeout: 3000,
      },
      (res) => {
        resolve(true);
      }
    );

    req.on('error', () => {
      reject(false);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(false);
    });

    req.end();
  });
}

async function createDummyUsers() {
  try {
    console.log('🔍 Verificando que el servidor esté corriendo...');
    
    try {
      await checkServer();
      console.log('✅ Servidor está corriendo\n');
    } catch {
      console.error('❌ Error: El servidor no está corriendo en', BASE_URL);
      console.error('\n💡 Solución:');
      console.error('   1. Abre otra terminal');
      console.error('   2. Ejecuta: npm run dev');
      console.error('   3. Espera a que el servidor inicie');
      console.error('   4. Vuelve a ejecutar este script\n');
      process.exit(1);
    }

    console.log('📦 Creando usuarios dummy...\n');

    const url = new URL(ENDPOINT);
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          const result = JSON.parse(data);
          console.log('✅ Usuarios dummy creados exitosamente!\n');
          console.log('📋 Usuarios disponibles:\n');
          
          if (result.users) {
            console.log('   SuperAdmin:');
            console.log(`     - ${result.users.superAdmin.email} (${result.users.superAdmin.role})\n`);
            
            console.log('   OrgAdmin:');
            console.log(`     - ${result.users.orgAdmin.email} (${result.users.orgAdmin.role})\n`);
            
            console.log('   TeamAdmin:');
            console.log(`     - ${result.users.teamAdmin.email} (${result.users.teamAdmin.role})\n`);
            
            console.log('   TeamMembers:');
            result.users.teamMembers.forEach((member) => {
              console.log(`     - ${member.email} (${member.nombre})`);
            });
            console.log('');
            
            if (result.organizacion) {
              console.log(`📁 Organización: ${result.organizacion.nombre} (ID: ${result.organizacion.id})\n`);
            }
            
            if (result.xalenge) {
              console.log(`🎯 Xalenge: ${result.xalenge.nombre} (ID: ${result.xalenge.id})\n`);
            }
          }
          
          console.log('✨ ¡Listo para testing!\n');
        } else if (res.statusCode === 403) {
          console.error('❌ Error: Los endpoints de testing solo están disponibles en modo desarrollo');
          console.error('\n💡 Solución:');
          console.error('   Agrega TEST_MODE=true a tu .env.local');
          console.error('   O asegúrate de que NODE_ENV=development\n');
          process.exit(1);
        } else {
          console.error('❌ Error:', res.statusCode);
          console.error('Respuesta:', data);
          process.exit(1);
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Error de conexión:', error.message);
      console.error('\n💡 Verifica que:');
      console.error('   1. El servidor esté corriendo (npm run dev)');
      console.error('   2. La URL sea correcta:', BASE_URL);
      process.exit(1);
    });

    req.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createDummyUsers();


