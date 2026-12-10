from dsl import *

CH = chapter(
intro_f="In a geometric progression (GP) each term is found by multiplying the previous term by the same number, called the common ratio. Example: 3, 6, 12, 24, ... (×2 each time).",
intro_s="Identify geometric progressions, find the nth term Tₙ = arⁿ⁻¹, find the sum of the first n terms, and solve related problems.",
pre="In an arithmetic progression you ADD the same number each time. In a geometric progression you MULTIPLY.",
concepts=[
concept("The nth term of a GP",
  f="Find the common ratio r by dividing any term by the term before it. Then the nth term is a × r multiplied (n − 1) times.",
  rule="Tₙ = arⁿ⁻¹, where a = first term and r = common ratio.",
  ex=ex("Find the 6th term of 2, 6, 18, ...", [
      ("a = 2, r = 6 ÷ 2 = 3.", "Divide a term by the one before."),
      ("T₆ = 2 × 3⁵ = 2 × 243 = 486.", "The power is 6 − 1 = 5.")], "486", check="2*3**5==486"),
  s="To find n, write Tₙ = arⁿ⁻¹ and compare powers. To find a and r from two terms, divide one equation by the other.",
  sx=ex("In a GP, T₂ = 12 and T₅ = 96. Find a and r.", ["ar = 12, ar⁴ = 96", "r³ = 8 → r = 2", "a = 6"], "a = 6, r = 2", check="6*2==12 and 6*2**4==96"),
  mistake="Using rⁿ instead of rⁿ⁻¹.",
  tf=tr("Find the 5th term of 1, 4, 16, ...", "256", check="4**4==256"),
  ts=tr("Which term of 3, 6, 12, ... is 384?", "8th term", "3 × 2ⁿ⁻¹ = 384 → 2ⁿ⁻¹ = 128 = 2⁷.", check="3*2**7==384")),
concept("Sum of the first n terms",
  f="Add the terms, or use the formula when there are many terms.",
  rule="Sₙ = a(rⁿ − 1)/(r − 1) for r > 1;  Sₙ = a(1 − rⁿ)/(1 − r) for r < 1;  r ≠ 1.",
  ex=ex("Find the sum of the first 5 terms of 3, 6, 12, ...", [
      ("a = 3, r = 2, n = 5.", None),
      ("S₅ = 3(2⁵ − 1)/(2 − 1) = 3 × 31 = 93.", "Check: 3 + 6 + 12 + 24 + 48 = 93.")], "93", check="3*(2**5-1)==93 and 3+6+12+24+48==93"),
  s="Real-life: population growth, savings doubling, a ball bouncing to a fraction of its height.",
  sx=ex("Find the sum of the first 4 terms of 81, 27, 9, ...", ["r = 1/3", "S₄ = 81(1 − 1/81)/(2/3) = 81 × 80/81 × 3/2 = 120"], "120", check="81+27+9+3==120"),
  tf=tr("Find the sum of 1 + 2 + 4 + 8 + 16 + 32.", "63", check="2**6-1==63"),
  ts=tr("A bacteria count doubles every hour, starting from 50. How many are there after 6 hours?", "3200", "T₇ = 50 × 2⁶.", check="50*2**6==3200")),
],
cards=[
 ("What is a geometric progression?", "A sequence where each term is the previous term multiplied by the same number.", "b"),
 ("nth term of a GP?", "Tₙ = arⁿ⁻¹", "b"),
 ("How do you find the common ratio?", "Divide a term by the term before it.", "b"),
 ("Sum of n terms (r > 1)?", "Sₙ = a(rⁿ − 1)/(r − 1)", "s"),
 ("Common ratio of 5, 10, 20, ...?", "2", "f"),
 ("Is 2, 4, 6, 8 a GP?", "No — it is an arithmetic progression.", "f"),
],
quiz=[
 q("mcq","E","b","The common ratio of 4, 12, 36, ... is","3",opts=["8","4","1/3"],exp="12 ÷ 4.",check="12/4==3"),
 q("mcq","E","f","The next term of 2, 10, 50, ... is","250",opts=["100","90","500"],exp="× 5.",check="50*5==250"),
 q("mcq","I","b","The 7th term of 1, 2, 4, ... is","64",opts=["128","32","14"],exp="2⁶.",check="2**6==64"),
 q("numeric","I","b","Find the sum of the first 4 terms of 5, 15, 45, ...","200",check="5+15+45+135==200",exp="5(3⁴ − 1)/2.",accept=["200"]),
 q("mcq","I","s","In a GP, a = 5 and T₄ = 40. The common ratio is","2",opts=["8","3","35/3"],exp="r³ = 8.",check="5*2**3==40"),
 q("short_answer","A","s","The 3rd term of a GP is 18 and the 6th term is 486. Find the first term and the common ratio.","a = 2, r = 3",steps=["ar² = 18, ar⁵ = 486","r³ = 27 → r = 3","a = 18 ÷ 9 = 2"],exp="Divide the equations.",check="2*3**2==18 and 2*3**5==486"),
 q("mcq","A","s","How many terms of 2, 4, 8, ... must be added to give 254?","7",opts=["6","8","127"],steps=["2(2ⁿ − 1) = 254","2ⁿ = 128","n = 7"],exp="Use Sₙ.",check="2*(2**7-1)==254"),
],
formulas=[
 fm("nth term of a GP","Tₙ = arⁿ⁻¹",symbols="a = first term, r = common ratio",example="2, 6, 18, ... → T₆ = 486",check="2*3**5==486",mistake="Using rⁿ instead of rⁿ⁻¹."),
 fm("Sum of a GP","Sₙ = a(rⁿ − 1)/(r − 1)",conditions="r ≠ 1",example="3, 6, 12, ... → S₅ = 93",check="3*(2**5-1)==93"),
 fm("Common ratio","r = Tₙ₊₁ ÷ Tₙ",example="4, 12 → 3",check="12/4==3"),
],
)
