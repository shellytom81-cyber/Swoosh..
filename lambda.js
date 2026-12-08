/**
 * Sample AWS Lambda Handler for 1..2..3..Swoosh! Smart Context Mode
 * Proxies transcript/situation context securely to Adaption AI (OpenAI-compatible endpoint).
 *
 * Environment Variables required in AWS Lambda:
 *   ADAPTION_API_KEY = <your Adaption AI secret key>
 *   ADAPTION_MODEL   = <optional model override, defaults to adaption-llm>
 */

export const handler = async (event) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS' || event.requestContext?.http?.method === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  const apiKey = process.env.ADAPTION_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'ADAPTION_API_KEY is not configured on Lambda.' }),
    };
  }

  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body || '{}') : (event.body || {});
    const transcript = String(body.transcript || '').slice(-1200);
    const situationHint = String(body.situationHint || 'general');
    const recipientPref = String(body.senderPreference || 'Mom');

    const systemPrompt = [
      'You generate concise, realistic, urgent excuse messages for a social escape app.',
      'Given recent room conversation context, return ONLY valid JSON with keys:',
      '{ "situation_type": string, "urgency_score": number (1-10), "sender_name": string, "whatsapp_message": string }',
      'Keep whatsapp_message natural, believable, and under 28 words.',
    ].join(' ');

    const response = await fetch('https://adaptionlabs.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.ADAPTION_MODEL || 'adaption-1',
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Preferred contact: ${recipientPref}\nDetected category: ${situationHint}\nRecent 25s room transcript:\n"${transcript}"`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return {
        statusCode: response.status,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Adaption AI upstream error', detail: errText }),
      };
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(rawContent);

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        situation_type: parsed.situation_type || situationHint,
        urgency_score: Math.min(10, Math.max(1, Number(parsed.urgency_score) || 8)),
        sender_name: parsed.sender_name || recipientPref,
        whatsapp_message:
          parsed.whatsapp_message ||
          'Hey, please come downstairs right now — locked myself out and forgot the spare key!',
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to process smart excuse request', detail: err.message }),
    };
  }
};
