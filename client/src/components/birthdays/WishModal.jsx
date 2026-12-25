import { useEffect, useState } from 'react';
import { Copy, ExternalLink, Check } from 'lucide-react';
import { Modal } from '../common/Feedback.jsx';
import { Button } from '../common/Button.jsx';
import { Field, Select, Textarea } from '../common/FormControls.jsx';
import { api } from '../../services/api.js';
import { TEMPLATE_LANGUAGES, buildWaMeUrl } from '../../utils/constants.js';
import { useToast } from '../../contexts/ToastContext.jsx';

/**
 * Manual birthday wish composer using predefined editable templates (no AI).
 * Strictly opens https://wa.me/... — the user presses Send manually in WhatsApp.
 */
export function WishModal({ birthday, open, onClose }) {
  const { toast } = useToast();
  const [language, setLanguage] = useState('en');
  const [templates, setTemplates] = useState([]);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !birthday) return;
    setMessage(
      birthday.customWish ||
        `Happy Birthday, ${birthday.name}! Wishing you a joyful day and a wonderful year ahead.`
    );
    api
      .get(`/api/templates?language=${encodeURIComponent(language)}`)
      .then((res) => setTemplates(res.items || []))
      .catch(() => setTemplates([]));
  }, [open, birthday, language]);

  if (!birthday) return null;

  const applyTemplate = (tpl) => {
    setMessage(tpl.body.replaceAll('{name}', birthday.name));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast('Wish copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Unable to copy text automatically. Please select and copy.', 'error');
    }
  };

  const waUrl = buildWaMeUrl(birthday.phoneE164, message);

  return (
    <Modal open={open} onClose={onClose} title={`Send Wish to ${birthday.name}`} maxWidth="max-w-xl">
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Manual wish only: Clicking <strong>Open in WhatsApp</strong> opens WhatsApp with your draft message. You review and press Send yourself. WishMate never auto-messages your birthday contacts.
        </div>

        <Field label="Template language" htmlFor="wish-lang">
          <Select id="wish-lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {TEMPLATE_LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
        </Field>

        {templates.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Choose a predefined template:</p>
            <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
              {templates.map((tpl) => (
                <button
                  key={tpl._id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-brand-700"
                >
                  {tpl.title} · {tpl.tone}
                </button>
              ))}
            </div>
          </div>
        )}

        <Field label="Editable message" htmlFor="wish-message">
          <Textarea
            id="wish-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </Field>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Text'}
          </Button>
          <a href={waUrl} target="_blank" rel="noopener noreferrer">
            <Button>
              <ExternalLink className="h-4 w-4" />
              Open in WhatsApp
            </Button>
          </a>
        </div>
      </div>
    </Modal>
  );
}
