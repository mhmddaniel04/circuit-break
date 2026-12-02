import {
  countStars,
  isLessonDone,
  type LessonRecords,
  type ProgressRecords,
} from '@/features/progress';
import { getLevelsByWorld, LEVELS } from '@/levels';
import type { IconName, IconTone } from '@/components/ui/Icon';

/** Counters the achievements need, saved with the player. */
export interface PlayerStats {
  /** Levels solved at least once without buying a hint. */
  noHintLevels: string[];
  /** Levels solved faster than their par time. */
  underParLevels: string[];
  practiceSolved: number;
  chatQuestions: number;
  /** Solved a level after at least 3 wrong tests. */
  comeback: boolean;
  /** Boss levels beaten before their clock ran out. */
  bossesBeaten: string[];
  dailySolved: number;
  /** The longest run of days in a row with the daily challenge done. */
  bestStreak: number;
}

export const EMPTY_STATS: PlayerStats = {
  noHintLevels: [],
  underParLevels: [],
  practiceSolved: 0,
  chatQuestions: 0,
  comeback: false,
  bossesBeaten: [],
  dailySolved: 0,
  bestStreak: 0,
};

export interface AchievementContext {
  records: ProgressRecords;
  lessons: LessonRecords;
  stats: PlayerStats;
}

export interface Achievement {
  id: string;
  /** Shown big on the badge, as a 2.5D tile. */
  icon: IconName;
  tone: IconTone;
  /** For the "3 / 5" progress line on locked badges. */
  goal: number;
  progress: (context: AchievementContext) => number;
}

const solvedCount = ({ records }: AchievementContext) =>
  LEVELS.filter((level) => records[level.id] !== undefined).length;

const poweredDistricts = ({ records }: AchievementContext) =>
  [1, 2, 3, 4, 5].filter((world) => {
    const levels = getLevelsByWorld(world);
    return levels.length > 0 && levels.every((level) => records[level.id] !== undefined);
  }).length;

/** Every badge in the game. Titles and descriptions are in i18n "rewards.achievements.<id>". */
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'firstLight', icon: 'lightbulb', tone: 'yellow', goal: 1, progress: solvedCount },
  {
    id: 'perfectionist',
    icon: 'star',
    tone: 'yellow',
    goal: 5,
    progress: ({ records }) => LEVELS.filter((level) => records[level.id]?.stars === 3).length,
  },
  {
    id: 'selfMade',
    icon: 'brain',
    tone: 'purple',
    goal: 10,
    progress: ({ stats }) => stats.noHintLevels.length,
  },
  {
    id: 'lightning',
    icon: 'lightning',
    tone: 'yellow',
    goal: 5,
    progress: ({ stats }) => stats.underParLevels.length,
  },
  {
    id: 'neverGiveUp',
    icon: 'barbell',
    tone: 'orange',
    goal: 1,
    progress: ({ stats }) => (stats.comeback ? 1 : 0),
  },
  { id: 'poweredUp', icon: 'buildings', tone: 'blue', goal: 1, progress: poweredDistricts },
  { id: 'halfCity', icon: 'city', tone: 'orange', goal: 3, progress: poweredDistricts },
  { id: 'cityLights', icon: 'moon-stars', tone: 'purple', goal: 5, progress: poweredDistricts },
  {
    id: 'bookworm',
    icon: 'books',
    tone: 'blue',
    goal: 5,
    progress: ({ records, lessons }) =>
      [1, 2, 3, 4, 5].filter((world) => isLessonDone(world, lessons, records, LEVELS)).length,
  },
  {
    id: 'examReady',
    icon: 'note-pencil',
    tone: 'green',
    goal: 10,
    progress: ({ stats }) => stats.practiceSolved,
  },
  {
    id: 'curious',
    icon: 'chat-circle-dots',
    tone: 'blue',
    goal: 5,
    progress: ({ stats }) => stats.chatQuestions,
  },
  {
    id: 'bossSlayer',
    icon: 'ghost',
    tone: 'purple',
    goal: 5,
    progress: ({ stats }) => stats.bossesBeaten.length,
  },
  {
    id: 'dailyStarter',
    icon: 'calendar-check',
    tone: 'blue',
    goal: 1,
    progress: ({ stats }) => stats.dailySolved,
  },
  {
    id: 'onFire',
    icon: 'fire',
    tone: 'orange',
    goal: 7,
    progress: ({ stats }) => stats.bestStreak,
  },
  {
    id: 'superstar',
    icon: 'sparkle',
    tone: 'yellow',
    goal: LEVELS.length * 3,
    progress: ({ records }) => countStars(records, LEVELS),
  },
];

/** Badges whose goal is reached but that are not unlocked yet. */
export function newlyEarned(
  context: AchievementContext,
  unlocked: Partial<Record<string, string>>,
): Achievement[] {
  return ACHIEVEMENTS.filter(
    (achievement) => !unlocked[achievement.id] && achievement.progress(context) >= achievement.goal,
  );
}
