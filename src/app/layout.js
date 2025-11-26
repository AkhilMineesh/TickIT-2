import { DM_Sans } from "next/font/google";
import "./globals.css";
import { emailService } from "@/services/email-pipeline.service";

const dm_sans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata = {
  title: "POWERGRID TickIT: Next Generation IT Support",
  description: "IT Support Platform for POWERGRID",
  icons: {
    icon: "/image.png", // Use existing profile.png as favicon temporarily
  },
};

// if (typeof window === 'undefined') {
//   emailService.startEmailWatcher()
// }

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${dm_sans.className} bg-white text-black w-full overflow-x-hidden antialiased pt-4 pb-4 md:pt-0`}
      >
        <main>{children}</main>
      </body>
    </html>
  );
}
