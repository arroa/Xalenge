import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/contexts/ToastContext";
import { OrganizationColorProvider } from "@/contexts/OrganizationColorContext";

export const metadata: Metadata = {
  title: "Xalenge",
  description: "Valora comportamientos destacados de compañeros de trabajo",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <ToastProvider>
          <OrganizationColorProvider>{children}</OrganizationColorProvider>
        </ToastProvider>
      </body>
    </html>
  );
}


