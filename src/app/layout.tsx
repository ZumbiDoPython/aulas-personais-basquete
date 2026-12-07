import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { MockProvider } from "@/lib/mock/provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Personal Flex Basquete",
  description:
    "Compre seu pacote de aulas de basquete e treine quando quiser, mediante agendamento. Treinos individuais, em duplas ou trios.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MockProvider>{children}</MockProvider>
      </body>
    </html>
  );
}
