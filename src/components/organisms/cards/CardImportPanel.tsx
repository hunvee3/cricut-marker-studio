import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import type { DuplexMode } from '../../../cards/types';
import {
	CARD_IMAGE_ACCEPT,
	filterCardImageFiles,
	importCardBacks,
	importCardFronts,
	revokeCardImageUrls,
} from '../../../helpers/importCardImages';

type DropSide = 'fronts' | 'backs';

const backsHint = (mode: DuplexMode): string => {
	if (mode === 'same-back' || mode === 'n-fronts-one-back') {
		return 'First image becomes the shared back. Extra images fill cards that still need a back.';
	}
	if (mode === 'single') {
		return 'Backs are stored on cards in order so they are ready if you switch duplex mode.';
	}
	return 'Backs are assigned to cards in order. Extra backs create new cards.';
};

const rejectedWarning = (names: string[]): string => {
	if (names.length === 1) {
		return `Skipped ${names[0]}. Use PNG, JPEG, or WebP.`;
	}
	return `Skipped ${names.length} files. Use PNG, JPEG, or WebP.`;
};

const CardImportDropZone = ({
	side,
	title,
	hint,
	active,
	onActiveChange,
	onFiles,
}: {
	side: DropSide;
	title: string;
	hint: string;
	active: boolean;
	onActiveChange: (side: DropSide | null) => void;
	onFiles: (files: FileList | File[]) => void;
}) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const tone = accents.marker;

	const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.dataTransfer.dropEffect = 'copy';
		onActiveChange(side);
	};

	const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
		const related = event.relatedTarget;
		if (related instanceof Node && event.currentTarget.contains(related)) return;
		onActiveChange(null);
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		onActiveChange(null);
		if (event.dataTransfer.files.length > 0) onFiles(event.dataTransfer.files);
	};

	return (
		<Box
			onDragEnter={handleDragOver}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			sx={{
				p: 1.25,
				borderRadius: 1,
				border: '1px dashed',
				borderColor: active ? tone.accent : 'divider',
				bgcolor: active ? tone.soft : 'transparent',
			}}
		>
			<Typography variant="subtitle2" sx={{ fontWeight: 700, color: tone.accent }}>
				{title}
			</Typography>
			<Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1 }}>
				{hint}
			</Typography>
			<Button
				variant="outlined"
				size="small"
				startIcon={<UploadFileOutlinedIcon />}
				onClick={() => inputRef.current?.click()}
			>
				Choose files
			</Button>
			<input
				ref={inputRef}
				type="file"
				hidden
				multiple
				accept={CARD_IMAGE_ACCEPT}
				onChange={(event) => {
					if (event.target.files?.length) onFiles(event.target.files);
					event.target.value = '';
				}}
			/>
		</Box>
	);
};

const CardImportPanel = () => {
	const [deck, setDeck] = useCardsDeckAtom();
	const [layout, setLayout] = useCardsLayoutAtom();
	const deckRef = useRef(deck);
	const layoutRef = useRef(layout);
	const [activeSide, setActiveSide] = useState<DropSide | null>(null);
	const [status, setStatus] = useState<string | null>(null);
	const [warning, setWarning] = useState<string | null>(null);

	useEffect(() => {
		deckRef.current = deck;
	}, [deck]);

	useEffect(() => {
		layoutRef.current = layout;
	}, [layout]);

	const applyRejected = (rejected: File[]) => {
		setWarning(rejected.length > 0 ? rejectedWarning(rejected.map((file) => file.name)) : null);
	};

	const handleFronts = (files: FileList | File[]) => {
		const { accepted, rejected } = filterCardImageFiles(files);
		applyRejected(rejected);
		if (accepted.length === 0) {
			setStatus(null);
			return;
		}
		setDeck((current) => {
			const next = importCardFronts(current, accepted);
			deckRef.current = next;
			return next;
		});
		setStatus(
			`Added ${accepted.length} front${accepted.length === 1 ? '' : 's'} to the deck.`
		);
	};

	const handleBacks = (files: FileList | File[]) => {
		const { accepted, rejected } = filterCardImageFiles(files);
		applyRejected(rejected);
		if (accepted.length === 0) {
			setStatus(null);
			return;
		}
		const result = importCardBacks(deckRef.current, layoutRef.current, accepted);
		revokeCardImageUrls(result.revokedUrls);
		deckRef.current = result.deck;
		layoutRef.current = result.layout;
		setDeck(result.deck);
		setLayout(result.layout);
		const unused =
			result.unusedCount > 0
				? ` ${result.unusedCount} extra back${result.unusedCount === 1 ? '' : 's'} left unused.`
				: '';
		setStatus(
			`Imported ${result.importedCount} back${result.importedCount === 1 ? '' : 's'}.${unused}`
		);
	};

	return (
		<CardsPanelSection
			tone={accents.marker}
			icon={<UploadFileOutlinedIcon fontSize="small" />}
			title="Card images"
		>
			<Stack spacing={1.25}>
				<Typography variant="body2" color="text.secondary">
					Drop PNG, JPEG, or WebP images, or choose files.
				</Typography>
				<CardImportDropZone
					side="fronts"
					title="Fronts"
					hint="Each image becomes a new card with one copy."
					active={activeSide === 'fronts'}
					onActiveChange={setActiveSide}
					onFiles={handleFronts}
				/>
				<CardImportDropZone
					side="backs"
					title="Backs"
					hint={backsHint(layout.duplexMode)}
					active={activeSide === 'backs'}
					onActiveChange={setActiveSide}
					onFiles={handleBacks}
				/>
				{status && (
					<Alert severity="success" sx={{ py: 0.25 }}>
						{status}
					</Alert>
				)}
				{warning && (
					<Alert severity="warning" sx={{ py: 0.25 }}>
						{warning}
					</Alert>
				)}
			</Stack>
		</CardsPanelSection>
	);
};

export default CardImportPanel;
