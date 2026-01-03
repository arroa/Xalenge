/**
 * ☁️ SERVICIO DE CLOUDINARY - XALENGE
 */

import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export class CloudinaryService {
  /**
   * Sube una imagen y retorna la URL
   */
  static async uploadImage(
    file: Buffer | string,
    folder: string = "xalenge/comportamientos"
  ): Promise<{ url: string; publicId: string }> {
    try {
      const result = await cloudinary.uploader.upload(file as string, {
        folder,
        resource_type: "image",
        transformation: [
          { width: 200, height: 200, crop: "fill" },
          { quality: "auto" },
        ],
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
      };
    } catch (error) {
      console.error("❌ Error subiendo imagen a Cloudinary:", error);
      throw new Error("Error al subir la imagen");
    }
  }

  /**
   * Elimina una imagen por su public_id
   */
  static async deleteImage(publicId: string): Promise<boolean> {
    try {
      await cloudinary.uploader.destroy(publicId);
      return true;
    } catch (error) {
      console.error("❌ Error eliminando imagen de Cloudinary:", error);
      return false;
    }
  }
}


