/** "எண்" can also mean a mathematical value. Only badge actual row numbers. */
export function isNumberColumn(label: string | undefined, values: string[]) {
  return /^(no\.?|#|s\.?\s?no\.?|sr\.?|எண்|இல\.?)$/i.test(label?.trim() ?? "")
    && values.length > 0
    && values.every((value, i) => value.trim().replace(/[.)]$/, "") === String(i + 1));
}
