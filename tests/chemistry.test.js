const test = require('node:test');
const assert = require('node:assert/strict');
const chemistry = require('../assets/chemistry.js');

test('balances common reactions exactly', () => {
  assert.equal(chemistry.balanceEquation('H2 + O2 -> H2O').equation, '2 H₂ + O₂ → 2 H₂O');
  assert.equal(chemistry.balanceEquation('CH4 + O2 -> CO2 + H2O').equation, 'CH₄ + 2 O₂ → CO₂ + 2 H₂O');
  assert.equal(chemistry.balanceEquation('N2 + H2 -> NH3').equation, 'N₂ + 3 H₂ → 2 NH₃');
  assert.equal(chemistry.balanceEquation('Fe + O2 -> Fe2O3').equation, '4 Fe + 3 O₂ → 2 Fe₂O₃');
});

test('supports nested groups, larger reactions and already-entered coefficients', () => {
  assert.equal(chemistry.balanceEquation('Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O').equation,
    '3 Ca(OH)₂ + 2 H₃PO₄ → Ca₃(PO₄)₂ + 6 H₂O');
  assert.equal(chemistry.balanceEquation('KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2').coefficients.join(','), '2,16,2,2,8,5');
  assert.equal(chemistry.balanceEquation('2 H2 + O2 -> 2 H2O').equation, '2 H₂ + O₂ → 2 H₂O');
  assert.equal(chemistry.balanceEquation('NaCl -> Na + Cl2').equation, '2 NaCl → 2 Na + Cl₂');
});

test('balances additional real-world school chemistry reactions', () => {
  assert.equal(chemistry.balanceEquation('Al + HCl -> AlCl3 + H2').equation,
    '2 Al + 6 HCl → 2 AlCl₃ + 3 H₂');
  assert.equal(chemistry.balanceEquation('FeS2 + O2 -> Fe2O3 + SO2').equation,
    '4 FeS₂ + 11 O₂ → 2 Fe₂O₃ + 8 SO₂');
  assert.equal(chemistry.balanceEquation('C2H6 + O2 -> CO2 + H2O').equation,
    '2 C₂H₆ + 7 O₂ → 4 CO₂ + 6 H₂O');
  assert.equal(chemistry.balanceEquation('KClO3 -> KCl + O2').equation,
    '2 KClO₃ → 2 KCl + 3 O₂');
  assert.equal(chemistry.balanceEquation('Pb(NO3)2 + KI -> PbI2 + KNO3').equation,
    'Pb(NO₃)₂ + 2 KI → PbI₂ + 2 KNO₃');
});

test('rejects malformed, unsupported and ambiguous equations instead of claiming success', () => {
  assert.throws(() => chemistry.balanceEquation('H2 + O2'), /پیکان/);
  assert.throws(() => chemistry.balanceEquation('H2 + O2 ->'), /مواد واکنش/);
  assert.throws(() => chemistry.balanceEquation('Xx + O2 -> XxO'), /نماد عنصر ناشناخته/);
  assert.throws(() => chemistry.balanceEquation('C + O2 -> CO + CO2'), /جواب یکتای ساده/);
  assert.throws(() => chemistry.balanceEquation('H2 -> O2'), /جواب یکتای ساده/);
});
