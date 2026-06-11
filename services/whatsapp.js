const axios = require('axios');

const WA_API_URL = 'https://graph.facebook.com/v19.0';

/**
 * Envía un mensaje de texto por WhatsApp
 */
async function sendMessage(phoneNumberId, accessToken, to, text) {
  try {
    const response = await axios.post(
      `${WA_API_URL}/${phoneNumberId}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { body: text, preview_url: false }
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  } catch (err) {
    console.error('WhatsApp send error:', err.response?.data || err.message);
    throw err;
  }
}

/**
 * Envía un mensaje con botones de respuesta rápida
 */
async function sendButtonMessage(phoneNumberId, accessToken, to, text, buttons) {
  const response = await axios.post(
    `${WA_API_URL}/${phoneNumberId}/messages`,
    {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text },
        action: {
          buttons: buttons.slice(0, 3).map((btn, i) => ({
            type: 'reply',
            reply: { id: `btn_${i}`, title: btn.slice(0, 20) }
          }))
        }
      }
    },
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    }
  );
  return response.data;
}

/**
 * Marca un mensaje como leído
 */
async function markAsRead(phoneNumberId, accessToken, messageId) {
  await axios.post(
    `${WA_API_URL}/${phoneNumberId}/messages`,
    { messaging_product: 'whatsapp', status: 'read', message_id: messageId },
    { headers: { 'Authorization': `Bearer ${accessToken}` } }
  );
}

module.exports = { sendMessage, sendButtonMessage, markAsRead };
