# CIN & LLPIN Decoder

**Live link:** https://cinchecker-smoky.vercel.app/

A page for CAs, lawyers and business owners to check many company (CIN) and LLP (LLPIN) numbers at once and see what each one says.

## Features
- Paste numbers or upload a CSV
- Shows company or LLP, listing status, state, year and company type
- Explains what is wrong with an invalid number and suggests fixes for common slips
- Card and table views, filters, search, copy and CSV download
- Works on phones and laptops; nothing is uploaded to a server

## What was checked
Claude ran 32 CINs from published company records through the decoder and all were accepted. LLPIN rules were tested with made-up numbers only. Screen sizes were checked in Chrome, not on a physical phone.

## Run it
Open `index.html` in a browser. There is no build step or server.

## Formats
- CIN: 21 characters: listing (L/U), industry (5 digits), state or RoC (2 letters), year (4 digits), company type (3 letters), registration number (6 digits).
- LLPIN: 3 letters, a hyphen, 4 digits. It carries no state or year.

## Sources
These are published references, not an official MCA table.
- https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
- https://legaljini.com/tools/cin-search/
- https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/

## Limits and next steps
- "Valid" means correctly formed, not that the company exists. Check on https://www.mca.gov.in
- Sources disagree on the Chhattisgarh code (CT or CG; the page accepts CT) and on the meaning of `FLC`.
- The industry code is only checked for being 5 digits.
- CSV upload does not read .xlsx files.
- Next: verify the code lists against official MCA data.
