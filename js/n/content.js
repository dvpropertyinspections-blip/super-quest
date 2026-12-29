/* Number Quest worlds, missions and everything the guide says.
   Each mission: t title, k skills it teaches, f the skill used in the action game, plan the games in order. */
(function (root) {
  const M = (t, k, plan, f) => ({ t, k: k.split(" "), plan: plan.split(" "), f });
  const WORLDS = [
    { id: "w1", g: 3, name: "Moon Meadow", focus: "Grade 3", boss: "Mower Max", intro: "Welcome to Moon Meadow! The Glitch King has turned the robots wild. Use your number power to fix them!", missions: [
      M("Power Digits", "pv3 cmp3", "learn climb battle"), M("Plus Power", "add3 round3", "learn run battle", "add3"), M("Easy Tables", "x2", "learn blast battle", "x2"), M("Minus Power", "sub3", "learn run battle", "sub3"), M("Middle Tables", "x3", "learn match battle", "x3"), M("Coin Counter", "mny3", "learn climb battle")] },
    { id: "w2", g: 3, name: "Candy Comet", focus: "Grade 3", boss: "Gummy Gears", intro: "Candy Comet! So sweet, and so many sticky robots. Let's go!", missions: [
      M("Tricky Tables", "x7", "learn blast battle", "x7"), M("Fair Shares", "div3", "learn run battle", "div3"), M("Pie Pieces", "frac3", "learn climb battle"), M("Mystery Number", "eq3 pat3", "learn blast battle", "eq3"), M("Shape Shifter", "shape3 len3 ang3", "learn climb battle"), M("Time and Graphs", "time3 data3", "learn climb battle")] },
    { id: "w3", g: 4, name: "Dusty Dunes", focus: "Grade 4", boss: "Sandstorm Sid", intro: "It is hot in the Dusty Dunes. Bigger numbers live here. You are ready!", missions: [
      M("Tiny Tenths", "dec4", "learn climb battle"), M("Thousands", "add4", "learn climb battle"), M("Desert Dollars", "dadd4", "learn run battle", "dadd4"), M("Tables to 12", "x12", "learn blast battle", "x12"), M("Times Turbo", "ten4 mul4", "learn run battle", "ten4"), M("Dividing Dunes", "div4", "learn match battle", "div3")] },
    { id: "w4", g: 4, name: "Neon City", focus: "Grade 4", boss: "DJ Overload", intro: "Neon City! The lights are bright, and the robots like loud music. Turn it down!", missions: [
      M("Prime Time", "prime4", "learn match battle", "x12"), M("Equal Parts", "eqf4", "learn climb battle"), M("Percent Party", "pct4", "learn blast battle", "pct4"), M("Code Breaker", "ord4 eq4 seq4", "learn run battle", "ord4"), M("Angle City", "ang4 cls4 area4", "learn climb battle"), M("Clock Tower", "time4 data4", "learn climb battle")] },
    { id: "w5", g: 5, name: "Frost Ring", focus: "Grade 5", boss: "Frostbyte", intro: "Brrr! Welcome to Frost Ring. These numbers go into the millions!", missions: [
      M("Millions", "num5 dec5", "learn climb battle"), M("Snow Sums", "add5 dadd5", "learn blast battle", "dadd5"), M("Divide Tricks", "dvs5", "learn match battle", "div3"), M("Double Digits", "mul5", "learn run battle", "x12"), M("Left Overs", "div5", "learn climb battle"), M("Mixed Up", "mix5", "learn climb battle")] },
    { id: "w6", g: 5, name: "Mushroom Moon", focus: "Grade 5", boss: "Venus Volt", intro: "Mushroom Moon is full of giant plants. Watch your step, hero!", missions: [
      M("Fraction Fight", "fad5", "learn run battle", "fad5"), M("Ratio River", "rat5", "learn climb battle"), M("Letter Lab", "ord5 exp5", "learn blast battle", "ord5"), M("Mirror Maze", "sym5 area5", "learn climb battle"), M("Map Master", "cor5 lin5", "learn climb battle"), M("Data Den", "mode5", "learn climb battle")] },
    { id: "w7", g: 6, name: "Forge Star", focus: "Grade 6", boss: "Smelter", intro: "This is Forge Star, where the robots are made. It is time to shut it down!", missions: [
      M("Below Zero", "int6", "learn run battle", "int6"), M("Power Up", "pow6", "learn climb battle"), M("Decimal Forge", "dmu6", "learn blast battle", "dmu6"), M("Long Division", "ddi6", "learn climb battle"), M("Fraction Fire", "fde6 fad6", "learn match battle", "fde6"), M("Part Of It", "fmu6", "learn climb battle")] },
    { id: "w8", g: 6, name: "Robot Core", focus: "Grade 6", boss: "The Glitch King", intro: "You made it to the Robot Core. The Glitch King is waiting. Finish the quest!", missions: [
      M("Rate Race", "rate6 pof6", "learn run battle", "pof6"), M("Equation Core", "ord6 eq6", "learn blast battle", "ord6"), M("Build It", "area6 vol6", "learn climb battle"), M("Grid Jump", "car6 trn6", "learn climb battle"), M("Machines", "fun6", "learn climb battle"), M("Lucky Spin", "prb6", "learn climb battle")] }
  ];
  // the quick check: a few skills from each world, stopping as soon as it gets hard
  const CHECK = [["add3", "x2", "sub3", "x3"], ["x7", "div3", "frac3", "eq3"], ["dec4", "dadd4", "x12", "ten4"], ["eqf4", "pct4", "ord4", "eq4"], ["dvs5", "dadd5", "mix5", "num5"], ["fad5", "rat5", "ord5", "exp5"], ["int6", "dmu6", "fde6", "fmu6"]];
  const SAY = {
    welcome: "Welcome to Number Quest!", pick: "Pick your hero!", checkIntro: "First, a quick power check. If you are not sure, just guess!", checkDone: "Your power is ready! Blast off!",
    map: "Tap the glowing spot to start your mission.", learn: "Watch this! Here is your new power.", guided: "Now you try one. I will help.", run: "Hop on your board! Fly to the right answer.", blast: "Blast the right answer!", match: "Find the matching pairs.", battle: "A wild robot! Answer to attack!", boss: "Boss battle! You can do this!", climb: "Climb to the treasure! Each right answer is one step up.",
    good1: "Great!", good2: "You got it!", good3: "Awesome!", good4: "Boom!", good5: "Nice thinking!", good6: "Super!", good7: "Smart!", try1: "Almost! Look at this.", try2: "Good try! Here is some help.", try3: "So close! Look here.", its: "Here is the answer. Now you put it in.", itsTap: "It is this one.",
    win: "Mission complete!", bossWin: "You beat the boss! A new world is open!", finalWin: "You did it! You beat the Glitch King, and saved the galaxy! You are a number hero!", chest: "Tap the chest!", again: "That was a tough one. Let's try it again and get even stronger!",
    training: "Welcome to the training arena. Let's power up your tricky skills!", tables: "Times tables tower! Pick a number.", tableLearn: "Tap a row to hear it. Then start the race.", race: "Go! Answer as many as you can!", raceCalm: "Take your time. Answer every one.", best: "New record!", raceEnd: "Great race!", tableGold: "You turned the whole table gold!",
    brain: "Brain gym! Pick a puzzle.", pyramid: "Each block is the two blocks below it, added together. Fill in the missing blocks.", sudoku: "Every row, every column, and every box needs one, two, three, and four.", target: "Use the numbers and signs to make the target number.", target2: "Tap a number, then a sign, then another number.", puzzleWin: "Puzzle solved! Your brain just got stronger!",
    shop: "Welcome to the shop! What would you like?", poor: "You need more coins. Play a mission to earn some!", bought: "Looking good, hero!", daily: "Daily quest complete! Open your treasure!", back: "Welcome back, hero!", locked: "Beat the boss to open this world.", lockedM: "Finish the mission before this one first.", breakTime: "You have worked hard today. Time for a break. See you tomorrow, hero!", monsters: "These are the robots you have fixed."
  };
  const HOME = {}; // which world a skill belongs to
  WORLDS.forEach((W, wi) => W.missions.forEach((m, mi) => { m.id = W.id + "m" + (mi + 1); m.wi = wi; m.mi = mi; m.k.forEach(id => HOME[id] = wi); }));
  const C = { WORLDS, CHECK, SAY, HOME };
  root.NQ = Object.assign(root.NQ || {}, { C }); if (typeof module !== "undefined") module.exports = C;
})(typeof window !== "undefined" ? window : globalThis);
