import text from '@/components/PageText/PageText.module.css';
import { Reveal } from '@/components/Reveal/Reveal';
import { FanPoll } from '@/features/home/components/FanPoll/FanPoll';
import { NextMatchCard } from '@/features/home/components/NextMatchCard/NextMatchCard';
import { PointsRace } from '@/features/home/components/PointsRace/PointsRace';
import { RecentResults } from '@/features/home/components/RecentResults/RecentResults';
import { usePageMeta } from '@/hooks/usePageMeta';
import { SITE_NAME, STATIC_META } from '@/seo/pageMeta';
import styles from './HomePage.module.css';

/**
 * Home: the next match, our recent matches and the race of the leaders.
 * Every block loads and renders on its own.
 */
export function HomePage() {
  usePageMeta(STATIC_META.home);
  return (
    <div className={styles.page}>
      <h1 className={text.hidden}>{SITE_NAME}: футзал у Черкасах</h1>
      <Reveal className={styles.hero}>
        <NextMatchCard />
      </Reveal>

      <RecentResults />
      <PointsRace />
      <FanPoll />
    </div>
  );
}
