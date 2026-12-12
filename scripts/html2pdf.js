/**
 * Render a resume HTML file to a PDF using headless Chromium (via Playwright).
 * Usage: node html2pdf.js <input.html> <output.pdf>
 * Runs on the host so the exported PDF matches the on-screen preview exactly.
 */
const fs = require('fs');
const { chromium } = require('/home/hyluminix/frontend/node_modules/playwright');

const [htmlPath, pdfPath] = process.argv.slice(2);
if (!htmlPath || !pdfPath) {
  console.error('Usage: node html2pdf.js <input.html> <output.pdf>');
  process.exit(1);
}

(async () => {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error('HTML2PDF error: ' + e.message);
  process.exit(1);
});