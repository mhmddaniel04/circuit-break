import { useTranslation } from 'react-i18next';
import type { RewardResult } from '../playerStore';
import styles from './RewardSummary.module.css';
import { Icon, IconTile } from '@/components/ui/Icon';

/** What a solved level earned: shown in the "Circuit complete!" window. */
export function RewardSummary({ result }: { result: RewardResult }) {
  const { t } = useTranslation();
  return (
    <div className={styles.summary}>
      {(result.xp > 0 || result.coins > 0) && (
        <p className={styles.earned}>
          <span className={styles.xp}>{t('rewards.plusXp', { xp: result.xp })}</span>
          <span className={styles.coins}>{t('rewards.plusCoins', { count: result.coins })}</span>
        </p>
      )}
      {result.bossBonus && (
        <p className={styles.boss}>
          <Icon name="ghost" /> {t('boss.beaten')}
        </p>
      )}
      {result.rankUp && (
        <p className={styles.rankUp}>
          <Icon name="arrow-fat-up" />{' '}
          {t('rewards.newRank', { rank: t(`rewards.ranks.${result.rankUp}`) })}
        </p>
      )}
      {result.achievements.map((achievement) => (
        <div key={achievement.id} className={styles.badge}>
          <IconTile name={achievement.icon} tone={achievement.tone} className={styles.badgeIcon} />
          <span>
            <span className={styles.badgeLabel}>{t('rewards.unlocked')}</span>
            <span className={styles.badgeTitle}>
              {t(`rewards.achievements.${achievement.id}.title`)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
