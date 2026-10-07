import { atom, useAtom } from 'jotai';

const enableCutAtom = atom(false);

export const useEnableCutAtom = () => useAtom(enableCutAtom);

export default enableCutAtom;
