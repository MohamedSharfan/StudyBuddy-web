from dsl import *

CH = chapter(
intro_f="Algebraic fractions work just like number fractions. In this chapter the denominators can be expressions like x² − 4, so you factorise first and then find a common denominator.",
intro_s="Add, subtract, multiply and divide algebraic fractions whose denominators need factorising, and simplify the result fully.",
pre="Factorise: x² − 9 = (x + 3)(x − 3); x² + 5x + 6 = (x + 2)(x + 3). LCM of algebraic expressions uses every factor the highest number of times.",
concepts=[
concept("Adding and subtracting with factorised denominators",
  f="Factorise each denominator, find the LCM, rewrite each fraction over the LCM, then combine the tops.",
  rule="a/P + b/Q = (a × Q′ + b × P′)/LCM, where P′ and Q′ are the missing factors.",
  ex=ex("Simplify 1/(x + 2) + 3/(x² − 4).", [
      ("x² − 4 = (x + 2)(x − 2), so LCM = (x + 2)(x − 2).", "Factorise to see the common factor."),
      ("1/(x + 2) = (x − 2)/[(x + 2)(x − 2)].", "Multiply top and bottom by the missing factor."),
      ("Add: (x − 2 + 3)/[(x + 2)(x − 2)] = (x + 1)/[(x + 2)(x − 2)].", None)], "(x + 1)/[(x + 2)(x − 2)]", check="all(close(F(1,x+2)+F(3,x*x-4),F(x+1,(x+2)*(x-2))) for x in [3,5,7])"),
  s="When subtracting, put the second numerator in brackets so every term changes sign.",
  sx=ex("Simplify 2/(x − 1) − 1/(x + 1).", ["LCM (x − 1)(x + 1)", "[2(x + 1) − (x − 1)] / [(x − 1)(x + 1)]", "= (x + 3)/(x² − 1)"], "(x + 3)/(x² − 1)", check="all(close(F(2,x-1)-F(1,x+1),F(x+3,x*x-1)) for x in [2,3,5])"),
  mistake="Forgetting to change the sign of every term in the second numerator when subtracting.",
  tf=tr("Simplify 1/x + 1/(2x).", "3/(2x)", check="all(close(F(1,x)+F(1,2*x),F(3,2*x)) for x in [1,2,5])"),
  ts=tr("Simplify 3/(x² − 9) − 1/(x − 3).", "−x/(x² − 9)", "[3 − (x + 3)]/(x² − 9).", check="all(close(F(3,x*x-9)-F(1,x-3),F(-x,x*x-9)) for x in [4,5,7])")),
concept("Multiplying and dividing algebraic fractions",
  f="Factorise everything first, cancel common factors, then multiply. To divide, turn the second fraction upside down and multiply.",
  rule="(a/b) × (c/d) = ac/bd.  (a/b) ÷ (c/d) = (a/b) × (d/c).",
  ex=ex("Simplify (x² − 1)/(x + 3) × (2x + 6)/(x + 1).", [
      ("Factorise: (x + 1)(x − 1)/(x + 3) × 2(x + 3)/(x + 1).", None),
      ("Cancel (x + 1) and (x + 3).", "Only cancel factors, never single terms."),
      ("= 2(x − 1).", None)], "2(x − 1)", check="all(close(F(x*x-1,x+3)*F(2*x+6,x+1),2*(x-1)) for x in [2,4,6])"),
  s="Simplify completely: always check whether the final numerator and denominator share a factor.",
  sx=ex("Simplify (x² + 5x + 6)/(x² − 4) ÷ (x + 3)/(x − 2).", ["(x + 2)(x + 3)/[(x + 2)(x − 2)] × (x − 2)/(x + 3)", "= 1"], "1", check="all(close(F(x*x+5*x+6,x*x-4)/F(x+3,x-2),1) for x in [3,5,7])"),
  mistake="Cancelling x in (x + 2)/x to get 2. Only whole factors can be cancelled.",
  tf=tr("Simplify (3x/4) × (8/x²).", "6/x", check="all(close(F(3*x,4)*F(8,x*x),F(6,x)) for x in [1,2,3])"),
  ts=tr("Simplify (a² − ab)/(a + b) ÷ a/(a² − b²).", "(a − b)²", "a(a − b)/(a + b) × (a + b)(a − b)/a.", check="all(close(F(a*a-a*b,a+b)/F(a,a*a-b*b),(a-b)**2) for a in [3,5] for b in [1,2])")),
],
cards=[
 ("First step with algebraic denominators?", "Factorise them.", "b"),
 ("How do you divide by a fraction?", "Multiply by its reciprocal.", "b"),
 ("Can you cancel x in (x + 2)/x?", "No — only whole factors cancel.", "b"),
 ("Factorise x² − 4.", "(x + 2)(x − 2)", "f"),
 ("LCM of (x + 1) and (x² − 1)?", "(x + 1)(x − 1)", "s"),
 ("When subtracting fractions, what must you do to the second numerator?", "Put it in brackets and change every sign.", "s"),
],
quiz=[
 q("mcq","E","b","Simplify 2x/6.","x/3",opts=["2x","x/6","3x"],exp="Divide top and bottom by 2."),
 q("mcq","E","f","The LCM of x and 3x is","3x",opts=["3x²","x","4x"],exp="3x is a multiple of both."),
 q("mcq","I","b","Simplify 1/(x − 3) + 1/(x + 3).","2x/(x² − 9)",opts=["2/(x² − 9)","2/(2x)","1/(x² − 9)"],exp="[(x + 3) + (x − 3)]/(x² − 9).",check="all(close(F(1,x-3)+F(1,x+3),F(2*x,x*x-9)) for x in [4,5,7])"),
 q("mcq","I","b","Simplify (x² − 16)/(x + 4).","x − 4",opts=["x + 4","x² − 4","x − 16"],exp="Factorise the difference of squares.",check="all(close(F(x*x-16,x+4),x-4) for x in [1,2,5])"),
 q("mcq","I","s","Simplify 3/(x + 1) − 2/(x + 2).","(x + 4)/[(x + 1)(x + 2)]",opts=["1/[(x + 1)(x + 2)]","(x + 8)/[(x + 1)(x + 2)]","(5x + 8)/[(x + 1)(x + 2)]"],steps=["3(x + 2) − 2(x + 1)","= x + 4"],exp="Expand with care.",check="all(close(F(3,x+1)-F(2,x+2),F(x+4,(x+1)*(x+2))) for x in [1,2,5])"),
 q("short_answer","A","s","Simplify (x² − x − 6)/(x² − 9) × (x + 3)/(x + 2).","1",steps=["(x − 3)(x + 2)/[(x − 3)(x + 3)] × (x + 3)/(x + 2)","All factors cancel"],exp="Factorise each quadratic.",check="all(close(F(x*x-x-6,x*x-9)*F(x+3,x+2),1) for x in [4,5,7])"),
 q("mcq","A","s","Simplify 2/(x² − 1) − 1/(x² − x).","1/[x(x + 1)]",opts=["1/(x − 1)","1/[x(x − 1)]","(x + 1)/[x(x − 1)]"],steps=["LCM = x(x + 1)(x − 1)","2x − (x + 1) = x − 1","Cancel (x − 1): 1/[x(x + 1)]"],exp="Factorise, find the LCM, then simplify fully.",check="all(close(F(2,x*x-1)-F(1,x*x-x),F(1,x*(x+1))) for x in [2,3,5])"),
],
formulas=[
 fm("Adding algebraic fractions","a/P + b/Q: factorise, use the LCM, add the numerators",kind="method",example="1/(x + 2) + 3/(x² − 4) = (x + 1)/(x² − 4)",check="all(close(F(1,x+2)+F(3,x*x-4),F(x+1,x*x-4)) for x in [3,5])"),
 fm("Dividing algebraic fractions","(a/b) ÷ (c/d) = (a/b) × (d/c)",example="(x² + 5x + 6)/(x² − 4) ÷ (x + 3)/(x − 2) = 1",check="close(F(36+30+6,32)/F(9,4),1)"),
],
)
