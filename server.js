require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Health check
app.get('/', (req, res) => {
  res.json({ ok: true, message: 'API Tester backend running' });
});

// Middleware: require user id header
function requireUser(req, res, next) {
  const userId = req.header('x-user-id');
  if (!userId) {
    return res.status(401).json({ error: 'Missing x-user-id header' });
  }
  req.userId = userId;
  next();
}

// GET all requests for user
app.get('/requests', requireUser, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('api_requests')
      .select('*')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST save new request
app.post('/requests', requireUser, async (req, res) => {
  try {
    const payload = req.body || {};
    
    const insertPayload = {
      user_id: req.userId,
      name: payload.name || 'Untitled',
      method: payload.method || 'GET',
      url: payload.url || '',
      headers: payload.headers || {},
      query_params: payload.query_params || {},
      auth_type: payload.auth_type || 'none',
      auth_token: payload.auth_token || null,
      auth_basic_user: payload.auth_basic_user || null,
      auth_basic_pass: payload.auth_basic_pass || null,
      body_type: payload.body_type || 'none',
      raw_body: payload.raw_body || null,
      form_data: payload.form_data || [],
      url_encoded_data: payload.url_encoded_data || [],
      pre_script: payload.pre_script || null,
      post_script: payload.post_script || null,
      env_vars: payload.env_vars || {},
    };

    const { data, error } = await supabase
      .from('api_requests')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update request
app.put('/requests/:id', requireUser, async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};

    const updatePayload = {
      name: payload.name,
      method: payload.method,
      url: payload.url,
      headers: payload.headers,
      query_params: payload.query_params,
      auth_type: payload.auth_type,
      auth_token: payload.auth_token,
      auth_basic_user: payload.auth_basic_user,
      auth_basic_pass: payload.auth_basic_pass,
      body_type: payload.body_type,
      raw_body: payload.raw_body,
      form_data: payload.form_data,
      url_encoded_data: payload.url_encoded_data,
      pre_script: payload.pre_script,
      post_script: payload.post_script,
      env_vars: payload.env_vars,
    };

    const { data, error } = await supabase
      .from('api_requests')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', req.userId)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE request
app.delete('/requests/:id', requireUser, async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('api_requests')
      .delete()
      .eq('id', id)
      .eq('user_id', req.userId);

    if (error) {
      return res.status(400).json({ error: error.message });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`🚀 Backend running on http://localhost:${port}`);
});
