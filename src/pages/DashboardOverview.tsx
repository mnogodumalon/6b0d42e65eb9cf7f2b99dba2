import { useMemo, useState } from 'react';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { IconAlertTriangle, IconCar, IconFileInvoice, IconPackage, IconPlus, IconUserOff, IconClockExclamation } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { extractRecordId } from '@/services/livingAppsService';
import { LOOKUP_OPTIONS } from '@/types/app';
import { formatDate, formatCurrency, lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { HeroBanner } from '@/components/HeroBanner';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { KanbanWidget, type KanbanCard, type KanbanColumn, type KanbanTone } from '@/components/widgets/KanbanWidget';
import type { EnrichedAuftraege } from '@/types/enriched';

type KpiFilter = 'kritisch' | 'ohneMechaniker' | null;

const dayOf = (s?: string) => (s ? parseISO(s.slice(0, 10)) : null);

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { mitarbeiter, teilebestand, fahrzeuge } = data;
  const clock = useClock();
  const [mechId, setMechId] = useState<string | null>(null);
  const [kpi, setKpi] = useState<KpiFilter>(null);

  // The advancing step of an Auftrag belongs to a flow (fertigmelden / rechnung-erstellen).
  const advanceOf = (a: EnrichedAuftraege) => {
    const st = lookupKey(a.fields.status);
    if (st === 'fertig') return flowActionFor('auftraege', 'status', a.record_id, 'abgerechnet');
    if (st === 'angenommen' || st === 'in_arbeit') return flowActionFor('auftraege', 'status', a.record_id, 'fertig');
    return null;
  };

  const crud = useEntityCrud(data, {
    footer: top => {
      if (top.type === 'auftraege') {
        const go = advanceOf(top.record);
        const st = lookupKey(top.record.fields.status);
        return go ? { label: st === 'fertig' ? tx('Rechnung erstellen') : tx('Fertigmelden'), onClick: go } : undefined;
      }
      if (top.type === 'rechnungen' && lookupKey(top.record.fields.status) === 'offen') {
        const go = flowActionFor('rechnungen', 'zahlungseingang', top.record.record_id);
        return go ? { label: tx('Zahlungseingang erfassen'), onClick: go } : undefined;
      }
      return undefined;
    },
  });
  const auftraege = crud.enriched.auftraege;
  const rechnungen = crud.enriched.rechnungen;
  const enrichedFahrzeuge = crud.enriched.fahrzeuge;

  const today = format(clock, 'yyyy-MM-dd');
  const isOpenStatus = (a: EnrichedAuftraege) => {
    const st = lookupKey(a.fields.status);
    return st === 'angenommen' || st === 'in_arbeit' || st === 'fertig';
  };
  const daysLeft = (a: EnrichedAuftraege) => {
    const d = dayOf(a.fields.fertigstellungstermin);
    return d ? differenceInCalendarDays(d, parseISO(today)) : null;
  };
  const isKritisch = (a: EnrichedAuftraege) => {
    const st = lookupKey(a.fields.status);
    if (st !== 'angenommen' && st !== 'in_arbeit') return false;
    const n = daysLeft(a);
    return n !== null && n <= 2;
  };

  const mechaniker = useMemo(
    () => mitarbeiter.filter(m => lookupKey(m.fields.rolle) === 'mechaniker'),
    [mitarbeiter],
  );
  const openJobs = auftraege.filter(isOpenStatus);
  const kritisch = auftraege.filter(isKritisch);
  const ohneMech = openJobs.filter(a => !extractRecordId(a.fields.mechaniker));
  const fertigOffen = auftraege.filter(a => lookupKey(a.fields.status) === 'fertig');

  const visible = auftraege.filter(a => {
    if (mechId && extractRecordId(a.fields.mechaniker) !== mechId) return false;
    if (kpi === 'kritisch' && !isKritisch(a)) return false;
    if (kpi === 'ohneMechaniker' && !(isOpenStatus(a) && !extractRecordId(a.fields.mechaniker))) return false;
    return true;
  });

  const columns: KanbanColumn[] = (LOOKUP_OPTIONS['auftraege']?.['status'] ?? []).map(o => ({ key: o.key, label: o.label }));
  const toneFor = (a: EnrichedAuftraege): KanbanTone => {
    const st = lookupKey(a.fields.status);
    if (isKritisch(a)) {
      return (daysLeft(a) ?? 0) < 0 ? 'destructive' : 'warning';
    }
    if (st === 'fertig') return 'success';
    if (st === 'in_arbeit') return 'primary';
    return 'default';
  };
  const cards: KanbanCard[] = visible.map(a => {
    const termin = a.fields.fertigstellungstermin;
    return {
      id: `auftrag:${a.record_id}`,
      column: lookupKey(a.fields.status) ?? columns[0]?.key ?? '',
      title: `${a.fields.auftragsnummer ?? ''} · ${a.fahrzeugName}`.trim(),
      subtitle: [a.mechanikerName, termin ? formatDate(termin) : ''].filter(Boolean).join(' · '),
      tone: toneFor(a),
    };
  });

  // Offene Rechnungen, nach Fälligkeit
  const offeneRechnungen = rechnungen
    .filter(r => lookupKey(r.fields.status) === 'offen')
    .sort((a, b) => (a.fields.faelligkeit ?? '9999').localeCompare(b.fields.faelligkeit ?? '9999'));
  const summeOffen = offeneRechnungen.reduce((s, r) => s + (r.fields.bruttobetrag ?? 0), 0);

  const teileKnapp = teilebestand
    .filter(t => (t.fields.bestand ?? 0) <= (t.fields.mindestbestand ?? 0) && t.fields.mindestbestand !== undefined)
    .sort((a, b) => (a.fields.bestand ?? 0) - (b.fields.bestand ?? 0));

  const huBald = enrichedFahrzeuge
    .filter(f => {
      const d = dayOf(f.fields.hu_faellig);
      return d && differenceInCalendarDays(d, parseISO(today)) <= 60;
    })
    .sort((a, b) => (a.fields.hu_faellig ?? '').localeCompare(b.fields.hu_faellig ?? ''));

  const dueWord = (iso?: string) => {
    const d = dayOf(iso);
    if (!d) return null;
    const n = differenceInCalendarDays(d, parseISO(today));
    return n < 0
      ? <span className="font-medium text-destructive">{tx('Überfällig')}</span>
      : n === 0
        ? <span className="font-medium text-amber-600">{tx('Heute')}</span>
        : <span className="text-muted-foreground">{tx`in ${n} Tagen`}</span>;
  };

  const hero = fertigOffen[0];
  const heroGo = hero ? advanceOf(hero) : null;

  // Context line — names in every branch
  const context = (() => {
    if (auftraege.length === 0) return tx('Nimm den ersten Auftrag an — dann läuft hier alles zusammen.');
    if (kritisch.length > 0) {
      const names = namen(kritisch.map(a => a.fahrzeugName));
      return kritisch.length === 1 ? tx`Beim Termin wird es eng: ${names}.` : tx`Bei diesen Fahrzeugen wird der Termin eng: ${names}.`;
    }
    if (openJobs.length > 0) {
      const names = namen(openJobs.map(a => a.fahrzeugName));
      return tx`In der Werkstatt: ${names} — alle Termine im Plan.`;
    }
    return tx('Alle Aufträge sind erledigt — Zeit für Rechnungen und Lager.');
  })();

  const openFlow = (slug: string) => { window.location.hash = `/intents/${slug}`; };
  const mechanicName = mechId ? mitarbeiter.find(m => m.record_id === mechId) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <Button onClick={() => openFlow('auftrag-annehmen')} className="shrink-0">
          <IconPlus size={16} className="shrink-0" />
          {tx('Auftrag annehmen')}
        </Button>
      </div>

      {mechaniker.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tx('Mechaniker')}>
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{tx('Aufträge von')}</span>
          <Button size="sm" variant={mechId === null ? 'default' : 'outline'} onClick={() => setMechId(null)}>
            {tx('Alle')}
          </Button>
          {mechaniker.map(m => {
            const n = openJobs.filter(a => extractRecordId(a.fields.mechaniker) === m.record_id).length;
            return (
              <Button
                key={m.record_id}
                size="sm"
                variant={mechId === m.record_id ? 'default' : 'outline'}
                onClick={() => setMechId(id => (id === m.record_id ? null : m.record_id))}
              >
                {m.fields.vorname} {m.fields.nachname} · {n}
              </Button>
            );
          })}
        </div>
      )}

      <DashboardGrid
        variant="wide"
        hero={hero && heroGo ? (
          <HeroBanner
            icon={<IconFileInvoice size={18} />}
            action={{ label: tx('Rechnung erstellen'), onClick: heroGo }}
          >
            {fertigOffen.length === 1
              ? tx`${hero.fahrzeugName} ist fertig, aber noch nicht abgerechnet.`
              : tx`${namen(fertigOffen.map(a => a.fahrzeugName))} sind fertig, aber noch nicht abgerechnet.`}
          </HeroBanner>
        ) : undefined}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Termin eng / überfällig')}
              value={kritisch.length}
              icon={<IconClockExclamation size={18} className="text-muted-foreground" />}
              tone={kritisch.length > 0 ? 'warning' : 'default'}
              onClick={() => setKpi(k => (k === 'kritisch' ? null : 'kritisch'))}
              active={kpi === 'kritisch'}
            />
            <StatStripItem
              title={tx('Ohne Mechaniker')}
              value={ohneMech.length}
              icon={<IconUserOff size={18} className="text-muted-foreground" />}
              tone={ohneMech.length > 0 ? 'warning' : 'default'}
              onClick={() => setKpi(k => (k === 'ohneMechaniker' ? null : 'ohneMechaniker'))}
              active={kpi === 'ohneMechaniker'}
            />
            <StatStripItem
              title={tx('Offene Rechnungen')}
              value={formatCurrency(summeOffen)}
              icon={<IconFileInvoice size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['abgeholt']}
            onCardClick={card => {
              const rec = auftraege.find(a => a.record_id === card.id.split(':')[1]);
              if (rec) crud.auftraege.openDetail(rec);
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Rechnungen offen')}
              icon={<IconFileInvoice size={16} />}
              items={offeneRechnungen.map(r => {
                const go = flowActionFor('rechnungen', 'zahlungseingang', r.record_id);
                return {
                  id: r.record_id,
                  title: `${r.fields.rechnungsnummer ?? ''} · ${r.kundeName}`,
                  secondLine: (
                    <>
                      {dueWord(r.fields.faelligkeit)}
                      <span className="text-muted-foreground"> · {formatCurrency(r.fields.bruttobetrag)}</span>
                    </>
                  ),
                  action: go ? { label: tx('Zahlung erfassen'), onClick: go } : undefined,
                };
              })}
              onItemClick={id => { const r = rechnungen.find(x => x.record_id === id); if (r) crud.rechnungen.openDetail(r); }}
              empty={{ text: tx('Keine offenen Rechnungen — alles bezahlt.') }}
            />
            <WorkList
              title={tx('Teile unter Mindestbestand')}
              icon={<IconPackage size={16} />}
              items={teileKnapp.map(t => ({
                id: t.record_id,
                title: t.fields.bezeichnung ?? t.fields.artikelnummer ?? '',
                secondLine: (
                  <>
                    <span className="font-medium text-destructive">{tx`Bestand ${t.fields.bestand ?? 0}`}</span>
                    <span className="text-muted-foreground"> · {tx`Minimum ${t.fields.mindestbestand ?? 0}`}</span>
                  </>
                ),
              }))}
              onItemClick={id => { const t = teilebestand.find(x => x.record_id === id); if (t) crud.teilebestand.openDetail(t); }}
              empty={{ text: tx('Alle Teile ausreichend auf Lager.') }}
            />
            <WorkList
              title={tx('HU bald fällig')}
              icon={<IconCar size={16} />}
              items={huBald.map(f => ({
                id: f.record_id,
                title: `${f.fields.kennzeichen ?? ''} · ${f.halterName}`,
                secondLine: (
                  <>
                    {dueWord(f.fields.hu_faellig)}
                    <span className="text-muted-foreground"> · {formatDate(f.fields.hu_faellig)}</span>
                  </>
                ),
              }))}
              onItemClick={id => { const f = fahrzeuge.find(x => x.record_id === id); if (f) crud.fahrzeuge.openDetail(f); }}
              empty={{ text: tx('In den nächsten 60 Tagen ist keine HU fällig.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
