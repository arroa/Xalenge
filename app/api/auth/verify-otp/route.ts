import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import OTP from "@/lib/models/OTP";
import User from "@/lib/models/User";
import TeamMember from "@/lib/models/TeamMember";
import { generateToken } from "@/lib/utils/auth";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email y código son requeridos" },
        { status: 400 }
      );
    }

    // Buscar OTP válido
    const otpRecord = await OTP.findOne({
      email: email.toLowerCase(),
      code,
      used: false,
      expiresAt: { $gt: new Date() }, // No expirado
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: "Código inválido o expirado" },
        { status: 401 }
      );
    }

    // Marcar OTP como usado
    await OTP.updateOne({ _id: otpRecord._id }, { used: true });

    // Determinar el usuario y su rol (solo SuperAdmin tiene role)
    let userId: string;
    let userRole: "superadmin" | undefined = undefined;

    const isSuperAdminEmail = email.toLowerCase() === process.env.SUPERADMIN_EMAIL?.toLowerCase();

    if (isSuperAdminEmail) {
      // SuperAdmin: crear o obtener usuario con role
      let user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        user = await User.create({
          email: email.toLowerCase(),
          nombre: "Super Admin",
          role: "superadmin",
        });
      } else if (!user.role) {
        // Si existe pero no tiene role, asignarlo
        user.role = "superadmin";
        await user.save();
      }
      userId = user._id.toString();
      userRole = "superadmin";
    } else {
      // Buscar como User primero
      let user = await User.findOne({ email: email.toLowerCase() });
      if (user) {
        userId = user._id.toString();
        // Solo SuperAdmin tiene role, los demás no
        userRole = user.role || undefined;
      } else {
        // Buscar como TeamMember
        const teamMember = await TeamMember.findOne({
          email: email.toLowerCase(),
          status: "Invitado",
        });
        if (!teamMember) {
          return NextResponse.json(
            { error: "Usuario no encontrado" },
            { status: 404 }
          );
        }
        // Crear User para el TeamMember si no existe
        user = await User.create({
          email: email.toLowerCase(),
          nombre: teamMember.nombre,
        });
        userId = user._id.toString();
        // TeamMember no tiene role en User
      }
    }

    // Generar token JWT (solo incluir role si es SuperAdmin)
    const tokenPayload: any = {
      userId,
      email: email.toLowerCase(),
    };
    if (userRole === "superadmin") {
      tokenPayload.role = userRole;
    }

    const token = generateToken(tokenPayload);

    // Configurar cookie
    const cookieStore = await cookies();
    cookieStore.set("xalenge-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 días
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        email: email.toLowerCase(),
        role: userRole || undefined, // Solo SuperAdmin tiene role
      },
    });
  } catch (error) {
    console.error("Error en verify-otp:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


