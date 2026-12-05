import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import Aurora from "@/components/Aurora";
import Onboarding from "@/components/Onboarding";
import Splash from "@/components/Splash";
import TabBar from "@/components/TabBar";
import UserSwitch from "@/components/UserSwitch";
import "./globals.css";

// Two fonts, two jobs: Bricolage for headlines, times and counts; DM Sans for sentences.
// next/font downloads them at build time and serves them from our own site.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: "Mandos",
  description: "All of your loved one’s care data in one place, read by an AI that learns their normal.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f3f6",
};

// The phone frame, background light and tab bar, shared by all three screens.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body>
        <div className="phone">
          <Aurora />
          <div className="scroll">
            <div className="status-bar" aria-hidden>
              <span>9:41</span>
              <span className="battery" />
            </div>
            <UserSwitch />
            {children}
          </div>
          <TabBar />
          <Onboarding />
          <Splash />
        </div>
      </body>
    </html>
  );
}
