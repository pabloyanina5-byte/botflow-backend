const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/:botId', auth, async (req, res) => {
  const { data } = await supabase.from('faqs').select('*').eq('bot_id', req.params.botId).order('use_count', { ascending: false });
  res.json(data || []);
});
router.post('/:botId', auth, async (req, res) => {
  const { question, answer } = req.body;
  const { data, error } = await supabase.from('faqs').insert({ bot_id: req.params.botId, question, answer }).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});
router.put('/:id', auth, async (req, res) => {
  const { question, answer } = req.body;
  const { data } = await supabase.from('faqs').update({ question, answer }).eq('id', req.params.id).select().single();
  res.json(data);
});
router.delete('/:id', auth, async (req, res) => {
  await supabase.from('faqs').delete().eq('id', req.params.id);
  res.json({ success: true });
});
module.exports = router;
