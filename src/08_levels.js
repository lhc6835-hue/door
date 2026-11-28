// ---------- stages ----------
// build(g): '#' ground, '=' plank, '^' thorns, 'x' crumbling, 'i' hidden, 'g' gravity pad,
//           'P' start, 'D' door, 'C' lantern, 'f' feather, 'j' fuel, 'T' scarecrow
const cut = (g, x0, x1) => { g.rect(x0, 0, x1 - x0 + 1, g.h, '.'); g.pit(x0, x1); };

const STAGES = [
  {
    name: '셋', rule: () => RULES.limit(3), w: 76, h: 18,
    build(g) {
      g.ground(0, 12, 15); g.rect(8, 13, 2, 2);
      g.pit(13, 16);
      g.ground(17, 30, 15); g.rect(20, 12, 3, 3);
      g.pit(31, 50);
      g.rect(34, 13, 2, 5); g.rect(40, 12, 2, 6); g.rect(46, 13, 2, 5);
      g.set(38, 8, 'f');
      g.ground(51, 75, 15);
      g.rect(57, 12, 4, 3); g.rect(61, 9, 4, 6); g.rect(65, 6, 4, 9); g.rect(69, 3, 7, 12);
      g.set(63, 7, 'f');
      g.set(3, 14, 'P'); g.set(27, 14, 'C'); g.set(53, 14, 'C'); g.set(73, 2, 'D');
    },
  },
  {
    name: '한 번 더', rule: () => RULES.double(), w: 72, h: 18,
    build(g) {
      g.ground(0, 10, 15);
      g.rect(11, 9, 3, 9);
      g.pit(14, 20);
      g.rect(21, 10, 5, 8);
      g.ground(26, 42, 15);
      g.rect(26, 14, 9, 1, '^');
      g.rect(40, 9, 3, 9);
      g.pit(43, 57);
      g.rect(48, 9, 3, 1, '=');
      g.rect(53, 6, 2, 1, '=');
      g.rect(58, 10, 14, 8);
      g.rect(62, 9, 1, 1, '^');
      g.set(2, 14, 'P'); g.set(23, 9, 'C'); g.set(41, 8, 'C'); g.set(68, 9, 'D');
    },
  },
  {
    name: '무궁화', rule: () => RULES.mugung(), w: 98, h: 18,
    build(g) {
      g.ground(0, 13, 15); g.pit(14, 16);
      g.ground(17, 29, 15); g.rect(22, 13, 2, 2);
      g.pit(30, 33);
      g.ground(34, 49, 15); g.rect(40, 13, 3, 2); g.rect(41, 11, 1, 2);
      g.pit(50, 53);
      g.ground(54, 67, 15); g.rect(60, 12, 2, 3);
      g.pit(68, 71);
      g.ground(72, 97, 15); g.rect(76, 13, 4, 2);
      g.set(2, 14, 'P'); g.set(26, 14, 'C'); g.set(46, 14, 'C'); g.set(74, 14, 'C');
      g.set(88, 14, 'D'); g.set(94, 14, 'T');
    },
  },
  {
    name: '조심', rule: () => RULES.plain(), w: 88, h: 18,
    build(g) {
      g.ground(0, 8, 15);
      g.pit(9, 77);
      g.rect(10, 14, 4, 1, 'x'); g.rect(16, 13, 3, 1, 'x'); g.rect(21, 12, 3, 1, 'x');
      g.rect(25, 12, 3, 6);
      g.rect(30, 10, 3, 1, 'x'); g.rect(35, 8, 3, 1, 'x'); g.rect(40, 10, 3, 1, 'x');
      g.rect(45, 12, 13, 1, 'x');
      g.rect(58, 12, 3, 6);
      g.rect(63, 13, 3, 1, 'x'); g.rect(68, 12, 3, 1, 'x'); g.rect(73, 11, 3, 1, 'x');
      g.ground(78, 87, 13);
      g.set(2, 14, 'P'); g.set(26, 11, 'C'); g.set(59, 11, 'C'); g.set(84, 12, 'D');
    },
  },
  {
    name: '반대', rule: () => RULES.invert(), w: 78, h: 18,
    build(g) {
      g.ground(0, 10, 15); g.set(7, 14, '^');
      g.pit(11, 14);
      g.ground(15, 24, 15); g.rect(19, 12, 2, 3);
      g.pit(25, 60);
      g.rect(28, 13, 2, 5); g.rect(33, 11, 2, 7); g.rect(38, 13, 2, 5); g.rect(42, 10, 2, 8);
      g.rect(47, 12, 2, 6); g.rect(52, 9, 2, 9); g.rect(57, 11, 2, 7);
      g.ground(61, 77, 15); g.rect(66, 12, 2, 3); g.rect(70, 14, 2, 1, '^');
      g.set(2, 14, 'P'); g.set(23, 14, 'C'); g.set(52, 8, 'C'); g.set(75, 14, 'D');
    },
  },
  {
    name: '바람', rule: () => RULES.wind(), w: 92, h: 18,
    build(g) {
      g.ground(0, 12, 15); g.rect(10, 12, 2, 3);
      g.pit(13, 16);
      g.ground(17, 27, 15); g.rect(25, 11, 2, 4);
      g.pit(28, 31);
      g.ground(32, 44, 15); g.rect(41, 12, 2, 3);
      g.pit(45, 70);
      g.rect(48, 11, 2, 7); g.rect(54, 10, 2, 8); g.rect(60, 12, 2, 6); g.rect(66, 11, 2, 7);
      g.ground(71, 91, 13); g.rect(79, 10, 2, 3);
      g.set(2, 14, 'P'); g.set(34, 14, 'C'); g.set(73, 12, 'C'); g.set(87, 12, 'D');
    },
  },
  {
    name: '위', rule: () => RULES.gravity(), w: 84, h: 18, ceilGrass: true,
    build(g) {
      g.rect(0, 0, 84, 3);
      g.ground(0, 83, 15);
      g.set(9, 14, 'g'); g.set(10, 14, 'g');
      g.rect(13, 14, 10, 1, '^');
      g.set(25, 3, 'g'); g.set(26, 3, 'g');
      g.rect(29, 3, 8, 1, '^');
      g.set(38, 14, 'g'); g.set(39, 14, 'g');
      cut(g, 41, 52); g.rect(41, 0, 12, 3); g.rect(46, 0, 3, 3, '.');
      g.set(57, 3, 'g'); g.set(58, 3, 'g');
      g.set(62, 14, 'g'); g.set(63, 14, 'g');
      g.rect(64, 14, 12, 1, '^');
      g.rect(70, 3, 2, 1, '^');
      g.set(76, 3, 'g'); g.set(77, 3, 'g');
      g.set(2, 14, 'P'); g.set(31, 14, 'C'); g.set(43, 3, 'C'); g.set(54, 3, 'C'); g.set(81, 14, 'D');
    },
  },
  {
    name: '거기', rule: () => RULES.ghost(), w: 72, h: 18,
    build(g) {
      g.ground(0, 9, 15);
      g.pit(10, 62);
      [[12, 13, 3], [18, 12, 2], [22, 11, 2], [26, 12, 3], [31, 13, 2],
       [39, 10, 2], [43, 9, 2], [47, 10, 3], [52, 12, 2], [56, 11, 3]].forEach(([x, y, w]) => g.rect(x, y, w, 1, 'i'));
      g.rect(35, 12, 2, 6);
      g.ground(62, 71, 14);
      g.set(2, 14, 'P'); g.set(35, 11, 'C'); g.set(68, 13, 'D');
    },
  },
  {
    name: '등', rule: () => RULES.jet(), w: 32, h: 60,
    build(g) {
      g.rect(0, 0, 2, 60); g.rect(30, 0, 2, 60);
      g.ground(0, 31, 57);
      g.rect(20, 46, 10, 2);
      g.rect(2, 30, 1, 15, '^');
      g.set(16, 40, 'j');
      g.rect(2, 34, 9, 2);
      g.rect(2, 26, 22, 2);
      g.rect(8, 28, 16, 1, '^');
      g.rect(29, 8, 1, 15, '^');
      g.set(12, 19, 'j');
      g.rect(12, 14, 6, 1, '=');
      g.rect(4, 6, 10, 2);
      g.set(5, 56, 'P'); g.set(27, 45, 'C'); g.set(4, 33, 'C'); g.set(5, 25, 'C'); g.set(8, 5, 'D');
    },
  },
  {
    name: '윙윙', rule: () => RULES.bees(), w: 138, h: 18,
    build(g) {
      g.ground(0, 137, 15);
      [[14, 16], [27, 29], [41, 43], [60, 63], [73, 75], [92, 95], [110, 112], [121, 124]].forEach(([a, b]) => cut(g, a, b));
      g.rect(20, 13, 2, 2); g.rect(33, 12, 3, 3); g.rect(48, 13, 2, 2); g.rect(51, 11, 2, 4);
      g.set(67, 14, '^'); g.set(68, 14, '^'); g.rect(80, 12, 6, 3); g.set(83, 11, '^');
      g.rect(97, 13, 2, 2); g.rect(100, 11, 2, 4); g.set(116, 14, '^'); g.rect(128, 13, 2, 2);
      g.set(3, 14, 'P'); g.set(38, 14, 'C'); g.set(70, 14, 'C'); g.set(105, 14, 'C'); g.set(134, 14, 'D');
    },
  },

  // ---------------- chapter 2: office ----------------
  {
    name: '출근길', theme: 'office', rule: () => RULES.plain(), w: 92, h: 18,
    build(g) {
      g.ground(0, 17, 15); g.rect(10, 15, 8, 1, '>');
      g.pit(18, 23);
      g.ground(24, 46, 15); g.rect(30, 14, 2, 1, '^'); g.rect(32, 15, 8, 1, '<'); g.rect(44, 12, 3, 3);
      g.pit(47, 58); g.rect(49, 12, 4, 1, '>');
      g.ground(59, 91, 13); g.rect(64, 10, 4, 3); g.rect(64, 10, 4, 1, '>'); g.rect(68, 12, 7, 1, '^');
      g.set(2, 14, 'P'); g.set(26, 14, 'C'); g.set(61, 12, 'C'); g.set(86, 12, 'D');
    },
  },
  {
    name: '복사', theme: 'office', rule: () => RULES.copy(), w: 72, h: 18,
    build(g) {
      g.ground(0, 14, 15); g.rect(15, 9, 3, 9);
      g.ground(18, 24, 9);
      g.ground(25, 40, 15); g.rect(31, 14, 2, 1, '^');
      g.rect(41, 6, 3, 12); g.ground(44, 50, 6);
      g.ground(51, 71, 15); g.rect(54, 14, 3, 1, '^');
      g.rect(62, 8, 10, 10);
      g.set(2, 14, 'P'); g.set(20, 8, 'C'); g.set(46, 5, 'C'); g.set(68, 7, 'D');
    },
  },
  {
    name: '엘리베이터', theme: 'office', rule: () => RULES.plain(), w: 90, h: 24,
    build(g) {
      g.ground(0, 8, 21);
      g.pit(9, 73);
      g.lift(10, 19, 3, 8, 0, 4, 0);
      g.lift(22, 19, 3, 0, -9, 4, 0.5);
      g.rect(26, 10, 4, 14);
      g.lift(31, 10, 3, 10, 0, 5, 0);
      g.rect(45, 12, 3, 12);
      g.lift(49, 6, 3, 0, 12, 4, 0);
      g.rect(53, 6, 4, 18);
      g.lift(59, 8, 3, 12, 0, 5, 0);
      g.rect(74, 10, 16, 14);
      g.set(2, 20, 'P'); g.set(28, 9, 'C'); g.set(46, 11, 'C'); g.set(55, 5, 'C'); g.set(84, 9, 'D');
    },
  },
  {
    name: '정전', theme: 'office', rule: () => RULES.blackout(), w: 86, h: 18,
    build(g) {
      g.ground(0, 10, 15);
      g.pit(11, 14);
      g.ground(15, 24, 15); g.rect(19, 12, 2, 3);
      g.pit(25, 40); g.rect(28, 12, 3, 6); g.rect(34, 11, 3, 7);
      g.ground(41, 52, 15); g.rect(45, 14, 3, 1, '^');
      g.pit(53, 70); g.rect(55, 12, 3, 1, '='); g.rect(60, 10, 3, 1, '='); g.rect(65, 12, 3, 1, '=');
      g.ground(71, 85, 15);
      g.set(2, 14, 'P'); g.set(35, 10, 'C'); g.set(73, 14, 'C'); g.set(82, 14, 'D');
    },
  },
  {
    name: '지각', theme: 'office', rule: () => RULES.autorun(), w: 124, h: 18,
    build(g) {
      g.ground(0, 123, 15);
      [[12, 14], [24, 27], [40, 42], [54, 57], [78, 80], [94, 96]].forEach(([a, b]) => cut(g, a, b));
      g.rect(19, 13, 2, 2); g.rect(33, 12, 2, 3); g.rect(46, 13, 2, 2); g.rect(49, 11, 3, 4);
      g.set(68, 14, '^'); g.set(69, 14, '^'); g.rect(84, 12, 3, 3); g.set(85, 11, '^');
      // a wall too tall to jump: go back up the shelves and over it
      g.rect(108, 6, 2, 9);
      g.rect(102, 12, 6, 1, '='); g.rect(96, 9, 5, 1, '='); g.rect(102, 6, 6, 1, '=');
      g.set(3, 14, 'P'); g.set(30, 14, 'C'); g.set(65, 14, 'C'); g.set(99, 14, 'C'); g.set(118, 14, 'D');
    },
  },
  {
    name: '결재', theme: 'office', rule: () => RULES.toggle(), w: 84, h: 18,
    build(g) {
      g.ground(0, 8, 15);
      g.pit(9, 75);
      g.rect(11, 13, 3, 1, 'b'); g.rect(16, 12, 3, 1, 'a'); g.rect(21, 11, 3, 1, 'b'); g.rect(26, 12, 3, 1, 'a');
      g.rect(30, 12, 3, 6);
      g.rect(36, 11, 3, 1, 'a'); g.rect(41, 10, 3, 1, 'b'); g.rect(46, 11, 3, 1, 'a'); g.rect(51, 10, 3, 1, 'b');
      g.rect(55, 10, 3, 8);
      g.rect(61, 11, 3, 1, 'a'); g.rect(66, 12, 3, 1, 'b'); g.rect(71, 11, 3, 1, 'a');
      g.ground(76, 83, 15);
      g.set(2, 14, 'P'); g.set(31, 11, 'C'); g.set(56, 9, 'C'); g.set(80, 14, 'D');
    },
  },
  {
    name: '환기구', theme: 'office', rule: () => RULES.walljump(), w: 32, h: 60,
    build(g) {
      g.rect(0, 0, 2, 60); g.rect(30, 0, 2, 60); g.ground(0, 31, 57);
      // shaft A (cols 14-17)
      g.rect(2, 40, 12, 17); g.rect(18, 40, 12, 17);
      // small room on top of A, then shaft B (cols 22-25)
      g.rect(2, 22, 12, 18); g.rect(14, 22, 8, 14); g.rect(26, 22, 4, 18);
      g.rect(25, 27, 1, 4, '^');
      // corridor (rows 18-21) to shaft C (cols 8-11)
      g.rect(2, 6, 6, 16); g.rect(12, 6, 10, 12); g.rect(22, 6, 4, 12); g.rect(26, 6, 4, 16);
      g.rect(8, 11, 1, 3, '^');
      g.set(15, 56, 'P'); g.set(19, 39, 'C'); g.set(15, 21, 'C'); g.set(18, 5, 'D');
    },
  },
  {
    name: '에어컨', theme: 'office', rule: () => RULES.plain(), w: 90, h: 24,
    build(g) {
      g.ground(0, 10, 21); g.rect(9, 21, 2, 1, 'v');
      g.rect(11, 9, 6, 15);
      g.pit(17, 40);
      g.ground(21, 22, 21); g.rect(21, 21, 2, 1, 'V');
      g.ground(25, 26, 21); g.rect(25, 21, 2, 1, 'V');
      g.ground(29, 30, 21); g.rect(29, 21, 2, 1, 'v');
      g.ground(33, 34, 21); g.rect(33, 21, 2, 1, 'V');
      g.rect(35, 8, 4, 16);
      g.ground(41, 89, 21); g.rect(45, 21, 2, 1, 'V');
      g.rect(47, 20, 10, 1, '^'); g.rect(48, 9, 4, 1, '=');
      g.rect(57, 21, 2, 1, 'v'); g.rect(59, 20, 9, 1, '^'); g.rect(59, 8, 4, 1, '=');
      g.rect(68, 10, 22, 14);
      g.set(2, 20, 'P'); g.set(13, 8, 'C'); g.set(36, 7, 'C'); g.set(84, 9, 'D');
    },
  },
  {
    name: '야근', theme: 'office', rule: () => RULES.overtime(), w: 90, h: 18,
    build(g) {
      g.ground(0, 89, 15);
      g.saw(10, 13, 0, -6, 2.0, 0); g.saw(16, 13, 0, -6, 1.6, 0.5);
      g.saw(23, 14, 7, 0, 2.6, 0);
      cut(g, 34, 50); g.rect(37, 12, 3, 1, '='); g.rect(43, 11, 3, 1, '=');
      g.saw(41, 5, 0, 8, 1.8, 0); g.saw(47, 5, 0, 8, 1.8, 0.5);
      g.saw(58, 13, 0, -6, 1.4, 0); g.saw(62, 13, 0, -6, 1.4, 0.33); g.saw(66, 13, 0, -6, 1.4, 0.66);
      g.saw(72, 14, 8, 0, 2.2, 0); g.rect(76, 12, 1, 3);
      g.set(2, 14, 'P'); g.set(31, 14, 'C'); g.set(53, 14, 'C'); g.set(86, 14, 'D');
    },
  },
  {
    name: '퇴근', theme: 'office', rule: () => RULES.deadline(18), w: 112, h: 24,
    build(g) {
      g.ground(0, 19, 21); g.rect(12, 21, 8, 1, '>');
      g.pit(20, 25);
      g.ground(26, 40, 21); g.saw(30, 20, 6, 0, 2.2, 0);
      g.ground(41, 44, 21); g.rect(43, 21, 2, 1, 'v'); g.rect(45, 9, 6, 15);
      g.pit(51, 72); g.lift(53, 9, 3, 14, 0, 4.4, 0);
      g.rect(72, 9, 6, 15);
      g.ground(78, 111, 21); g.rect(80, 21, 10, 1, '<'); g.rect(78, 20, 1, 1, '^');
      g.saw(94, 19, 0, -6, 1.6, 0); g.saw(99, 19, 0, -6, 1.6, 0.5); g.rect(103, 18, 2, 3);
      g.set(2, 20, 'P'); g.set(28, 20, 'C'); g.set(47, 8, 'C'); g.set(74, 8, 'C'); g.set(108, 20, 'D');
    },
  },
];
