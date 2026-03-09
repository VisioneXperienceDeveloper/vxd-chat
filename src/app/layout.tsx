import type { Metadata } from "next";
import "./globals.css";
import 'highlight.js/styles/github-dark.css';

export const metadata: Metadata = {
  title: "VXD Chat - Gemini & Open Source AI",
  description: "An advanced conversational AI chat with Gemini and open-source AI support.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
