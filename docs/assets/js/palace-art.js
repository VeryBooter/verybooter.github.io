// Original vector ornaments drawn from the supplied architectural references.
const cloud = '<path d="M-32 7q-10-15 5-21 11-5 16 7 7-24 23-13 10 7 2 18 25-9 23 7-3 13-23 7H-20q-22 0-12-5Z"/>';
const dragon = `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <path d="M30 202C-5 165 94 160 72 128S4 118 28 87s76-15 58-47" stroke-width="17"/>
  <path d="M30 202C-5 165 94 160 72 128S4 118 28 87s76-15 58-47" stroke="#685239" stroke-width="1.7"/>
  <path d="M75 44l-5-20 12 8 10-19 6 23 14-7-5 22-13 8-19-15Z" fill="currentColor" stroke-width="2"/>
  <path d="M79 32l-11-13 6-9m25 21 12-18-5-9M79 46q-29-23-41-4m60 7q27-8 30 5M55 90l-28-11-10 6m12-6-1-11m39 61 32 8 8-8m-8 8 8 7M35 171l-26 7-3 13m3-13-12-3" stroke-width="3"/>
  <circle cx="86" cy="39" r="2.3" fill="#20251f" stroke="none"/>
  ${Array.from({ length: 18 }, (_, i) => `<path d="M${36 + Math.sin(i * 0.75) * 22} ${60 + i * 7}q6 7 12 0" stroke-width="1"/>`).join("")}
  <path d="M28 200l13 13-3-14 14 2-16-14" stroke-width="3"/>
</g>`;
const svg = (body, width, height) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
export const columnArtwork = svg(`
  <defs><pattern id="scales" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 12Q6 0 12 12T24 12M-12 24Q-6 12 0 24T24 24" fill="none" stroke="#b28b43" stroke-width=".7"/></pattern></defs>
  <rect width="512" height="1024" fill="#92713b"/><rect width="512" height="1024" fill="url(#scales)"/>
  ${Array.from({length: 4}, (_, i) => `<g transform="translate(${i % 2 * 250 + 25} ${Math.floor(i / 2) * 490 + 18}) scale(1.8)" color="#dbc481">${dragon}</g>`).join("")}
  ${Array.from({length: 14}, (_, i) => `<g transform="translate(${45 + i % 3 * 165} ${60 + i * 67}) scale(.7)" fill="none" stroke="#e4cc8b" stroke-width="1.5">${cloud}</g>`).join("")}
`, 512, 1024);
export const ceilingArtwork = svg(`
  <rect width="512" height="512" fill="#214c45"/>
  <path d="M8 8H504V504H8ZM25 25H487V487H25ZM50 50H462V462H50Z" fill="none" stroke="#b59a56" stroke-width="5"/>
  <path d="M44 44L128 44 44 128ZM468 44H384L468 128ZM44 468V384L128 468ZM468 468H384L468 384Z" fill="#8b4633" stroke="#c0a161" stroke-width="3"/>
  <circle cx="256" cy="256" r="153" fill="#163d3b" stroke="#c3a364" stroke-width="6"/>
  <circle cx="256" cy="256" r="139" fill="none" stroke="#937a46" stroke-width="2"/>
  ${Array.from({length: 12}, (_, i) => `<g transform="translate(256 256) rotate(${i * 30})"><path d="M0-116q36 33 0 74-36-41 0-74Z" fill="#93783f" stroke="#d5bb77" stroke-width="2"/></g>`).join("")}
  <g transform="translate(205 152) scale(.85)" color="#dfc17b">${dragon}</g>
  ${[[80,80],[432,80],[80,432],[432,432]].map(([x,y])=>`<g transform="translate(${x} ${y}) scale(.5)" fill="none" stroke="#d9ba75" stroke-width="3">${cloud}</g>`).join("")}
`, 512, 512);
export const beamArtwork = svg(`
  <rect width="1024" height="160" fill="#1b423c"/>
  <path d="M4 4H1020V156H4ZM14 14H1010V146H14ZM190 25H834L880 80 834 135H190L144 80Z" fill="none" stroke="#b79d5e" stroke-width="4"/>
  ${Array.from({length: 8}, (_, i)=>`<g transform="translate(${60+i*130} 80)" fill="none" stroke="#bea065" stroke-width="2">${cloud}</g>`).join("")}
  <g transform="translate(325 30) rotate(-90 50 50) scale(.48)" color="#d6b872">${dragon}</g>
  <g transform="translate(700 30) rotate(90 50 50) scale(.48)" color="#d6b872">${dragon}</g>
`, 1024, 160);
