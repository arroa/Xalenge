/**
 * ENDPOINT DE TESTING - Solo disponible en desarrollo
 * Obtiene el OTP más reciente para un email sin necesidad de recibirlo por email
 */
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import OTP from "@/lib/models/OTP";
import { isDevelopment, isTestMode } from "@/lib/config";

export async function GET(request: NextRequest) {
  // Solo disponible en desarrollo o test mode
  if (!isDevelopment && !isTestMode) {
    return NextResponse.json(
      { error: "Este endpoint solo está disponible en modo desarrollo" },
      { status: 403 }
    );
  }

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        { error: "Email es requerido" },
        { status: 400 }
      );
    }

    // Buscar el OTP más reciente no usado y no expirado
    const otp = await OTP.findOne({
      email: email.toLowerCase(),
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otp) {
      return NextResponse.json(
        { error: "No hay OTP válido para este email. Solicita uno primero." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      email: otp.email,
      code: otp.code,
      expiresAt: otp.expiresAt,
      createdAt: otp.createdAt,
    });
  } catch (error) {
    console.error("Error obteniendo OTP:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


