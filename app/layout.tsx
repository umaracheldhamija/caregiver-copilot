import type { Metadata, Viewport } from "next";
import BottomNav from "@/components/BottomNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Caregiver Copilot",
  description: "Voice notes to a neurology visit summary",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// The phone frame and bottom navigation, shared by all three screens.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="phone">
          <header className="app-header">
            <span className="app-name">Caregiver Copilot</span>
            <span className="patient">Mom · Parkinson&apos;s</span>
          </header>
          <main className="screen">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
