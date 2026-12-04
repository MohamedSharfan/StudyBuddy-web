from dsl import *

CH = chapter(
intro_f="A company can raise money by selling shares. If you buy shares you own a small part of the company. You may earn a dividend each year, and you may make a profit (or loss) when you sell.",
intro_s="Solve problems on buying and selling shares at market price, dividends, annual income, percentage return on investment, and capital gain or loss.",
pre="Percentage = part ÷ whole × 100. Profit = selling price − cost price.",
concepts=[
concept("Shares, market price and dividends",
  f="The market price is what one share costs on the share market today. A dividend is money the company pays per share from its profits.",
  life="The Colombo Stock Exchange is where shares of Sri Lankan companies are bought and sold.",
  rule="Cost of shares = number of shares × market price.  Annual income = number of shares × dividend per share.",
  ex=ex("Nimal buys 400 shares at Rs 35 each. The company pays a dividend of Rs 2.50 per share. Find his investment and annual income.", [
      ("Investment = 400 × 35 = Rs 14 000.", "Shares are bought at the market price."),
      ("Annual income = 400 × 2.50 = Rs 1000.", "Dividend is paid on every share.")], "Rs 14 000; Rs 1000", check="400*35==14000 and 400*2.5==1000"),
  s="Number of shares = money invested ÷ market price. Return on investment (%) = annual income ÷ investment × 100.",
  sx=ex("Rs 45 000 is invested in shares priced at Rs 30. The dividend is Rs 1.80 per share. Find the percentage return.", ["Shares = 45 000 ÷ 30 = 1500", "Income = 1500 × 1.80 = Rs 2700", "Return = 2700 ÷ 45 000 × 100 = 6%"], "6%", check="45000/30==1500 and close(1500*1.8,2700) and close(2700/45000*100,6)"),
  mistake="Calculating the dividend on the money invested instead of per share.",
  tf=tr("How many shares at Rs 25 each can be bought for Rs 10 000?", "400", check="10000/25==400"),
  ts=tr("A company pays a dividend of Rs 3 per share. How much must be invested in shares priced at Rs 40 to earn an annual income of Rs 4500?", "Rs 60 000", "Shares = 1500; 1500 × 40.", check="4500/3*40==60000")),
concept("Capital gain and changing investments",
  f="If you sell shares for more than you paid, the extra is a capital gain. If you sell for less, it is a capital loss.",
  rule="Capital gain = number of shares × (selling price − buying price).",
  ex=ex("Kumari bought 600 shares at Rs 20 and sold them at Rs 26. Find her capital gain.", [
      ("Gain per share = 26 − 20 = Rs 6.", None),
      ("Capital gain = 600 × 6 = Rs 3600.", None)], "Rs 3600", check="600*(26-20)==3600"),
  s="When moving money from one company to another: sale money → number of new shares = sale money ÷ new market price; compare annual incomes.",
  sx=ex("A person sells 800 shares at Rs 45 and buys shares of another company at Rs 60, which pays Rs 4 per share. Find the new annual income.", ["Sale money = 800 × 45 = 36 000", "New shares = 36 000 ÷ 60 = 600", "Income = 600 × 4 = Rs 2400"], "Rs 2400", check="800*45/60*4==2400"),
  tf=tr("500 shares bought at Rs 30 are sold at Rs 27. Find the capital loss.", "Rs 1500", check="500*(30-27)==1500"),
  ts=tr("Shares bought at Rs 40 are sold at Rs 50. Find the percentage capital gain.", "25%", check="(50-40)/40*100==25")),
],
cards=[
 ("What is a share's market price?", "The price at which one share is bought or sold on the market today.", "b"),
 ("What is a dividend?", "Money paid by a company for each share held.", "b"),
 ("Annual income from shares?", "Number of shares × dividend per share.", "b"),
 ("Number of shares bought?", "Money invested ÷ market price.", "b"),
 ("What is a capital gain?", "The profit made when shares are sold for more than they cost.", "f"),
 ("Percentage return on investment?", "Annual income ÷ investment × 100.", "s"),
],
quiz=[
 q("mcq","E","b","The cost of 200 shares at Rs 15 each is","Rs 3000",opts=["Rs 300","Rs 215","Rs 30 000"],exp="200 × 15.",check="200*15==3000"),
 q("numeric","E","f","A company pays a dividend of Rs 2 per share. Find the annual income from 350 shares (Rs).","700",check="350*2==700",exp="350 × 2.",accept=["700","Rs 700"]),
 q("mcq","I","b","Rs 24 000 buys shares at Rs 48 each. The number of shares is","500",opts=["480","50","1152"],exp="24 000 ÷ 48.",check="24000/48==500"),
 q("mcq","I","b","900 shares bought at Rs 12 are sold at Rs 15. The capital gain is","Rs 2700",opts=["Rs 3000","Rs 13 500","Rs 1800"],exp="900 × 3.",check="900*3==2700"),
 q("mcq","I","s","Shares priced at Rs 50 pay a dividend of Rs 4 per share. The percentage return on investment is","8%",opts=["4%","12.5%","20%"],exp="4 ÷ 50 × 100.",check="4/50*100==8"),
 q("short_answer","A","s","Sunil invests Rs 60 000 in shares at Rs 40 each. The dividend is Rs 3 per share. After receiving one year's dividend he sells all the shares at Rs 46. Find his total gain (dividend + capital gain).","Rs 13 500",steps=["Shares = 1500","Dividend = 1500 × 3 = 4500","Capital gain = 1500 × 6 = 9000","Total = Rs 13 500"],exp="Add income and capital gain.",check="1500*3+1500*6==13500"),
 q("mcq","A","s","Which investment gives the higher return: Company A (price Rs 25, dividend Rs 2) or Company B (price Rs 40, dividend Rs 3)?","Company A (8%)",opts=["Company B (7.5%)","Both give the same","Company B (8%)"],exp="A: 2/25 = 8%. B: 3/40 = 7.5%.",check="2/25>3/40"),
],
formulas=[
 fm("Number of shares","Shares = investment ÷ market price",example="Rs 45 000 at Rs 30 → 1500 shares",check="45000/30==1500"),
 fm("Annual income","Income = shares × dividend per share",example="400 × Rs 2.50 = Rs 1000",check="400*2.5==1000"),
 fm("Return on investment","Return % = income ÷ investment × 100",example="2700/45 000 → 6%",check="close(2700/45000*100,6)"),
 fm("Capital gain","Gain = shares × (selling price − buying price)",example="600 × (26 − 20) = Rs 3600",check="600*6==3600"),
],
)
