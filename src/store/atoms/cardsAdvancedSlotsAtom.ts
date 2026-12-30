import { atom, useAtom } from 'jotai';
import {
	DEFAULT_ADVANCED_SLOTS,
	type CardsAdvancedSlot,
} from '../../helpers/computeCardsLayout';

const cardsAdvancedSlotsAtom = atom<CardsAdvancedSlot[]>(
	DEFAULT_ADVANCED_SLOTS.map((slot) => ({ ...slot }))
);

export const useCardsAdvancedSlotsAtom = () => useAtom(cardsAdvancedSlotsAtom);

export default cardsAdvancedSlotsAtom;
