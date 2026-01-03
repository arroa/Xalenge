"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
}

interface OrganizationColorContextType {
  colorPalette: ColorPalette | null;
  setColorPalette: (palette: ColorPalette | null) => void;
}

const OrganizationColorContext = createContext<OrganizationColorContextType | undefined>(undefined);

export function OrganizationColorProvider({ children }: { children: ReactNode }) {
  const [colorPalette, setColorPalette] = useState<ColorPalette | null>(null);

  return (
    <OrganizationColorContext.Provider value={{ colorPalette, setColorPalette }}>
      {children}
    </OrganizationColorContext.Provider>
  );
}

export function useOrganizationColors() {
  const context = useContext(OrganizationColorContext);
  if (context === undefined) {
    throw new Error("useOrganizationColors must be used within an OrganizationColorProvider");
  }
  return context;
}

