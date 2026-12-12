import { CONFIDENCE_LABEL, type Confidence } from '../types';

export default function Badge({ c }: { c: Confidence }) {
  return <span className={`badge ${c}`}>{CONFIDENCE_LABEL[c]}</span>;
}
