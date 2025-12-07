import { Outfit } from "next/font/google";
import "./globals.css";
// Email service import removed - it's only used in API routes to avoid client-side bundling issues
// import { emailService } from "@/services/email-pipeline.service";
import { LanguageProviderWrapper } from "@/components/LanguageProviderWrapper";
// Initialize background services (GLPI poller, etc.)
import "@/lib/init-background-services";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["100", "200", "300"],
});

export const metadata = {
  title: "POWERGRID TickIT: Next Generation IT Support",
  description: "IT Support Platform for POWERGRID",
  icons: {
    icon: "/image.png",
  },
};

// if (typeof window === 'undefined') {
//   emailService.startEmailWatcher()
// }

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfit.className} bg-white text-black w-full overflow-x-hidden antialiased pt-4 md:pt-0`}
      >
        <LanguageProviderWrapper>
          <main>{children}</main>
        </LanguageProviderWrapper>
      </body>
    </html>
  );
}
