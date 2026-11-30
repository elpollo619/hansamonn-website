/**
 * Regression tests for the chat assistant's local answers: `npm run test:assistant`.
 * Each case is a short conversation; the checks use facts from assistantKnowledge.js,
 * so a price change on the website does not break the tests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findStay } from '../src/lib/assistantDates.js';
import { answer, calendarAnswer, freeWindows, guessLang, matchFaq, crInquiryFor, pageSubject } from '../src/lib/assistantEngine.js';
import { FAQ_DEFAULTS, HOTEL, LONG_STAY } from '../src/data/assistantKnowledge.js';

const TODAY = '2026-10-22';
const chf = (n) => `CHF ${Number(n).toLocaleString('de-CH')}`;

/** Runs a conversation and returns every answer, carrying the context like the chat does. */
function talk(messages, start = {}) {
  let ctx = { subject: null, lang: 'de', path: '/', today: TODAY, ...start };
  return messages.map((m) => {
    const a = answer(m, ctx);
    ctx = { ...ctx, subject: a.subject ?? ctx.subject, lastIntent: a.intent, lang: a.lang || ctx.lang };
    return a;
  });
}

test('dates in six languages', () => {
  assert.deepEqual(findStay('Ist die Casa Reto vom 10. bis 17. Juli frei?', TODAY), { from: '2027-07-10', to: '2027-07-17' });
  assert.deepEqual(findStay('du 3 au 10 août', TODAY), { from: '2027-08-03', to: '2027-08-10' });
  assert.deepEqual(findStay('dal 3 al 10 agosto', TODAY), { from: '2027-08-03', to: '2027-08-10' });
  assert.deepEqual(findStay('del 3 al 10 de agosto', TODAY), { from: '2027-08-03', to: '2027-08-10' });
  assert.deepEqual(findStay('December 28 - January 3', TODAY), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(findStay('ab 3.8. für 7 Nächte', TODAY), { from: '2027-08-03', to: '2027-08-10' });
  assert.deepEqual(findStay('2027-07-10 bis 2027-07-17', TODAY), { from: '2027-07-10', to: '2027-07-17' });
  assert.equal(findStay('am 10. Juli', TODAY), null); // one date without a length is not a stay
});

test('Long Stay prices and follow-up questions', () => {
  const [prices, muri, parking, deposit] = talk(['Was kostet ein Zimmer?', 'und in Muri?', 'Gibt es Parkplätze?', 'Wie hoch ist die Kaution?']);
  const kerzers = LONG_STAY.find((l) => l.key === 'kerzers');
  assert.match(prices.text, new RegExp(chf(kerzers.rooms[0].price)));
  assert.equal(muri.subject, 'muri');
  assert.ok(muri.links.some((l) => l.to.includes('objekt=Muri')), 'request link pre-selects Muri');
  assert.match(parking.text, new RegExp(chf(kerzers.parking)));
  assert.match(deposit.text, /CHF 500/);
});

test('typos and other languages', () => {
  const [typo] = talk(['kerzres preiss']);
  assert.equal(typo.subject, 'kerzers');
  const [it] = talk(['Quanto costa una camera al mese a Muri?']);
  assert.equal(it.lang, 'it');
  assert.match(it.text, /camera singola/);
  const [es] = talk(['¿Cuánto cuesta la casa de vacaciones en el Tesino?']);
  assert.equal(es.lang, 'es');
  assert.equal(es.subject, 'cr');
  assert.equal(guessLang('Hello, is there a parking for the hotel', 'de'), 'en');
});

test('hotel context and honest unknowns', () => {
  const [, parking, pets, checkin] = talk(['Zimmer im Hotel', 'Parkplatz?', 'Haustiere erlaubt?', 'Wie checke ich ein?']);
  assert.match(parking.text, /kostenlos/);
  assert.ok(pets.unknown, 'no published pet rule for the hotel');
  assert.match(pets.text, new RegExp(HOTEL.email));
  assert.equal(checkin.intent, 'checkin');
  const [price] = talk(['Was kostet es?'], { path: '/ns-hotel' });
  assert.match(price.text, new RegExp(`CHF ${HOTEL.priceFrom}`));
  const [sauna] = talk(['Gibt es eine Sauna?'], { path: '/immobilien/casa-reto' });
  assert.ok(sauna.unknown);
});

test('Casa Reto: no false facts', () => {
  const [overview, where] = talk(['Casa Reto', 'wie weit ist locarno']);
  assert.doesNotMatch(overview.text, /direkt am See/);
  assert.match(where.text, /nicht direkt am See/);
  const [dates] = talk(['Casa Reto', 'Ist sie vom 10. bis 17. Juli frei?']).slice(1);
  assert.deepEqual(dates.check, { from: '2027-07-10', to: '2027-07-17' });
});

test('calendar answers with alternatives and a pre-filled request', () => {
  const stay = { from: '2027-07-10', to: '2027-07-17' };
  const free = calendarAnswer(stay, [], 'de', TODAY);
  assert.match(free.text, /frei/);
  assert.equal(free.links[0].to, crInquiryFor(stay));
  assert.match(free.links[0].to, /anreise=2027-07-10&abreise=2027-07-17#anfrage$/);

  const events = [{ start: '2027-07-12', end: '2027-07-15' }, { start: '2027-07-20', end: '2027-07-27' }];
  const alts = freeWindows(stay, events, TODAY);
  assert.ok(alts.length >= 1);
  for (const a of alts) {
    assert.ok(!events.some((e) => e.start < a.to && e.end > a.from), `${a.from} overlaps a booking`);
    assert.equal((Date.parse(a.to) - Date.parse(a.from)) / 86_400_000, 7);
  }
  const busy = calendarAnswer(stay, events, 'en', TODAY);
  assert.match(busy.text, /booked/);
  assert.match(busy.text, /Free, for example/);
  assert.ok(freeWindows({ from: '2026-10-23', to: '2026-10-30' }, [{ start: '2026-10-20', end: '2026-11-10' }], TODAY).every((a) => a.from > TODAY));
  assert.match(calendarAnswer(stay, null, 'de', TODAY).text, /nicht laden/);
});

test('contact, offers and fallback', () => {
  const [offers, hours, human, weather] = talk(['Was bieten Sie an?', 'Wann ist das Büro offen?', 'Ich will mit einem Menschen sprechen', 'Wie ist das Wetter morgen?']);
  assert.match(offers.text, /Long Stay/);
  assert.match(hours.text, /07:30–12:00/);
  assert.ok(human.handoff);
  assert.ok(weather.unknown);
});

test('FAQ search', () => {
  assert.equal(matchFaq('Welche Unterlagen braucht man für die Mietanfrage?', FAQ_DEFAULTS)?.id, 'd3');
  assert.equal(matchFaq('Wie kann ich stornieren?', FAQ_DEFAULTS)?.id, 'd10');
  assert.equal(matchFaq('Wie ist das Wetter morgen?', FAQ_DEFAULTS), null);
  const office = [{ question: 'Gibt es eine Sauna in der Casa Reto?', answer: 'Nein, eine Sauna gibt es nicht.' }];
  assert.equal(matchFaq('Hat die Casa Reto eine Sauna?', office), office[0]);
});

test('an offer plus an unknown detail asks the FAQ first', () => {
  const [sauna] = talk(['Hat die Casa Reto eine Sauna?']);
  assert.ok(sauna.faqFirst);
  const [plain] = talk(['Casa Reto']);
  assert.ok(!plain.faqFirst);
  const [interest] = talk(['Ich interessiere mich für Long Stay in Kerzers']);
  assert.equal(interest.subject, 'kerzers');
});

test('page context from the address', () => {
  assert.equal(pageSubject('/immobilien/kerzers-ls'), 'kerzers');
  assert.equal(pageSubject('/immobilien/muri-ls'), 'muri');
  assert.equal(pageSubject('/immobilien/munchenbuchsee-ls'), 'muenchenbuchsee');
  assert.equal(pageSubject('/immobilien/long-stay'), 'ls');
  assert.equal(pageSubject('/immobilien/casa-reto'), 'cr');
  assert.equal(pageSubject('/ns-hotel'), 'hotel');
});
