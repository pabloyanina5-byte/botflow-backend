const router = require('express').Router();
const auth = require('../middleware/auth');
const supabase = require('../services/supabase');

router.get('/', auth, async (req, res) => {
  const { data } = await supabase.from('companies').select('id,name,email,plan,created_at').order('created_at', { ascending: false });
  res.json(data || []);
});
module.exports = router;
