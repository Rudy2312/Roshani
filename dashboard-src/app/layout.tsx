import type { Metadata } from "next";
import "./globals.css";
import { LmsProvider } from "@/lib/lms-store";

export const metadata: Metadata = {
  title: "Roshani Technologies | LMS Dashboard",
  description:
    "Student, Faculty, and Admin LMS Dashboards for Roshani Technologies Pvt. Ltd.",
  icons: {
    icon: "/dashboard/roshani-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">
        <LmsProvider>{children}</LmsProvider>
      </body>
    </html>
  );
}
