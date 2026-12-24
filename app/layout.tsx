import type { Metadata } from "next";
import {
  Atkinson_Hyperlegible,
  Inter,
  JetBrains_Mono,
  Newsreader,
  STIX_Two_Text,
} from "next/font/google";
import { Motion } from "@/components/Motion";
import { Sound } from "@/components/Sound";
import "./globals.css";
import "./practice.css";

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

const nxSans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-nx",
  display: "swap",
});

const nxMath = STIX_Two_Text({
  subsets: ["latin"],
  style: ["normal"],
  weight: ["400", "700"],
  variable: "--font-nx-math",
  display: "swap",
});

export const metadata: Metadata = {
  title: "numeris · Mathematics from O Level to Further Maths",
  description:
    "numeris connects O Level Mathematics to Add Maths, A Level Mathematics and A Level Further Maths. O Level is live now; the higher levels are in progress.",
  applicationName: "numeris",
  openGraph: {
    title: "numeris · Mathematics from O Level to Further Maths",
    description:
      "One calm place to practise maths from O Level up to Further Maths. O Level is live now; the higher levels are in progress.",
    type: "website",
    siteName: "numeris",
  },
};

const themeBoot = `try{var d=document.documentElement,l=localStorage.getItem('numeris.level');if(l)d.dataset.theme=l;var dark=localStorage.getItem('numeris.mode')==='dark';if(dark)d.dataset.mode='dark';var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m);}m.setAttribute('content',dark?'#13140f':'#f4efe4');}catch(e){}try{var d=document.documentElement;d.classList.add('motion-pending');var go=function(){requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.remove('motion-pending');d.classList.add('motion-ready');});});};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="o"
      className={`${display.variable} ${body.variable} ${mono.variable} ${nxSans.variable} ${nxMath.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body suppressHydrationWarning>
        <Motion />
        <Sound />
        {children}
      </body>
    </html>
  );
}
