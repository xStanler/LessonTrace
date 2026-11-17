function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * A placeholder Certificate file for seeded data: a framed diploma-like image
 * showing the name, issuer and year, as an inline SVG data URI.
 */
export function certificatePlaceholder(
  name: string,
  issuer: string,
  year: number,
): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440">` +
    `<rect width="640" height="440" fill="#fbf8f1"/>` +
    `<rect x="18" y="18" width="604" height="404" fill="none" stroke="#b08d57" stroke-width="6"/>` +
    `<rect x="34" y="34" width="572" height="372" fill="none" stroke="#b08d57" stroke-width="1.5"/>` +
    `<text x="320" y="110" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="6" fill="#7a6136">CERTYFIKAT</text>` +
    `<text x="320" y="200" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="#2b2b2b">${escapeXml(name)}</text>` +
    `<text x="320" y="260" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" fill="#555">${escapeXml(issuer)}</text>` +
    `<text x="320" y="300" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" fill="#555">${String(year)}</text>` +
    `<circle cx="520" cy="350" r="34" fill="#c9a45c"/>` +
    `<text x="320" y="380" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#999">Przykładowy plik w wersji demonstracyjnej</text>` +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
