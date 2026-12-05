// ÜRETİLMİŞ DOSYA — elle düzenlemeyin. Kaynak: paketler.json, üreten: plans.py (python3 build.py)
// Adlandırılmış dışa aktarım: yardımcı modül, Netlify tarafından işlev (default export) sanılmasın
export const PLAN_DATA = {
  "termsVersion": "2",
  "maxDevices": 3,
  "restoresPerDay": 5,
  "billableRefunds": 5,
  "free": {
    "write": 3,
    "import": 1,
    "analysis": 1
  },
  "freeCaps": {
    "write": 150,
    "import": 30,
    "analysis": 50
  },
  "plans": {
    "week": {
      "name": "Başlangıç",
      "amountTL": 59,
      "days": 7,
      "quota": {
        "tailor": 8,
        "write": 40,
        "import": 3
      },
      "profiles": 3,
      "commercial": false
    },
    "pro": {
      "name": "Pro",
      "amountTL": 149,
      "days": 30,
      "quota": {
        "tailor": 30,
        "write": 150,
        "import": 10
      },
      "profiles": 10,
      "commercial": false
    },
    "proplus": {
      "name": "İşletme",
      "amountTL": 499,
      "days": 30,
      "quota": {
        "tailor": 100,
        "write": 500,
        "import": 40
      },
      "profiles": 40,
      "commercial": true
    }
  }
};
