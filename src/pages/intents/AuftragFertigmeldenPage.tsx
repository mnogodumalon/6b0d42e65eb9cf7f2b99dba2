/**
 * Auftrag fertigmelden — 3-Schritt-Wizard.
 * Steps: 1) Eigenen Auftrag wählen → 2) Notizen ergänzen → 3) Prüfen & auf fertig setzen.
 * Reads: auftraege. Writes: auftraege (status = fertig, notizen) via useAuftragFertigmeldenFlow.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate } from '@/lib/journey';
import { useAuftragFertigmeldenFlow } from '@/lib/journey/flows/AuftragFertigmelden';
import { tx } from '@/i18n';

export default function AuftragFertigmeldenPage() {
  const [step, setStep] = useState(1);
  const flow = useAuftragFertigmeldenFlow({
    steps: { auftraege: 1, notizen: 2 },
    items: {
      auftraege: (r, ctx) => {
        const termin = fieldDate(r, 'fertigstellungstermin');
        return {
          id: r.id,
          title: fieldText(r, 'auftragsnummer'),
          subtitle: [ctx.ref('fahrzeug'), ctx.ref('mechaniker'), termin ? tx`Fertig bis ${termin}` : '']
            .filter(Boolean)
            .join(' · '),
        };
      },
    },
  });

  return (
    <IntentWizardShell
      title={tx('Auftrag fertigmelden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Einen laufenden Auftrag als fertig melden.'),
        needs: [tx('Auftragsnummer')],
      }}
    >
      <WizardStep label={tx('Auftrag')} description={tx('Welchen Auftrag hast du abgeschlossen?')}>
        <EntitySelectStep
          {...flow.picks.auftraege.select}
          {...flow.pick('auftraege')}
          searchPlaceholder={tx('Auftragsnummer suchen …')}
        />
      </WizardStep>
      <WizardStep label={tx('Notizen')} description={tx('Halte fest, was für die Abholung wichtig ist.')} needs={['auftraege']}>
        <div className="space-y-4">
          <Bound form={flow.forms.auftraege} name="notizen" rows={4} hint={tx('Zum Beispiel Hinweise zur Reparatur oder offene Punkte')} />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Danach steht der Auftrag auf fertig.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Neuer Status'), value: tx('Fertig') }]}
            confirmLabel={tx('Auf fertig setzen')}
            whatHappensNext={tx('Der Auftrag ist danach bereit zur Rechnung.')}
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
          next={[
            { label: tx('Rechnung erstellen'), href: '#/intents/rechnung-erstellen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Als Nächstes kann die Rechnung erstellt werden.')}
        />
      )}
    </IntentWizardShell>
  );
}
