import type { ReactNode } from "react";

export const metadata = {
  title: "Asadbek",
  description: "Savdo markazi onlayn portali",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz">
      <body>{children}</body>
    </html>
  );
}
