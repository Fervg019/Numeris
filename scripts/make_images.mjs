// Builds the share image and the app icons from SVG with sharp.
// Needs the Newsreader and Geist font files in /tmp/ogfonts (see comments in the chat).
// Run: FONTCONFIG_FILE=/tmp/ogfonts/fonts.conf node scripts/make_images.mjs
import sharp from "sharp";

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glowA" cx="16%" cy="18%" r="60%">
      <stop offset="0%" stop-color="#1d4b39" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#1d4b39" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="88%" cy="80%" r="55%">
      <stop offset="0%" stop-color="#a8492a" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#a8492a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#f4efe4"/>
  <rect width="1200" height="630" fill="url(#glowA)"/>
  <rect width="1200" height="630" fill="url(#glowB)"/>
  <g stroke="#e9e1d1" stroke-width="1" opacity="0.8">
    <line x1="0" y1="486" x2="1200" y2="486"/>
    <line x1="0" y1="532" x2="1200" y2="532"/>
    <line x1="0" y1="578" x2="1200" y2="578"/>
  </g>
  <rect x="64" y="58" width="1072" height="2" fill="#1a1813" opacity="0.85"/>

  <text x="64" y="118" font-family="Newsreader" font-size="46" font-weight="500" fill="#1a1813" letter-spacing="-0.5">numeris</text>
  <text x="228" y="116" font-family="Geist" font-size="15" fill="#6f6857" letter-spacing="3.2">MATHEMATICS</text>

  <rect x="850" y="88" width="286" height="40" rx="20" fill="#e3ece5" stroke="#9bb8a8" stroke-width="1"/>
  <text x="993" y="114" text-anchor="middle" font-family="Geist" font-size="15" fill="#1d4b39" letter-spacing="2.2">O LEVEL · FREE · LIVE NOW</text>

  <text x="58" y="286" font-family="Newsreader" font-size="112" fill="#1a1813" letter-spacing="-4">From O Level</text>
  <text x="58" y="400" font-family="Newsreader" font-size="112" fill="#1a1813" letter-spacing="-4">to <tspan font-family="Newsreader" font-style="italic" font-weight="400" fill="#1d4b39">Further.</tspan></text>
  <rect x="470" y="418" width="350" height="7" rx="3.5" fill="#a8492a" opacity="0.8"/>

  <text x="64" y="478" font-family="Geist" font-size="27" fill="#6e6756" letter-spacing="-0.2">Exam-style questions with hints, worked answers and mistake retries.</text>

  <text x="64" y="566" font-family="Geist" font-size="21" fill="#1d4b39" letter-spacing="0.2">1,506 questions · 22 topics · Cambridge 4024</text>
  <text x="1136" y="566" text-anchor="end" font-family="Geist" font-size="17" fill="#6f6857" letter-spacing="2.4">NUMERIS</text>
</svg>`;

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#f4efe4"/>
  <rect x="48" y="48" width="416" height="416" rx="40" fill="none" stroke="#d9cfba" stroke-width="6"/>
  <text x="256" y="348" text-anchor="middle" font-family="Newsreader" font-style="italic" font-size="300" fill="#1a1813">a</text>
  <rect x="160" y="386" width="192" height="12" rx="6" fill="#a8492a" opacity="0.85"/>
</svg>`;

await sharp(Buffer.from(ogSvg)).png().toFile("public/og.png");
await sharp(Buffer.from(iconSvg)).resize(512, 512).png().toFile("app/icon.png");
await sharp(Buffer.from(iconSvg)).resize(180, 180).png().toFile("app/apple-icon.png");
console.log("images written");
