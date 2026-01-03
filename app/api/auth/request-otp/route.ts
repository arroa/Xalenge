import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import OTP from "@/lib/models/OTP";
import TeamMember from "@/lib/models/TeamMember";
import User from "@/lib/models/User";
import { EmailService } from "@/lib/services/EmailService";
import { generateOTP } from "@/lib/utils/auth";
import { isTestMode, TEST_OTP_CODE, logOTPInConsole } from "@/lib/config";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { email } = await request.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    // Verificar que el usuario existe (User, TeamMember o SuperAdmin)
    const emailLower = email.toLowerCase();
    const user = await User.findOne({ email: emailLower });
    const teamMember = await TeamMember.findOne({
      email: emailLower,
      status: "Invitado",
    });
    const isSuperAdminEmail = emailLower === process.env.SUPERADMIN_EMAIL?.toLowerCase();
    const isSuperAdminUser = user?.role === "superadmin";

    // Permitir acceso si:
    // 1. Es un User existente (cualquier role)
    // 2. Es un TeamMember con estado "Invitado"
    // 3. Es el SuperAdmin por email de env (aunque no exista como User todavía)
    // 4. Es un User con role "superadmin"
    if (!user && !teamMember && !isSuperAdminEmail && !isSuperAdminUser) {
      return NextResponse.json(
        { error: "No tienes acceso a la plataforma. Debes ser invitado primero." },
        { status: 403 }
      );
    }

    // Si es TeamMember, verificar que esté en estado "Invitado"
    if (teamMember && teamMember.status !== "Invitado") {
      return NextResponse.json(
        { error: "Tu cuenta no está activa. Contacta a tu administrador." },
        { status: 403 }
      );
    }

    // Generar OTP
    // En modo test, usar OTP fijo para facilitar testing automatizado
    const code = isTestMode ? TEST_OTP_CODE : generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 5); // Expira en 5 minutos

    // Invalidar OTPs anteriores del mismo email
    await OTP.updateMany(
      { email: email.toLowerCase(), used: false },
      { used: true }
    );

    // Guardar nuevo OTP
    await OTP.create({
      email: email.toLowerCase(),
      code,
      expiresAt,
      used: false,
    });

    // En modo test, enviar email pero redirigido al SUPERADMIN_EMAIL
    // En producción, enviar al destinatario original
    const emailService = new EmailService();
    const emailResult = await emailService.sendOTP(email.toLowerCase(), code);

    // Log en consola solo (NUNCA en respuesta por seguridad)
    if (logOTPInConsole) {
      console.log("🔑 OTP GENERADO:", {
        email: email.toLowerCase(),
        code: isTestMode ? `${code} (OTP fijo en modo test)` : code,
        expiresAt: expiresAt.toISOString(),
        mode: isTestMode 
          ? `TEST_MODE (email redirigido a ${process.env.SUPERADMIN_EMAIL || "SUPERADMIN_EMAIL"})` 
          : "producción",
      });
    }

    // Respuesta sin OTP (más seguro)
    const response: any = {
      success: true,
      message: isTestMode
        ? "OTP generado (modo test activo)"
        : emailResult.success
        ? "OTP enviado a tu email"
        : "OTP generado (revisa la consola del servidor)",
    };

    if (!emailResult.success && !isTestMode) {
      console.error("⚠️ Error al enviar email, pero OTP fue generado:", code);
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error en request-otp:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

