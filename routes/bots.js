const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

// GET /api/bots
router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('bots')
    .select('*, conversations(count)')
    .eq('company_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/bots
router.post('/', auth, async (req, res) => {
  const { name, system_prompt, whatsapp_phone_id, whatsapp_token, business_type } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });

  const { data, error } = await supabase
    .from('bots')
    .insert({
      company_id: req.user.id,
      name,
      system_prompt: system_prompt || `Eres el asistente virtual de ${name}. Responde de forma amigable y breve en español.`,
      whatsapp_phone_id,
      whatsapp_token,
      business_type,
      is_active: true
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// PUT /api/bots/:id
router.put('/:id', auth, async (req, res) => {
  const { name, system_prompt, whatsapp_phone_id, whatsapp_token, is_active } = req.body;

  const { data, error } = await supabase
    .from('bots')
    .update({ name, system_prompt, whatsapp_phone_id, whatsapp_token, is_active })
    .eq('id', req.params.id)
    .eq('company_id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// DELETE /api/bots/:id
router.delete('/:id', auth, async (req, res) => {
  const { error } = await supabase
    .from('bots')
    .delete()
    .eq('id', req.params.id)
    .eq('company_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

// GET /api/bots/:id/stats
router.get('/:id/stats', auth, async (req, res) => {
  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, status, created_at')
    .eq('bot_id', req.params.id);

  const today = new Date().toDateString();
  const todayConvs = conversations?.filter(c =>
    new Date(c.created_at).toDateString() === today
  ).length || 0;

  res.json({
    total: conversations?.length || 0,
    today: todayConvs,
    active: conversations?.filter(c => c.status === 'active').length || 0
  });
});

module.exports = router;
