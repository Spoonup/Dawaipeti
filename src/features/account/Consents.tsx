import { Checkbox, ErrorText } from '@/shared/ui';

// What everyone agrees to before using the app, however they sign up.
const CONSENTS = [
  'I am 18 or older.',
  'I understand that Dawaipeti gives suggestions, not medical advice, and I’ll see a doctor for anything serious.',
  'I agree that photos I scan are sent to an AI service to be read. My medicine list stays on this phone.',
];

export const noConsents = CONSENTS.map(() => false);

export function Consents({ ticked, onChange, tried }: {
  ticked: boolean[];
  onChange: (ticked: boolean[]) => void;
  /** Show what is missing. */
  tried: boolean;
}) {
  return (
    <>
      {CONSENTS.map((label, i) => (
        <Checkbox key={label} label={label} checked={ticked[i]}
          onChange={(v) => onChange(ticked.map((t, j) => (i === j ? v : t)))} />
      ))}
      {tried && ticked.includes(false) && (
        <ErrorText>Please tick all three boxes to continue.</ErrorText>
      )}
    </>
  );
}
