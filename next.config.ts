import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Configurar el directorio raíz del proyecto para evitar warnings
  // cuando hay múltiples package-lock.json en el sistema
  outputFileTracingRoot: path.join(__dirname),
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;


