/* More "Explain it" problems: two more per unit, each built around a picture to hold in your head.
   Same shape as the templates in explain.js. */
(function () {
  const MQ = window.MQ, U = MQ.U;
  const { ri, pick, R } = U;
  const t = (r) => U.txt(r);
  const money = (c) => `$${(c / 100).toFixed(2)}`;
  const more = {
    u1: [
      { id: "growBox", title: "Make the box taller", gen: () => {
        const l = ri(2, 6), w = ri(2, 5), h = ri(2, 5), k = pick([2, 3]), V = l * w * h;
        const word = k === 2 ? "twice" : "three times";
        return {
          prompt: `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. A new box has the same base but is <b>${word} as tall</b>.<br>What is the volume of the new box? Explain using layers.`,
          answer: `${V * k} cubic cm`, num: R(V * k),
          ideas: [`One layer has ${l} × ${w} = ${l * w} cubes`, `The new box has ${h * k} layers, which is ${k} times as many`, `${k} times the layers means ${k} times the volume: ${V} × ${k} = ${V * k}`],
          draw: `Draw the old box with its layers, then show the new box with ${k} times as many layers.`, mustDraw: true,
          model: `Each layer has ${l} × ${w} = ${l * w} cubes. The old box has ${h} layers, so its volume is ${V} cubic cm. The new box is ${word} as tall, so it has ${h * k} of the same layers. ${l * w} × ${h * k} = ${V * k}, which is ${k} times ${V}. The new volume is ${V * k} cubic cm.`,
        };
      } },
      { id: "bigCubes", title: "Packing bigger cubes", gen: () => {
        const a = ri(1, 4), b = ri(1, 3), c = ri(1, 3), l = 2 * a, w = 2 * b, h = 2 * c, n = a * b * c;
        return {
          prompt: `A box is ${l} inches long, ${w} inches wide and ${h} inches tall. How many cubes that are <b>2 inches on each side</b> fit in the box with no gaps?<br>Explain what you picture.`,
          answer: `${n} cubes`, num: R(n),
          ideas: [`${l} ÷ 2 = ${a} big cubes fit along the length, ${w} ÷ 2 = ${b} along the width`, `${h} ÷ 2 = ${c} layers of big cubes`, `${a} × ${b} × ${c} = ${n} cubes (not ${l * w * h}, because each big cube takes 8 small spaces)`],
          draw: `Draw the box and mark off 2-inch steps along each edge.`, mustDraw: true,
          model: `Along the ${l}-inch length, ${a} cubes fit (${l} ÷ 2). Along the width, ${b} fit (${w} ÷ 2). That makes a layer of ${a} × ${b} = ${a * b} big cubes. The box is ${h} inches tall, so there are ${c} layers. ${a * b} × ${c} = ${n} cubes.`,
        };
      } },
    ],
    u2: [
      { id: "fracOfGroup", title: "Part of a group", gen: () => {
        const d = pick([3, 4, 5, 6]), n = ri(1, d - 1), per = ri(3, 8), total = d * per;
        return {
          prompt: `There are ${total} students in the band. <b>${U.f(n, d)}</b> of them play a drum.<br>How many students play a drum? Explain with a tape diagram.`,
          answer: `${n * per} students`, num: R(n * per),
          ideas: [`Splits ${total} into ${d} equal parts of ${per}`, `Takes ${n} of those parts`, `${n} × ${per} = ${n * per} students`],
          draw: `Draw a tape for all ${total} students. Split it into ${d} equal parts and shade ${n}.`, mustDraw: true,
          model: `I drew a tape for ${total} students and split it into ${d} equal parts. Each part is ${total} ÷ ${d} = ${per} students. ${n}/${d} means ${n} of those parts: ${n} × ${per} = ${n * per}. So ${n * per} students play a drum.`,
        };
      } },
      { id: "garden", title: "A tiny garden", gen: () => {
        const [a, b] = pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4]]), [c, d] = pick([[1, 2], [2, 3], [3, 5], [1, 3], [3, 4]]);
        const area = R(a * c, b * d);
        return {
          prompt: `A garden bed is <b>${U.f(a, b)} meter</b> long and <b>${U.f(c, d)} meter</b> wide.<br>What is its area in square meters? Explain using a 1-meter square.`,
          answer: `${t(area)} square meter`, num: area,
          ideas: [`Draws a 1-by-1 square and cuts it into ${b} by ${d} = ${b * d} small pieces`, `The garden covers ${a} × ${c} = ${a * c} of those pieces`, `Area = ${a * c}/${b * d}${t(area) !== `${a * c}/${b * d}` ? ` = ${t(area)}` : ""} square meter`],
          draw: `Draw a square for 1 square meter. Cut it into ${b} columns and ${d} rows, then shade the garden.`, mustDraw: true,
          model: `I drew a 1-meter square and cut it into ${b} columns and ${d} rows, which makes ${b * d} equal pieces. The garden is ${a} column${a > 1 ? "s" : ""} wide and ${c} row${c > 1 ? "s" : ""} tall, so it covers ${a * c} pieces. That's ${a * c}/${b * d} of the square, ${t(area) !== `${a * c}/${b * d}` ? `which is ${t(area)} ` : ""}square meter.`,
        };
      } },
    ],
    u3: [
      { id: "partOfPart", title: "A part of a part", gen: () => {
        const a = pick([2, 3, 4]), [b, c] = pick([[1, 2], [2, 3], [3, 4], [1, 3], [2, 5]]);
        const ans = R(b, a * c);
        return {
          prompt: `<b>${U.f(1, a)}</b> of a garden is planted with flowers. <b>${U.f(b, c)}</b> of the flower part has roses.<br>What fraction of the <b>whole garden</b> has roses? Explain with a drawing.`,
          answer: `${t(ans)} of the garden`, num: ans,
          ideas: [`Shades ${U.txt(R(1, a))} of a square, then ${b}/${c} of that part`, `The square is now cut into ${a} × ${c} = ${a * c} equal pieces`, `${b} piece${b > 1 ? "s are" : " is"} roses, so ${b}/${a * c}${t(ans) !== `${b}/${a * c}` ? ` = ${t(ans)}` : ""} (that's ${U.txt(R(b, c))} × 1/${a})`],
          draw: `Draw a square garden. Shade 1/${a} one way, then split that part into ${c} and mark ${b}.`, mustDraw: true,
          model: `I drew a square and cut it into ${a} columns, then shaded 1 column for flowers. I cut the square into ${c} rows too, so there are ${a * c} equal pieces. Roses are ${b} of the ${c} pieces in the flower column, so ${b} out of ${a * c} pieces: ${b}/${a * c}${t(ans) !== `${b}/${a * c}` ? `, which is ${t(ans)}` : ""} of the garden. That's ${U.txt(R(b, c))} × 1/${a}.`,
        };
      } },
      { id: "frogJumps", title: "Frog jumps", gen: () => {
        const [a, b] = pick([[3, 4], [2, 3], [1, 2], [5, 6], [3, 8]]), n = ri(3, 8), dist = R(n * a, b);
        return {
          prompt: `A frog jumps <b>${U.f(a, b)} foot</b> each jump. How far does it go in <b>${n} jumps</b>?<br>Show the jumps on a number line and explain.`,
          answer: `${t(dist)} feet`, num: dist,
          ideas: [`Each jump is ${a}/${b}, so ${n} jumps is ${n} × ${a}/${b}`, `${n * a} jumps of 1/${b} = ${n * a}/${b}`, `${n * a}/${b} = ${t(dist)} feet`],
          draw: `Draw a number line in feet, cut into ${b === 2 ? "halves" : b === 3 ? "thirds" : b === 4 ? "fourths" : b === 6 ? "sixths" : "eighths"}, and draw ${n} jumps.`, mustDraw: true,
          model: `On a number line cut into 1/${b}s, each jump covers ${a} of those pieces. ${n} jumps cover ${n} × ${a} = ${n * a} pieces, so the frog goes ${n * a}/${b} feet. ${t(dist) !== `${n * a}/${b}` ? `That's ${t(dist)} feet.` : ""}`,
        };
      } },
    ],
    u4: [
      { id: "doubleHalf", title: "Double one, halve the other", gen: () => {
        const a = pick([5, 25, 15, 35, 45]), b = 2 * ri(6, 24), p = a * b;
        return {
          prompt: `${U.name()} says <b>${a} × ${b}</b> has the same answer as <b>${a * 2} × ${b / 2}</b>.<br>Is that true? Find the product and explain it with a rectangle.`,
          answer: `${p}`, num: R(p),
          ideas: [`A ${a}-by-${b} rectangle can be cut in half along the ${b} side`, `The two halves (each ${a} by ${b / 2}) put end to end make a ${a * 2}-by-${b / 2} rectangle with the same area`, `${a * 2} × ${b / 2} = ${p}`],
          draw: `Draw a ${a}-by-${b} rectangle, cut it in half, and move one half to make a new rectangle.`, mustDraw: false,
          model: `Yes. Picture a rectangle ${a} by ${b}. Cut it in half so each half is ${a} by ${b / 2}. Put the halves end to end: now it's ${a * 2} by ${b / 2}. Nothing was added or lost, so the area is the same. ${a * 2} × ${b / 2} = ${p}, so ${a} × ${b} = ${p} too.`,
        };
      } },
      { id: "divArea", title: "Division as a missing side", gen: () => {
        const d = ri(12, 36), q1 = ri(2, 6) * 10, q2 = ri(1, 9), q = q1 + q2, n = d * q;
        return {
          prompt: `A rectangle has an area of <b>${n.toLocaleString("en-US")} square units</b>. One side is <b>${d}</b> units.<br>How long is the other side? Explain using an area model.`,
          answer: `${q} units`, num: R(q),
          ideas: [`Thinks of ${n} ÷ ${d} as ${d} × ? = ${n}`, `Takes a chunk: ${d} × ${q1} = ${d * q1}, leaving ${n - d * q1}`, `${d} × ${q2} = ${d * q2}, so the side is ${q1} + ${q2} = ${q}`],
          draw: `Draw the rectangle with side ${d}. Split it into parts and write each part's area inside.`, mustDraw: true,
          model: `The rectangle is ${d} by ?. A big piece ${d} by ${q1} has area ${d * q1}. That leaves ${n} − ${d * q1} = ${n - d * q1}. ${d} × ${q2} = ${d * q2}, so the last piece is ${d} by ${q2}. The other side is ${q1} + ${q2} = ${q} units. Check: ${d} × ${q} = ${n}.`,
        };
      } },
    ],
    u5: [
      { id: "roundLine", title: "Round on a number line", gen: () => {
        const w = ri(1, 9), tdig = ri(0, 8), h = pick([1, 2, 3, 4, 6, 7, 8, 9]), n = w + tdig / 10 + h / 100;
        const s = n.toFixed(2), lo = (w + tdig / 10).toFixed(1), hi = (w + (tdig + 1) / 10).toFixed(1), mid = (w + tdig / 10 + 0.05).toFixed(2);
        const ans = h >= 5 ? hi : lo;
        return {
          prompt: `Round <b>${s}</b> to the nearest <b>tenth</b>. Explain using a number line.`,
          answer: ans, num: U.parse(ans),
          ideas: [`${s} is between ${lo} and ${hi}`, `The halfway point is ${mid}`, `${s} is ${h >= 5 ? "past" : "before"} halfway, so it rounds to ${ans}`],
          draw: `Draw a number line from ${lo} to ${hi}. Mark the halfway point and ${s}.`, mustDraw: true,
          model: `${s} is between the tenths ${lo} and ${hi}. Halfway between them is ${mid}. ${s} is ${h >= 5 ? "more" : "less"} than ${mid}, so it is closer to ${ans}. ${s} rounds to ${ans}.`,
        };
      } },
      { id: "gridTimes", title: "Tenths times tenths", gen: () => {
        const a = ri(2, 9), b = ri(2, 9), p = a * b;
        const ans = U.num(p / 100);
        return {
          prompt: `Find <b>0.${a} × 0.${b}</b>. Explain it with a 10-by-10 grid.<br><span class="muted">(Why is the answer smaller than both numbers?)</span>`,
          answer: ans, num: U.parse(ans),
          ideas: [`The whole grid is 1. Each small square is 1 hundredth`, `Shades ${a} columns (0.${a}) and ${b} rows (0.${b}); the overlap is ${a} × ${b} = ${p} small squares`, `${p} hundredths = ${ans}, smaller because it's a part of a part`],
          draw: `Draw a 10-by-10 square. Shade ${a} columns one way and ${b} rows the other way. Count the overlap.`, mustDraw: true,
          model: `The big square is 1 whole, and each tiny square is 0.01. I shaded ${a} columns for 0.${a} and ${b} rows for 0.${b}. They overlap in ${a} × ${b} = ${p} tiny squares, which is ${p} hundredths = ${ans}. It's smaller than both because I took 0.${a} of 0.${b}, a part of a part.`,
        };
      } },
    ],
    u6: [
      { id: "flourLeft", title: "How much flour is left?", gen: () => {
        const [have, used] = pick([[[3, 1, 2], [1, 3, 4]], [[4, 1, 4], [2, 1, 2]], [[2, 1, 3], [1, 1, 2]], [[5, 1, 2], [2, 2, 3]], [[3, 1, 4], [1, 5, 8]]]);
        const A = R(have[0] * have[2] + have[1], have[2]), B = R(used[0] * used[2] + used[1], used[2]), left = U.sub(A, B);
        const gcd = (x, y) => (y ? gcd(y, x % y) : x), cd = (A.d * B.d) / gcd(A.d, B.d);
        return {
          prompt: `${U.name()} has <b>${U.mixed(...have)} cups</b> of flour and uses <b>${U.mixed(...used)} cups</b> for muffins.<br>How much flour is left? Explain with a number line or tape diagram.`,
          answer: `${t(left)} cups`, num: left,
          ideas: [`Writes both amounts with the same size pieces (a common denominator)`, `Takes away ${t(B)} from ${t(A)}, by regrouping a whole or by counting up`, `${t(left)} cups left`],
          draw: `Draw a number line or tape showing ${t(A)} cups. Mark the part that was used.`, mustDraw: true,
          model: `I need ${t(A)} − ${t(B)}. I use pieces of size 1/${cd}: ${t(A)} = ${A.n * (cd / A.d)}/${cd} and ${t(B)} = ${B.n * (cd / B.d)}/${cd}. Taking away: ${A.n * (cd / A.d)}/${cd} − ${B.n * (cd / B.d)}/${cd} = ${A.n * (cd / A.d) - B.n * (cd / B.d)}/${cd}, which is ${t(left)}. So ${t(left)} cups of flour are left.`,
        };
      } },
      { id: "boardCut", title: "Cutting a board", gen: () => {
        const L = ri(5, 9), k = ri(2, 3), fi = ri(1, 2), ii = ri(2, 10);
        const piece = fi * 12 + ii, left = L * 12 - k * piece;
        if (left <= 0) return more.u6[1].gen();
        return {
          prompt: `A board is <b>${L} feet</b> long. ${U.name()} cuts off <b>${k} pieces</b> that are each <b>${fi} ft ${ii} in</b> long.<br>How many <b>inches</b> of board are left? Explain your steps.`,
          answer: `${left} inches`, num: R(left),
          ideas: [`Changes to inches: ${L} ft = ${L * 12} in, and each piece is ${fi} × 12 + ${ii} = ${piece} in`, `${k} pieces use ${k} × ${piece} = ${k * piece} in`, `${L * 12} − ${k * piece} = ${left} inches left`],
          draw: `Draw a tape for the board. Mark the ${k} pieces and the part left over.`, mustDraw: false,
          model: `First I changed everything to inches. ${L} feet is ${L} × 12 = ${L * 12} inches. Each piece is ${fi} ft ${ii} in = ${fi * 12} + ${ii} = ${piece} inches. ${k} pieces use ${k} × ${piece} = ${k * piece} inches. ${L * 12} − ${k * piece} = ${left} inches are left.`,
        };
      } },
    ],
    u7: [
      { id: "walk", title: "A walk on the grid", gen: () => {
        const x = ri(0, 5), y = ri(0, 5), r = ri(1, 5), u = ri(1, 5), e = [x + r, y + u];
        return {
          prompt: `${U.name()} starts at <b>(${x}, ${y})</b>, walks <b>${r} units right</b>, then <b>${u} units up</b>.<br>Where does the walk end? Explain which number changes for each move.`,
          answer: `(${e[0]}, ${e[1]})`, num: null, pt: e,
          ideas: [`Moving right changes the x-coordinate: ${x} + ${r} = ${e[0]}`, `Moving up changes the y-coordinate: ${y} + ${u} = ${e[1]}`, `Ends at (${e[0]}, ${e[1]})`],
          draw: `Draw a grid, plot the start point, and draw arrows for the moves.`, mustDraw: true,
          model: `Right and left moves change the first number (x). Up and down moves change the second number (y). Going ${r} right: x goes from ${x} to ${e[0]}. Going ${u} up: y goes from ${y} to ${e[1]}. The walk ends at (${e[0]}, ${e[1]}).`,
        };
      } },
      { id: "rectPerim", title: "Perimeter from corners", gen: () => {
        const x1 = ri(0, 4), y1 = ri(0, 4), w = ri(2, 6), h = ri(2, 5), x2 = x1 + w, y2 = y1 + h;
        return {
          prompt: `A rectangle has corners at (${x1}, ${y1}), (${x2}, ${y1}), (${x2}, ${y2}) and (${x1}, ${y2}).<br>What is its perimeter? Explain how you found the side lengths.`,
          answer: `${2 * (w + h)} units`, num: R(2 * (w + h)),
          ideas: [`Bottom side: x goes from ${x1} to ${x2}, so it is ${w} units`, `Left side: y goes from ${y1} to ${y2}, so it is ${h} units`, `Perimeter = ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}`],
          draw: `Plot the four corners, connect them, and label each side's length.`, mustDraw: true,
          model: `The bottom side goes from (${x1}, ${y1}) to (${x2}, ${y1}). Only x changes, from ${x1} to ${x2}, so it's ${w} units long. The side going up changes y from ${y1} to ${y2}, so it's ${h} units. Opposite sides are equal, so the perimeter is ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} units.`,
        };
      } },
    ],
    u8: [
      { id: "tickets", title: "Show tickets", gen: () => {
        const ad = ri(6, 12), ch = ri(3, ad - 1), na = ri(1, 3), nc = ri(2, 5), tot = ad * na + ch * nc;
        return {
          prompt: `Show tickets cost <b>$${ad}</b> for adults and <b>$${ch}</b> for kids. A family buys <b>${na}</b> adult and <b>${nc}</b> kid tickets.<br>Write one expression for the total cost, then find it. Explain what each part means.`,
          answer: `$${tot}`, num: R(tot),
          ideas: [`Adults: ${na} × ${ad} = ${ad * na}`, `Kids: ${nc} × ${ch} = ${ch * nc}`, `Expression like (${na} × ${ad}) + (${nc} × ${ch}) = ${tot}`],
          draw: `Draw a tape or two groups: one for adult tickets and one for kid tickets.`, mustDraw: false,
          model: `The expression is (${na} × ${ad}) + (${nc} × ${ch}). ${na} × ${ad} = ${ad * na} is the cost of the adult tickets. ${nc} × ${ch} = ${ch * nc} is the cost of the kid tickets. Together: ${ad * na} + ${ch * nc} = ${tot}. The total is $${tot}.`,
        };
      } },
      { id: "backwards", title: "Work backwards", gen: () => {
        const n = ri(3, 12), m = ri(2, 6), a = ri(2, 15), res = n * m + a;
        return {
          prompt: `I think of a number. I <b>multiply it by ${m}</b>, then <b>add ${a}</b>. I get <b>${res}</b>.<br>What is my number? Explain how you undid each step.`,
          answer: `${n}`, num: R(n),
          ideas: [`Undoes the last step first: ${res} − ${a} = ${res - a}`, `Then undoes multiplying: ${res - a} ÷ ${m} = ${n}`, `Checks: ${n} × ${m} + ${a} = ${res}`],
          draw: `Draw a tape for ${res}: ${m} equal parts plus a piece of ${a}.`, mustDraw: false,
          model: `I worked backwards. The last thing done was adding ${a}, so I took it away: ${res} − ${a} = ${res - a}. Before that the number was multiplied by ${m}, so I divided: ${res - a} ÷ ${m} = ${n}. The number is ${n}. Check: ${n} × ${m} = ${n * m}, and ${n * m} + ${a} = ${res}.`,
        };
      } },
    ],
  };
  for (const [uid, list] of Object.entries(more)) MQ.explainBank[uid].push(...list);
})();
