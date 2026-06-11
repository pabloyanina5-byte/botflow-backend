const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../services/supabase');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, company } = req.body;
    if (!name || !email || !password || !company)
      return res.status(400).json({ error: 'Todos los campos son requeridos' });

    // Verificar si ya existe
    const { data: existing } = await supabase
      .from('companies')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) return res.status(409).json({ error: 'Email ya registrado' });

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Crear empresa
    const { data: company_data, error } = await supabase
      .from('companies')
      .insert({ name: company, email, password_hash: passwordHash, owner_name: name })
      .select()
      .single();

    if (error) throw error;

    const token = jwt.sign(
      { id: company_data.id, email, company: company_data.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({ token, company: company_data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al registrar' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email y contraseña requeridos' });

    const { data: company, error } = await supabase
      .from('companies')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !company)
      return res.status(401).json({ error: 'Credenciales incorrectas' });

    const valid = await bcrypt.compare(password, company.password_hash);
    if (!valid) return res.status(401).json({ error: 'Credenciales incorrectas' });

    const token = jwt.sign(
      { id: company.id, email: company.email, company: company.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const { password_hash, ...safeCompany } = company;
    res.json({ token, company: safeCompany });
  } catch (err) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// GET /api/auth/me
router.get('/me', require('../middleware/auth'), async (req, res) => {
  const { data } = await supabase
    .from('companies')
    .select('id, name, email, owner_name, plan, created_at')
    .eq('id', req.user.id)
    .single();
  res.json(data);
});

module.exports = router;
