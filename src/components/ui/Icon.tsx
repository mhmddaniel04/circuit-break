import { cx } from '@/lib/cx';
import { ICON_DATA, type IconName } from './icons/iconData';
import styles from './Icon.module.css';

export type { IconName } from './icons/iconData';

/** Colours an icon or tile can take, named by what they mean in the game. */
export type IconTone = 'brown' | 'yellow' | 'green' | 'red' | 'blue' | 'purple' | 'orange';

interface IconProps {
  name: IconName;
  /** 'fill' for solid icons, 'duotone' for small icons inside text (outline + soft fill). */
  variant?: 'fill' | 'duotone';
  /** Colours the icon. Without it, the icon takes the text colour. */
  tone?: IconTone;
  /** Read out by screen readers. Leave it out when the text next to the icon says the same. */
  label?: string;
  className?: string;
}

/** One icon from the game's icon set (Phosphor). It is 1.25 × the text size by default. */
export function Icon({ name, variant = 'fill', tone, label, className }: IconProps) {
  return (
    <svg
      className={cx(styles.icon, tone && styles[tone], className)}
      viewBox="0 0 256 256"
      fill="currentColor"
      focusable="false"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {ICON_DATA[name][variant]}
    </svg>
  );
}

interface IconTileProps {
  name: IconName;
  tone?: IconTone;
  size?: 'small' | 'medium' | 'large';
  label?: string;
  className?: string;
}

/** A 2.5D icon: a white icon on a raised, coloured tile with a darker bottom edge. */
export function IconTile({
  name,
  tone = 'brown',
  size = 'medium',
  label,
  className,
}: IconTileProps) {
  return (
    <span
      className={cx(styles.tile, styles[`tile-${tone}`], styles[size], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Icon name={name} />
    </span>
  );
}
