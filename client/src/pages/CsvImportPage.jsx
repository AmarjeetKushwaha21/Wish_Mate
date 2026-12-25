import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { Field, Textarea } from '../components/common/FormControls.jsx';

export function CsvImportPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('File exceeds 1 MB limit.');
      return;
    }
    const text = await file.text();
    setCsv(text);
    setPreview(null);
    setError('');
  };

  const handlePreview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/birthdays/import/preview', { csv });
      setPreview(res);
    } catch (err) {
      setError(err.message || 'Could not validate CSV.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/birthdays/import', { csv, skipDuplicates: true });
      toast(res.message || 'Import complete.', 'success');
      navigate('/birthdays');
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/birthdays" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Import Birthdays (CSV)</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Max 1 MB / 500 rows. Existing contacts are never overwritten.</p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => api.download('/api/birthdays/import/sample', 'wishmate-sample.csv')}
        >
          <Download className="h-4 w-4" />
          Sample CSV
        </Button>
      </div>

      <div className="card-soft space-y-4 p-5">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Required columns: <code>name,birthday_day,birthday_month</code>. Optional: <code>birth_year,relationship,phone,email</code>.
        </p>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:border-brand-400 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-200">
          <Upload className="h-4 w-4" />
          Choose CSV file
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleFile} />
        </label>

        <Field label="Or paste CSV text" htmlFor="csv-text">
          <Textarea
            id="csv-text"
            rows={6}
            placeholder="name,birthday_day,birthday_month,birth_year,relationship,phone,email"
            value={csv}
            onChange={(e) => {
              setCsv(e.target.value);
              setPreview(null);
            }}
          />
        </Field>

        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        <div className="flex flex-wrap gap-2">
          <Button onClick={handlePreview} loading={loading} disabled={!csv.trim()}>
            Preview & Validate
          </Button>
          {preview && preview.valid.length > 0 && (
            <Button variant="primary" onClick={handleImport} loading={loading}>
              <CheckCircle2 className="h-4 w-4" />
              Import {preview.valid.filter((v) => !v.isDuplicate).length} New Birthdays
            </Button>
          )}
        </div>
      </div>

      {preview && (
        <div className="card-soft space-y-4 p-5">
          <div className="flex flex-wrap gap-4 text-sm">
            <span>Total rows: <strong>{preview.totalRows}</strong></span>
            <span className="text-emerald-700 dark:text-emerald-400">Valid: <strong>{preview.valid.length}</strong></span>
            <span className="text-amber-700 dark:text-amber-400">Duplicates: <strong>{preview.warnings.length}</strong></span>
            <span className="text-rose-700 dark:text-rose-400">Errors: <strong>{preview.errors.length}</strong></span>
          </div>

          {preview.errors.length > 0 && (
            <div className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
              <p className="font-semibold">Rows with errors (will be skipped):</p>
              {preview.errors.map((err) => (
                <p key={err.rowNumber}>Row {err.rowNumber} ({err.name || 'unnamed'}): {err.messages.join(' ')}</p>
              ))}
            </div>
          )}

          {preview.warnings.length > 0 && (
            <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="inline-flex items-center gap-1 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                Duplicate warnings (will not overwrite existing):
              </p>
              {preview.warnings.map((w) => (
                <p key={w.rowNumber}>Row {w.rowNumber} ({w.name}): {w.message}</p>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Relationship</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {preview.valid.slice(0, 50).map((row) => (
                  <tr key={row.rowNumber}>
                    <td className="py-2 pr-3 font-medium">{row.name}</td>
                    <td className="py-2 pr-3">{row.birthDay}/{row.birthMonth}{row.birthYear ? `/${row.birthYear}` : ''}</td>
                    <td className="py-2 pr-3">{row.relationship}</td>
                    <td className="py-2 pr-3">{row.isDuplicate ? 'Duplicate (skipped)' : 'Ready'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
