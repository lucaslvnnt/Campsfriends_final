const express = require('express');

const router = express.Router();

const COMPANIES = [
  { id: 'capfun', name: 'Capfun' },
  { id: 'flower', name: 'Flower Campings' },
  { id: 'camping-paradis', name: 'Camping Paradis' },
  { id: 'yelloh', name: 'Yelloh! Village' },
  { id: 'sandaya', name: 'Sandaya' }
];

const CAMPSITES_BY_COMPANY = {
  capfun: [
    'Camping Bel Air (Vendee)',
    'Camping Chateau de Galinee (Bretagne)',
    "Camping Mer et Soleil d'Oleron",
    'Camping Le Sagittaire (Drome)',
    'Camping Donjon de Lars (Vendee)'
  ],
  flower: [
    'Flower Camping Le Conleau (Bretagne)',
    "Flower Camping L'Abri-Cotier (Vendee)",
    'Flower Camping Les Biches (Vendee)',
    'Flower Camping Le Mas de Champel (Ardeche)',
    'Flower Camping La Plage (Bretagne)'
  ],
  'camping-paradis': [
    'Camping Paradis Les Pins (Mediterranee)',
    'Camping Paradis Le Grand Paris',
    'Camping Paradis Le Ruou (Provence)',
    'Camping Paradis Le Bois Simonet (Alpes)',
    'Camping Paradis La Pomme de Pin (Atlantique)'
  ],
  yelloh: [
    'Yelloh! Village Le Serignan Plage',
    'Yelloh! Village Les Ormes',
    'Yelloh! Village Le Ranolien',
    'Yelloh! Village La Pomme de Pin',
    'Yelloh! Village Le Brasilia'
  ],
  sandaya: [
    'Camping Sandaya Les Alicourts',
    'Camping Sandaya Domaine du Verdon',
    "Camping Sandaya L'Oree du Bois",
    "Camping Sandaya Riviera d'Azur",
    'Camping Sandaya Le Ranolien'
  ]
};

router.get('/', (req, res) => {
  return res.json({ companies: COMPANIES, campsitesByCompany: CAMPSITES_BY_COMPANY });
});

router.get('/companies', (req, res) => {
  return res.json({ companies: COMPANIES });
});

router.get('/:companyId', (req, res) => {
  const list = CAMPSITES_BY_COMPANY[req.params.companyId];
  if (!list) {
    return res.status(404).json({ message: 'Company not found' });
  }
  return res.json({ campsites: list });
});

module.exports = router;
