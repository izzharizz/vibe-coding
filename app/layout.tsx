import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luma — A little more in the moment",
  description: "A photo-sharing community for the moments worth keeping.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
