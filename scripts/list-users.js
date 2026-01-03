/**
 * Script para listar todos los usuarios de la aplicación
 * Ejecutar: node scripts/list-users.js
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

// Helper para comparar IDs (pueden ser objetos o strings)
function compareIds(id1, id2) {
  if (!id1 || !id2) return false;
  const str1 = typeof id1 === 'string' ? id1 : (id1._id || id1.toString());
  const str2 = typeof id2 === 'string' ? id2 : (id2._id || id2.toString());
  return str1 === str2;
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
        'Authorization': `Bearer ${token}`, // Alternativa por si las cookies no funcionan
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

async function listUsers() {
  log('\n👥 LISTANDO USUARIOS DE XALENGE\n', 'blue');
  log('='.repeat(60), 'blue');

  try {
    // Verificar servidor
    const healthCheck = await makeRequest('GET', '/api/auth/me');
    if (healthCheck.status !== 401 && healthCheck.status !== 200) {
      throw new Error('Servidor no responde correctamente');
    }

    // Obtener SuperAdmin email
    const superAdminEmail = process.env.SUPERADMIN_EMAIL || 'superadmin@test.com';
    log(`\n📧 Usando email: ${superAdminEmail}`, 'yellow');
    log(`   SUPERADMIN_EMAIL env: ${process.env.SUPERADMIN_EMAIL || 'NO DEFINIDO'}\n`, 'yellow');
    
    // Login como SuperAdmin
    log('\n🔐 Autenticando como SuperAdmin...', 'cyan');
    const token = await login(superAdminEmail);
    if (!token) {
      throw new Error('No se obtuvo token de autenticación');
    }
    log(`   ✅ Autenticado (token: ${token.substring(0, 20)}...)\n`, 'green');

    // Obtener estadísticas
    log('📊 Obteniendo información...\n', 'cyan');
    const statsRes = await makeRequestWithAuth('GET', '/api/stats', token);
    
    if (statsRes.status === 200) {
      const stats = statsRes.data.stats;
      log('📈 ESTADÍSTICAS GLOBALES:', 'magenta');
      log(`   Organizaciones: ${stats.totalOrganizaciones}`, 'yellow');
      log(`   Xalenges: ${stats.totalXalenges}`, 'yellow');
      log(`   Miembros: ${stats.totalMiembros}`, 'yellow');
      log(`   Destaques: ${stats.totalDestaques}\n`, 'yellow');
    }

    // Obtener lista completa de usuarios
    const usersRes = await makeRequestWithAuth('GET', '/api/users/list', token);
    
    if (usersRes.status !== 200) {
      log(`   ⚠️  Error obteniendo usuarios (status: ${usersRes.status})`, 'yellow');
      log(`   Error: ${JSON.stringify(usersRes.data)}`, 'red');
      log(`   Token usado: ${token ? token.substring(0, 20) + '...' : 'NO HAY TOKEN'}`, 'red');
      log(`   Intentando método alternativo...\n`, 'yellow');
    }
    
    if (usersRes.status === 200) {
      const data = usersRes.data;

      // Separar usuarios por rol
      const superAdmins = data.users?.filter(u => u.role === 'superadmin') || [];
      const orgAdmins = data.users?.filter(u => u.role === 'orgadmin') || [];
      const teamAdmins = data.users?.filter(u => u.role === 'teamadmin') || [];

      // Mostrar SuperAdmin
      if (superAdmins.length > 0) {
        log('👑 SUPER ADMIN:', 'magenta');
        superAdmins.forEach((u) => {
          log(`   ${u.nombre || u.email}`, 'cyan');
          log(`   📧 ${u.email}`, 'yellow');
        });
        log('');
      }

      // Organizar datos en cascada: Organización -> Xalenge -> TeamMembers/TeamAdmins
      if (data.organizaciones && data.organizaciones.length > 0) {
        log('🏢 ESTRUCTURA ORGANIZACIONAL:', 'magenta');
        log('='.repeat(60), 'blue');
        
        data.organizaciones.forEach((org, orgIndex) => {
          log(`\n${orgIndex + 1}. ${org.nombre}`, 'cyan');
          log(`   📧 OrgAdmin: ${org.orgAdmin?.email || org.orgAdmin?.nombre || 'N/A'}`, 'yellow');
          log(`   🔒 Modo: ${org.visibilityMode}`, 'yellow');
          log(`   🆔 ID: ${org._id}`, 'yellow');

          // Xalenges de esta organización
          const orgXalenges = data.xalenges?.filter(x => 
            compareIds(x.organizacion?._id, org._id)
          ) || [];

          if (orgXalenges.length > 0) {
            log(`\n   📋 Xalenges (${orgXalenges.length}):`, 'magenta');
            orgXalenges.forEach((x, xIndex) => {
              log(`\n      ${orgIndex + 1}.${xIndex + 1} ${x.nombre}`, 'cyan');
              log(`         🆔 ID: ${x._id}`, 'yellow');
              log(`         📊 Comportamientos: ${x.comportamientosCount}`, 'yellow');

              // TeamAdmins de este Xalenge
              const xTeamAdmins = x.teamAdmins || [];
              if (xTeamAdmins.length > 0) {
                log(`         👨‍💼 TeamAdmins (${xTeamAdmins.length}):`, 'magenta');
                xTeamAdmins.forEach((ta) => {
                  log(`            • ${ta.nombre || ta.email} (${ta.email})`, 'yellow');
                });
              } else {
                log(`         👨‍💼 TeamAdmins: 0`, 'yellow');
              }

              // TeamMembers de este Xalenge
              const xTeamMembers = data.teamMembers?.filter(tm => 
                compareIds(tm.xalenge?._id, x._id)
              ) || [];

              if (xTeamMembers.length > 0) {
                log(`         👥 TeamMembers (${xTeamMembers.length}):`, 'magenta');
                xTeamMembers.forEach((tm) => {
                  log(`            • ${tm.nombre} (${tm.email})`, 'yellow');
                  log(`              Estado: ${tm.status}`, 'yellow');
                  log(`              Supervisor: ${tm.supervisorNombre} (${tm.supervisorEmail})`, 'yellow');
                });
              } else {
                log(`         👥 TeamMembers: 0`, 'yellow');
              }
            });
          } else {
            log(`\n   📋 Xalenges: 0`, 'yellow');
          }
        });
        log('');
      }

      // TeamAdmins sin Xalenge asignado
      const unassignedTeamAdmins = teamAdmins.filter(ta => {
        const assigned = data.xalenges?.some(x => 
          x.teamAdmins?.some(xta => compareIds(xta._id, ta._id))
        );
        return !assigned;
      });

      if (unassignedTeamAdmins.length > 0) {
        log('👨‍💼 TEAM ADMINS SIN XALENGE ASIGNADO:', 'magenta');
        unassignedTeamAdmins.forEach((ta) => {
          log(`   • ${ta.nombre || ta.email} (${ta.email})`, 'yellow');
        });
        log('');
      }

      // TeamMembers sin Xalenge asignado
      const unassignedTeamMembers = data.teamMembers?.filter(tm => !tm.xalenge) || [];
      if (unassignedTeamMembers.length > 0) {
        log('👥 TEAM MEMBERS SIN XALENGE ASIGNADO:', 'magenta');
        unassignedTeamMembers.forEach((tm) => {
          log(`   • ${tm.nombre} (${tm.email}) - Estado: ${tm.status}`, 'yellow');
        });
        log('');
      }
    } else {
      log('⚠️  No se pudo obtener la lista completa de usuarios', 'yellow');
      log('   Intentando método alternativo...\n', 'yellow');
      
      // Fallback: solo organizaciones
      const orgsRes = await makeRequestWithAuth('GET', '/api/organizaciones', token);
      if (orgsRes.status === 200 && orgsRes.data.organizaciones) {
        log('🏢 ORGANIZACIONES:', 'magenta');
        orgsRes.data.organizaciones.forEach((org, index) => {
          log(`\n   ${index + 1}. ${org.nombre}`, 'cyan');
          log(`      ID: ${org._id}`, 'yellow');
          log(`      OrgAdmin: ${org.orgAdmin?.email || org.orgAdmin?.nombre || 'N/A'}`, 'yellow');
        });
        log('');
      }
    }

    log('='.repeat(60), 'blue');
    log('\n✅ Listado completado\n', 'green');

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
listUsers();

