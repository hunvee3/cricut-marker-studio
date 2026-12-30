import {
	Box,
	Button,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import StyleOutlinedIcon from '@mui/icons-material/StyleOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';
import KeyboardArrowUpOutlinedIcon from '@mui/icons-material/KeyboardArrowUpOutlined';
import PlaylistAddOutlinedIcon from '@mui/icons-material/PlaylistAddOutlined';
import DragIndicatorOutlinedIcon from '@mui/icons-material/DragIndicatorOutlined';
import { useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useCardsSelectionAtom } from '../../../store/atoms/cardsSelectionAtom';
import type { CardDeckItem } from '../../../cards/types';
import {
	addBlankCard,
	cloneCards,
	deleteCards,
	insertBlankCard,
	moveSelected,
	normalizeCopies,
	reorderCards,
	setCardCopies,
} from '../../../helpers/cardDeckOps';

const THUMB_WIDTH = 36;
const THUMB_HEIGHT = 50;

const CardThumb = ({ item }: { item: CardDeckItem }) => {
	const url = item.front?.url;
	if (url) {
		return (
			<Box
				component="img"
				src={url}
				alt={item.front?.fileName ?? 'Card front'}
				sx={{
					width: THUMB_WIDTH,
					height: THUMB_HEIGHT,
					objectFit: 'cover',
					borderRadius: 0.5,
					border: '1px solid',
					borderColor: 'divider',
					bgcolor: 'background.paper',
					flexShrink: 0,
				}}
			/>
		);
	}

	return (
		<Box
			aria-hidden
			sx={{
				width: THUMB_WIDTH,
				height: THUMB_HEIGHT,
				borderRadius: 0.5,
				border: '1px dashed',
				borderColor: 'divider',
				bgcolor: 'rgba(27, 58, 75, 0.04)',
				flexShrink: 0,
			}}
		/>
	);
};

const CardDeckList = () => {
	const [deck, setDeck] = useCardsDeckAtom();
	const [selection, setSelection] = useCardsSelectionAtom();
	const anchorIdRef = useRef<string | null>(null);
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	const [copiesDraft, setCopiesDraft] = useState<Record<string, string>>({});

	const selectedSet = useMemo(() => new Set(selection), [selection]);
	const hasSelection = selection.length > 0;

	const insertIndex = useMemo(() => {
		if (!hasSelection) return deck.length;
		const first = deck.findIndex((item) => selectedSet.has(item.id));
		return first < 0 ? deck.length : first;
	}, [deck, hasSelection, selectedSet]);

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

	const handleAddBlank = () => {
		const next = addBlankCard(deck);
		const added = next[next.length - 1];
		setDeck(next);
		if (added) selectOnly(added.id);
	};

	const handleInsertBlank = () => {
		const next = insertBlankCard(deck, insertIndex);
		const added = next[insertIndex];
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
		const parsed = raw.trim() === '' ? 1 : Number(raw);
		setDeck(setCardCopies(deck, id, parsed));
		setCopiesDraft((current) => {
			const next = { ...current };
			delete next[id];
			return next;
		});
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

	return (
		<CardsPanelSection
			tone={accents.main}
			icon={<StyleOutlinedIcon fontSize="small" />}
			title="Deck"
		>
			<Stack spacing={1.25}>
				<Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
					<Button
						size="small"
						variant="outlined"
						startIcon={<AddOutlinedIcon />}
						onClick={handleAddBlank}
						sx={{ borderColor: accents.main.accent, color: accents.main.accent }}
					>
						Add blank
					</Button>
					<Button
						size="small"
						variant="outlined"
						startIcon={<PlaylistAddOutlinedIcon />}
						onClick={handleInsertBlank}
						sx={{ borderColor: accents.main.accent, color: accents.main.accent }}
					>
						Insert
					</Button>
					<Button
						size="small"
						variant="outlined"
						startIcon={<ContentCopyOutlinedIcon />}
						onClick={handleClone}
						disabled={!hasSelection}
						sx={{ borderColor: accents.main.accent, color: accents.main.accent }}
					>
						Clone
					</Button>
					<Button
						size="small"
						variant="outlined"
						color="secondary"
						startIcon={<DeleteOutlinedIcon />}
						onClick={handleDelete}
						disabled={!hasSelection}
					>
						Delete
					</Button>
					<IconButton
						size="small"
						aria-label="Move selected cards up"
						onClick={() => handleMove('up')}
						disabled={!hasSelection}
						sx={{ color: accents.main.accent }}
					>
						<KeyboardArrowUpOutlinedIcon />
					</IconButton>
					<IconButton
						size="small"
						aria-label="Move selected cards down"
						onClick={() => handleMove('down')}
						disabled={!hasSelection}
						sx={{ color: accents.main.accent }}
					>
						<KeyboardArrowDownOutlinedIcon />
					</IconButton>
				</Stack>

				<Typography variant="body2" color="text.secondary">
					{deck.length === 0
						? 'No cards yet. Add a blank card or import images.'
						: `${deck.length} card${deck.length === 1 ? '' : 's'}${
								hasSelection ? ` · ${selection.length} selected` : ''
							}. Copies of 0 stay in the list and are skipped later.`}
				</Typography>

				{deck.length > 0 && (
					<Stack
						spacing={0.75}
						onDragOver={(event) => {
							event.preventDefault();
							event.dataTransfer.dropEffect = 'move';
						}}
						onDrop={(event) => handleDropAt(event, deck.length)}
					>
						{deck.map((item, index) => {
							const selected = selectedSet.has(item.id);
							const copiesValue =
								copiesDraft[item.id] ?? String(normalizeCopies(item.copies));
							return (
								<Box
									key={item.id}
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
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										px: 0.75,
										py: 0.75,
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
									}}
								>
									<DragIndicatorOutlinedIcon
										fontSize="small"
										sx={{ color: 'text.secondary', flexShrink: 0 }}
									/>
									<CardThumb item={item} />
									<Box sx={{ minWidth: 0, flex: 1 }}>
										<Typography
											variant="body2"
											sx={{ fontWeight: 600, color: accents.main.accent }}
											noWrap
										>
											{item.front?.fileName ?? 'Blank card'}
										</Typography>
										<Typography variant="caption" color="text.secondary" noWrap>
											{item.back?.fileName
												? `Back: ${item.back.fileName}`
												: 'No back image'}
										</Typography>
									</Box>
									<TextField
										label="Copies"
										type="number"
										size="small"
										value={copiesValue}
										onClick={(event) => event.stopPropagation()}
										onMouseDown={(event) => event.stopPropagation()}
										onChange={(event) => {
											const raw = event.target.value;
											setCopiesDraft((current) => ({
												...current,
												[item.id]: raw,
											}));
											if (raw.trim() === '') return;
											const parsed = Number(raw);
											if (Number.isInteger(parsed) && parsed >= 0) {
												setDeck(setCardCopies(deck, item.id, parsed));
											}
										}}
										onBlur={(event) => commitCopies(item.id, event.target.value)}
										inputProps={{ min: 0, step: 1, inputMode: 'numeric' }}
										sx={{ width: 88, flexShrink: 0 }}
									/>
								</Box>
							);
						})}
					</Stack>
				)}
			</Stack>
		</CardsPanelSection>
	);
};

export default CardDeckList;
