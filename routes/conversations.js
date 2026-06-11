const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/', auth, async (req, res) => {
  const { bot_id } = req.query;
  let query = supabase.from('conversations').select('*, bots!inner(company_id,name)').eq('bots.company_id', req.user.id).order('updated_at', { ascending: false }).limit(50);
  if (bot_id) query = query.eq('bot_id', bot_id);
  const { data } = await query;
  res.json(data || []);
});
router.get('/:id/messages', auth, async (req, res) => {
  const { data } = await supabase.from('messages').select('*').eq('conversation_id', req.params.id).order('created_at', { ascending: true });
  res.json(data || []);
});
router.patch('/:id', auth, async (req, res) => {
  const { data } = await supabase.from('conversations').update({ status: req.body.status }).eq('id', req.params.id).select().single();
  res.json(data);
});
module.exports = router;
