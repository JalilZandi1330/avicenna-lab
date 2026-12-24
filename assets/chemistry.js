/* Avicenna Lab — formula parser and exact stoichiometric balancer. */
(function (root) {
  'use strict';

  const SYMBOLS = new Set((
    'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu ' +
    'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
    'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
  ).split(/\s+/));

  const gcd = (a, b) => {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a || 1n;
  };
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const rational = (n, d = 1n) => {
    if (d === 0n) throw new Error('تقسیم بر صفر در محاسبه ضرایب.');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  };
  const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => rational(a.n * b.n, a.d * b.d);
  const div = (a, b) => rational(a.n * b.d, a.d * b.n);
  const isZero = (a) => a.n === 0n;

  function parseFormula(formula) {
    if (typeof formula !== 'string' || !formula.trim()) throw new Error('فرمول شیمیایی خالی است.');
    const text = formula.trim();
    if (text.length > 80) throw new Error(`فرمول بیش از حد طولانی است: ${formula}`);
    let i = 0;
    let depth = 0;

    function parseGroup(closing) {
      const counts = Object.create(null);
      let sawToken = false;
      while (i < text.length) {
        const ch = text[i];
        if (closing && ch === closing) { i++; return counts; }
        if (ch === '(' || ch === '[') {
          if (++depth > 12) throw new Error('پرانتزهای فرمول بیش از حد تو در تو هستند.');
          i++;
          const nested = parseGroup(ch === '(' ? ')' : ']');
          depth--;
          const multiplier = readNumber();
          Object.keys(nested).forEach((symbol) => {
            counts[symbol] = (counts[symbol] || 0) + nested[symbol] * multiplier;
          });
          sawToken = true;
          continue;
        }
        if (/[A-Z]/.test(ch)) {
          let symbol = ch; i++;
          if (i < text.length && /[a-z]/.test(text[i])) symbol += text[i++];
          if (!SYMBOLS.has(symbol)) throw new Error(`نماد عنصر ناشناخته: ${symbol}`);
          counts[symbol] = (counts[symbol] || 0) + readNumber();
          sawToken = true;
          continue;
        }
        if (/[)\]]/.test(ch)) throw new Error('پرانتزهای فرمول با هم تطابق ندارند.');
        throw new Error(`فرمول «${formula}» دارای نویسه نامعتبر «${ch}» است.`);
      }
      if (closing) throw new Error('پرانتز فرمول بسته نشده است.');
      if (!sawToken) throw new Error('فرمول شیمیایی معتبر نیست.');
      return counts;
    }

    function readNumber() {
      const match = text.slice(i).match(/^\d+/);
      if (!match) return 1;
      i += match[0].length;
      const value = Number(match[0]);
      if (!Number.isSafeInteger(value) || value < 1 || value > 10000) throw new Error('زیرنویس فرمول خارج از محدوده است.');
      return value;
    }

    const counts = parseGroup(null);
    if (i !== text.length) throw new Error('باقی‌مانده نامعتبر در فرمول شیمیایی وجود دارد.');
    return counts;
  }

  function parseSide(side) {
    const parts = side.split('+').map((part) => part.trim());
    if (parts.some((part) => !part)) throw new Error('مواد واکنش را با + جدا کنید.');
    if (parts.length > 12) throw new Error('تعداد مواد واکنش بیش از حد مجاز است.');
    return parts.map((part) => {
      const match = part.match(/^(\d+)\s*(.+)$/);
      const existingCoefficient = match ? Number(match[1]) : 1;
      const formula = match ? match[2].trim() : part;
      if (!Number.isSafeInteger(existingCoefficient) || existingCoefficient < 1) throw new Error('ضریب اولیه نامعتبر است.');
      return { formula, atoms: parseFormula(formula) };
    });
  }

  function rref(matrix) {
    const rows = matrix.length, cols = matrix[0].length;
    let pivotRow = 0;
    const pivots = [];
    for (let col = 0; col < cols && pivotRow < rows; col++) {
      let selected = pivotRow;
      while (selected < rows && isZero(matrix[selected][col])) selected++;
      if (selected === rows) continue;
      [matrix[pivotRow], matrix[selected]] = [matrix[selected], matrix[pivotRow]];
      const pivot = matrix[pivotRow][col];
      for (let c = col; c < cols; c++) matrix[pivotRow][c] = div(matrix[pivotRow][c], pivot);
      for (let r = 0; r < rows; r++) {
        if (r === pivotRow || isZero(matrix[r][col])) continue;
        const factor = matrix[r][col];
        for (let c = col; c < cols; c++) matrix[r][c] = sub(matrix[r][c], mul(factor, matrix[pivotRow][c]));
      }
      pivots.push(col);
      pivotRow++;
    }
    return { matrix, pivots };
  }

  function calculateCoefficients(reactants, products) {
    const all = [...reactants, ...products];
    const atomSet = [...new Set(all.flatMap((item) => Object.keys(item.atoms)))].sort();
    if (atomSet.length > 20) throw new Error('تعداد عناصر در این واکنش بیش از حد مجاز است.');
    const matrix = atomSet.map((symbol) => all.map((item, index) => {
      const count = BigInt(item.atoms[symbol] || 0);
      return rational(index < reactants.length ? count : -count);
    }));
    const { matrix: reduced, pivots } = rref(matrix);
    const freeCols = all.map((_, i) => i).filter((i) => !pivots.includes(i));
    if (freeCols.length !== 1) {
      throw new Error('برای این واکنش جواب یکتای ساده پیدا نشد؛ شکل واکنش یا محدودیت‌های آن را بررسی کنید.');
    }
    const freeCol = freeCols[0];
    const vector = Array.from({ length: all.length }, () => rational(0n));
    vector[freeCol] = rational(1n);
    for (let r = pivots.length - 1; r >= 0; r--) {
      const pivotCol = pivots[r];
      let sum = rational(0n);
      for (let c = pivotCol + 1; c < all.length; c++) sum = add(sum, mul(reduced[r][c], vector[c]));
      vector[pivotCol] = rational(-sum.n, sum.d);
    }
    if (vector.every((v) => v.n < 0n)) {
      for (let i = 0; i < vector.length; i++) vector[i] = rational(-vector[i].n, vector[i].d);
    }
    if (vector.some((v) => v.n <= 0n)) throw new Error('برای مواد واردشده ضرایب مثبت وجود ندارد؛ واکنش را بررسی کنید.');
    let common = 1n;
    vector.forEach((v) => { common = lcm(common, v.d); });
    let integers = vector.map((v) => v.n * (common / v.d));
    const divisor = integers.reduce((acc, value) => gcd(acc, value));
    integers = integers.map((value) => value / divisor);
    if (integers.some((v) => v > 1000000n)) throw new Error('ضرایب محاسبه‌شده بیش از حد بزرگ هستند.');

    // Independent atom-balance verification before displaying any result.
    for (const symbol of atomSet) {
      const left = reactants.reduce((sum, item, i) => sum + integers[i] * BigInt(item.atoms[symbol] || 0), 0n);
      const right = products.reduce((sum, item, i) => sum + integers[reactants.length + i] * BigInt(item.atoms[symbol] || 0), 0n);
      if (left !== right) throw new Error('راستی‌آزمایی موازنه ناموفق بود.');
    }
    return integers;
  }

  function formatFormula(formula) {
    return formula.replace(/(\d+)/g, (digits) => digits.replace(/[0-9]/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]));
  }

  function balanceEquation(input) {
    if (typeof input !== 'string' || !input.trim()) throw new Error('معادله شیمیایی را وارد کنید.');
    const equation = input.trim().replace(/⇌|↔|⟶|⟹|➔|→/g, '->').replace(/=/g, '->');
    const matches = equation.match(/->/g) || [];
    if (matches.length !== 1) throw new Error('معادله باید دقیقاً یک پیکان یا علامت = داشته باشد.');
    const [left, right] = equation.split('->');
    const reactants = parseSide(left);
    const products = parseSide(right);
    const coefficients = calculateCoefficients(reactants, products);
    const all = [...reactants, ...products];
    const formatted = all.map((item, i) => `${coefficients[i] === 1n ? '' : coefficients[i] + ' '}${formatFormula(item.formula)}`);
    const balanced = `${formatted.slice(0, reactants.length).join(' + ')} → ${formatted.slice(reactants.length).join(' + ')}`;
    return { equation: balanced, coefficients: coefficients.map(String), atoms: [...new Set(all.flatMap((item) => Object.keys(item.atoms)))].sort() };
  }

  const api = Object.freeze({ parseFormula, balanceEquation, formatFormula });
  root.AvicennaChemistry = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
