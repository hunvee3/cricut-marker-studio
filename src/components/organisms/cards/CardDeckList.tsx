import {
	Alert,
	Box,
	Button,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';
import KeyboardArrowUpOutlinedIcon from '@mui/icons-material/KeyboardArrowUpOutlined';
import RemoveOutlinedIcon from '@mui/icons-material/RemoveOutlined';
import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type DragEvent,
	type KeyboardEvent,
	type MouseEvent,
} from 'react';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { useCardsSelectionAtom } from '../../../store/atoms/cardsSelectionAtom';
import OptionHelp from '../../atoms/OptionHelp';
import { useI18n } from '../../../i18n/useI18n';
import CardFrontDropZone from './CardFrontDropZone';
import type { CardDeckItem, CardImageAsset } from '../../../cards/types';
import {
	cssObjectFitForImageFit,
	normalizeCardImageFit,
} from '../../../helpers/composeCardsSheets';
import {
	addBlankCard,
	cloneCards,
	deleteCards,
	moveSelected,
	normalizeCopies,
	reorderCards,
	setCardCopies,
} from '../../../helpers/cardDeckOps';
import {
	CARD_IMAGE_ACCEPT,
	filterCardImageFiles,
	importCardBacks,
	importCardFronts,
	revokeCardImageUrls,
	setCardBackImage,
	setCardFrontImage,
} from '../../../helpers/importCardImages';
import {
	displayBackForItem,
	modeUsesPerCardBacks,
	modeUsesSharedBack,
	normalizeDuplexMode,
	usesBackPages,
} from '../../../helpers/pairCardFaces';

type FaceTarget =
	| { kind: 'front'; itemId: string }
	| { kind: 'back'; itemId: string }
	| { kind: 'shared-back' };

const FaceImage = ({
	asset,
	label,
	emptyLabel,
	aspectRatio,
	objectFit,
}: {
	asset: CardImageAsset | null;
	label: string;
	emptyLabel: string;
	aspectRatio: string;
	objectFit: 'fill' | 'cover' | 'contain';
}) => {
	if (asset?.url) {
		return (
			<Box
				component="img"
				src={asset.url}
				alt={asset.fileName || label}
				sx={{
					width: '100%',
					aspectRatio,
					objectFit,
					borderRadius: 0.75,
					border: '1px solid',
					borderColor: 'divider',
					bgcolor: 'background.paper',
					display: 'block',
				}}
			/>
		);
	}

	return (
		<Box
			aria-label={emptyLabel}
			sx={{
				width: '100%',
				aspectRatio,
				borderRadius: 0.75,
				border: '1px dashed',
				borderColor: 'divider',
				bgcolor: 'rgba(27, 58, 75, 0.04)',
				display: 'grid',
				placeItems: 'center',
				px: 0.5,
			}}
		>
			<Typography variant="caption" color="text.secondary" align="center">
				{emptyLabel}
			</Typography>
		</Box>
	);
};

const integerDigits = (raw: string): string => raw.replace(/\D/g, '');

const CardDeckList = () => {
	const { t } = useI18n();
	const [deck, setDeck] = useCardsDeckAtom();
	const [layout, setLayout] = useCardsLayoutAtom();
	const [selection, setSelection] = useCardsSelectionAtom();
	const anchorIdRef = useRef<string | null>(null);
	const faceInputRef = useRef<HTMLInputElement>(null);
	const faceTargetRef = useRef<FaceTarget | null>(null);
	const lastCardRef = useRef<HTMLDivElement>(null);
	const [cardSlotHeight, setCardSlotHeight] = useState<number | undefined>();
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	const [faceDropKey, setFaceDropKey] = useState<string | null>(null);
	const [frontDropActive, setFrontDropActive] = useState(false);
	const [frontStatusCount, setFrontStatusCount] = useState<number | null>(null);
	const [frontWarning, setFrontWarning] = useState<
		{ name: string } | { count: number } | null
	>(null);
	const [copiesDraft, setCopiesDraft] = useState<Record<string, string>>({});

	const selectedSet = useMemo(() => new Set(selection), [selection]);
	const hasSelection = selection.length > 0;
	const duplexMode = normalizeDuplexMode(layout.duplexMode);
	const showBacks = usesBackPages(duplexMode);
	const perCardBacks = modeUsesPerCardBacks(duplexMode);
	const sharedBack = modeUsesSharedBack(duplexMode);
	const faceAspectRatio = `${layout.cardWidthMm} / ${layout.cardHeightMm}`;
	const faceObjectFit = cssObjectFitForImageFit(
		normalizeCardImageFit(layout.imageFit)
	);

	useEffect(() => {
		const el = lastCardRef.current;
		if (!el) {
			setCardSlotHeight(undefined);
			return;
		}
		const update = () => {
			const next = Math.round(el.getBoundingClientRect().height);
			if (next > 0) setCardSlotHeight(next);
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}, [deck.length, showBacks, duplexMode]);

	const pruneSelection = (nextDeck: CardDeckItem[], nextSelection: string[]) => {
		const ids = new Set(nextDeck.map((item) => item.id));
		return nextSelection.filter((id) => ids.has(id));
	};

	const selectOnly = (id: string) => {
		anchorIdRef.current = id;
		setSelection([id]);
	};

	const handleRowClick = (event: MouseEvent, id: string) => {
		if (event.shiftKey) {
			const anchorId = anchorIdRef.current ?? selection[0] ?? id;
			const anchorIndex = deck.findIndex((item) => item.id === anchorId);
			const clickIndex = deck.findIndex((item) => item.id === id);
			if (anchorIndex < 0 || clickIndex < 0) {
				selectOnly(id);
				return;
			}
			const start = Math.min(anchorIndex, clickIndex);
			const end = Math.max(anchorIndex, clickIndex);
			const rangeIds = deck.slice(start, end + 1).map((item) => item.id);
			if (event.metaKey || event.ctrlKey) {
				setSelection(Array.from(new Set([...selection, ...rangeIds])));
			} else {
				setSelection(rangeIds);
			}
			return;
		}

		if (event.metaKey || event.ctrlKey) {
			anchorIdRef.current = id;
			setSelection(
				selectedSet.has(id)
					? selection.filter((selectedId) => selectedId !== id)
					: [...selection, id]
			);
			return;
		}

		selectOnly(id);
	};

	const handleFrontFiles = (files: FileList | File[]) => {
		const { accepted, rejected } = filterCardImageFiles(files);
		setFrontWarning(
			rejected.length === 0
				? null
				: rejected.length === 1
					? { name: rejected[0].name }
					: { count: rejected.length }
		);
		if (accepted.length === 0) {
			setFrontStatusCount(null);
			return;
		}
		setDeck((current) => importCardFronts(current, accepted));
		setFrontStatusCount(accepted.length);
	};

	const isFileDrag = (event: DragEvent) =>
		Array.from(event.dataTransfer.types).includes('Files');

	const applyFaceFiles = (target: FaceTarget, files: FileList | File[]) => {
		const { accepted } = filterCardImageFiles(files);
		const file = accepted[0];
		if (!file) return;

		if (target.kind === 'front') {
			const result = setCardFrontImage(deck, target.itemId, file);
			revokeCardImageUrls(result.revokedUrls);
			setDeck(result.deck);
			return;
		}

		if (target.kind === 'shared-back') {
			const result = importCardBacks(deck, layout, [file]);
			revokeCardImageUrls(result.revokedUrls);
			setDeck(result.deck);
			setLayout(result.layout);
			return;
		}

		const result = setCardBackImage(deck, target.itemId, file);
		revokeCardImageUrls(result.revokedUrls);
		setDeck(result.deck);
	};

	const openFacePicker = (target: FaceTarget) => {
		faceTargetRef.current = target;
		faceInputRef.current?.click();
	};

	const handleAddBlank = () => {
		const next = addBlankCard(deck);
		const added = next[next.length - 1];
		setDeck(next);
		if (added) selectOnly(added.id);
	};

	const handleClone = () => {
		const { deck: next, clonedIds } = cloneCards(deck, selection);
		setDeck(next);
		if (clonedIds.length > 0) {
			anchorIdRef.current = clonedIds[0];
			setSelection(clonedIds);
		}
	};

	const handleDelete = () => {
		const next = deleteCards(deck, selection);
		setDeck(next);
		setSelection([]);
		anchorIdRef.current = null;
	};

	const handleMove = (direction: 'up' | 'down') => {
		setDeck(moveSelected(deck, selection, direction));
	};

	const commitCopies = (id: string, raw: string) => {
		const digits = integerDigits(raw);
		const parsed = digits === '' ? 1 : Number(digits);
		setDeck(setCardCopies(deck, id, parsed));
		setCopiesDraft((current) => {
			const next = { ...current };
			delete next[id];
			return next;
		});
	};

	const applyCopiesValue = (id: string, next: number) => {
		setDeck(setCardCopies(deck, id, next));
		setCopiesDraft((current) => {
			const draft = { ...current };
			delete draft[id];
			return draft;
		});
	};

	const handleCopiesKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (['e', 'E', '+', '-', '.', ',', ' '].includes(event.key)) {
			event.preventDefault();
		}
		if (event.key === 'Enter') event.currentTarget.blur();
	};

	const handleDragStart = (event: DragEvent, id: string) => {
		const ids = selectedSet.has(id) ? selection : [id];
		if (!selectedSet.has(id)) selectOnly(id);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', ids.join(','));
	};

	const handleDropAt = (event: DragEvent, targetIndex: number) => {
		event.preventDefault();
		setDropIndex(null);
		const raw = event.dataTransfer.getData('text/plain');
		const ids = raw ? raw.split(',').filter(Boolean) : selection;
		if (ids.length === 0) return;
		setDeck(reorderCards(deck, ids, targetIndex));
		setSelection(pruneSelection(deck, ids));
	};

	const faceKey = (target: FaceTarget): string =>
		target.kind === 'shared-back' ? 'shared-back' : `${target.kind}-${target.itemId}`;

	return (
		<Stack spacing={1}>
			<Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
				<Button
					size="small"
					variant="outlined"
					startIcon={<AddOutlinedIcon />}
					onClick={handleAddBlank}
					sx={{ borderColor: accents.main.accent, color: accents.main.accent }}
				>
					{t('addBlank')}
				</Button>
				<Button
					size="small"
					variant="outlined"
					startIcon={<ContentCopyOutlinedIcon />}
					onClick={handleClone}
					disabled={!hasSelection}
					sx={{ borderColor: accents.main.accent, color: accents.main.accent }}
				>
					{t('clone')}
				</Button>
				<Button
					size="small"
					variant="outlined"
					color="secondary"
					startIcon={<DeleteOutlinedIcon />}
					onClick={handleDelete}
					disabled={!hasSelection}
				>
					{t('delete')}
				</Button>
				<IconButton
					size="small"
					aria-label={t('moveSelectedUp')}
					onClick={() => handleMove('up')}
					disabled={!hasSelection}
					sx={{ color: accents.main.accent }}
				>
					<KeyboardArrowUpOutlinedIcon />
				</IconButton>
				<IconButton
					size="small"
					aria-label={t('moveSelectedDown')}
					onClick={() => handleMove('down')}
					disabled={!hasSelection}
					sx={{ color: accents.main.accent }}
				>
					<KeyboardArrowDownOutlinedIcon />
				</IconButton>
			</Stack>

			<Typography variant="body2" color="text.secondary">
				{deck.length === 0
					? t('noCardsYet')
					: `${t(deck.length === 1 ? 'cardCount' : 'cardCountPlural', {
							count: deck.length,
						})}${
							hasSelection ? ` · ${t('selectedCount', { count: selection.length })}` : ''
						}. ${t('deckHelpSelect')}${
							sharedBack
								? ` ${t('deckHelpSharedBack')}`
								: perCardBacks
									? ` ${t('deckHelpPerCardBack')}`
									: ''
						} ${t('deckHelpCopies')}`}
			</Typography>

			{frontStatusCount != null && (
				<Alert severity="success" sx={{ py: 0.25 }}>
					{t(frontStatusCount === 1 ? 'addedFront' : 'addedFrontPlural', {
						count: frontStatusCount,
					})}
				</Alert>
			)}
			{frontWarning && (
				<Alert severity="warning" sx={{ py: 0.25 }}>
					{'name' in frontWarning
						? t('skippedFile', { name: frontWarning.name })
						: t('skippedFiles', { count: frontWarning.count })}
				</Alert>
			)}

			{deck.length === 0 ? (
				<CardFrontDropZone
					variant="empty"
					active={frontDropActive}
					onActiveChange={setFrontDropActive}
					onFiles={handleFrontFiles}
				/>
			) : (
				<Box
					onDragOver={(event) => {
						event.preventDefault();
						event.dataTransfer.dropEffect = isFileDrag(event) ? 'copy' : 'move';
					}}
					onDrop={(event) => {
						if (isFileDrag(event) && event.dataTransfer.files.length > 0) {
							event.preventDefault();
							handleFrontFiles(event.dataTransfer.files);
							return;
						}
						handleDropAt(event, deck.length);
					}}
					sx={{
						display: 'grid',
						gridTemplateColumns: {
							xs: 'repeat(2, minmax(0, 1fr))',
							sm: 'repeat(2, minmax(0, 1fr))',
							md: showBacks ? 'repeat(3, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))',
							lg: showBacks ? 'repeat(4, minmax(0, 1fr))' : 'repeat(5, minmax(0, 1fr))',
						},
						gap: 0.75,
						alignItems: 'start',
					}}
				>
					{deck.map((item, index) => {
						const selected = selectedSet.has(item.id);
						const copiesValue =
							copiesDraft[item.id] ?? String(normalizeCopies(item.copies));
						const copiesNumber = normalizeCopies(
							copiesDraft[item.id] === ''
								? item.copies
								: Number(copiesValue)
						);
						const back = displayBackForItem(
							item,
							duplexMode,
							layout.sharedBack
						);
						const frontTarget: FaceTarget = { kind: 'front', itemId: item.id };
						const backTarget: FaceTarget = sharedBack
							? { kind: 'shared-back' }
							: { kind: 'back', itemId: item.id };
						return (
							<Box
								key={item.id}
								ref={index === deck.length - 1 ? lastCardRef : undefined}
								draggable
								onDragStart={(event) => handleDragStart(event, item.id)}
								onDragEnd={() => setDropIndex(null)}
								onDragOver={(event) => {
									event.preventDefault();
									event.stopPropagation();
									event.dataTransfer.dropEffect = 'move';
									setDropIndex(index);
								}}
								onDrop={(event) => {
									event.stopPropagation();
									handleDropAt(event, index);
								}}
								onClick={(event) => handleRowClick(event, item.id)}
								sx={{
									p: 0.75,
									height: 'fit-content',
									borderRadius: 1,
									border: '1px solid',
									borderColor: selected
										? accents.main.accent
										: dropIndex === index
											? accents.cut.accent
											: 'divider',
									bgcolor: selected ? accents.main.soft : 'background.paper',
									cursor: 'pointer',
									userSelect: 'none',
									outline: selected ? `2px solid ${accents.main.accent}` : 'none',
									outlineOffset: 0,
								}}
							>
								<Box
									sx={{
										display: 'grid',
										gridTemplateColumns: showBacks ? '1fr 1fr' : '1fr',
										gap: 0.5,
										mb: 0.5,
									}}
								>
									<Box
										role="button"
										tabIndex={0}
										aria-label={t('replaceCardFront')}
										onClick={(event) => {
											event.stopPropagation();
											openFacePicker(frontTarget);
										}}
										onKeyDown={(event) => {
											if (event.key === 'Enter' || event.key === ' ') {
												event.preventDefault();
												event.stopPropagation();
												openFacePicker(frontTarget);
											}
										}}
										onDragOver={(event) => {
											event.preventDefault();
											event.stopPropagation();
											event.dataTransfer.dropEffect = 'copy';
											setFaceDropKey(faceKey(frontTarget));
										}}
										onDragLeave={() => {
											if (faceDropKey === faceKey(frontTarget)) setFaceDropKey(null);
										}}
										onDrop={(event) => {
											event.preventDefault();
											event.stopPropagation();
											setFaceDropKey(null);
											if (event.dataTransfer.files.length > 0) {
												applyFaceFiles(frontTarget, event.dataTransfer.files);
											}
										}}
										sx={{
											borderRadius: 0.75,
											outline:
												faceDropKey === faceKey(frontTarget)
													? `2px solid ${accents.marker.accent}`
													: 'none',
											cursor: 'pointer',
										}}
									>
										<FaceImage
											asset={item.front}
											label={t('cardFront')}
											emptyLabel={t('blankFront')}
											aspectRatio={faceAspectRatio}
											objectFit={faceObjectFit}
										/>
									</Box>
									{showBacks && (
										<Box
											role="button"
											tabIndex={0}
											aria-label={t('replaceCardBack')}
											onClick={(event) => {
												event.stopPropagation();
												openFacePicker(backTarget);
											}}
											onKeyDown={(event) => {
												if (event.key === 'Enter' || event.key === ' ') {
													event.preventDefault();
													event.stopPropagation();
													openFacePicker(backTarget);
												}
											}}
											onDragOver={(event) => {
												event.preventDefault();
												event.stopPropagation();
												event.dataTransfer.dropEffect = 'copy';
												setFaceDropKey(faceKey(backTarget));
											}}
											onDragLeave={() => {
												if (faceDropKey === faceKey(backTarget)) {
													setFaceDropKey(null);
												}
											}}
											onDrop={(event) => {
												event.preventDefault();
												event.stopPropagation();
												setFaceDropKey(null);
												if (event.dataTransfer.files.length > 0) {
													applyFaceFiles(backTarget, event.dataTransfer.files);
												}
											}}
											sx={{
												borderRadius: 0.75,
												outline:
													faceDropKey === faceKey(backTarget)
														? `2px solid ${accents.marker.accent}`
														: 'none',
												cursor: 'pointer',
											}}
										>
											<FaceImage
												asset={back}
												label={t('cardBack')}
												emptyLabel={t('addBack')}
												aspectRatio={faceAspectRatio}
												objectFit={faceObjectFit}
											/>
										</Box>
									)}
								</Box>
								<Typography
									variant="body2"
									sx={{ fontWeight: 600, color: accents.main.accent }}
									noWrap
								>
									{item.front?.fileName ?? t('blankCard')}
								</Typography>
								{showBacks && (
									<Typography variant="caption" color="text.secondary" noWrap display="block">
										{back?.fileName
											? t('backFile', { name: back.fileName })
											: t('noBackImage')}
									</Typography>
								)}
								<Stack
									direction="row"
									alignItems="center"
									justifyContent="center"
									spacing={0.5}
									onClick={(event) => event.stopPropagation()}
									onMouseDown={(event) => event.stopPropagation()}
									sx={{ mt: 0.5 }}
								>
									<IconButton
										size="small"
										aria-label={t('decreaseCopies')}
										onClick={() => applyCopiesValue(item.id, Math.max(0, copiesNumber - 1))}
										sx={{ color: accents.main.accent }}
									>
										<RemoveOutlinedIcon fontSize="small" />
									</IconButton>
									<TextField
										aria-label={t('copies')}
										size="small"
										value={copiesValue}
										onChange={(event) => {
											const raw = integerDigits(event.target.value);
											setCopiesDraft((current) => ({
												...current,
												[item.id]: raw,
											}));
											if (raw === '') return;
											setDeck(setCardCopies(deck, item.id, Number(raw)));
										}}
										onBlur={(event) => commitCopies(item.id, event.target.value)}
										onKeyDown={handleCopiesKeyDown}
										inputProps={{
											inputMode: 'numeric',
											pattern: '[0-9]*',
											style: { textAlign: 'center' },
										}}
										sx={{
											width: 64,
											'& .MuiInputBase-input': { textAlign: 'center', py: 0.5 },
										}}
									/>
									<IconButton
										size="small"
										aria-label={t('increaseCopies')}
										onClick={() => applyCopiesValue(item.id, copiesNumber + 1)}
										sx={{ color: accents.main.accent }}
									>
										<AddOutlinedIcon fontSize="small" />
									</IconButton>
								</Stack>
								<Typography
									variant="caption"
									color="text.secondary"
									align="center"
									display="block"
								>
									<Box
										component="span"
										sx={{
											display: 'inline-flex',
											alignItems: 'center',
											justifyContent: 'center',
										}}
									>
										{t('copies')}
										<OptionHelp
											label={t('copies')}
											text={t('copiesHelp')}
										/>
									</Box>
								</Typography>
							</Box>
						);
					})}
					<CardFrontDropZone
						variant="card"
						active={frontDropActive}
						matchHeight={cardSlotHeight}
						onActiveChange={setFrontDropActive}
						onFiles={handleFrontFiles}
					/>
				</Box>
			)}

			<input
				ref={faceInputRef}
				type="file"
				hidden
				accept={CARD_IMAGE_ACCEPT}
				onChange={(event) => {
					const target = faceTargetRef.current;
					if (target && event.target.files?.length) {
						applyFaceFiles(target, event.target.files);
					}
					faceTargetRef.current = null;
					event.target.value = '';
				}}
			/>
		</Stack>
	);
};

export default CardDeckList;
