import { atom, useAtom } from 'jotai';
import type { CardDeckItem } from '../../cards/types';

const cardsDeckAtom = atom<CardDeckItem[]>([]);

export const useCardsDeckAtom = () => useAtom(cardsDeckAtom);

export default cardsDeckAtom;
