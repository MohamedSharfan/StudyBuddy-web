from dsl import *

CH = chapter(
intro_f="A pie chart shows how a whole is shared into parts, using slices of a circle. You will learn to draw pie charts and read information from them.",
intro_s="Convert data to sector angles, draw pie charts and extract quantities and ratios from them.",
pre="A full circle has 360°. A right angle is 90°, which is 1/4 of the circle.",
concepts=[
concept("Drawing a pie chart",
  f="Each group gets a slice. The slice angle is its share of 360°.",
  life="36 students choose sports: Cricket 10, Volleyball 5, Elle 15, Netball 6. Each student = 360 ÷ 36 = 10°. Cricket = 100°, Volleyball = 50°, Elle = 150°, Netball = 60°.",
  rule="Sector angle = (frequency ÷ total) × 360°",
  ex=ex("In a class of 40, 10 walk to school. Find the sector angle for 'walk'.", [
      ("Fraction = 10/40 = 1/4.", None),
      ("Angle = 1/4 × 360° = 90°.", None)], "90°", check="10/40*360==90"),
  s="Angle per item = 360°/total. Check that all sector angles add up to 360°.",
  tip="If the total divides 360 nicely, find 'degrees per item' first.",
  mistake="Forgetting to check that the angles add to 360°.",
  tf=tr("A family spends Rs 60 000 a month; Rs 20 000 is on food. Find the sector angle for food.", "120°", check="20000/60000*360==120"),
  ts=tr("Data: A 12, B 18, C 30. Find all three sector angles.", "72°, 108°, 180°", "Total 60 → 6° per unit.", check="12*6+18*6+30*6==360"),
  diagram="pie_sports"),
concept("Extracting information from a pie chart",
  f="Measure (or read) the angle of a slice. The amount = (angle ÷ 360) × total.",
  rule="Quantity = (sector angle ÷ 360°) × total.   Ratio of two groups = ratio of their angles.",
  ex=ex("In a pie chart, 'rice' has 60° and 'bread' has 150°. How many times the number who chose rice is the number who chose bread?", [
      ("Ratio = 150 ÷ 60.", "Numbers are proportional to angles."),
      ("= 2.5", None)], "2.5 times", check="150/60==2.5"),
  s="Quantities are proportional to angles: q₁/q₂ = θ₁/θ₂. If one sector's quantity is known, scale: total = known × 360/θ.",
  sx=ex("A sector of 45° represents 30 students. How many students are represented altogether?", ["45° → 30", "360° → 30 × 8 = 240"], "240", check="30*360/45==240"),
  exam="If an angle is not printed, find it from the other angles: they add to 360°.",
  tf=tr("A sector of 90° represents 50 people. How many does 180° represent?", "100", check="50*2==100"),
  ts=tr("In a pie chart of 72 people, one sector is 100°. How many people does it show?", "20", check="100/360*72==20")),
],
cards=[
 ("Total angle in a pie chart?", "360°", "b"),
 ("Formula for a sector angle?", "(frequency ÷ total) × 360°", "b"),
 ("Quantity from a sector angle?", "(angle ÷ 360°) × total", "b"),
 ("What fraction of a pie chart is 90°?", "1/4", "f"),
 ("If 36 people are shown, how many degrees per person?", "10°", "f"),
 ("Two sectors are 60° and 120°. Ratio of their quantities?", "1 : 2", "s"),
],
quiz=[
 q("mcq","E","b","A sector of 180° in a pie chart shows what fraction of the total?","1/2",opts=["1/4","1/3","1/180"],exp="180/360 = 1/2.",check="180/360==0.5"),
 q("numeric","E","f","In a group of 20, 5 like tea. Find the sector angle for tea in degrees.","90",check="5/20*360==90",exp="5/20 × 360 = 90.",accept=["90","90°"]),
 q("mcq","I","b","In a pie chart of how workers travel, 'van' has 200°, 'bicycle' 80° and 'walk' 80°. How many times the number who cycle is the number who come by van?","2.5",opts=["5","2","0.4"],exp="200 ÷ 80 = 2.5. Quantities are in the same ratio as the angles.",check="200/80==2.5"),
 q("numeric","I","b","A sector of 45° shows 15 students. How many students are shown in the whole chart?","120",check="15*8==120",exp="360/45 = 8, so 15 × 8.",accept=["120"]),
 q("short_answer","A","s","A pie chart of savings has four sectors. 'Under Rs 100' is 120°, 'Rs 100–200' is 60°, and 'over Rs 500' equals 'Rs 100–200'. Find the angle for 'Rs 200–500'.","120°",steps=["'Over Rs 500' = 60°","360 − 120 − 60 − 60 = 120°"],exp="All sector angles add to 360°.",check="360-120-60-60==120"),
 q("mcq","A","b","In the same chart, 5 students are in 'Rs 100–200' (60°). How many are in 'Rs 200–500' (120°)?","10",opts=["5","20","15"],exp="Twice the angle means twice the number of students.",check="5*120/60==10"),
],
formulas=[
 fm("Sector angle","θ = (f ÷ N) × 360°",symbols=["f: frequency of the group","N: total"],example="10 of 40 → 90°",check="10/40*360==90"),
 fm("Quantity from a sector","f = (θ ÷ 360°) × N",example="100° of 72 → 20",check="100/360*72==20"),
 fm("Comparing sectors","f₁ : f₂ = θ₁ : θ₂",kind="property",example="225° : 90° = 2.5 : 1",check="225/90==2.5"),
],
)
