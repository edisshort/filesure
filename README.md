# FileSure — Company Story

Turns raw MCA corporate filings JSON into a clear, interactive company story that business owners, CAs, and lawyers can understand in under a minute.

## Features
- **60-Second Executive Story**: Dynamic plain-English summary, key financial KPIs, capital/funding overview, and board snapshot.
- **Revenue & Profit Trajectory**: Interactive SVG chart and synced financial table with `₹ Lakhs` / `₹ Crores` normalization, explicit gaps for missing financial years, revision tracking, and an interactive toggle for suspected unit mislabeling (`Adjusted` vs. `As Filed`).
- **Data Quality & Audit Report**: Automatically detects and explains data problems hidden in the filings (mixed units, suspected unit mislabeling, duplicates, non-standard dates, revised accounts, missing financial years, chronological paradoxes, and out-of-order entries) with jump-to-filing links.
- **Year-by-Year Timeline**: Chronologically sorted timeline with category filters, search, expandable raw JSON inspection, and pagination for long histories.
- **Resilient Input Handling**: Works dynamically with any company filings JSON via the **Load JSON** modal (file upload, paste, plus 1-click presets for Empty, Invalid, Partially Corrupted, and Very Long 21-year datasets).

## Local Development
```bash
npm install
npm run dev
```

## Testing & Production Build
```bash
npm test
npm run build
```

## AI Chats
Full, unedited AI conversation exports for this project are stored in the `ai-chats/` folder.
