import { atom, useAtom } from 'jotai';
import { DEFAULT_CARDS_LAYOUT } from '../../cards/defaults';
import type { CardsLayoutSettings } from '../../cards/types';

const cardsLayoutAtom = atom<CardsLayoutSettings>(DEFAULT_CARDS_LAYOUT);

export const useCardsLayoutAtom = () => useAtom(cardsLayoutAtom);

export default cardsLayoutAtom;
