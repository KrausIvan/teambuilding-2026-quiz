import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

/* Zalando Sans — základní písmo pro veškerou komunikaci.
   Variabilní řez: wdth 75–125, wght 200–900 (OFL, viz ZalandoSans-OFL.txt). */
const zalandoSans = localFont({
  src: "../fonts/ZalandoSans.ttf",
  weight: "200 900",
  variable: "--font-zalando-sans",
  display: "swap",
});

/* Staff Wide Bold — titulkové písmo značky, ze kterého vychází i logotyp.
   Webová licence R-Typography dovoluje POUZE dodané woff/woff2 soubory;
   font se nesmí konvertovat do jiného formátu ani upravovat a platí pro
   jednu doménu (viz StaffWide-WebLicense.txt). Slovní značku z písma
   nesázíme — používá se originální logo v public/images/brand/. */
const staffWide = localFont({
  src: "../fonts/StaffWide-Bold.woff2",
  weight: "700",
  style: "normal",
  variable: "--font-staff-wide",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SMWORKS RISKuj",
  description: "Teambuildingová game-show ve stylu Riskuj",
};

export const viewport: Viewport = {
  themeColor: "#131313",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="cs"
      className={`${zalandoSans.variable} ${staffWide.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
