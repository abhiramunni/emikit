/* EMIKIt QA — headless jsdom, no external resources.
   Ground truth (hand-verified 4 Dec 2026, node):
   - EMI(50,00,000, 8.5%, 240m) = 43,391.16 -> asserted 43,300-43,500
   - EMI(50,00,000, 9.0%, 240m) = 44,986.30 -> asserted 44,900-45,100
   - extra/month on the hike = 1,595.14 -> asserted 1,500-1,700
   - tenure stretch at 9% keeping old EMI = 267.2m -> asserted 260-275
   - FD 1,00,000 @ 7.00% 1y quarterly = 1,07,185.90 -> asserted 107,100-107,300
   - prepay 5,000/mo extra: 53 months saved, interest saved 13,89,250,
     loan ends Jul 2042 instead of Dec 2046
   - total payable 8.5% = 1,04,13,879 -> per-100 payback 208
   - RBI MPC 4 Dec 2026: repo 6.00% (+50 bps), SDF 5.75%, MSF/Bank 6.25%,
     FY27 GDP 7.5%, CPI 5.3%
   - index.html (local copy) holds exactly 2 data:image/webp;base64 URIs;
     index-publish.html holds 0 and references emikit-hero.webp +
     emikit-flatlay.webp by filename.
*/
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/home/hatch/workspace/publish/washkit/node_modules/jsdom');

const pubHtml = fs.readFileSync(__dirname + '/index-publish.html', 'utf8');
const localHtml = fs.readFileSync(__dirname + '/index.html', 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = e.detail && e.detail.stack ? e.detail.stack.split('\n')[0] : e.message;
  if (/getContext|canvas/i.test(msg)) return; // jsdom canvas limitation, app guards ctx===null
  errors.push('jsdomError: ' + msg);
});
vc.on('error', e => errors.push('console.error: ' + e));

const dom = new JSDOM(pubHtml, {
  url: 'https://example.com/',
  runScripts: 'dangerously',
  virtualConsole: vc,
  beforeParse(window) {
    window.confirm = () => true;
    window.prompt = () => null;
    if (window.Element && window.Element.prototype) {
      window.Element.prototype.scrollIntoView = function () {};
    }
  }
});
const { window } = dom;
const { document } = window;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}
function text(id) { const el = document.getElementById(id); return el ? el.textContent.trim() : null; }
function num(id) { const t = text(id); return t === null ? null : parseInt(t.replace(/[^\d]/g, ''), 10); }
function click(el) { el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
function input(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function change(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}

(async () => {
  await sleep(150);

  // --- intro + coach ---
  check('intro present at boot', !!document.getElementById('intro'));
  check('intro title EMIKIt', document.querySelector('#intro h1').textContent.replace(/\s+/g, '') === 'EMIKIt');
  check('intro news line has repo 6.00%', document.querySelector('#intro .news').textContent.includes('6.00%'));
  click(document.getElementById('introSkip'));
  await sleep(50);
  check('intro hides on skip', document.getElementById('intro').classList.contains('hide'));
  check('coach opens after intro', document.getElementById('coach').classList.contains('open'));
  check('coach step 1 of 3', text('coachStepNo') === 'Step 1 of 3', 'got ' + text('coachStepNo'));
  check('coach step 1 is about the loan', text('coachTitle').toLowerCase().includes('loan'));
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach advances to step 2', text('coachStepNo') === 'Step 2 of 3', 'got ' + text('coachStepNo'));
  check('coach step 2 is the hike', text('coachTitle').toLowerCase().includes('hike'));
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach advances to step 3', text('coachStepNo') === 'Step 3 of 3', 'got ' + text('coachStepNo'));
  check('coach has 3 dots', document.querySelectorAll('#coachDots i').length === 3);
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach closes on final step', !document.getElementById('coach').classList.contains('open'));

  // --- ticker ---
  var tickSpans = document.querySelectorAll('#tickerTrack span');
  check('ticker duplicated for loop (12 spans)', tickSpans.length === 12, 'got ' + tickSpans.length);
  var tickText = text('tickerTrack');
  check('ticker shows repo 6.00%', tickText.includes('6.00%'));
  check('ticker shows SDF 5.75%', tickText.includes('5.75%'));
  check('ticker shows MSF 6.25%', tickText.includes('6.25%'));
  check('ticker shows GDP 7.5%', tickText.includes('7.5%'));
  check('ticker shows CPI 5.3%', tickText.includes('5.3%'));
  check('ticker labels the MPC decision', tickText.includes('4 DEC 2026'));

  // --- calculator defaults + ground truth ---
  check('default amount 50 lakh', document.getElementById('amtNum').value === '5000000');
  check('default rate 8.5%', document.getElementById('rateNum').value === '8.5');
  check('default tenure 20 years', document.getElementById('yrNum').value === '20');
  var emi85 = num('outEmi');
  check('EMI 8.5% in 43,300-43,500', emi85 >= 43300 && emi85 <= 43500, 'got ' + emi85);
  check('hero EMI matches calculator', num('heroEmi') === emi85);
  check('total interest 54,13,879', num('outInterest') === 5413879, 'got ' + num('outInterest'));
  check('total payable 1,04,13,879', num('outTotal') === 10413879, 'got ' + num('outTotal'));
  check('interest share 52%', text('outShare') === '52', 'got ' + text('outShare'));
  check('240 monthly payments', text('outMonths') === '240');
  check('plain-words line says 208 per 100', text('plainLine').includes('208'), 'got ' + text('plainLine'));
  check('donut principal 48%', text('donutPctP') === '48%', 'got ' + text('donutPctP'));
  check('donut interest 52%', text('legPct') === '52%', 'got ' + text('legPct'));
  check('donut shares sum to 100', parseInt(text('donutPctP')) + parseInt(text('legPct')) === 100);

  // --- rate change -> 9% ground truth ---
  input(document.getElementById('rateNum'), '9');
  await sleep(50);
  var emi90 = num('outEmi');
  check('EMI 9.0% in 44,900-45,100', emi90 >= 44900 && emi90 <= 45100, 'got ' + emi90);
  check('EMI rises when rate rises', emi90 > emi85);
  input(document.getElementById('rateNum'), '8.5');
  await sleep(50);
  check('EMI back to 43,391 after reset', num('outEmi') === 43391, 'got ' + num('outEmi'));

  // --- amount slider moves the EMI ---
  input(document.getElementById('amtRange'), '6000000');
  await sleep(50);
  check('bigger loan -> bigger EMI', num('outEmi') > 43391, 'got ' + num('outEmi'));
  input(document.getElementById('amtRange'), '5000000');
  await sleep(50);
  check('EMI back after slider reset', num('outEmi') === 43391);

  // --- hike panel ---
  check('hike old rate 8.50', text('hikeOldRate') === '8.50', 'got ' + text('hikeOldRate'));
  check('hike new rate 9.00', text('hikeNewRate') === '9.00', 'got ' + text('hikeNewRate'));
  var hikeEmi = num('hikeNewEmi');
  check('hike new EMI in 44,900-45,100', hikeEmi >= 44900 && hikeEmi <= 45100, 'got ' + hikeEmi);
  var extra = num('hikeExtraMo');
  check('hike extra/month 1,500-1,700', extra >= 1500 && extra <= 1700, 'got ' + extra);
  check('hike extra over tenure 3,82,800', num('hikeExtraTotal') === 382833, 'got ' + num('hikeExtraTotal'));
  check('choice A shows new EMI', num('choiceAEmi') === hikeEmi);
  check('choice B tenure 22 yrs 3 mths', text('choiceBTenure') === '22 yrs 3 mths', 'got ' + text('choiceBTenure'));
  check('choice B keeps old EMI', num('choiceBEmi') === 43391);
  check('choice B adds 27 months', text('choiceBExtra') === '27', 'got ' + text('choiceBExtra'));
  check('verdict says higher EMI costs less', text('hikeVerdict').includes('paying the higher EMI costs less'));
  check('choice A marked as winner', document.getElementById('choiceA').classList.contains('win'));

  // --- compare ---
  check('compare A EMI 43,391', num('cmpAEmi') === 43391, 'got ' + num('cmpAEmi'));
  check('compare B EMI 44,986', num('cmpBEmi') === 44986, 'got ' + num('cmpBEmi'));
  check('compare B interest higher than A', num('cmpBInt') > num('cmpAInt'), 'A ' + num('cmpAInt') + ' B ' + num('cmpBInt'));
  check('compare verdict names Loan A cheaper', text('cmpVerdict').includes('Loan A is cheaper'));
  check('compare winner badge on Loan A', !!document.querySelector('#cardA .winBadge'));
  check('compare badge shows the saving', document.querySelector('#cardA .winBadge').textContent.includes('3,82,833'));
  input(document.getElementById('cmpB_rate'), '8');
  await sleep(50);
  check('flipping rates flips the winner', text('cmpVerdict').includes('Loan B is cheaper'), 'got ' + text('cmpVerdict'));
  check('winner badge moves to Loan B', !!document.querySelector('#cardB .winBadge'));
  input(document.getElementById('cmpB_rate'), '9');
  await sleep(50);
  check('winner flips back to Loan A', text('cmpVerdict').includes('Loan A is cheaper'));

  // --- prepay ---
  check('prepay default extra 5,000', document.getElementById('ppNum').value === '5000');
  var savedMo = num('ppSavedMo');
  check('prepay saves months (>0)', savedMo > 0, 'got ' + savedMo);
  check('prepay saves 53 months', savedMo === 53, 'got ' + savedMo);
  var savedInt = num('ppSavedInt');
  check('prepay saves interest (>0)', savedInt > 0, 'got ' + savedInt);
  check('prepay interest saved 13,89,250', savedInt === 1389250, 'got ' + savedInt);
  check('prepay payoff Jul 2042', text('ppPayoff') === 'Jul 2042', 'got ' + text('ppPayoff'));
  check('prepay line says 53 months early', text('ppLine').includes('53 months early'));
  input(document.getElementById('ppNum'), '0');
  await sleep(50);
  check('zero extra -> zero months saved', num('ppSavedMo') === 0, 'got ' + num('ppSavedMo'));
  input(document.getElementById('ppNum'), '5000');
  await sleep(50);
  check('extra restored -> 53 months saved again', num('ppSavedMo') === 53);

  // --- FD ---
  var fdMat = num('fdMaturity');
  check('FD maturity in 107,100-107,300', fdMat >= 107100 && fdMat <= 107300, 'got ' + fdMat);
  check('FD gain 7,186', num('fdGain') === 7186, 'got ' + num('fdGain'));
  input(document.getElementById('fdYr'), '2');
  await sleep(50);
  check('2-year FD earns more', num('fdMaturity') > 107186, 'got ' + num('fdMaturity'));
  input(document.getElementById('fdYr'), '1');
  await sleep(50);
  check('FD back to 1,07,186', num('fdMaturity') === 107186);

  // --- amortisation chart ---
  var bars = document.querySelectorAll('#amortBars .barCol');
  check('amort chart has 11 bars (10 yrs + final)', bars.length === 11, 'got ' + bars.length);
  check('first bar is year 1', bars[0].textContent.includes('Yr 1'));
  check('last bar is year 20', bars[10].textContent.includes('Yr 20'));
  check('last bar marked final', bars[10].querySelector('.bar').classList.contains('final'));
  var firstH = parseFloat(bars[0].querySelector('.bar').style.height);
  var lastH = parseFloat(bars[10].querySelector('.bar').style.height);
  check('first bar taller than last bar', firstH > lastH, firstH + ' vs ' + lastH);

  // --- rate guide cards ---
  var rateCards = document.querySelectorAll('#rateGrid .rateCard');
  check('4 loan-type rate cards', rateCards.length === 4, 'got ' + rateCards.length);
  var rateNames = Array.from(rateCards).map(c => c.querySelector('h3').textContent);
  check('has home loan card', rateNames.includes('Home loan'));
  check('has personal loan card', rateNames.includes('Personal loan'));
  check('home rate starts 8.35', rateCards[0].textContent.includes('8.35'));

  // --- bank checklist ---
  var bankItems = document.querySelectorAll('#bankList li');
  check('bank checklist has 6 items', bankItems.length === 6, 'got ' + bankItems.length);
  check('checklist starts 0 of 6', text('bankCount') === '0 of 6', 'got ' + text('bankCount'));
  click(bankItems[0]);
  await sleep(30);
  check('ticking 1 item marks it done', document.querySelectorAll('#bankList li.done').length === 1);
  check('count updates to 1 of 6', text('bankCount') === '1 of 6', 'got ' + text('bankCount'));
  check('progress ring 17%', text('bankPct') === '17%', 'got ' + text('bankPct'));
  click(bankItems[0]);
  await sleep(30);
  check('unticking returns to 0 of 6', text('bankCount') === '0 of 6');

  // --- guides ---
  var guides = document.querySelectorAll('#guideGrid .guide');
  check('6 guides rendered', guides.length === 6, 'got ' + guides.length);
  check('first guide is repo rate', guides[0].querySelector('button').textContent.includes('Repo rate'));
  click(guides[0].querySelector('button'));
  await sleep(30);
  check('guide opens on tap', guides[0].classList.contains('open'));
  check('guide body mentions 6.00%', guides[0].querySelector('.body').textContent.includes('6.00%'));

  // --- presets ---
  check('no presets at start', document.querySelectorAll('#presetList .presetItem').length === 0);
  input(document.getElementById('presetName'), 'My flat');
  click(document.getElementById('presetSave'));
  await sleep(30);
  check('saving preset -> 1 item', document.querySelectorAll('#presetList .presetItem').length === 1);
  check('preset shows the loan', document.querySelector('#presetList .presetItem').textContent.includes('50,00,000'));
  input(document.getElementById('rateNum'), '12');
  await sleep(50);
  check('rate changed to 12 before load', num('outEmi') > 50000, 'got ' + num('outEmi'));
  click(document.querySelector('#presetList .presetItem .load'));
  await sleep(50);
  check('loading preset restores 8.5%', document.getElementById('rateNum').value === '8.5', 'got ' + document.getElementById('rateNum').value);
  check('loading preset restores EMI 43,391', num('outEmi') === 43391);
  click(document.querySelector('#presetList .presetItem button:not(.load)'));
  await sleep(30);
  check('deleting preset -> 0 items', document.querySelectorAll('#presetList .presetItem').length === 0);

  // --- copy summary ---
  click(document.getElementById('copySummary'));
  await sleep(80);
  check('copy summary gives a message', (text('copyMsg') || '').length > 10, 'got ' + text('copyMsg'));

  // --- images + file-level checks ---
  check('publish hero img references webp file',
    document.getElementById('heroImg').getAttribute('src') === 'emikit-hero.webp',
    'got ' + document.getElementById('heroImg').getAttribute('src'));
  check('publish flatlay img references webp file',
    document.getElementById('bandImg').getAttribute('src') === 'emikit-flatlay.webp');
  var localUris = localHtml.match(/data:image\/webp;base64,/g) || [];
  check('index.html has exactly 2 webp data URIs', localUris.length === 2, 'got ' + localUris.length);
  check('index-publish.html has zero webp data URIs', !/data:image\/webp;base64,/.test(pubHtml));
  check('index-publish.html refs hero webp', pubHtml.includes('emikit-hero.webp'));
  check('index-publish.html refs flatlay webp', pubHtml.includes('emikit-flatlay.webp'));
  var emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/u;
  check('no pictographic emoji in publish file', !emojiRe.test(pubHtml));
  check('no pictographic emoji in local file', !emojiRe.test(localHtml));
  check('both webp files exist', fs.existsSync(__dirname + '/assets/emikit-hero.webp') && fs.existsSync(__dirname + '/assets/emikit-flatlay.webp'));
  check('hero webp non-empty', fs.statSync(__dirname + '/assets/emikit-hero.webp').size > 100000);
  check('flatlay webp non-empty', fs.statSync(__dirname + '/assets/emikit-flatlay.webp').size > 100000);

  // --- erase-all (last: it resets state) ---
  click(document.getElementById('eraseAll'));
  await sleep(30);
  check('erase arms on first tap', document.getElementById('eraseAll').textContent.includes('Tap again'));
  click(document.getElementById('eraseAll'));
  await sleep(50);
  check('erase resets amount to 50 lakh', document.getElementById('amtNum').value === '5000000');
  check('erase resets rate to 8.5', document.getElementById('rateNum').value === '8.5');
  check('erase clears presets', document.querySelectorAll('#presetList .presetItem').length === 0);
  check('erase shows confirmation', (text('eraseMsg') || '').includes('erased'));

  // --- no uncaught errors ---
  check('zero uncaught JS errors', errors.length === 0, errors.join(' | '));

  console.log('\nQA: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('HARNESS ERROR: ' + (e && e.stack || e)); process.exit(1); });
