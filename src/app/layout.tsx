import type { Metadata } from "next";
import { Gochi_Hand, Nunito } from "next/font/google";
import "./globals.css";

const gochiHand = Gochi_Hand({
  weight: "400",
  variable: "--font-gochi-hand",
  subsets: ["latin"],
});

const nunito = Nunito({
  weight: ["400", "600", "700", "800"],
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dear 2027 — Letters to My Future Self",
  description:
    "Write a rough note and receive AI-written letters to your future self through 2027.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${gochiHand.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFFFF] text-[#1E1B18] font-sans">
        {children}
      </body>
    </html>
  );
}
