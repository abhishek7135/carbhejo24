export const pickClientVisibleFields = <T extends Record<string, any>>(value: T, allowInternal: boolean) => {
  if (allowInternal) return value;
  const cloned = { ...value };
  delete cloned.notes;
  delete cloned.internalNotes;
  delete cloned.history;
  return cloned;
};
