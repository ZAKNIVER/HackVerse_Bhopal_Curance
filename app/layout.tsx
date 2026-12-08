import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CURANCE // BHOPAL — Real-Time Civic Dispatch",
  description:
    "Curance: Real-time civic emergency and municipal dispatch platform for Bhopal. Multimodal hazard intake, Curance AI triage, and 3D crew routing.",
};

export const viewport: Viewport = {
  themeColor: "#081116",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#081116] text-[#F4F1EA] antialiased selection:bg-[#F5C451]/30 selection:text-[#F4F1EA]">
        {children}
      </body>
    </html>
  );
}
