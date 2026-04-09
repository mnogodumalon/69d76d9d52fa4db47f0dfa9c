import { useDashboardData } from '@/hooks/useDashboardData';
import type { Problemmeldung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ProblemmeldungDialog } from '@/components/dialogs/ProblemmeldungDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle,
  IconTool,
  IconRefresh,
  IconCheck,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
  IconBug,
  IconClockHour4,
  IconListCheck,
  IconX,
} from '@tabler/icons-react';

const APPGROUP_ID = '69d76d9d52fa4db47f0dfa9c';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    problemmeldung,
    loading, error, fetchAll,
  } = useDashboardData();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Problemmeldung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Problemmeldung | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return problemmeldung;
    const q = search.toLowerCase();
    return problemmeldung.filter(p =>
      p.fields.problem_titel?.toLowerCase().includes(q) ||
      p.fields.problem_beschreibung?.toLowerCase().includes(q)
    );
  }, [problemmeldung, search]);

  const handleCreate = async (fields: Problemmeldung['fields']) => {
    await LivingAppsService.createProblemmeldungEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: Problemmeldung['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateProblemmeldungEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteProblemmeldungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const heute = new Date();
  const dieseWoche = problemmeldung.filter(p => {
    const d = new Date(p.createdat);
    const diff = (heute.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    return diff <= 7;
  });

  return (
    <div className="space-y-6">
      {/* Statistiken */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard
          title="Gesamt"
          value={String(problemmeldung.length)}
          description="Alle Meldungen"
          icon={<IconListCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Diese Woche"
          value={String(dieseWoche.length)}
          description="Neu gemeldet"
          icon={<IconClockHour4 size={18} className="text-muted-foreground" />}
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            title="Offen"
            value={String(problemmeldung.length)}
            description="In Bearbeitung"
            icon={<IconBug size={18} className="text-muted-foreground" />}
          />
        </div>
      </div>

      {/* Hauptbereich: Problemliste */}
      <div className="rounded-2xl border bg-card overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b bg-muted/30">
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-lg text-foreground">Problemmeldungen</h2>
            <p className="text-sm text-muted-foreground">
              {filtered.length} von {problemmeldung.length} Einträgen
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="relative flex-1 sm:flex-none sm:w-64 min-w-0">
              <IconSearch size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Suche..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 h-9 w-full"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <IconX size={14} />
                </button>
              )}
            </div>
            <Button
              size="sm"
              onClick={() => { setEditRecord(null); setDialogOpen(true); }}
              className="shrink-0"
            >
              <IconPlus size={15} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neue Meldung</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>
        </div>

        {/* Einträge */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-4">
            <IconBug size={48} className="text-muted-foreground/40" stroke={1.5} />
            <div>
              <p className="font-medium text-foreground">
                {search ? 'Keine Ergebnisse' : 'Noch keine Meldungen'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {search
                  ? 'Versuche einen anderen Suchbegriff.'
                  : 'Erstelle deine erste Problemmeldung mit dem Button oben.'}
              </p>
            </div>
            {!search && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setEditRecord(null); setDialogOpen(true); }}
              >
                <IconPlus size={15} className="mr-1" />
                Erste Meldung erstellen
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((p, idx) => (
              <ProblemCard
                key={p.record_id}
                problem={p}
                index={idx + 1}
                total={filtered.length}
                onEdit={() => { setEditRecord(p); setDialogOpen(true); }}
                onDelete={() => setDeleteTarget(p)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dialoge */}
      <ProblemmeldungDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Problemmeldung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Problemmeldung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Meldung löschen"
        description={`Möchtest du "${deleteTarget?.fields.problem_titel ?? 'diese Meldung'}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

interface ProblemCardProps {
  problem: Problemmeldung;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
}

function ProblemCard({ problem, index, onEdit, onDelete }: ProblemCardProps) {
  const [expanded, setExpanded] = useState(false);
  const hasDesc = !!problem.fields.problem_beschreibung;

  return (
    <div className="flex gap-3 p-4 hover:bg-muted/20 transition-colors group">
      {/* Nummer */}
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-destructive/10 text-destructive flex items-center justify-center text-xs font-bold mt-0.5">
        {index}
      </div>

      {/* Inhalt */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2 flex-wrap">
          <button
            onClick={() => hasDesc && setExpanded(e => !e)}
            className="flex-1 min-w-0 text-left"
          >
            <p className="font-medium text-foreground truncate">
              {problem.fields.problem_titel || <span className="text-muted-foreground italic">Kein Titel</span>}
            </p>
          </button>
          <Badge variant="outline" className="text-xs shrink-0 text-muted-foreground">
            {formatDate(problem.createdat)}
          </Badge>
        </div>

        {hasDesc && (
          <div>
            <p
              className={`text-sm text-muted-foreground mt-1 ${expanded ? '' : 'line-clamp-2'}`}
            >
              {problem.fields.problem_beschreibung}
            </p>
            {problem.fields.problem_beschreibung && problem.fields.problem_beschreibung.length > 100 && (
              <button
                onClick={() => setExpanded(e => !e)}
                className="text-xs text-primary hover:underline mt-1"
              >
                {expanded ? 'Weniger anzeigen' : 'Mehr anzeigen'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Aktionen — immer sichtbar */}
      <div className="flex items-start gap-1 shrink-0 mt-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
          onClick={onEdit}
          title="Bearbeiten"
        >
          <IconPencil size={14} className="shrink-0" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={onDelete}
          title="Löschen"
        >
          <IconTrash size={14} className="shrink-0" />
        </Button>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Repariere...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte wende dich an den Support.</p>}
    </div>
  );
}
