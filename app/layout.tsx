import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/auth-context";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seamless Hotels and Apartments",
  description: "Guest feedback and staff management portal.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Header />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}