import { Checkbox, Field } from '@/shared/ui';

import { type Draft, typeExpiry, draftErrors } from './medicine';

type Props = {
  value: Draft;
  onChange: (next: Draft) => void;
  errors?: ReturnType<typeof draftErrors>;
  /** Fields the label reader was not sure about. */
  unclear?: { name?: boolean; strength?: boolean; ingredient?: boolean; expiry?: boolean; quantity?: boolean };
};

const ask = 'We couldn’t read this. Do you know it?';

export function MedicineFields({ value, onChange, errors, unclear }: Props) {
  const set = (patch: Partial<Draft>) => onChange({ ...value, ...patch });
  return (
    <>
      <Field label="Name" value={value.name} onChangeText={(name) => set({ name })} error={errors?.name}
        hint={unclear?.name && !value.name ? ask : undefined} maxLength={80} />
      <Field label="Strength" value={value.strength} onChangeText={(strength) => set({ strength })}
        placeholder="650 mg" hint={unclear?.strength && !value.strength ? ask : undefined} maxLength={40} />
      <Field label="Ingredient" value={value.ingredient} onChangeText={(ingredient) => set({ ingredient })}
        placeholder="As printed on the pack" maxLength={200} multiline submitBehavior="blurAndSubmit"
        hint={unclear?.ingredient && !value.ingredient ? 'We couldn’t read this. Type it if the pack shows it.' : undefined} />
      {!value.noExpiry && (
        <Field label="Expiry date" value={value.expiry} onChangeText={(t) => set({ expiry: typeExpiry(t) })}
          placeholder="MM / YYYY" keyboardType="number-pad" error={errors?.expiry}
          hint={unclear?.expiry && !value.expiry ? ask : undefined} />
      )}
      <Checkbox label="I don’t know the expiry date" checked={value.noExpiry}
        onChange={(noExpiry) => set({ noExpiry })} />
      <Field label="How many are left" value={value.quantity} onChangeText={(quantity) => set({ quantity })}
        keyboardType="number-pad" error={errors?.quantity}
        hint={unclear?.quantity && !value.quantity ? ask : undefined} maxLength={4} />
      <Field label="Prescribed for one person?" value={value.person} onChangeText={(person) => set({ person })}
        placeholder="Like Papa. Empty if for anyone" maxLength={20} />
    </>
  );
}
