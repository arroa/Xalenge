/**
 * Script para limpiar datos de testing duplicados
 * Elimina organizaciones, Xalenges y TeamMembers de testing duplicados
 * Ejecutar: node scripts/cleanup-test-data.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// Cargar variables de entorno desde .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    }
  });
}

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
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
        'Cookie': `xalenge-token=${token}`,
        'Authorization': `Bearer ${token}`,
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
  // Solicitar OTP
  const otpRequest = await makeRequest('POST', '/api/auth/request-otp', { email });
  if (otpRequest.status !== 200) {
    throw new Error(`Error solicitando OTP: ${otpRequest.data.error || 'Unknown'}`);
  }

  // Obtener OTP del endpoint de testing
  const otpData = await makeRequest('GET', `/api/test/get-otp?email=${email}`);
  if (otpData.status !== 200) {
    throw new Error(`Error obteniendo OTP: ${otpData.data.error || 'Unknown'}`);
  }
  const code = otpData.data.code;

  // Verificar OTP
  const verifyRes = await makeRequest('POST', '/api/auth/verify-otp', {
    email,
    code,
  });

  if (verifyRes.status !== 200) {
    throw new Error(`Error verificando OTP: ${verifyRes.data.error || 'Unknown'}`);
  }

  if (!verifyRes.data.token) {
    throw new Error('No se recibió token en la respuesta');
  }

  return verifyRes.data.token;
}

// Helper para comparar IDs
function compareIds(id1, id2) {
  if (!id1 || !id2) return false;
  const str1 = typeof id1 === 'string' ? id1 : (id1._id || id1.toString());
  const str2 = typeof id2 === 'string' ? id2 : (id2._id || id2.toString());
  return str1 === str2;
}

async function cleanupTestData() {
  log('\n🧹 LIMPIEZA DE DATOS DE TESTING\n', 'blue');
  log('='.repeat(60), 'blue');

  try {
    // Verificar servidor
    const healthCheck = await makeRequest('GET', '/api/auth/me');
    if (healthCheck.status !== 401 && healthCheck.status !== 200) {
      throw new Error('Servidor no responde correctamente');
    }

    // Obtener SuperAdmin email
    const superAdminEmail = process.env.SUPERADMIN_EMAIL || 'superadmin@test.com';
    
    // Login como SuperAdmin
    log('\n🔐 Autenticando como SuperAdmin...', 'cyan');
    const token = await login(superAdminEmail);
    if (!token) {
      throw new Error('No se obtuvo token de autenticación');
    }
    log('   ✅ Autenticado\n', 'green');

    // Obtener lista completa
    log('📊 Obteniendo datos del sistema...\n', 'cyan');
    const usersRes = await makeRequestWithAuth('GET', '/api/users/list', token);
    
    if (usersRes.status !== 200) {
      throw new Error(`Error obteniendo datos: ${usersRes.data.error || 'Unknown'}`);
    }

    const data = usersRes.data;
    
    // Identificar organizaciones de testing duplicadas
    const testOrgPatterns = [
      /^Organización Test Automatizado/i,
      /^Organización Test$/i,
    ];
    
    const testOrgAdminEmails = [
      'testorgadmin@test.com',
      'orgadmin@test.com',
    ];

    const testUserEmails = [
      'testorgadmin@test.com',
      'orgadmin@test.com',
      'teamadmin@test.com',
      'testmember@test.com',
      'testmember1@test.com',
      'testmember2@test.com',
      'member1@test.com',
      'member2@test.com',
      'member3@test.com',
    ];

    const testOrgs = data.organizaciones?.filter(org => {
      const isTestName = testOrgPatterns.some(pattern => pattern.test(org.nombre));
      const isTestAdmin = testOrgAdminEmails.includes(org.orgAdmin?.email);
      return isTestName || isTestAdmin;
    }) || [];

    // Identificar usuarios de testing huérfanos
    const testUsers = data.users?.filter(u => 
      testUserEmails.includes(u.email.toLowerCase())
    ) || [];

    log(`\n🔍 Encontradas ${testOrgs.length} organizaciones de testing`, 'yellow');
    log(`🔍 Encontrados ${testUsers.length} usuarios de testing`, 'yellow');

    if (testOrgs.length === 0 && testUsers.length === 0) {
      log('   ✅ No hay datos de testing para limpiar\n', 'green');
      return;
    }

    // ⚠️ MODO DESTRUCTIVO: Eliminar TODOS los datos de testing
    log('\n⚠️  MODO DESTRUCTIVO: Se eliminarán TODOS los datos de testing', 'red');
    log('   Sin excepciones, sin piedad.\n', 'red');

    const orgsToDelete = [...testOrgs]; // Eliminar todas
    const xalengesToDelete = [];
    const membersToDelete = [];

    // Mostrar lo que se va a eliminar
    log('📋 ORGANIZACIONES A ELIMINAR:', 'magenta');
    testOrgs.forEach((org, index) => {
      log(`\n   ${index + 1}. ${org.nombre}`, 'red');
      log(`      📧 Admin: ${org.orgAdmin?.email || 'N/A'}`, 'yellow');
      log(`      🆔 ID: ${org._id}`, 'yellow');
    });

    // Encontrar TODOS los Xalenges y TeamMembers de las orgs a eliminar
    testOrgs.forEach(org => {
      const orgXalenges = data.xalenges?.filter(x => 
        compareIds(x.organizacion?._id, org._id)
      ) || [];

      orgXalenges.forEach(x => {
        xalengesToDelete.push(x);
        
        // TeamMembers de este Xalenge
        const xMembers = data.teamMembers?.filter(tm => 
          compareIds(tm.xalenge?._id, x._id)
        ) || [];
        
        membersToDelete.push(...xMembers);
      });
    });

    log(`\n📋 XALENGES A ELIMINAR: ${xalengesToDelete.length}`, 'magenta');
    log(`📋 TEAM MEMBERS A ELIMINAR: ${membersToDelete.length}`, 'magenta');

    log(`\n📋 RESUMEN DE LIMPIEZA:`, 'magenta');
    log(`   🏢 Organizaciones a eliminar: ${orgsToDelete.length}`, 'yellow');
    log(`   📋 Xalenges a eliminar: ${xalengesToDelete.length}`, 'yellow');
    log(`   👥 TeamMembers a eliminar: ${membersToDelete.length}`, 'yellow');
    log(`   👤 Usuarios de testing a eliminar: ${testUsers.length}`, 'yellow');
    
    if (testUsers.length > 0) {
      log('\n👤 USUARIOS DE TESTING A ELIMINAR:', 'magenta');
      testUsers.forEach((user, index) => {
        log(`   ${index + 1}. ${user.nombre || user.email} (${user.email}) - ${user.role}`, 'red');
      });
    }

    // Confirmar y eliminar
    log(`\n🗑️  Iniciando eliminación...\n`, 'cyan');

    let deletedOrgs = 0;
    let deletedXalenges = 0;
    let deletedMembers = 0;
    let deletedUsers = 0;
    let errors = [];

    // Eliminar TeamMembers primero
    for (const member of membersToDelete) {
      try {
        const deleteRes = await makeRequestWithAuth(
          'DELETE',
          `/api/team-members/${member._id}`,
          token
        );
        if (deleteRes.status === 200 || deleteRes.status === 204) {
          deletedMembers++;
        } else {
          errors.push(`TeamMember ${member._id}: ${deleteRes.data.error || 'Unknown'}`);
        }
      } catch (error) {
        errors.push(`TeamMember ${member._id}: ${error.message}`);
      }
    }

    // Eliminar Xalenges
    for (const xalenge of xalengesToDelete) {
      try {
        const deleteRes = await makeRequestWithAuth(
          'DELETE',
          `/api/xalenges/${xalenge._id}`,
          token
        );
        if (deleteRes.status === 200 || deleteRes.status === 204) {
          deletedXalenges++;
        } else {
          errors.push(`Xalenge ${xalenge._id}: ${deleteRes.data.error || 'Unknown'}`);
        }
      } catch (error) {
        errors.push(`Xalenge ${xalenge._id}: ${error.message}`);
      }
    }

    // Eliminar Organizaciones
    for (const org of orgsToDelete) {
      try {
        const deleteRes = await makeRequestWithAuth(
          'DELETE',
          `/api/organizaciones/${org._id}`,
          token
        );
        if (deleteRes.status === 200 || deleteRes.status === 204) {
          deletedOrgs++;
        } else {
          errors.push(`Organización ${org._id}: ${deleteRes.data.error || 'Unknown'}`);
        }
      } catch (error) {
        errors.push(`Organización ${org._id}: ${error.message}`);
      }
    }

    // Eliminar Usuarios de testing (excepto SuperAdmin)
    for (const user of testUsers) {
      // No eliminar SuperAdmin
      if (user.role === 'superadmin') {
        continue;
      }
      
      try {
        const deleteRes = await makeRequestWithAuth(
          'DELETE',
          `/api/test/delete-user?id=${user._id}`,
          token
        );
        if (deleteRes.status === 200 || deleteRes.status === 204) {
          deletedUsers++;
        } else {
          errors.push(`Usuario ${user._id} (${user.email}): ${deleteRes.data.error || 'Unknown'}`);
        }
      } catch (error) {
        errors.push(`Usuario ${user._id} (${user.email}): ${error.message}`);
      }
    }

    // Mostrar resultados
    log('\n' + '='.repeat(60), 'blue');
    log('\n📊 RESULTADOS DE LA LIMPIEZA:', 'magenta');
    log(`   ✅ Organizaciones eliminadas: ${deletedOrgs}/${orgsToDelete.length}`, 
      deletedOrgs === orgsToDelete.length ? 'green' : 'yellow');
    log(`   ✅ Xalenges eliminados: ${deletedXalenges}/${xalengesToDelete.length}`, 
      deletedXalenges === xalengesToDelete.length ? 'green' : 'yellow');
    log(`   ✅ TeamMembers eliminados: ${deletedMembers}/${membersToDelete.length}`, 
      deletedMembers === membersToDelete.length ? 'green' : 'yellow');
    log(`   ✅ Usuarios eliminados: ${deletedUsers}/${testUsers.filter(u => u.role !== 'superadmin').length}`, 
      deletedUsers === testUsers.filter(u => u.role !== 'superadmin').length ? 'green' : 'yellow');

    if (errors.length > 0) {
      log(`\n⚠️  Errores encontrados (${errors.length}):`, 'red');
      errors.forEach(err => log(`   - ${err}`, 'red'));
    }

    log('\n' + '='.repeat(60), 'blue');
    log('\n✅ LIMPIEZA COMPLETADA\n', 'green');

  } catch (error) {
    log('\n' + '='.repeat(60), 'red');
    log(`\n❌ ERROR: ${error.message}\n`, 'red');
    if (error.stack) {
      log(error.stack, 'red');
    }
    process.exit(1);
  }
}

// Ejecutar
cleanupTestData();
