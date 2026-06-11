const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/', auth, async (req, res) => {
  const { data: bots } = await supabase.from('bots').select('id').eq('company_id', req.user.id);
  const botIds = bots?.map(b => b.id) || [];
  if (!botIds.length) return res.json({ total: 0, today: 0 });
  const { data: convs } = await supabase.from('conversations').select('id, bot_id, created_at').in('bot_id', botIds);
  const today = new Date().toDateString();
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { date: d.toLocaleDateString('es-PE', { weekday: 'short' }), count: convs?.filter(c => new Date(c.created_at).toDateString() === d.toDateString()).length || 0 };
  });
  res.json({ total: convs?.length || 0, today: convs?.filter(c => new Date(c.created_at).toDateString() === today).length || 0, last7days: last7 });
});
module.exports = router;
