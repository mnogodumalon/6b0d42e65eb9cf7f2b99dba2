/**
 * Rechnung erstellen — 4-Schritt-Wizard.
 * Steps: 1) Fertigen Auftrag wählen → 2) Fälligkeit erfassen → 3) Positionen & Beträge prüfen → 4) Prüfen & anlegen.
 * Reads: auftraege (Auswahl), positionen (Summe über flow.port). Writes: rechnungen (create), auftraege (status=abgerechnet).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldLookup, fieldNumber, refFilter, useLiveList } from '@/lib/journey';
import { useRechnungErstellenFlow } from '@/lib/journey/flows/RechnungErstellen';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

const MWST_SATZ = 0.19;
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function RechnungErstellenPage() {
  const [step, setStep] = useState(1);
  // Summe der Positionen — wird unten aus den geladenen Positionen gesetzt, compute liest sie beim Schreiben
  const nettoRef = useRef(0);

  const flow = useRechnungErstellenFlow({
    steps: { auftraege: 1, auftrag: 1, faelligkeit: 2 },
    items: {
      auftrag: (r, ctx) => ({ id: r.id, title: fieldText(r, 'auftragsnummer'), subtitle: ctx.ref('fahrzeug') }),
      auftraege: (r, ctx) => ({ id: r.id, title: fieldText(r, 'auftragsnummer'), subtitle: ctx.ref('fahrzeug') }),
    },
    initial: { faelligkeit: format(addDays(new Date(), 14), 'yyyy-MM-dd') },
    compute: {
      nettobetrag: () => round2(nettoRef.current),
      mwst: () => round2(nettoRef.current * MWST_SATZ),
      bruttobetrag: () => round2(nettoRef.current) + round2(nettoRef.current * MWST_SATZ),
    },
  });

  const rechnung = flow.forms.rechnungen;
  const auftragId = (rechnung.get('auftrag') as string | null | undefined) || '';
  const positionen = useLiveList(flow.port, 'positionen', {
    intervalMs: 0,
    enabled: Boolean(auftragId),
    list: auftragId ? { filter: refFilter('auftrag', auftragId), limit: 200 } : undefined,
  });

  const zeilen = positionen.records.map(p => {
    const menge = fieldNumber(p, 'menge') ?? 0;
    const einzel = fieldNumber(p, 'einzelpreis') ?? 0;
    return { id: p.id, titel: fieldText(p, 'bezeichnung'), menge, summe: fieldNumber(p, 'gesamtpreis') ?? menge * einzel };
  });
  const netto = round2(zeilen.reduce((s, z) => s + z.summe, 0));
  const mwst = round2(netto * MWST_SATZ);
  const brutto = round2(netto + mwst);
  nettoRef.current = netto;

  const auftragLabel = auftragId ? flow.picks.auftrag.labelOf(auftragId) : undefined;
  const pickAuftrag = flow.pick('auftrag');
  const pickAuftragUpdate = flow.pick('auftraege');

  return (
    <IntentWizardShell
      title={tx('Rechnung erstellen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Aus den Positionen eines fertigen Auftrags die Rechnung erstellen.'),
        needs: [tx('Ein Auftrag mit Status „fertig“'), tx('Fälligkeitsdatum der Rechnung')],
      }}
    >
      <WizardStep label={tx('Auftrag')} description={tx('Welcher fertige Auftrag wird abgerechnet?')}>
        <EntitySelectStep
          {...flow.picks.auftraege.select}
          selectedId={pickAuftrag.selectedId}
          onSelect={id => { pickAuftrag.onSelect(id); pickAuftragUpdate.onSelect(id); setStep(2); }}
          searchPlaceholder={tx('Auftragsnummer suchen …')}
          emptyText={tx('Kein Auftrag ist fertig gemeldet. Melde zuerst einen Auftrag fertig.')}
        />
      </WizardStep>

      <WizardStep label={tx('Fälligkeit')} description={tx('Bis wann soll die Rechnung bezahlt sein?')} needs={['auftrag']}>
        <div className="space-y-4">
          <Bound form={rechnung} name="faelligkeit" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Beträge')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Beträge')} description={tx('Das System errechnet die Beträge aus den Positionen des Auftrags.')} needs={['auftrag']}>
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            {positionen.loading && !positionen.loaded ? (
              <p className="p-4 text-sm text-muted-foreground">{tx('Positionen werden geladen …')}</p>
            ) : zeilen.length === 0 ? (
              <p className="p-4 text-sm text-destructive">{tx('Dieser Auftrag hat keine Positionen — es gibt nichts abzurechnen.')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {zeilen.map(z => (
                  <li key={z.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <span className="min-w-0 truncate">{z.titel} <span className="text-muted-foreground">× {z.menge}</span></span>
                    <span className="shrink-0 font-medium">{formatCurrency(z.summe)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-muted p-4 space-y-1 text-sm">
            <div className="flex justify-between gap-3"><span>{tx('Nettobetrag')}</span><span>{formatCurrency(netto)}</span></div>
            <div className="flex justify-between gap-3"><span>{tx('MwSt (19 %)')}</span><span>{formatCurrency(mwst)}</span></div>
            <div className="flex justify-between gap-3 border-t border-border pt-1 font-semibold"><span>{tx('Bruttobetrag')}</span><span>{formatCurrency(brutto)}</span></div>
          </div>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => {
              if (!positionen.loaded) return tx('Die Positionen werden noch geladen.');
              if (zeilen.length === 0) return tx('Dieser Auftrag hat keine Positionen.');
              return flow.validateStep(3);
            }}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} needs={['auftrag']}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              { key: 'rechnungsdatum', label: tx('Rechnungsdatum'), value: format(new Date(), 'dd.MM.yyyy') },
              { key: 'netto', label: tx('Nettobetrag'), value: formatCurrency(netto) },
              { key: 'mwst', label: tx('MwSt (19 %)'), value: formatCurrency(mwst) },
              { key: 'brutto', label: tx('Bruttobetrag'), value: formatCurrency(brutto) },
              { key: 'auftragstatus', label: tx('Status des Auftrags'), value: tx('abgerechnet') },
            ]}
            whatHappensNext={tx('Die Rechnung wird angelegt, die Rechnungsnummer vergibt das System. Der Auftrag wird auf „abgerechnet“ gesetzt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo ? { ...flow.undo, label: tx('Abrechnung zurücknehmen') } : undefined}
          next={[
            { label: tx('Zahlungseingang erfassen'), href: '#/intents/zahlung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Sobald die Zahlung eingeht, erfasst du sie im Ablauf „Zahlungseingang erfassen“.')}
        >
          <div className="rounded-2xl border border-border bg-card p-4 text-sm space-y-1">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{tx('Rechnungsnummer')}</span>
              <span className="font-medium">{fieldText(flow.submit.result.primary, 'rechnungsnummer') || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{tx('Bruttobetrag')}</span>
              <span className="font-medium">{formatCurrency(fieldNumber(flow.submit.result.primary, 'bruttobetrag') ?? brutto)}</span>
            </div>
            {auftragLabel && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{auftragLabel}</span>
                <StatusBadge statusKey="abgerechnet" label={tx('abgerechnet')} />
              </div>
            )}
          </div>
        </SuccessStep>
      )}
    </IntentWizardShell>
  );
}
