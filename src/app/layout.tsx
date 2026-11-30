import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Job Station | OpenLab", description: "Meet your next great hire through AI-powered talent discovery and structured interviews." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
