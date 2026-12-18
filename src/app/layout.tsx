import type { Metadata } from "next";
import Script from "next/script";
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
      suppressHydrationWarning
    >
      <head>
        <Script
          id="bookstore-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(() => {
              const key = 'bookstore_theme';
              try {
                const stored = localStorage.getItem(key);
                const dark = stored === 'dark' || (stored !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
                document.documentElement.classList.toggle('dark', dark);
              } catch (error) {
                console.error('Unable to restore the saved BookStore theme.', error);
              }
            })();`,
          }}
        />
      </head>
      <body className="min-h-full min-w-full flex flex-col">
        <Header />
        {children}
      </body>
    </html>
  );
}
