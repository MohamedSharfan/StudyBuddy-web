from dsl import *

CH = chapter(
intro_f="A scale diagram is an accurate small drawing of a real situation. With angles of elevation and depression you can find heights of trees and buildings without climbing them.",
intro_s="Draw scale diagrams in a vertical plane using angles of elevation and depression, and read off unknown heights and distances.",
pre="Scale 1 : 500 means 1 cm on the drawing is 500 cm (5 m) in real life. Horizontal = level, like the ground. Vertical = straight up.",
concepts=[
concept("Scale and scale diagrams",
  f="Choose a scale, convert every real length to a drawing length, draw accurately, measure, then convert back.",
  rule="Drawing length = real length ÷ scale factor.  Real length = drawing length × scale factor.",
  ex=ex("Using the scale 1 cm : 5 m, how long is a line representing 40 m?", [("40 ÷ 5 = 8 cm.", None)], "8 cm", check="40/5==8"),
  s="Scale written as a ratio 1 : n converts units directly (1 : 1000 → 1 cm represents 10 m).",
  tf=tr("On a 1 : 200 drawing, a wall is 3 cm long. How long is the real wall?", "6 m", "3 × 200 = 600 cm = 6 m.", check="3*200==600"),
  ts=tr("Choose a scale to draw 120 m as 6 cm.", "1 cm : 20 m (1 : 2000)", check="120/6==20")),
concept("Angles of elevation and depression",
  f="Looking UP from the horizontal gives the angle of elevation. Looking DOWN from the horizontal gives the angle of depression. They are measured from the horizontal, never from the vertical.",
  life="A clinometer (a protractor with a weighted string) measures the angle of elevation of a treetop.",
  rule="Angle of elevation from A to B = angle of depression from B to A (alternate angles, horizontals are parallel).",
  ex=ex("From a point 20 m from the foot of a tree, the angle of elevation of the top is 45°. Find the height of the tree using a scale diagram (scale 1 cm : 5 m).", [
      ("Draw 4 cm horizontal (20 m).", None),
      ("Draw 45° at the observer and a vertical line at the foot of the tree.", None),
      ("They meet 4 cm up → 4 × 5 = 20 m.", "For 45°, height = distance.")], "20 m", check="4*5==20"),
  s="Add the observer's eye height if it is given. In Grade 11 the same problems are solved with trigonometry.",
  mistake="Measuring the angle from the vertical wall instead of the horizontal.",
  exam="Show the scale, the right angle and the given angle on your diagram.",
  tf=tr("If the angle of elevation of B from A is 30°, what is the angle of depression of A from B?", "30°"),
  ts=tr("A person whose eye is 1.5 m above the ground measures the top of a pole at 45° from 10 m away. Height of the pole?", "11.5 m", check="10+1.5==11.5"),
  diagram="elevation_depression"),
],
cards=[
 ("What is an angle of elevation?", "The angle above the horizontal when looking up.", "b"),
 ("What is an angle of depression?", "The angle below the horizontal when looking down.", "b"),
 ("Elevation from A to B vs depression from B to A?", "They are equal.", "b"),
 ("Scale 1 : 100 — 5 cm represents?", "5 m", "f"),
 ("What instrument measures angles of elevation?", "A clinometer.", "f"),
 ("Angles of elevation/depression are measured from...?", "The horizontal.", "s"),
],
quiz=[
 q("mcq","E","b","Angles of elevation are measured from","the horizontal",opts=["the vertical","the ground slope","the observer's feet only"],exp="Always from the horizontal line of sight."),
 q("numeric","E","f","On a scale of 1 cm : 10 m, how many cm represent 75 m?","7.5",check="75/10==7.5",exp="75 ÷ 10.",accept=["7.5","7.5 cm"]),
 q("mcq","I","b","The angle of elevation of the top of a tower from P is 35°. The angle of depression of P from the top is","35°",opts=["55°","145°","325°"],exp="Alternate angles between horizontals."),
 q("mcq","I","s","On a 1 : 500 drawing, a tower measures 4.6 cm. Its real height is","23 m",opts=["2.3 m","230 m","4.6 m"],exp="4.6 × 500 = 2300 cm = 23 m.",check="4.6*500==2300"),
 q("short_answer","A","b","From 30 m away, the angle of elevation of a flagpole top is 45°. The observer's eye is 1.6 m above the ground. Find the height of the flagpole.","31.6 m",steps=["Height above eye level = 30 m (45°)","Add eye height: 31.6 m"],exp="At 45°, opposite = adjacent.",check="close(30+1.6,31.6)"),
],
formulas=[
 fm("Scale conversion","Real length = drawing length × scale factor",example="3 cm at 1 : 200 = 6 m",check="3*200==600"),
 fm("Elevation–depression equality","Angle of elevation of B from A = angle of depression of A from B",kind="property"),
],
)
