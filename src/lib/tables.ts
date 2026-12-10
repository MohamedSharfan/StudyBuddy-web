/** "No.", "#", "S.No", "எண்", "இல." — a table column that only numbers the rows (shown as a badge on phones). */
export const isNumberColumn = (label = "") => /^(no\.?|#|s\.?\s?no\.?|sr\.?|எண்|இல\.?)$/i.test(label.trim());
