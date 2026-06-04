import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark h-full">
      <body
        className="min-h-screen overflow-x-hidden bg-gradient-to-b from-neutral-950 to-neutral-800 antialiased"
      >
        <div className="min-h-screen">{children}</div>
        <Toaster/>
      </body>
    </html>
  );
}
