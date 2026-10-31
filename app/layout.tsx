import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clarity — Your money. A clearer picture.",
  description: "A simpler perspective on everyday spending. Explore a personal finance tracker designed around rupees, useful categories, and clear monthly summaries.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
