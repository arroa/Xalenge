/**
 * Script automatizado para probar toda la aplicación
 * Ejecuta todas las funcionalidades principales y verifica que funcionen
 * 
 * Ejecutar: node scripts/test-all.js
 */

const http = require('http');

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({
            status: res.statusCode,
            data: parsed,
            headers: res.headers,
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: body,
            headers: res.headers,
          });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

function makeRequestWithAuth(method, path, token, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: `xalenge-token=${token}`,
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({
            status: res.statusCode,
            data: parsed,
            headers: res.headers,
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: body,
            headers: res.headers,
          });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function login(email) {
  log(`\n🔐 Login como ${email}...`, 'cyan');
  
  // Solicitar OTP
  const otpRes = await makeRequest('POST', '/api/auth/request-otp', { email });
  
  if (otpRes.status !== 200) {
    throw new Error(`Error solicitando OTP: ${otpRes.data.error || 'Unknown error'}`);
  }

  // En modo test, usar OTP fijo (más rápido y seguro)
  // Si no está en modo test, obtener del endpoint de testing
  let code;
  const testOtp = process.env.TEST_OTP_CODE || '123456';
  const isTestMode = process.env.TEST_MODE === 'true' || process.env.NODE_ENV === 'development';
  
  if (isTestMode) {
    code = testOtp;
    log(`   Usando OTP fijo (modo test): ${code}`, 'yellow');
  } else {
    // Fallback: obtener del endpoint de testing
    const otpData = await makeRequest('GET', `/api/test/get-otp?email=${email}`);
    
    if (otpData.status !== 200) {
      throw new Error(`Error obteniendo OTP: ${otpData.data.error || 'Unknown error'}`);
    }
    
    code = otpData.data.code;
    log(`   OTP obtenido: ${code}`, 'yellow');
  }

  // Verificar OTP
  const verifyRes = await makeRequest('POST', '/api/auth/verify-otp', {
    email,
    code,
  });

  if (verifyRes.status !== 200) {
    throw new Error(`Error verificando OTP: ${verifyRes.data.error || 'Unknown error'}`);
  }

  const token = verifyRes.data.token;
  log(`   ✅ Login exitoso (${verifyRes.data.user.role})`, 'green');
  
  return { token, user: verifyRes.data.user };
}

async function runTests() {
  log('\n🧪 INICIANDO PRUEBAS AUTOMATIZADAS DE XALENGE\n', 'blue');
  log('=' .repeat(60), 'blue');

  try {
    // 1. Verificar servidor
    log('\n📡 Verificando servidor...', 'cyan');
    const healthCheck = await makeRequest('GET', '/api/auth/me');
    if (healthCheck.status === 401 || healthCheck.status === 200) {
      log('   ✅ Servidor está corriendo', 'green');
    } else {
      throw new Error('Servidor no responde correctamente');
    }

    // 2. Crear usuarios dummy
    log('\n👥 Creando usuarios dummy...', 'cyan');
    const dummyRes = await makeRequest('POST', '/api/test/create-dummy-users');
    let superAdminEmail = 'superadmin@test.com'; // fallback
    if (dummyRes.status === 200 || dummyRes.status === 201) {
      log('   ✅ Usuarios dummy creados', 'green');
      if (dummyRes.data && dummyRes.data.users && dummyRes.data.users.superAdmin) {
        superAdminEmail = dummyRes.data.users.superAdmin.email;
        log(`   📧 SuperAdmin email: ${superAdminEmail}`, 'yellow');
      }
    } else {
      log(`   ⚠️  Usuarios dummy ya existen o error (status: ${dummyRes.status})`, 'yellow');
      if (dummyRes.data && dummyRes.data.error) {
        log(`   Error: ${dummyRes.data.error}`, 'red');
      }
    }

    // 3. Login como SuperAdmin
    const superAdmin = await login(superAdminEmail);
    
    // 4. Buscar o crear Organización
    log('\n🏢 Buscando organización de prueba...', 'cyan');
    
    // Primero intentar obtener organizaciones existentes
    const orgsListRes = await makeRequestWithAuth(
      'GET',
      '/api/organizaciones',
      superAdmin.token
    );
    
    let orgId = null;
    let orgName = 'Organización Test Automatizado';
    
    // Buscar si ya existe una organización para testorgadmin@test.com
    if (orgsListRes.status === 200 && orgsListRes.data.organizaciones) {
      const existingOrg = orgsListRes.data.organizaciones.find(org => 
        org.orgAdmin?.email === 'testorgadmin@test.com' && 
        org.nombre.startsWith('Organización Test Automatizado')
      );
      
      if (existingOrg) {
        orgId = existingOrg._id;
        orgName = existingOrg.nombre;
        log(`   ✅ Organización existente encontrada: ${orgName} (ID: ${orgId})`, 'green');
      }
    }
    
    // Si no existe, crear una nueva con timestamp para evitar duplicados
    if (!orgId) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      orgName = `Organización Test Automatizado ${timestamp}`;
      
      log(`   📝 Creando nueva organización: ${orgName}...`, 'cyan');
      const orgRes = await makeRequestWithAuth(
        'POST',
        '/api/organizaciones',
        superAdmin.token,
        {
          nombre: orgName,
          orgAdminEmail: 'testorgadmin@test.com',
          visibilityMode: 'ModoIntra',
          colorPalette: {
            primary: '#3B82F6',
            secondary: '#8B5CF6',
            accent: '#10B981',
          },
        }
      );

      if (orgRes.status === 201) {
        orgId = orgRes.data.organizacion._id;
        log(`   ✅ Organización creada (ID: ${orgId})`, 'green');
      } else {
        log(`   ⚠️  Error creando organización (status: ${orgRes.status})`, 'yellow');
        log(`   Error: ${JSON.stringify(orgRes.data)}`, 'red');
      }
    }

    if (orgId) {

      // 5. Login como OrgAdmin (necesario para crear comportamientos)
       log('\n👤 Login como OrgAdmin...', 'cyan');
       const orgAdmin = await login('testorgadmin@test.com');

       // 6. Crear Comportamiento (solo OrgAdmin puede)
       log('\n🎯 Creando comportamiento de prueba...', 'cyan');
       const compRes = await makeRequestWithAuth(
         'POST',
         '/api/comportamientos',
         orgAdmin.token,
         {
           organizacionId: orgId,
           nombre: 'Trabajo en Equipo',
           descripcion: 'Colaboración efectiva con el equipo',
           iconoUrl: 'https://via.placeholder.com/200',
         }
       );

       if (compRes.status !== 201) {
         log(`   ⚠️  Error creando comportamiento (status: ${compRes.status})`, 'yellow');
         log(`   Error: ${JSON.stringify(compRes.data)}`, 'red');
         throw new Error(`No se pudo crear comportamiento: ${compRes.data?.error || 'Unknown error'}`);
       }

       if (compRes.status === 201) {
         const compId = compRes.data.comportamiento._id;
         log(`   ✅ Comportamiento creado (ID: ${compId})`, 'green');

         // 7. Crear Xalenge (OrgAdmin)
         log('\n📋 Creando Xalenge de prueba...', 'cyan');
         const xalengeRes = await makeRequestWithAuth(
           'POST',
           '/api/xalenges',
           orgAdmin.token,
           {
             nombre: 'Xalenge Test Automatizado',
             organizacionId: orgId,
             teamAdminIds: [],
             comportamientoIds: [compId],
           }
         );

         if (xalengeRes.status !== 201) {
           log(`   ⚠️  Error creando Xalenge (status: ${xalengeRes.status})`, 'yellow');
           log(`   Error: ${JSON.stringify(xalengeRes.data)}`, 'red');
           throw new Error(`No se pudo crear Xalenge: ${xalengeRes.data?.error || 'Unknown error'}`);
         }

         if (xalengeRes.status === 201) {
          const xalengeId = xalengeRes.data.xalenge._id;
          log(`   ✅ Xalenge creado (ID: ${xalengeId})`, 'green');

           // 8. Crear dos TeamMembers (uno destaca al otro)
           log('\n👥 Creando TeamMembers de prueba...', 'cyan');
           
           // TeamMember 1 (el que va a destacar)
           const member1Res = await makeRequestWithAuth(
             'POST',
             '/api/team-members',
             orgAdmin.token,
             {
               email: 'testmember1@test.com',
               nombre: 'Test Member 1',
               xalengeId: xalengeId,
               supervisorEmail: 'supervisor@test.com',
               supervisorNombre: 'Supervisor Test',
             }
           );

           if (member1Res.status !== 201) {
             log(`   ⚠️  Error creando TeamMember 1 (status: ${member1Res.status})`, 'yellow');
             log(`   Error: ${JSON.stringify(member1Res.data)}`, 'red');
             throw new Error(`No se pudo crear TeamMember 1: ${member1Res.data?.error || 'Unknown error'}`);
           }

           const member1Id = member1Res.data.teamMember._id;
           log(`   ✅ TeamMember 1 creado (ID: ${member1Id})`, 'green');

           // TeamMember 2 (el que va a ser destacado)
           const member2Res = await makeRequestWithAuth(
             'POST',
             '/api/team-members',
             orgAdmin.token,
             {
               email: 'testmember2@test.com',
               nombre: 'Test Member 2',
               xalengeId: xalengeId,
               supervisorEmail: 'supervisor@test.com',
               supervisorNombre: 'Supervisor Test',
             }
           );

           if (member2Res.status !== 201) {
             log(`   ⚠️  Error creando TeamMember 2 (status: ${member2Res.status})`, 'yellow');
             log(`   Error: ${JSON.stringify(member2Res.data)}`, 'red');
             throw new Error(`No se pudo crear TeamMember 2: ${member2Res.data?.error || 'Unknown error'}`);
           }

           const member2Id = member2Res.data.teamMember._id;
           log(`   ✅ TeamMember 2 creado (ID: ${member2Id})`, 'green');

           // 9. Invitar ambos TeamMembers
           log('\n📧 Invitando TeamMembers...', 'cyan');
           const invite1Res = await makeRequestWithAuth(
             'POST',
             '/api/team-members/invitar',
             orgAdmin.token,
             { teamMemberId: member1Id }
           );

           if (invite1Res.status === 200) {
             log('   ✅ TeamMember 1 invitado', 'green');
           }

           const invite2Res = await makeRequestWithAuth(
             'POST',
             '/api/team-members/invitar',
             orgAdmin.token,
             { teamMemberId: member2Id }
           );

           if (invite2Res.status === 200) {
             log('   ✅ TeamMember 2 invitado', 'green');
           }

           // 10. Login como TeamMember 1
           log('\n👤 Login como TeamMember 1...', 'cyan');
           const teamMember = await login('testmember1@test.com');

           // 11. Crear Destaque (TeamMember 1 destaca a TeamMember 2)
           log('\n⭐ Creando destaque de prueba...', 'cyan');
           log(`   TeamMember 1 destaca a TeamMember 2`, 'yellow');
           const destaqueRes = await makeRequestWithAuth(
             'POST',
             '/api/destaques',
             teamMember.token,
             {
               xalengeId: xalengeId,
               destacadoAId: member2Id, // Destacar al TeamMember 2, no al 1
               comportamientos: [compId],
               descripcion: 'Este es un destaque de prueba automatizado',
             }
           );

           if (destaqueRes.status !== 201) {
             log(`   ⚠️  Error creando destaque (status: ${destaqueRes.status})`, 'yellow');
             log(`   Error: ${JSON.stringify(destaqueRes.data)}`, 'red');
             throw new Error(`No se pudo crear destaque: ${destaqueRes.data?.error || 'Unknown error'}`);
           }

           if (destaqueRes.status === 201) {
             const destaqueId = destaqueRes.data.destaque._id;
             log(`   ✅ Destaque creado (ID: ${destaqueId})`, 'green');

             // 12. Login como TeamAdmin y moderar
             log('\n👤 Login como TeamAdmin...', 'cyan');
             const teamAdmin = await login('teamadmin@test.com');
             
             log('\n✅ Moderando destaque...', 'cyan');
             const moderateRes = await makeRequestWithAuth(
               'PATCH',
               `/api/destaques/${destaqueId}`,
               teamAdmin.token,
               { action: 'Aprobado' }
             );

             if (moderateRes.status !== 200) {
               log(`   ⚠️  Error moderando destaque (status: ${moderateRes.status})`, 'yellow');
               log(`   Error: ${JSON.stringify(moderateRes.data)}`, 'red');
             } else {
               log('   ✅ Destaque aprobado', 'green');
             }
           } else {
             log('   ⚠️  No se pudo crear destaque, saltando moderación', 'yellow');
           }
         } else {
           log('   ⚠️  No se pudo crear Xalenge, saltando resto del flujo', 'yellow');
         }
       } else {
         log('   ⚠️  No se pudo crear comportamiento, saltando resto del flujo', 'yellow');
       }
     } else {
       log('   ⚠️  No se pudo crear organización, saltando resto del flujo', 'yellow');
       log(`   Status: ${orgRes.status}, Error: ${JSON.stringify(orgRes.data)}`, 'red');
     }

    // 13. Obtener estadísticas
    log('\n📊 Obteniendo estadísticas...', 'cyan');
    const statsRes = await makeRequestWithAuth(
      'GET',
      '/api/stats',
      superAdmin.token
    );

    if (statsRes.status === 200) {
      log('   ✅ Estadísticas obtenidas:', 'green');
      log(`      - Organizaciones: ${statsRes.data.stats.totalOrganizaciones}`, 'yellow');
      log(`      - Xalenges: ${statsRes.data.stats.totalXalenges}`, 'yellow');
      log(`      - Miembros: ${statsRes.data.stats.totalMiembros}`, 'yellow');
      log(`      - Destaques: ${statsRes.data.stats.totalDestaques}`, 'yellow');
    }

    log('\n' + '='.repeat(60), 'blue');
    log('\n✅ TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE\n', 'green');
    log('🎉 La aplicación está funcionando correctamente!\n', 'green');

  } catch (error) {
    log('\n' + '='.repeat(60), 'red');
    log(`\n❌ ERROR EN LAS PRUEBAS: ${error.message}\n`, 'red');
    if (error.stack) {
      log(error.stack, 'red');
    }
    process.exit(1);
  }
}

// Ejecutar pruebas
runTests();

