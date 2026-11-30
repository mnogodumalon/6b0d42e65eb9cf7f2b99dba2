/**
 * Zahlungseingang erfassen — 3-Schritt-Wizard.
 * Steps: 1) Offene Rechnung wählen → 2) Zahlungseingang eintragen → 3) Als bezahlt speichern.
 * Reads: rechnungen (rechnungsnummer, kunde, bruttobetrag, faelligkeit). Writes: rechnungen (zahlungseingang, status=bezahlt).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep, StatusBadge.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldNumber, fieldDate, fieldLookup, todayIso } from '@/lib/journey';
import { useZahlungErfassenFlow } from '@/lib/journey/flows/ZahlungErfassen';
import { tx } from '@/i18n';

const euro = (n: number | null) =>
  n == null ? '—' : n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

export default function ZahlungErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useZahlungErfassenFlow({
    steps: { rechnungen: 1, zahlungseingang: 2 },
    items: {
      rechnungen: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'rechnungsnummer'),
        subtitle: [
          ctx.ref('kunde'),
          euro(fieldNumber(r, 'bruttobetrag')),
          fieldDate(r, 'faelligkeit') ? tx`fällig ${fieldDate(r, 'faelligkeit') ?? ''}` : undefined,
        ].filter(Boolean).join(' · '),
      }),
    },
    initial: { zahlungseingang: todayIso() },
  });

  const rechnung = flow.targets.rechnungen.record;

  return (
    <IntentWizardShell
      title={tx('Zahlungseingang erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine offene Rechnung als bezahlt markieren.'),
        needs: [tx('Rechnungsnummer'), tx('Datum des Zahlungseingangs')],
      }}
    >
      <WizardStep label={tx('Rechnung')} description={tx('Welche offene Rechnung wurde bezahlt?')}>
        <EntitySelectStep
          {...flow.picks.rechnungen.select}
          {...flow.pick('rechnungen')}
          searchPlaceholder={tx('Rechnungsnummer suchen …')}
          emptyText={tx('Es gibt keine offene Rechnung.')}
        />
      </WizardStep>

      <WizardStep label={tx('Zahlung')} description={tx('Wann ist das Geld eingegangen?')} needs={['rechnungen']}>
        <div className="space-y-4">
          {rechnung && (
            <div className="rounded-xl border border-border bg-muted p-4 text-sm space-y-1">
              <div className="font-medium text-foreground">{fieldText(rechnung, 'rechnungsnummer')}</div>
              <div className="text-muted-foreground">
                {tx('Betrag')}: {euro(fieldNumber(rechnung, 'bruttobetrag'))}
              </div>
              {fieldDate(rechnung, 'faelligkeit') && (
                <div className="text-muted-foreground">
                  {tx('Fällig am')}: {fieldDate(rechnung, 'faelligkeit')}
                </div>
              )}
            </div>
          )}
          <Bound form={flow.forms.rechnungen} name="zahlungseingang" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'neuer-status', label: tx('Neuer Status'), value: tx('Bezahlt') }]}
            confirmLabel={tx('Als bezahlt speichern')}
            whatHappensNext={tx('Die Rechnung wird als bezahlt markiert und das Zahlungsdatum gespeichert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          whatHappensNext={tx('Du kannst die Zahlung zurücknehmen, falls etwas nicht stimmt.')}
          next={[
            { label: tx('Weitere Zahlung erfassen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Rechnung erstellen'), href: '#/intents/rechnung-erstellen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        >
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{tx('Status')}:</span>
            <StatusBadge
              statusKey={fieldLookup(flow.submit.result.primary, 'status')?.key}
              label={fieldLookup(flow.submit.result.primary, 'status')?.label}
            />
          </div>
        </SuccessStep>
      )}
    </IntentWizardShell>
  );
}
