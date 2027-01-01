export const ACADEMIC_YEARS: string[] = (() => {
  const startYear = 2020;
  const endYear = 2027;
  const list: string[] = [];
  for (let y = startYear; y <= endYear; y++) {
    list.push(`${y}/${y + 1}`);
  }
  return list;
})();

export const SEMESTERS = ["Ganjil", "Genap"] as const;
