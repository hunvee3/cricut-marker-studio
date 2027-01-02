import { atom } from 'jotai';
import { DEFAULT_BOARD_ARTWORK, DEFAULT_BOARD_SETTINGS } from '../../board/defaults';
import type { BoardArtworkAsset, BoardSettings } from '../../board/types';

export const boardSettingsAtom = atom<BoardSettings>({ ...DEFAULT_BOARD_SETTINGS });
export const boardArtworkAtom = atom<BoardArtworkAsset | null>(DEFAULT_BOARD_ARTWORK);
