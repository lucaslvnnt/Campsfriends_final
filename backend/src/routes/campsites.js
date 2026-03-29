const express = require('express');

const router = express.Router();

const CAMPSITES_BY_COMPANY = require('../data/campsites.json');

const COMPANIES = [
  { id: 'capfun', name: 'Capfun' },
  { id: 'flower', name: 'Flower Campings' },
  { id: 'camping-paradis', name: 'Camping Paradis' },
  { id: 'yelloh', name: 'Yelloh! Village' },
  { id: 'sandaya', name: 'Sandaya' }
];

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
