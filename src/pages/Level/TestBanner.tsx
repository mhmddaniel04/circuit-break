import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CheckResult } from '@/features/simulation';
import { cx } from '@/lib/cx';
import styles from './TestBanner.module.css';
import { Icon } from '@/components/ui/Icon';

/** How long the big banner stays before it shrinks into a small badge. */
export const BANNER_SECONDS = 2.5;

interface TestBannerProps {
  result: CheckResult;
  /** The row of the truth table on the board right now. */
  viewedCase: number;
  truthTable: boolean;
  onShowRow: (index: number) => void;
}

/**
 * The big "Not solved: 2 of 4 rows correct" banner over the board after "Test circuit".
 * It shrinks into a badge after a moment, and goes away when the board changes.
 * Give it a new `key` for every test so it starts big again.
 */
export function TestBanner({ result, viewedCase, truthTable, onShowRow }: TestBannerProps) {
  const { t } = useTranslation();
  const [big, setBig] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setBig(false), BANNER_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, []);

  const total = result.cases.length;
  const passed = result.cases.filter((testCase) => testCase.passed).length;
  const wrong = result.cases.flatMap((testCase, index) => (testCase.passed ? [] : [index]));
  // The next wrong row after the one on screen, going round to the start.
  const nextWrong =
    wrong.find((index) => index > viewedCase) ?? wrong.find((i) => i !== viewedCase);

  const text = result.solved
    ? truthTable
      ? t('level.banner.solvedRows', { total })
      : t('level.banner.solved')
    : truthTable
      ? t('level.banner.notSolvedRows', { passed, total })
      : t('level.banner.notSolved');

  return (
    <div
      className={cx(
        styles.banner,
        result.solved ? styles.win : styles.fail,
        big ? styles.big : styles.small,
      )}
      data-testid="test-banner"
    >
      <span className={styles.text}>
        <span className={styles.icon} aria-hidden="true">
          <Icon name={result.solved ? 'check-bold' : 'x-bold'} />
        </span>
        {text}
      </span>
      {!result.solved && truthTable && nextWrong !== undefined && (
        <button
          type="button"
          className={styles.button}
          onClick={() => {
            setBig(false);
            onShowRow(nextWrong);
          }}
        >
          {t('level.banner.showRow', { number: nextWrong + 1 })}
        </button>
      )}
    </div>
  );
}
