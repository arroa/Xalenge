import { NextRequest, NextResponse } from "next/server";
import { CloudinaryService } from "@/lib/services/CloudinaryService";
import { getAuthUser } from "@/lib/middleware/auth";

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No se proporcionó archivo" },
        { status: 400 }
      );
    }

    // Convertir File a Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Subir a Cloudinary
    const result = await CloudinaryService.uploadImage(
      buffer,
      "xalenge/comportamientos"
    );

    return NextResponse.json({ url: result.url, publicId: result.publicId });
  } catch (error) {
    console.error("Error subiendo archivo:", error);
    return NextResponse.json(
      { error: "Error al subir el archivo" },
      { status: 500 }
    );
  }
}


