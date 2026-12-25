import { useCallback, useEffect, useState } from 'react';
import { Copy, Plus, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { TONES, TEMPLATE_LANGUAGES, buildWaMeUrl } from '../utils/constants.js';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Field, Input, Select, Textarea } from '../components/common/FormControls.jsx';
import { LoadingSpinner, Modal } from '../components/common/Feedback.jsx';

export function TemplatesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [language, setLanguage] = useState('');
  const [tone, setTone] = useState('');
  const [loading, setLoading] = useState(true);
  const [sampleName, setSampleName] = useState('Rahul');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    relationship: 'General',
    tone: 'Heartfelt',
    language: 'en',
    title: '',
    body: 'Happy Birthday, {name}! Wishing you happiness and a wonderful year ahead.',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (language) params.set('language', language);
      if (tone) params.set('tone', tone);
      const res = await api.get(`/api/templates?${params.toString()}`);
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [language, tone]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/templates', form);
      toast('Custom template saved.', 'success');
      setModalOpen(false);
      setForm({
        relationship: 'General',
        tone: 'Heartfelt',
        language: 'en',
        title: '',
        body: 'Happy Birthday, {name}! Wishing you happiness and a wonderful year ahead.',
      });
      load();
    } catch (err) {
      toast(err.message || 'Could not save template.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this custom template?')) return;
    try {
      await api.delete(`/api/templates/${id}`);
      toast('Template deleted.', 'success');
      load();
    } catch (err) {
      toast(err.message || 'Delete failed.', 'error');
    }
  };

  const renderPreview = (body) => body.replaceAll('{name}', sampleName.trim() || 'Friend');

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Wish Templates</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Predefined editable templates in English, Hindi, and Hinglish. No AI APIs used.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Custom Template
        </Button>
      </div>

      <div className="card-soft grid gap-3 p-4 sm:grid-cols-3">
        <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="">All languages</option>
          {TEMPLATE_LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </Select>
        <Select value={tone} onChange={(e) => setTone(e.target.value)}>
          <option value="">All tones</option>
          {TONES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </Select>
        <Input
          placeholder="Preview name (e.g. Rahul)"
          value={sampleName}
          onChange={(e) => setSampleName(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((tpl) => {
            const text = renderPreview(tpl.body);
            return (
              <div key={tpl._id} className="card-soft flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{tpl.title}</h2>
                    <div className="flex gap-1.5">
                      <Badge tone="brand">{tpl.language.toUpperCase()}</Badge>
                      <Badge tone="neutral">{tpl.tone}</Badge>
                      {!tpl.isSystem && <Badge tone="info">Custom</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{tpl.relationship}</p>
                  <p className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                    {text}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {!tpl.isSystem ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(tpl._id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Built-in</span>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(text);
                        toast('Copied wish text.', 'success');
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <a href={buildWaMeUrl('', text)} target="_blank" rel="noopener noreferrer">
                      <Button variant="subtle" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" />
                        wa.me
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Custom Template">
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Title" required>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Mom's heartfelt note" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Relationship">
              <Input value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} />
            </Field>
            <Field label="Tone">
              <Select value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })}>
                {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Language">
              <Select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
                {TEMPLATE_LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Message body" required hint="Use {name} where the birthday person's name should appear.">
            <Textarea rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Template</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
