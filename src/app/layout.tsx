import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Job Station | OpenLab", description: "AI-assisted talent discovery and interview coordination." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
