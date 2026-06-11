const router = require('express').Router();
const supabase = require('../services/supabase');
const { generateResponse, matchFAQ } = require('../services/ai');
const { sendMessage, markAsRead } = require('../services/whatsapp');

// ── VERIFICACIÓN DEL WEBHOOK (Meta lo requiere al configurar) ──
router.get('/whatsapp', (req, res) => {
  const mode      = req.query['hub.mode'];
  const token     = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    console.log('✅ Webhook de WhatsApp verificado');
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

// ── RECIBIR MENSAJES ──
router.post('/whatsapp', async (req, res) => {
  // Responder 200 inmediatamente a Meta (requisito)
  res.sendStatus(200);

  try {
    const body = req.body;
    if (body.object !== 'whatsapp_business_account') return;

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value;
        if (!value?.messages?.length) continue;

        const phoneNumberId = value.metadata.phone_number_id;
        const message       = value.messages[0];
        const from          = message.from; // número del cliente
        const msgText       = message.text?.body || '';
        const msgId         = message.id;

        if (!msgText) continue;

        // 1. Encontrar el bot por Phone Number ID
        const { data: bot } = await supabase
          .from('bots')
          .select('*, companies(plan)')
          .eq('whatsapp_phone_id', phoneNumberId)
          .eq('is_active', true)
          .single();

        if (!bot) {
          console.log(`⚠️ No hay bot activo para phone_number_id: ${phoneNumberId}`);
          continue;
        }

        // 2. Marcar como leído
        await markAsRead(phoneNumberId, bot.whatsapp_token, msgId).catch(() => {});

        // 3. Obtener o crear conversación
        let { data: conv } = await supabase
          .from('conversations')
          .select('id')
          .eq('bot_id', bot.id)
          .eq('whatsapp_number', from)
          .eq('status', 'active')
          .single();

        if (!conv) {
          const contactName = value.contacts?.[0]?.profile?.name || 'Cliente';
          const { data: newConv } = await supabase
            .from('conversations')
            .insert({ bot_id: bot.id, whatsapp_number: from, contact_name: contactName })
            .select()
            .single();
          conv = newConv;
        }

        // 4. Guardar mensaje del usuario
        await supabase.from('messages').insert({
          conversation_id: conv.id,
          role: 'user',
          content: msgText
        });

        // 5. Buscar en FAQs primero (más rápido y sin costo de IA)
        const { data: faqs } = await supabase
          .from('faqs')
          .select('*')
          .eq('bot_id', bot.id);

        let reply = null;
        const faqMatch = matchFAQ(msgText, faqs || []);

        if (faqMatch) {
          reply = faqMatch.answer;
          // Incrementar contador de uso
          await supabase
            .from('faqs')
            .update({ use_count: (faqMatch.use_count || 0) + 1 })
            .eq('id', faqMatch.id);
        } else {
          // 6. Obtener últimos 10 mensajes como contexto
          const { data: history } = await supabase
            .from('messages')
            .select('role, content')
            .eq('conversation_id', conv.id)
            .order('created_at', { ascending: false })
            .limit(10);

          const sortedHistory = (history || []).reverse();

          // 7. Generar respuesta con IA
          reply = await generateResponse(
            bot.system_prompt,
            sortedHistory.slice(0, -1), // historial sin el mensaje actual
            msgText
          );
        }

        // 8. Guardar respuesta del bot
        await supabase.from('messages').insert({
          conversation_id: conv.id,
          role: 'assistant',
          content: reply
        });

        // 9. Actualizar timestamp de conversación
        await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conv.id);

        // 10. Enviar respuesta por WhatsApp
        await sendMessage(phoneNumberId, bot.whatsapp_token, from, reply);

        console.log(`✅ Bot "${bot.name}" respondió a ${from}`);
      }
    }
  } catch (err) {
    console.error('Error procesando webhook:', err.message);
  }
});

module.exports = router;
