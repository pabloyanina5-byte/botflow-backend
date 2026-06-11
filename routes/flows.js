const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/:botId', auth, async (req, res) => {
  const { data } = await supabase.from('flows').select('*').eq('bot_id', req.params.botId);
  res.json(data || []);
});
router.post('/:botId', auth, async (req, res) => {
  const { name, nodes, edges } = req.body;
  const { data, error } = await supabase.from('flows').insert({ bot_id: req.params.botId, name, nodes, edges }).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});
router.put('/:id', auth, async (req, res) => {
  const { data } = await supabase.from('flows').update(req.body).eq('id', req.params.id).select().single();
  res.json(data);
});
module.exports = router;
