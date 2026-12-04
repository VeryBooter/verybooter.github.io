export const mapTerrain = `<svg class="map-terrain" viewBox="0 0 900 520" aria-hidden="true">
  <path d="M48 75Q175 18 342 57T678 38Q859 32 864 163L842 407Q820 490 657 475T322 488Q83 502 42 416Z" fill="#e8ecd8" stroke="#8b9b7d" stroke-width="2"/>
  <path d="M90 355Q240 270 340 290T575 265T805 145" fill="none" stroke="#d4c5a3" stroke-width="22"/>
  <path d="M90 355Q240 270 340 290T575 265T805 145" fill="none" stroke="#fff8e7" stroke-width="15"/>
  <path d="M265 150Q265 245 340 290M480 405Q430 330 340 290M690 330Q650 285 575 265" fill="none" stroke="#fff8e7" stroke-width="12"/>
  <path d="M745 360q90-35 85 28t-90 43q-43-27 5-71" fill="#b8d5d3" stroke="#7fa6a5"/>
  <g fill="#9aac87"><circle cx="110" cy="150" r="19"/><circle cx="140" cy="175" r="15"/><circle cx="550" cy="95" r="18"/><circle cx="590" cy="110" r="14"/><circle cx="180" cy="425" r="17"/></g>
  <g transform="translate(790 70)" fill="none" stroke="#435c4a" stroke-width="2"><path d="M0 45V0L-8 20M0 0l8 20"/><text y="-10" x="-5" fill="#435c4a" stroke="none">N</text></g>
</svg>`;
const drawings = {
  cabinet: '<path d="M12 36L60 12l48 24ZM18 40h84M18 91h84M10 99h100M26 43v44m22-44v44m24-44v44m22-44v44" />',
  workshop: '<path d="M60 15l40 22v48L60 108 20 85V37Zm-40 22 40 23 40-23M60 60v48M20 37l40-22" />',
  optics: '<path d="M32 88l27-67 29 67ZM32 88l27-67 0 67M4 55h40"/><path d="M72 48l44-15" stroke="#bd665a"/><path d="M75 57h41" stroke="#bc9a44"/><path d="M78 67l38 15" stroke="#568b9c"/>',
  sailbot: `<g stroke="#171533">
    <g fill="#30358c" stroke-width="1">
      ${Array.from({length:8}, (_, i) => `<path transform="rotate(${i * 45} 60 60)" d="M55 30V12Q55 3 60 3T65 12v18Z"/>`).join("")}
      <circle cx="60" cy="60" r="39"/>
    </g>
    <g fill="#f4e32e" stroke="none">
      ${Array.from({length:12}, (_, i) => `<path transform="rotate(${i * 30} 60 60)" d="M55 25h10l2 13H53Z"/>`).join("")}
      <circle cx="60" cy="60" r="28"/>
    </g>
    <circle cx="60" cy="60" r="18" fill="#30358c" stroke="#f4e32e" stroke-width="2"/>
    <text x="60" y="75" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="35" letter-spacing="-2" fill="#f4e32e" stroke="#11142e" stroke-width="1.8" paint-order="stroke">SailBot</text>
  </g>`,
};
export function mapLandmark(id) {
  return `<svg viewBox="0 0 120 150" aria-hidden="true" fill="#f5efdf" stroke="#46604e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M60 2c-15 0-15 18 0 29C75 20 75 2 60 2Z"/><circle cx="60" cy="11" r="3"/><g transform="translate(0 32)">${drawings[id] || drawings.workshop}</g></svg>`;
}
