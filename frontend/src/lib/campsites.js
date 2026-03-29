export const COMPANY_LABELS = {
  capfun: 'Capfun',
  flower: 'Flower Campings',
  'camping-paradis': 'Camping Paradis',
  yelloh: 'Yelloh! Village',
  sandaya: 'Sandaya'
};

export const formatCampsiteLabel = (companyId, campsite) => {
  const label = COMPANY_LABELS[companyId] || companyId || '';
  if (!label && !campsite) return 'Inconnu';
  if (label && campsite) return `${label} - ${campsite}`;
  return label || campsite;
};
