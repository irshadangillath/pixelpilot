import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PixelPilot — Website experience audits",
  description: "A thoughtful first-pass design and accessibility audit for your website."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}