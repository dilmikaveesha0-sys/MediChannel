import type { Metadata } from "next";
import { Brygada_1918, Poppins, Urbanist } from "next/font/google";
import "./globals.css";

const brygada = Brygada_1918({
  variable: "--font-brygada",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "MediChannel | Lanka Care Hospital Channelling System",
  description:
    "Calm, secure, real-time hospital channelling, live queue tracking, and encrypted online consultations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${brygada.variable} ${poppins.variable} ${urbanist.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#EEF0E4] text-[#28311F]">
        {children}
      </body>
    </html>
  );
}
