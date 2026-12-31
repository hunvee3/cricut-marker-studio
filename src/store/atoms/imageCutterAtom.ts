import { atom, useAtom } from 'jotai';
import { createDefaultCutterSession } from '../../cards/imageCutterDefaults';
import type { ImageCutterSession } from '../../cards/imageCutterTypes';

const imageCutterAtom = atom<ImageCutterSession>(createDefaultCutterSession());

export const useImageCutterAtom = () => useAtom(imageCutterAtom);

export default imageCutterAtom;
