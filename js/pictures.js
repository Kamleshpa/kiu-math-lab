/* The picture behind every skill: the model a strong Grade 5 student "sees" when reading the problem.
   see:  the picture, in a few words (used in "See it" mode and given to the grader)
   draw: what to draw (used in "Draw it" and "Sketch it" mode)
   Pictures follow the representations Illustrative Mathematics uses in each unit. */
(function () {
  const P = {
    /* Unit 1 · Volume */
    "u1.count": ["layers of unit cubes stacked like floors of a building", "Draw the bottom layer as a grid. Write how many cubes are in it and how many layers there are."],
    "u1.layers": ["one layer of cubes, copied once for every layer", "Draw one layer as a grid of squares and label it. Show the layers stacked up."],
    "u1.formula": ["a box: length × width makes the base layer, height counts the layers", "Draw the box and label length, width and height. Show base × height."],
    "u1.expression": ["one layer (length × width) repeated height times", "Draw the prism with its edges labeled and circle the layer you multiply first."],
    "u1.baseArea": ["a base of B square units with layers stacked h high", "Draw the base, write its area inside, and show the height (or the missing edge with a ?)."],
    "u1.composite": ["the figure split into two boxes that don't overlap", "Draw the figure, draw a line where you split it, and label each part's edges and volume."],
    "u1.word": ["the real box in the story with its three edges labeled", "Sketch the box from the story and label each edge with its number and unit."],
    /* Unit 2 · Fractions as division, fraction × whole, area */
    "u2.quotient": ["things being shared equally, each one cut into as many pieces as there are people", "Draw the things being shared, show the cuts, and color one person's share."],
    "u2.fracOfWhole": ["a tape diagram of the whole, cut into equal parts with some parts shaded", "Draw a tape for the whole number. Split it into the denominator's number of parts, label one part, shade the numerator's number of parts."],
    "u2.areaUnit": ["a 1-by-1 square cut into columns and rows; one small piece is shaded", "Draw a square, cut it into columns and rows, and shade one piece. Label its width and height."],
    "u2.areaFrac": ["a unit square cut into columns and rows, with a shaded rectangle of whole pieces", "Draw a unit square, cut it by both denominators, and shade the rectangle. Count shaded pieces and all pieces."],
    "u2.mixedArea": ["a rectangle split into a whole-number part and a fraction part (partial products)", "Draw the rectangle split into parts, label each side, and write each part's area."],
    "u2.word": ["a tape diagram or sharing picture of the story", "Draw a tape or the things being shared. Label what you know and put ? on what you want."],
    /* Unit 3 · Multiplying and dividing fractions */
    "u3.fxf": ["a square with one fraction shaded one way and the other shaded across it; the overlap is the product", "Draw a square, shade one fraction in columns and the other in rows, and label the overlap."],
    "u3.mixedMult": ["a rectangle split into whole and fraction parts, each part's area added up", "Draw an area model with the whole and fraction parts, and write each partial product."],
    "u3.scaling": ["a number line with 1 marked: factors left of 1 shrink, factors right of 1 grow", "Draw a number line, mark 1, and mark the fraction. Show whether the product shrinks or grows."],
    "u3.unitDivWhole": ["a small piece being split into even smaller equal shares", "Draw the whole, shade the unit fraction, and split it into the equal shares."],
    "u3.wholeDivUnit": ["a number line with jumps of the unit fraction, counting how many fit", "Draw a number line from 0 to the whole number and show the jumps. Count them."],
    "u3.divWord": ["a picture of the story: groups fitting into an amount (÷), sharing a part (÷), or a part of an amount (×)", "Draw the story. Show what is being shared, grouped or taken a part of."],
    /* Unit 4 · Multi-digit × and ÷ */
    "u4.partial": ["a rectangle split into tens and ones on each side, one product in each part", "Draw the area model. Label each side with tens and ones and write each part's product."],
    "u4.mult": ["an area model or the algorithm where the tens digit is really tens", "Write the partial products (or the algorithm) and label which ones are tens."],
    "u4.estimate": ["each number rounded to a friendly number close by", "Show each number rounded to a friendly number, then the easy multiplication or division."],
    "u4.div": ["taking away friendly chunks of the divisor (partial quotients)", "Write your partial quotients: each chunk you took away, and what was left."],
    "u4.missing": ["a rectangle with one side known, the area known, and a ? on the other side", "Draw a rectangle. Label the area inside, the known side, and ? for the missing side."],
    "u4.remainder": ["the groups from the story, with the leftovers set aside", "Draw the groups (vans, boxes, teams…) and show where the leftovers go."],
    /* Unit 5 · Decimals */
    "u5.pvValue": ["a place value chart: each place is 10 times the place to its right", "Draw a place value chart and put each digit in its column."],
    "u5.readWrite": ["a place value chart from thousands down to thousandths", "Draw a place value chart and put each digit where it belongs."],
    "u5.compare": ["both numbers in a place value chart, lined up at the decimal point", "Line the numbers up at the decimal point (add zeros so they're the same length) and compare place by place."],
    "u5.round": ["a number line between the two possible rounded numbers, with the halfway point marked", "Draw a number line with the two choices at the ends and the halfway point. Mark the number."],
    "u5.addSub": ["the numbers lined up by place value, tenths under tenths", "Write the numbers lined up at the decimal point, or draw a place value chart."],
    "u5.pow10": ["digits sliding left (×) or right (÷) on a place value chart, one place for each 10", "Draw a place value chart and arrows showing how far each digit moves."],
    "u5.multDec": ["a 10-by-10 grid (or area model) where tenths × tenths make hundredths", "Draw a grid or area model and label the parts in tenths and hundredths."],
    "u5.divDec": ["how many groups of the divisor fit into the number", "Draw the amount and show how many groups of the divisor fit."],
    /* Unit 6 · Measurement and adding/subtracting fractions */
    "u6.convert": ["each big unit broken into the smaller units", "Draw each big unit and split it into the small units (or make a two-column table)."],
    "u6.addFrac": ["two bars cut into different-size pieces, re-cut into same-size pieces", "Draw a bar for each fraction, then cut both into pieces of the same size."],
    "u6.subFrac": ["a bar or number line with same-size pieces, some taken away", "Draw a bar or number line using a common denominator and show the part you take away."],
    "u6.benchmark": ["a number line from 0 to 1 with 1/2 marked", "Draw a number line with 0, 1/2 and 1, and mark where each fraction sits."],
    "u6.linePlot": ["a line plot: an X over each value on a fraction number line", "Draw the line plot or list the values, and show the adding or comparing you did."],
    "u6.fracWord": ["a tape diagram or number line of the story's amounts", "Draw a tape or number line. Label the amounts you know and ? for what you're finding."],
    /* Unit 7 · Coordinate plane and shapes */
    "u7.readPoint": ["walking from (0, 0): across first, then up", "Draw the path from the origin: an arrow across for x, then an arrow up for y."],
    "u7.findPoint": ["walking from (0, 0): across first, then up", "Draw the path from the origin: an arrow across, then an arrow up. Label the point."],
    "u7.distance": ["two points on the same line across or up, the gap counted by subtracting", "Plot the points, draw the segment, and label its length."],
    "u7.fourth": ["a rectangle on the grid whose corners line up across and up", "Plot the three corners, draw the sides, and mark the fourth corner."],
    "u7.patterns": ["two lists side by side, and the pairs plotted as points", "Write both patterns in a table, or plot the pairs on a grid."],
    "u7.quad": ["the shape family tree: what each shape needs (parallel sides, equal sides, right angles)", "Draw the shape and mark its equal sides, parallel sides and right angles."],
    "u7.tri": ["the triangle with right-angle boxes and tick marks for equal sides", "Draw the triangle. Mark any right angle with a box and equal sides with tick marks."],
    /* Unit 8 · Putting it all together */
    "u8.exprEval": ["the expression with the first step (parentheses) circled, then the next", "Rewrite the expression and circle what you do first, second and third."],
    "u8.exprWrite": ["the words turned into steps in order, with parentheses around what happens first", "Write the steps from the words in order, then show where the parentheses go."],
    "u8.multiStep": ["a tape diagram or step list for each part of the story", "Draw a tape diagram or number each step, and label what each number means."],
  };
  window.MQ.pictureOf = (key) => {
    const p = P[key];
    return p ? { see: p[0], draw: p[1] } : { see: "a picture of the problem", draw: "Draw a picture or model of the problem and label it." };
  };
  window.MQ.pictureKeys = () => Object.keys(P);
})();
