import styles from './TiebreakNote.module.css';

/** Explains why a team with a better goal difference can stand lower. */
export function TiebreakNote() {
  return <p className={styles.note}>При рівності очок враховуються особисті зустрічі.</p>;
}
