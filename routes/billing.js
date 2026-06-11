const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/plans', (req, res) => {
  res.json([
    { id: 'starter', name: 'Starter', price: 0, bots: 1, conversations: 500 },
    { id: 'professional', name: 'Professional', price: 49, bots: 10, conversations: 5000 },
    { id: 'enterprise', name: 'Enterprise', price: 149, bots: -1, conversations: -1 }
  ]);
});
router.get('/history', auth, async (req, res) => {
  const { data } = await supabase.from('subscriptions').select('*').eq('company_id', req.user.id).order('created_at', { ascending: false });
  res.json(data || []);
});
module.exports = router;
