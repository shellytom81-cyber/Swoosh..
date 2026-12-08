import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLeaveLetterContent,
  generateExcuseMessage,
  generatePushbackReply,
} from './excuseTemplates';

test('generateExcuseMessage adapts tone and incorporates event and constraint', () => {
  const msg = generateExcuseMessage({
    recipient: 'Strict Teacher',
    eventSituation: 'Morning Lab',
    realConstraint: 'Engineering Graphics sheets',
    tone: 'Polite & Formal',
  });
  assert.ok(msg.includes('Morning Lab'));
  assert.ok(msg.includes('Engineering Graphics sheets'));
  assert.ok(msg.includes('Respected Sir/Ma\'am'));
});

test('generatePushbackReply responds appropriately to mandatory and brief pressure', () => {
  const replyMandatory = generatePushbackReply(
    'Strict Teacher',
    'high fever',
    'No, attendance is mandatory today',
    'Calm & Firm'
  );
  assert.ok(replyMandatory.includes('formal leave application'));

  const replyBrief = generatePushbackReply(
    'Friend',
    'family errand',
    'Just drop by for 10 min',
    'Casual & Brief'
  );
  assert.ok(replyBrief.includes('10 minutes'));
});

test('buildLeaveLetterContent produces complete formal letter lines', () => {
  const letter = buildLeaveLetterContent({
    recipient: 'Strict Teacher',
    eventSituation: 'Afternoon Workshop',
    realConstraint: 'high fever and headache',
    tone: 'Polite & Formal',
    studentName: 'Riya Sharma',
    institution: 'Department of Mechanical Engineering',
  });
  assert.ok(letter.subject.includes('Afternoon Workshop'));
  assert.equal(letter.closingLines[1], 'Riya Sharma');
  assert.equal(letter.bodyParagraphs.length, 3);
});
