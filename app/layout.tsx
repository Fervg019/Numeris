import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const display = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "numeris · O Level Mathematics 4024",
  description:
    "Cambridge O Level Mathematics 4024 topical question bank: Paper 1 and Paper 2 topics set as vector exam sheets, with the official mark scheme held back until the work is done.",
  applicationName: "numeris",
  openGraph: {
    title: "numeris · O Level Mathematics 4024",
    description:
      "Paper 1 and Paper 2 topics as vector exam sheets, with the mark scheme held back until the work is done.",
    type: "website",
    siteName: "numeris",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4efe4",
};

const themeBoot = `try{var l=localStorage.getItem('numeris.level');if(l)document.documentElement.dataset.theme=l;}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="o"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
