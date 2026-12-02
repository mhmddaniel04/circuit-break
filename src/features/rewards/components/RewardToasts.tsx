import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { IconTile } from '@/components/ui/Icon';
import { ACHIEVEMENTS } from '../achievements';
import { usePlayerStore, type Toast } from '../playerStore';
import styles from './RewardToasts.module.css';

const SHOW_FOR_MS = 4000;

/** Pop-ups for badges and new ranks earned outside a level (lessons, practice, chat). */
export function RewardToasts() {
  const { t } = useTranslation();
  const toast = usePlayerStore((state) => state.toasts[0]);
  const dismiss = usePlayerStore((state) => state.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismiss, SHOW_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [toast, dismiss]);

  return (
    <div className={styles.region} aria-live="polite">
      {toast && (
        <button type="button" className={styles.toast} onClick={dismiss}>
          <ToastIcon toast={toast} />
          <span className={styles.text}>
            <span className={styles.label}>
              {t(toast.kind === 'achievement' ? 'rewards.unlocked' : 'rewards.rankUp')}
            </span>
            <span className={styles.title}>
              {toast.kind === 'achievement'
                ? t(`rewards.achievements.${toast.id}.title`)
                : t(`rewards.ranks.${toast.rank}`)}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/** The badge's own icon, or an arrow for a new rank. */
function ToastIcon({ toast }: { toast: Toast }) {
  const badge =
    toast.kind === 'achievement'
      ? ACHIEVEMENTS.find((achievement) => achievement.id === toast.id)
      : undefined;
  return badge ? (
    <IconTile name={badge.icon} tone={badge.tone} />
  ) : (
    <IconTile name="arrow-fat-up" tone="green" />
  );
}
