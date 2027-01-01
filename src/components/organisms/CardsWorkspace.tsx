import {
	Box,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	Typography,
} from '@mui/material';
import { useState } from 'react';
import AppDialog from '../molecules/AppDialog';
import CardsSettings from './CardsSettings';
import CardDuplexPanel from './cards/CardDuplexPanel';
import CardDeckList from './cards/CardDeckList';
import CardsSheetPreview from '../molecules/CardsSheetPreview';
import GeneratePanel from '../molecules/GeneratePanel';
import { accents, sectionCardSx } from '../../theme/accents';
import { useCardsDeckAtom } from '../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../store/atoms/cardsAdvancedSlotsAtom';
import { usePageSizeAtom, useTargetDpiAtom } from '../../store/atoms/preferencesAtom';
import generateCardsPdf from '../../helpers/generateCardsPdf';
import { useI18n } from '../../i18n/useI18n';

const CardsWorkspace = () => {
	const { t } = useI18n();
	const [deck] = useCardsDeckAtom();
	const [layout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const [pageSize] = usePageSizeAtom();
	const [targetDpi] = useTargetDpiAtom();
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);
	const [previewOpen, setPreviewOpen] = useState(false);
	const ready = deck.length > 0;

	const handleGenerate = async () => {
		if (!ready) return;
		setLoading(true);
		setProgress(4);
		try {
			const outputUrl = await generateCardsPdf(
				deck,
				layout,
				advancedSlots,
				setProgress,
				pageSize,
				targetDpi
			);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: t('cardsGenerationFailed')
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	return (
		<>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: '1fr',
					gap: { xs: 1.25, md: 1.5 },
					alignItems: 'stretch',
					width: '100%',
					minWidth: 0,
				}}
			>
				<CardsSettings
					actions={
						<>
							<Button
								variant="outlined"
								onClick={() => setPreviewOpen(true)}
								sx={{
									flexShrink: 0,
									width: { xs: '100%', sm: 'auto' },
									whiteSpace: 'nowrap',
									px: 2,
									borderColor: accents.preview.accent,
									color: accents.preview.accent,
									'&:hover': {
										borderColor: accents.preview.accent,
										bgcolor: accents.preview.soft,
									},
								}}
							>
								{t('previewSheet')}
							</Button>
							<GeneratePanel
								label={t('generateCards')}
								loading={loading}
								progress={progress}
								ready={ready}
								onGenerate={handleGenerate}
								bare
								compact
							/>
						</>
					}
				/>
				<Box
					sx={{
						...sectionCardSx(accents.marker),
						p: { xs: 1.25, sm: 1.5, md: 1.75 },
						display: 'flex',
						flexDirection: 'column',
						minWidth: 0,
					}}
				>
					<Typography
						variant="h6"
						sx={{
							mb: 1,
							pl: 0.5,
							color: accents.marker.accent,
							fontWeight: 700,
							fontSize: { xs: '1.1rem', md: '1.25rem' },
						}}
					>
						{t('deck')}
					</Typography>
					<Box
						sx={{
							pl: { xs: 0, sm: 0.5 },
							minWidth: 0,
							width: '100%',
							display: 'flex',
							flexDirection: 'column',
							gap: 1,
						}}
					>
						<CardDuplexPanel embedded />
						<CardDeckList />
					</Box>
				</Box>
			</Box>

			<AppDialog
				open={previewOpen}
				onClose={() => setPreviewOpen(false)}
				fullWidth
				tone={accents.preview}
				maxWidth="xl"
				aria-labelledby="cards-sheet-preview-title"
				PaperProps={{
					sx: {
						width: { xs: '100%', md: 'min(1280px, calc(100% - 32px))' },
						height: { xs: '100%', md: '94vh' },
						maxHeight: { xs: '100%', md: '94vh' },
					},
				}}
			>
				<DialogTitle id="cards-sheet-preview-title">{t('sheetPreview')}</DialogTitle>
				<DialogContent
					dividers
					sx={{
						display: 'flex',
						flexDirection: 'column',
						flex: 1,
						minHeight: 0,
						overflow: 'hidden',
					}}
				>
					<CardsSheetPreview pageSize={pageSize} />
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPreviewOpen(false)}>{t('close')}</Button>
				</DialogActions>
			</AppDialog>
		</>
	);
};

export default CardsWorkspace;
