from dsl import *

CH = chapter(
intro_f="A formula is a rule written with letters, like A = πr². You will rearrange formulae to make a different letter the 'subject', and substitute numbers to find unknown values.",
intro_s="Change the subject of formulae involving squares and square roots, and substitute values to find unknowns.",
pre="The subject is the letter on its own on the left, e.g. in v = u + at, v is the subject. Rearranging uses the same balancing rules as solving equations.",
concepts=[
concept("Changing the subject",
  f="To make another letter the subject, undo the operations around it one by one, doing the same to both sides.",
  rule="Undo in reverse order: + / − first, then × / ÷, then squares (take √) or roots (square both sides).",
  ex=ex("Make r the subject of A = πr².", [
      ("Divide both sides by π: A/π = r².", "π multiplies r², so divide to undo it."),
      ("Take the square root: r = √(A/π).", "Square root undoes squaring.")], "r = √(A/π)", check="close(math.sqrt(154/(22/7)),7)"),
  s="Isolate the term containing the new subject, then remove powers or roots. Take the positive root when the quantity must be positive (lengths).",
  sx=ex("Make l the subject of T = 2π√(l/g).", ["T/(2π) = √(l/g)", "T²/(4π²) = l/g", "l = gT²/(4π²)"], "l = gT²/(4π²)", check="close(9.8*2**2/(4*math.pi**2), (2/(2*math.pi))**2*9.8)"),
  mistake="Taking the square root of each term separately: √(a² + b²) ≠ a + b.",
  tf=tr("Make x the subject of y = 3x + 2.", "x = (y − 2)/3"),
  ts=tr("Make h the subject of V = ⅓πr²h.", "h = 3V/(πr²)")),
concept("Substitution",
  f="Substitution means putting numbers in place of the letters and then calculating.",
  rule="Write the formula, substitute, then calculate in the correct order (brackets, powers, ×/÷, +/−).",
  ex=ex("Using v² = u² + 2as, find v when u = 3, a = 2, s = 4.", [
      ("v² = 3² + 2 × 2 × 4 = 9 + 16 = 25.", None),
      ("v = √25 = 5.", "Take the positive root for speed.")], "v = 5", check="3**2+2*2*4==25"),
  s="Rearrange first if the unknown is not the subject, or substitute first and solve — both are valid.",
  tf=tr("A = ½bh. Find A when b = 8, h = 5.", "20", check="0.5*8*5==20"),
  ts=tr("A = πr². Find r when A = 616 and π = 22/7.", "14", check="close(22/7*14**2,616)")),
],
cards=[
 ("What is the subject of a formula?", "The letter on its own on one side.", "b"),
 ("Make r the subject of A = πr².", "r = √(A/π)", "b"),
 ("Opposite of squaring?", "Taking the square root.", "f"),
 ("Make t the subject of v = u + at.", "t = (v − u)/a", "s"),
 ("Is √(a² + b²) equal to a + b?", "No.", "s"),
 ("Find A = ½bh when b = 6, h = 4.", "12", "f"),
],
quiz=[
 q("mcq","E","b","Make x the subject of y = x + 7.","x = y − 7",opts=["x = y + 7","x = 7y","x = 7 − y"],exp="Subtract 7 from both sides."),
 q("mcq","I","b","Make r the subject of A = πr².","r = √(A/π)",opts=["r = A/(2π)","r = √A/π","r = πA²"],exp="Divide by π then square root."),
 q("numeric","E","f","Using P = 2(l + b), find P when l = 7 and b = 3.","20",check="2*(7+3)==20",exp="2 × 10.",accept=["20"]),
 q("mcq","I","s","Make u the subject of v² = u² + 2as.","u = √(v² − 2as)",opts=["u = v − √(2as)","u = √v² − 2as","u = (v² − 2as)²"],exp="Subtract 2as, then square root the whole right-hand side."),
 q("numeric","A","b","Using v² = u² + 2as, find v when u = 6, a = 4, s = 8 (v > 0).","10",steps=["v² = 36 + 64 = 100","v = 10"],check="6**2+2*4*8==100",exp="Substitute then square root.",accept=["10"]),
 q("short_answer","A","s","Make a the subject of s = ut + ½at².","a = 2(s − ut)/t²",steps=["s − ut = ½at²","2(s − ut) = at²","a = 2(s − ut)/t²"],exp="Isolate the term in a first."),
],
formulas=[
 fm("Changing the subject","Undo operations in reverse order, on both sides",kind="rule",example="A = πr² → r = √(A/π)"),
 fm("Substitution","Replace letters by values, then calculate (BODMAS)",kind="rule",example="v² = u² + 2as with u = 3, a = 2, s = 4 → v = 5",check="3**2+2*2*4==25"),
],
)
