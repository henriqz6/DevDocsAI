import type { Metadata } from "next";
import "./globals.css";
import "./overrides.css";

export const metadata: Metadata = { title: "DevDocs AI", description: "Conhecimento interno com respostas rastreáveis" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
