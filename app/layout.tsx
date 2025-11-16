import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { BackgroundBeamsWithCollision } from "@/components/BackgroundBeamsWithCollision";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark h-full">
      <body
        className={`${inter.className} antialiased relative overflow-x-hidden h-full`}
      >
        {/* Background that stretches infinitely */}
        <BackgroundBeamsWithCollision children={undefined} />

        {/* Main content wrapper with min-h-screen */}
        <div className="relative z-10 min-h-screen">{children}</div>
        <Toaster/>
      </body>
    </html>
  );
}
