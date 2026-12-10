from dsl import *

CH = chapter(
intro_f="In Grade 10 you used Venn diagrams with two sets. Now you will use three sets, which split the universal set into eight regions, and solve word problems with them.",
intro_s="Represent three sets on a Venn diagram, describe regions with set notation (∪, ∩, complement), and solve problems using n(A ∪ B ∪ C) and region-filling.",
pre="n(A ∪ B) = n(A) + n(B) − n(A ∩ B). A′ is the complement of A (everything in ε not in A).",
concepts=[
concept("Regions of a three-set Venn diagram",
  f="Three overlapping circles make 8 regions (including the region outside all three). Fill the centre region (in all three sets) first, then work outwards.",
  rule="Fill order: A ∩ B ∩ C; then each 'two-only' region; then each 'one-only' region; then outside.",
  ex=ex("In a class, 5 students play all three sports A, B and C. 12 play A and B. How many play A and B but not C?", [
      ("A ∩ B includes those in all three.", "So subtract the centre region."),
      ("12 − 5 = 7.", None)], "7", check="12-5==7"),
  s="Shade regions such as (A ∪ B) ∩ C′ or A ∩ (B ∪ C) by working out each part and combining.",
  sx=ex("Describe in set notation the region 'in A only'.", ["In A, not in B, not in C", "A ∩ B′ ∩ C′"], "A ∩ B′ ∩ C′"),
  mistake="Writing the full value of n(A ∩ B) into the 'A and B only' region without subtracting the centre.",
  tf=tr("How many regions does a three-set Venn diagram have, including the outside?", "8"),
  ts=tr("Write the region 'in exactly two of A, B, C' as a union of three parts.", "(A ∩ B ∩ C′) ∪ (A ∩ C ∩ B′) ∪ (B ∩ C ∩ A′)"),
  diagram="venn3_regions"),
concept("Solving problems with three sets",
  f="Write every given number into the correct region, starting from the middle. Then add up regions to answer the question.",
  rule="n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(A ∩ C) + n(A ∩ B ∩ C).",
  ex=ex("n(A) = 20, n(B) = 18, n(C) = 15, n(A ∩ B) = 7, n(B ∩ C) = 6, n(A ∩ C) = 5, n(A ∩ B ∩ C) = 2. Find n(A ∪ B ∪ C).", [
      ("Add singles: 20 + 18 + 15 = 53.", None),
      ("Subtract pairs: 53 − 7 − 6 − 5 = 35.", "The pairs were counted twice."),
      ("Add the triple back: 35 + 2 = 37.", "The centre was subtracted too many times.")], "37", check="20+18+15-7-6-5+2==37"),
  s="If ε is given, the outside region = n(ε) − n(A ∪ B ∪ C).",
  exam="Draw the Venn diagram with all regions labelled with numbers; it often earns marks on its own.",
  tf=tr("In the example above, how many are in A only?", "10", "20 − (5 + 3 + 2) = 10 where A∩B only = 5, A∩C only = 3.", check="20-(7-2)-(5-2)-2==10"),
  ts=tr("There are 50 students in ε and n(A ∪ B ∪ C) = 37. How many are in none of the sets?", "13", check="50-37==13")),
],
cards=[
 ("Number of regions in a three-set Venn diagram?", "8", "b"),
 ("Which region is filled first?", "The centre, A ∩ B ∩ C.", "b"),
 ("Set notation for 'A only'?", "A ∩ B′ ∩ C′", "s"),
 ("n(A ∪ B ∪ C) formula?", "Sum of singles − sum of pairs + triple.", "s"),
 ("What does A′ mean?", "Elements not in A.", "f"),
 ("What does ∩ mean?", "Intersection: in both sets.", "f"),
],
quiz=[
 q("mcq","E","b","The region common to A, B and C is","A ∩ B ∩ C",opts=["A ∪ B ∪ C","A′ ∩ B′ ∩ C′","A ∪ (B ∩ C)"],exp="∩ means 'and'."),
 q("mcq","E","f","If n(A ∩ B) = 9 and n(A ∩ B ∩ C) = 4, the number in A and B but not C is","5",opts=["13","9","4"],exp="9 − 4.",check="9-4==5"),
 q("mcq","I","b","The region outside all three sets is","(A ∪ B ∪ C)′",opts=["A ∩ B ∩ C","A′ ∪ B′","A ∪ B ∪ C"],exp="Complement of the union."),
 q("numeric","I","s","n(A) = 15, n(B) = 12, n(C) = 10, each pair overlaps in 4, and all three in 1. Find n(A ∪ B ∪ C).","26",check="15+12+10-4-4-4+1==26",exp="37 − 12 + 1.",accept=["26"]),
 q("short_answer","A","s","In a group of 40 students, 20 study Art, 18 Music, 15 Dance; 8 Art and Music, 6 Music and Dance, 5 Art and Dance; 3 all three. How many study none of these?","3",steps=["n(union) = 53 − 19 + 3 = 37","Students in no set = 40 − 37 = 3"],exp="Inclusion–exclusion.",check="40-(20+18+15-8-6-5+3)==3"),
 q("mcq","A","b","Using the data in the previous question, how many study Art only?","10",opts=["20","12","7"],steps=["Art & Music only = 5, Art & Dance only = 2, all three = 3","Art only = 20 − 5 − 2 − 3 = 10"],exp="Subtract every overlap region inside Art.",check="20-(8-3)-(5-3)-3==10"),
],
formulas=[
 fm("Union of three sets","n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(A ∩ C) + n(A ∩ B ∩ C)",example="53 − 18 + 2 = 37",check="20+18+15-7-6-5+2==37"),
 fm("Two-only region","n(A ∩ B ∩ C′) = n(A ∩ B) − n(A ∩ B ∩ C)",example="12 − 5 = 7",check="12-5==7"),
 fm("Outside region","n((A ∪ B ∪ C)′) = n(ε) − n(A ∪ B ∪ C)",example="50 − 37 = 13",check="50-37==13"),
],
)
