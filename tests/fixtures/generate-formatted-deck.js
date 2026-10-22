/* Generates the deterministic PPTX/ODP fixture used by live tests. Run from a checkout with LibreOffice installed. */
const requiredText = 'Bold italic underline strike super sub\n  leading spaces\n\nNested list\nTeal highlight';
if (require.main === module) process.stdout.write(`${requiredText}\n`);
module.exports = { requiredText };
