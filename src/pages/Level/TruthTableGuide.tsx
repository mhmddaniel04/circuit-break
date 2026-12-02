import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import styles from './TutorialPanel.module.css';
import { Icon } from '@/components/ui/Icon';

/** The part of the page each step talks about, so the page can make it glow. */
export type GuideFocus = 'table' | 'switches';

const STEPS: { key: string; focus: GuideFocus }[] = [
  { key: 'guide.truthTable.step1', focus: 'table' },
  { key: 'guide.truthTable.step2', focus: 'switches' },
  { key: 'guide.truthTable.step3', focus: 'table' },
];

interface TruthTableGuideProps {
  /** Called with the part of the page the current step is about. */
  onFocus: (focus: GuideFocus) => void;
  onClose: () => void;
}

/** A 3-step guide shown the first time a player meets a truth-table level. */
export function TruthTableGuide({ onFocus, onClose }: TruthTableGuideProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const isLast = step === STEPS.length - 1;

  const go = (next: number) => {
    setStep(next);
    onFocus(STEPS[next].focus);
  };

  return (
    <aside className={`${styles.panel} ${styles.compact}`} aria-label={t('guide.truthTable.title')}>
      <p className={styles.step}>
        <Icon name="clipboard-text" /> {t('guide.truthTable.title')} ·{' '}
        {t('tutorial.step', { current: step + 1, total: STEPS.length })}
      </p>
      <p className={styles.text}>{t(STEPS[step].key)}</p>
      <div className={styles.actions}>
        {step > 0 && (
          <Button variant="secondary" onClick={() => go(step - 1)}>
            {t('tutorial.back')}
          </Button>
        )}
        {isLast ? (
          <Button onClick={onClose}>{t('tutorial.done')}</Button>
        ) : (
          <Button onClick={() => go(step + 1)}>{t('tutorial.next')}</Button>
        )}
      </div>
    </aside>
  );
}
