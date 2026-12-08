import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySituationOffline,
  fetchSmartExcuse,
  formatTranscriptWindow,
  pruneTranscriptBuffer,
} from './situationAnalyzer';

test('pruneTranscriptBuffer removes segments older than rolling window', () => {
  const now = 100_000;
  const segments = [
    { id: '1', text: 'old chatter', timestamp: 60_000 },
    { id: '2', text: 'recent chatter', timestamp: 85_000 },
    { id: '3', text: 'newest chatter', timestamp: 99_000 },
  ];
  const pruned = pruneTranscriptBuffer(segments, now, 25_000);
  assert.equal(pruned.length, 2);
  assert.equal(formatTranscriptWindow(pruned), 'recent chatter newest chatter');
});

test('classifySituationOffline prioritizes custom codeword and sets High trap level', () => {
  const result = classifySituationOffline(
    'Hey everyone, case closed for tonight so check this',
    'case closed for tonight'
  );
  assert.equal(result.category, 'codeword');
  assert.equal(result.trapLevel, 'High');
  assert.equal(result.pressureScore, 95);
});

test('classifySituationOffline classifies stay longer, academic, and hangout scenarios', () => {
  const stay = classifySituationOffline('Please stay a little longer, one more round!', 'banana');
  assert.equal(stay.category, 'stay_longer');
  assert.equal(stay.suggestedSender, 'Mom');

  const academic = classifySituationOffline('Your engineering graphics sheet deadline is tomorrow', 'banana');
  assert.equal(academic.category, 'academic_work');
  assert.equal(academic.suggestedSender, 'HOD');

  const hangout = classifySituationOffline('Come with us to the afterparty, everyone is going', 'banana');
  assert.equal(hangout.category, 'group_hangout');
  assert.equal(hangout.suggestedSender, 'Ran');
});

test('fetchSmartExcuse seamlessly falls back offline when offline or Gemini disabled', async () => {
  const res = await fetchSmartExcuse({
    transcript: "Don't leave yet, party barely started!",
    codeword: 'need fresh air',
    isOnline: false,
    useGemini: true,
  });
  assert.equal(res.source, 'offline-template');
  assert.equal(res.sender_name, 'Mom');
  assert.ok(res.whatsapp_message.length > 10);
});
