from dsl import *

CH = chapter(
intro_f="The least common multiple (LCM) is the smallest expression that each given expression divides into. You need it to add algebraic fractions.",
intro_s="Find the LCM of algebraic terms and expressions by prime factorisation, including expressions that must first be factorised.",
pre="LCM of numbers: the smallest number all of them divide into. LCM of 4 and 6 is 12. For letters, take the highest power of each letter that appears.",
concepts=[
concept("LCM of algebraic terms",
  f="Split each term into its smallest factors. Then take every factor the greatest number of times it appears in any one term.",
  rule="LCM = (LCM of the numbers) × (each letter to its highest power).",
  ex=ex("Find the LCM of 6a²b, 4ab and 9b².", [
      ("Numbers: 6 = 2 × 3, 4 = 2², 9 = 3² → LCM 2² × 3² = 36.", None),
      ("a: highest power a². b: highest power b².", "Take the biggest power of each letter."),
      ("LCM = 36a²b².", None)], "36a²b²"),
  s="LCM = LCM(coefficients) × product of each variable to its highest index.",
  tip="Check: the LCM must be divisible by every given term.",
  mistake="Multiplying all the terms together — that gives a common multiple, but not the LEAST one.",
  tf=tr("Find the LCM of xy and x².", "x²y"),
  ts=tr("Find the LCM of 8xy, 2xy² and 12y.", "24xy²", "Numbers: LCM(8, 2, 12) = 24. x¹, y².")),
concept("LCM of algebraic expressions",
  f="If an expression has brackets or can be factorised, factorise it first. Then treat each bracket like a letter.",
  rule="Factorise fully, then take each different factor to its highest power.",
  ex=ex("Find the LCM of x² − 4 and x² + 5x + 6.", [
      ("x² − 4 = (x + 2)(x − 2).", "Difference of two squares."),
      ("x² + 5x + 6 = (x + 2)(x + 3).", None),
      ("Factors: (x + 2), (x − 2), (x + 3). Each appears at most once.", None)], "(x + 2)(x − 2)(x + 3)"),
  s="Factorise each expression (common factor, trinomial, difference of squares), then collect distinct factors with highest powers.",
  sx=ex("Find the LCM of 2x + 4, x² − 4 and 3x − 6.", ["2(x + 2), (x + 2)(x − 2), 3(x − 2)", "LCM = 6(x + 2)(x − 2)"], "6(x + 2)(x − 2)"),
  mistake="Treating (x + 2) and (x − 2) as the same factor.",
  tf=tr("Find the LCM of 3(x − 1) and 6(x − 1).", "6(x − 1)"),
  ts=tr("Find the LCM of x² − x and x² − 1.", "x(x − 1)(x + 1)", "x(x − 1) and (x + 1)(x − 1).")),
],
cards=[
 ("What does LCM stand for?", "Least common multiple.", "b"),
 ("LCM of x² and xy?", "x²y", "b"),
 ("LCM of 4 and 6?", "12", "f"),
 ("In an LCM, which power of each letter do you take?", "The highest power.", "b"),
 ("First step to find the LCM of x² − 9 and x + 3?", "Factorise: x² − 9 = (x + 3)(x − 3).", "s"),
 ("LCM of 2p², 5pq and 10q²?", "10p²q²", "s"),
],
quiz=[
 q("mcq","E","b","LCM of xy and x²?","x²y",opts=["x³y","xy","x²"],exp="Highest power of x is 2, of y is 1."),
 q("mcq","E","f","LCM of 2a and 3a?","6a",opts=["6a²","5a","a"],exp="LCM(2, 3) = 6 and a appears to power 1."),
 q("mcq","I","b","LCM of 6a²b, 4ab and 9b²?","36a²b²",opts=["216a³b⁴","36ab","12a²b²"],exp="LCM(6,4,9) = 36; a², b²."),
 q("mcq","I","b","LCM of 8xy, 2xy² and 12y?","24xy²",opts=["192x²y⁴","12xy²","24xy"],exp="LCM(8,2,12) = 24; x, y²."),
 q("mcq","A","s","LCM of x² − 4 and 2x − 4?","2(x + 2)(x − 2)",opts=["(x + 2)(x − 2)","2(x − 2)","2(x − 2)²(x + 2)"],steps=["x² − 4 = (x + 2)(x − 2)","2x − 4 = 2(x − 2)","LCM = 2(x + 2)(x − 2)"],exp="Factorise first."),
 q("short_answer","A","s","Find the LCM of x² + 3x + 2 and x² − 1.","(x + 1)(x + 2)(x − 1)",steps=["(x + 1)(x + 2)","(x + 1)(x − 1)"],exp="(x + 1) is common; include it once."),
],
formulas=[
 fm("LCM of algebraic terms","LCM = LCM(coefficients) × each variable to its highest power",kind="rule",example="6a²b, 4ab, 9b² → 36a²b²"),
 fm("LCM of expressions","Factorise fully, then take each distinct factor to its highest power",kind="rule",example="x² − 4, x² + 5x + 6 → (x + 2)(x − 2)(x + 3)"),
],
)
