/* Avicenna Lab — safe mathematical expression evaluator.
 * No eval(), Function(), or dynamic code generation is used.
 * Supported: x, pi/π, e, + - * / ^, parentheses, implicit multiplication,
 * |x|, √x / sqrt(x), and common one-argument functions.
 */
(function (root) {
  'use strict';

  const FUNCTIONS = Object.freeze({
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    cot: (x) => 1 / Math.tan(x),
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    sqrt: Math.sqrt, abs: Math.abs,
    ln: Math.log, log: Math.log10, log10: Math.log10,
    exp: Math.exp, floor: Math.floor, ceil: Math.ceil,
    round: Math.round, sign: Math.sign
  });

  function tokenize(source) {
    if (typeof source !== 'string') throw new Error('عبارت باید متنی باشد.');
    let input = source.trim()
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/٫/g, '.')
      .replace(/\bxx\b/gi, 'x^2')
      .replace(/π/g, 'pi')
      .replace(/[×·]/g, '*')
      .replace(/[÷]/g, '/')
      .replace(/[−–]/g, '-')
      .replace(/√\s*\(([^()]*)\)/g, 'sqrt($1)')
      .replace(/√\s*([a-zA-Z0-9.]+)/g, 'sqrt($1)')
      .replace(/\|([^|]+)\|/g, 'abs($1)');

    if (!input) throw new Error('عبارت خالی است.');
    if (input.length > 200) throw new Error('عبارت بیش از حد طولانی است.');

    const tokens = [];
    let i = 0;
    while (i < input.length) {
      const ch = input[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (input.slice(i, i + 2) === '**') {
        tokens.push({ type: '^', value: '^' }); i += 2; continue;
      }
      if ('+-*/^()'.includes(ch)) {
        tokens.push({ type: ch, value: ch }); i++; continue;
      }
      const number = input.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if (number) {
        const value = Number(number[0]);
        if (!Number.isFinite(value)) throw new Error('عدد نامعتبر است.');
        tokens.push({ type: 'number', value }); i += number[0].length; continue;
      }
      const identifier = input.slice(i).match(/^[a-zA-Z]+/);
      if (identifier) {
        tokens.push({ type: 'identifier', value: identifier[0].toLowerCase() });
        i += identifier[0].length; continue;
      }
      throw new Error(`نویسهٔ نامعتبر: ${ch}`);
    }
    if (tokens.length > 100) throw new Error('تعداد اجزای عبارت بیش از حد مجاز است.');
    tokens.push({ type: 'eof', value: '' });
    return tokens;
  }

  function parse(source, xValue) {
    if (!Number.isFinite(xValue)) throw new Error('مقدار x نامعتبر است.');
    const tokens = tokenize(source);
    let position = 0;
    let depth = 0;
    const peek = () => tokens[position];
    const take = (type) => {
      if (peek().type !== type) return false;
      position++;
      return true;
    };
    const expect = (type, message) => {
      if (!take(type)) throw new Error(message || `انتظار ${type} می‌رفت.`);
    };

    function parseExpression() {
      let value = parseTerm();
      while (peek().type === '+' || peek().type === '-') {
        const op = tokens[position++].type;
        const right = parseTerm();
        value = op === '+' ? value + right : value - right;
      }
      return value;
    }

    function startsImplicitFactor(token) {
      return token.type === 'number' || token.type === 'identifier' || token.type === '('
    }

    function parseTerm() {
      let value = parseUnary();
      while (true) {
        if (take('*')) {
          value *= parseUnary();
        } else if (take('/')) {
          const divisor = parseUnary();
          if (divisor === 0) throw new Error('تقسیم بر صفر تعریف نشده است.');
          value /= divisor;
        } else if (startsImplicitFactor(peek())) {
          value *= parseUnary();
        } else {
          break;
        }
      }
      return value;
    }

    function parseUnary() {
      if (take('+')) return parseUnary();
      if (take('-')) return -parseUnary();
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (take('^')) {
        const exponent = parseUnary();
        if (Math.abs(exponent) > 100) throw new Error('توان واردشده بیش از حد بزرگ است.');
        base = Math.pow(base, exponent);
      }
      return base;
    }

    function parsePrimary() {
      if (++depth > 32) throw new Error('پرانتزها یا توابع بیش از حد تو در تو هستند.');
      try {
        const token = peek();
        if (token.type === 'number') { position++; return token.value; }
        if (take('(')) {
          const value = parseExpression();
          expect(')', 'پرانتز بسته نشده است.');
          return value;
        }
        if (token.type === 'identifier') {
          position++;
          if (token.value === 'x') return xValue;
          if (token.value === 'pi') return Math.PI;
          if (token.value === 'e') return Math.E;
          const fn = FUNCTIONS[token.value];
          if (!fn) throw new Error(`نام یا تابع ناشناخته: ${token.value}`);
          expect('(', `برای تابع ${token.value} پرانتز باز لازم است.`);
          const argument = parseExpression();
          expect(')', `پرانتز تابع ${token.value} بسته نشده است.`);
          return fn(argument);
        }
        throw new Error('عبارت ریاضی ناقص یا نامعتبر است.');
      } finally {
        depth--;
      }
    }

    const result = parseExpression();
    if (peek().type !== 'eof') throw new Error('بخشی از عبارت قابل‌فهم نیست.');
    if (!Number.isFinite(result) || Math.abs(result) > 1e100) return null;
    return result;
  }

  function evaluate(expression, x) {
    try { return parse(expression, x); }
    catch (_) { return null; }
  }

  const api = Object.freeze({ evaluate, parse, tokenize });
  root.AvicennaSafeMath = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
