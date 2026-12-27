import taranginiData from '../data/filings.json';

export interface DataPreset {
  id: string;
  label: string;
  description: string;
  badge: string;
  json: string;
}

function generateVeryLongDataset(): string {
  const directors = [
    'Rajeshwari Subramanian',
    'Vikramaditya Deshmukh',
    'Ananya Chatterjee',
    'Siddharth Malhotra',
    'Kavitha Krishnan',
    'Pranav Kulkarni',
    'Neha Agarwal',
    'Devendra Pratap Singh',
    'Meenakshi Sundaram',
    'Harshvardhan Joshi',
    'Priyanka Nair',
    'Rohan Deshpande',
  ];

  const filings: Record<string, unknown>[] = [
    {
      id: 'L1001',
      form: 'Incorporation',
      filed: '2004-04-14',
      financial_year: null,
      directors: directors.slice(0, 6),
      capital_inr: 2500000,
    },
  ];

  let idCounter = 1010;
  let revenueLakhs = 42;
  let shareholders = 6;

  for (let yr = 2004; yr <= 2024; yr++) {
    const fy = `${yr}-${String((yr + 1) % 100).padStart(2, '0')}`;
    const nextYr = yr + 1;

    // Intentionally skip 2013-14 to test missing year handling
    if (yr !== 2013) {
      revenueLakhs = Number((revenueLakhs * (yr === 2020 ? 0.88 : 1.18)).toFixed(1));
      const profitLakhs = Number((revenueLakhs * (yr === 2020 ? -0.04 : 0.095)).toFixed(1));

      if (yr === 2004 || yr === 2005) {
        filings.push({
          id: `L${idCounter++}`,
          form: 'Accounts',
          filed: `${nextYr}-10-25`,
          financial_year: fy,
          unit: 'rupees',
          revenue: Math.round(revenueLakhs * 100000),
          profit: Math.round(profitLakhs * 100000),
        });
      } else if (yr >= 2018) {
        filings.push({
          id: `L${idCounter++}`,
          form: 'Accounts',
          filed: `${nextYr}-10-28`,
          financial_year: fy,
          unit: 'crores',
          revenue: Number((revenueLakhs / 100).toFixed(2)),
          profit: Number((profitLakhs / 100).toFixed(2)),
        });
      } else {
        filings.push({
          id: `L${idCounter++}`,
          form: 'Accounts',
          filed: `${nextYr}-10-26`,
          financial_year: fy,
          unit: 'lakhs',
          revenue: revenueLakhs,
          profit: profitLakhs,
        });
      }
    }

    filings.push({
      id: `L${idCounter++}`,
      form: 'Annual return',
      filed: `${nextYr}-11-24`,
      financial_year: fy,
      shareholders,
    });

    if (yr % 3 === 0) {
      shareholders += 3;
      filings.push({
        id: `L${idCounter++}`,
        form: 'Share allotment',
        filed: `${yr}-08-18`,
        financial_year: null,
        shares: 25000,
        raised_inr: 15000000,
      });
    }

    if (yr % 4 === 0 && directors.length > 0) {
      const idx = Math.floor((yr - 2004) / 4) % 6;
      filings.push({
        id: `L${idCounter++}`,
        form: 'Director joined',
        filed: `${yr}-06-10`,
        financial_year: null,
        name: directors[(6 + idx) % directors.length],
      });
    }

    if (yr % 5 === 0) {
      filings.push({
        id: `L${idCounter++}`,
        form: 'Loan registered',
        filed: `${yr}-03-12`,
        financial_year: null,
        lender: `National Industrial Bank Series ${yr}`,
        amount_inr: 35000000,
      });
      filings.push({
        id: `L${idCounter++}`,
        form: 'Loan repaid',
        filed: `${yr + 2}-09-30`,
        financial_year: null,
        lender: `National Industrial Bank Series ${yr}`,
        amount_inr: 35000000,
      });
    }

    // Add extra compliance filings to push past 100+ filings
    filings.push({
      id: `L${idCounter++}`,
      form: 'Board resolution',
      filed: `${yr}-05-15`,
      financial_year: null,
      note: `Approved annual operating budget, statutory auditor appointment, and working capital facility renewal for FY ${fy}.`,
    });
  }

  return JSON.stringify(
    {
      note: 'Synthetic stress-test company with 21 years of filings and 90+ records.',
      company:
        'Bharat Precision Industrial Corrugated Packaging, Logistics & Sustainable Supply Chain Solutions Private Limited',
      filings,
    },
    null,
    2
  );
}

export const DATA_PRESETS: DataPreset[] = [
  {
    id: 'tarangini',
    label: 'Tarangini Packaging (Default)',
    description: 'The official FileSure sample JSON with 19 filings and 8 hidden data issues.',
    badge: 'Sample',
    json: JSON.stringify(taranginiData, null, 2),
  },
  {
    id: 'empty',
    label: 'Empty Filings',
    description: 'Tests how the UI handles a company with zero filings.',
    badge: 'Edge Case',
    json: JSON.stringify(
      {
        company: 'Newly Registered Ventures Private Limited',
        filings: [],
      },
      null,
      2
    ),
  },
  {
    id: 'invalid-json',
    label: 'Broken / Invalid JSON',
    description: 'Malformed JSON syntax to verify graceful error diagnostics.',
    badge: 'Edge Case',
    json: `{
  "company": "Broken Syntax Corp",
  "filings": [
    { "id": "X101", "form": "Accounts", "revenue": 120.5,
  ]
}`,
  },
  {
    id: 'partial-invalid',
    label: 'Partially Corrupted Data',
    description: 'Mix of valid filings and malformed rows (bad dates, missing forms, non-numeric revenue).',
    badge: 'Edge Case',
    json: JSON.stringify(
      {
        company: 'Partial Data Systems Private Limited',
        filings: [
          {
            id: 'P101',
            form: 'Incorporation',
            filed: '2021-05-10',
            directors: ['Asha Verma'],
            capital_inr: 500000,
          },
          {
            id: 'P102',
            form: 'Accounts',
            filed: 'not-a-date',
            financial_year: '2021-22',
            unit: 'lakhs',
            revenue: 'one hundred',
            profit: 12,
          },
          null,
          {
            id: 'P103',
            form: 'Accounts',
            filed: '2023-10-20',
            financial_year: '2022-23',
            unit: 'lakhs',
            revenue: 145.5,
            profit: 18.2,
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'very-long',
    label: 'Very Long (84 Filings, 21 Years)',
    description: 'Long company name, 12 directors, 21 financial years, and 84 filings to test layout & pagination.',
    badge: 'Stress Test',
    json: generateVeryLongDataset(),
  },
];

export const DEFAULT_TARANGINI_JSON = DATA_PRESETS[0].json;
