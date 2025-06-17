import type { Metadata } from "next";
import { ThemeWrapper } from "./ThemeWrapper";

export const metadata: Metadata = {
  title: "Login Test Site",
  description: "Authentication demonstration website",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ThemeWrapper>
          {children}
        </ThemeWrapper>
      </body>
    </html>
  );
}
