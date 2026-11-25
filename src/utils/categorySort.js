/**
 * Sorts furniture categories with customized business priority:
 * 1. Study & Laptop Tables (ALWAYS FIRST as requested)
 * 2. Storage Racks
 * 3. Chairs
 * 4. Computer & Office Desks
 * 5. Dining Tables
 * 6. Almirah / Wardrobe (Placed later as requested)
 * 7. Beds / Mattresses
 * 8. Other categories
 */
export const getCategoryPriority = (cat) => {
  if (!cat) return 99;

  // If an explicit 'order' field is given, respect it
  if (typeof cat.order === 'number' && !isNaN(cat.order)) return cat.order;
  if (cat.order && !isNaN(Number(cat.order))) return Number(cat.order);

  const key = ((cat.id || '') + ' ' + (cat.name || '')).toLowerCase();

  // 1. Study & Laptop Tables (Rank 1 - Always First)
  if (key.includes('study') || key.includes('laptop')) {
    return 1;
  }

  // 2. Storage Racks
  if (key.includes('storage') || key.includes('rack')) {
    return 2;
  }

  // 3. Chairs
  if (key.includes('chair') || key.includes('kursi')) {
    return 3;
  }

  // 4. Computer & Office Desks
  if (key.includes('computer') || key.includes('office') || key.includes('desk')) {
    return 4;
  }

  // 5. Dining Tables
  if (key.includes('dining')) {
    return 5;
  }

  // 6. Almirah / Wardrobes (Rank 6 - Placed Later)
  if (
    key.includes('almirah') ||
    key.includes('wardrobe') ||
    key.includes('almari') ||
    key.includes('cupboard') ||
    key.includes('closet')
  ) {
    return 6;
  }

  // 7. Beds / Mattresses
  if (key.includes('bed') || key.includes('mattress')) {
    return 7;
  }

  // 8. Sofa / Living Room
  if (key.includes('sofa') || key.includes('couch')) {
    return 8;
  }

  return 10;
};

export const sortCategories = (catList) => {
  if (!Array.isArray(catList)) return [];

  return [...catList].sort((a, b) => {
    const prioA = getCategoryPriority(a);
    const prioB = getCategoryPriority(b);
    if (prioA !== prioB) return prioA - prioB;
    return (a.name || '').localeCompare(b.name || '');
  });
};

