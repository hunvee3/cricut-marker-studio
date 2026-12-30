import { atom, useAtom } from 'jotai';

const cardsSelectionAtom = atom<string[]>([]);

export const useCardsSelectionAtom = () => useAtom(cardsSelectionAtom);

export default cardsSelectionAtom;
