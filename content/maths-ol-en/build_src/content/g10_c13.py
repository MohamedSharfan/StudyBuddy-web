from dsl import *

CH = chapter(
intro_f="Algebraic fractions are fractions with letters. You add and subtract them exactly like number fractions: make the denominators the same first.",
intro_s="Add and subtract algebraic fractions with unequal algebraic or binomial denominators using the LCM.",
pre="Number fractions: 1/2 + 1/3 = 3/6 + 2/6 = 5/6. Algebraic fractions follow the same rule.",
concepts=[
concept("Unequal algebraic terms in the denominator",
  f="Find the LCM of the denominators. Change each fraction so it has that denominator. Then add the numerators.",
  rule="a/p + b/q = (a × (L/p) + b × (L/q)) / L, where L = LCM of p and q.",
  ex=ex("Simplify 1/a + 1/(3a).", [
      ("LCM of a and 3a is 3a.", None),
      ("1/a = 3/(3a).", "Multiply top and bottom by 3."),
      ("3/(3a) + 1/(3a) = 4/(3a).", None)], "4/(3a)", check="all(close(1/a+1/(3*a),4/(3*a)) for a in (1,2,3,5))"),
  s="Use the LCM of the denominators, rewrite each numerator, then simplify.",
  sx=ex("Simplify 3/(4a) − 1/(6a²).", ["LCM = 12a²", "9a/(12a²) − 2/(12a²)", "= (9a − 2)/(12a²)"], "(9a − 2)/(12a²)", check="all(close(3/(4*a)-1/(6*a*a),(9*a-2)/(12*a*a)) for a in (1,2,3))"),
  mistake="Adding denominators: 1/a + 1/(3a) is not 2/(4a).",
  tf=tr("Simplify 2/x + 3/x.", "5/x", check="all(close(2/x+3/x,5/x) for x in (1,2,3))"),
  ts=tr("Simplify x/3 + x/4.", "7x/12", check="all(close(x/3+x/4,7*x/12) for x in (1,2,3))")),
concept("Unequal binomial denominators",
  f="When the denominators are brackets like (x + 1) and (x − 2), the LCM is usually their product. Keep the brackets until the end.",
  rule="a/(x + p) + b/(x + q) = [a(x + q) + b(x + p)] / [(x + p)(x + q)]",
  ex=ex("Simplify 2/(x + 1) + 3/(x − 2).", [
      ("LCM = (x + 1)(x − 2).", None),
      ("Numerator = 2(x − 2) + 3(x + 1) = 2x − 4 + 3x + 3 = 5x − 1.", "Multiply each numerator by the missing bracket."),
      ("Answer = (5x − 1)/[(x + 1)(x − 2)].", None)], "(5x − 1)/[(x + 1)(x − 2)]", check="all(close(2/(x+1)+3/(x-2),(5*x-1)/((x+1)*(x-2))) for x in (3,4,5,7))"),
  s="Factorise denominators first; if they share a factor, the LCM is smaller than the product. Watch the minus sign when subtracting a bracket.",
  sx=ex("Simplify 1/(x − 1) − 1/(x + 1).", ["LCM = (x − 1)(x + 1)", "(x + 1) − (x − 1) = 2", "= 2/(x² − 1)"], "2/(x² − 1)", check="all(close(1/(x-1)-1/(x+1),2/(x*x-1)) for x in (2,3,5))"),
  mistake="−(x − 1) = −x + 1, not −x − 1.",
  exam="Leave the denominator in factorised form unless asked to expand.",
  tf=tr("Simplify 1/(x + 2) + 1/(x + 3).", "(2x + 5)/[(x + 2)(x + 3)]", check="all(close(1/(x+2)+1/(x+3),(2*x+5)/((x+2)*(x+3))) for x in (1,2,4))"),
  ts=tr("Simplify 3/(x − 3) − 2/(x + 1).", "(x + 9)/[(x − 3)(x + 1)]", "3(x + 1) − 2(x − 3) = x + 9.", check="all(close(3/(x-3)-2/(x+1),(x+9)/((x-3)*(x+1))) for x in (4,5,7))")),
],
cards=[
 ("First step when adding algebraic fractions with different denominators?", "Find the LCM of the denominators.", "b"),
 ("Simplify 1/y + 1/(4y).", "5/(4y)", "b"),
 ("Simplify a/2 + a/3.", "5a/6", "f"),
 ("Expand −(x − 3).", "−x + 3", "s"),
 ("Simplify 1/(x − 1) − 1/(x + 1).", "2/(x² − 1)", "s"),
 ("Can you add denominators when adding fractions?", "No. Make them equal instead.", "f"),
],
quiz=[
 q("mcq","E","b","Simplify 1/y + 1/(4y).","5/(4y)",opts=["2/(5y)","1/(5y)","2/(4y)"],exp="1/y = 4/(4y); 4/(4y) + 1/(4y) = 5/(4y). Adding the denominators (2/(5y)) is the common mistake.",check="all(close(1/y+1/(4*y),5/(4*y)) for y in (1,2,3))"),
 q("mcq","E","f","Simplify a/4 + a/4.","a/2",opts=["2a/8","a/8","a²/4"],exp="Same denominator: add tops, 2a/4 = a/2."),
 q("mcq","I","b","Simplify x/3 − x/5.","2x/15",opts=["0","x/15","2x/8"],exp="5x/15 − 3x/15 = 2x/15.",check="all(close(x/3-x/5,2*x/15) for x in (1,2,3))"),
 q("mcq","I","b","Simplify 2/(x + 1) + 3/(x − 2).","(5x − 1)/[(x + 1)(x − 2)]",opts=["5/(2x − 1)","(5x + 1)/[(x + 1)(x − 2)]","(5x − 7)/[(x + 1)(x − 2)]"],steps=["2(x − 2) + 3(x + 1)","= 5x − 1"],exp="Multiply each numerator by the other denominator.",check="all(close(2/(x+1)+3/(x-2),(5*x-1)/((x+1)*(x-2))) for x in (3,4,5))"),
 q("mcq","A","s","Simplify 3/(x − 3) − 2/(x + 1).","(x + 9)/[(x − 3)(x + 1)]",opts=["(x + 3)/[(x − 3)(x + 1)]","(x − 3)/[(x − 3)(x + 1)]","1/[(x − 3)(x + 1)]"],steps=["3(x + 1) − 2(x − 3)","= 3x + 3 − 2x + 6 = x + 9"],exp="Careful with −2 × (−3) = +6.",check="all(close(3/(x-3)-2/(x+1),(x+9)/((x-3)*(x+1))) for x in (4,5,7))"),
 q("short_answer","A","s","Simplify 1/(x² − 4) + 1/(x + 2).","(x − 1)/[(x + 2)(x − 2)]",steps=["x² − 4 = (x + 2)(x − 2) = LCM","1 + (x − 2) = x − 1"],exp="Factorise the first denominator; it already contains (x + 2).",check="all(close(1/(x*x-4)+1/(x+2),(x-1)/((x+2)*(x-2))) for x in (3,4,5))"),
],
formulas=[
 fm("Adding algebraic fractions","a/p + b/q = (aq + bp)/(pq)  — or use LCM(p, q)",example="1/a + 1/(3a) = 4/(3a)",f_note="Same bottoms first, then add tops.",s_note="Use the LCM to avoid unnecessary factors.",check="close(1/1+1/2,3/2)"),
 fm("Subtracting with binomial denominators","a/(x + p) − b/(x + q) = [a(x + q) − b(x + p)] / [(x + p)(x + q)]",mistake="Sign error when subtracting the second numerator.",example="1/(x − 1) − 1/(x + 1) = 2/(x² − 1)",check="close(1/(3-1)-1/(3+1),2/8)"),
],
)
