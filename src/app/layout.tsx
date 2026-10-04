import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layouts/Header";

export const metadata: Metadata = {
  title: "BookStore",
  description: "Simple Bookstore ui",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full min-w-full flex flex-col">
        <Header />
        {children}
      </body>
    </html>
  );
}
