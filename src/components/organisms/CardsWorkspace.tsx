import { Box, Typography } from '@mui/material';
import { useState } from 'react';
import CardsSettings from './CardsSettings';
import CardsSheetPreview from '../molecules/CardsSheetPreview';
import GeneratePanel from '../molecules/GeneratePanel';
import { accents, sectionCardSx } from '../../theme/accents';
import { useCardsDeckAtom } from '../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../store/atoms/cardsAdvancedSlotsAtom';
import generateCardsPdf from '../../helpers/generateCardsPdf';

const CardsWorkspace = () => {
	const [deck] = useCardsDeckAtom();
	const [layout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);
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
				setProgress
			);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: 'Cards generation failed. Please try again.'
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 340px) minmax(0, 1fr)' },
				gridTemplateAreas: {
					xs: `"settings" "preview" "generate"`,
					md: `"settings preview" "generate preview"`,
				},
				gap: { xs: 2, md: 3 },
				alignItems: 'stretch',
				width: '100%',
			}}
		>
			<Box sx={{ minWidth: 0, gridArea: 'settings' }}>
				<CardsSettings />
			</Box>
			<Box
				sx={{
					...sectionCardSx(accents.preview),
					p: { xs: 1.5, sm: 2, md: 3 },
					minHeight: { xs: 280, md: 420 },
					display: 'flex',
					flexDirection: 'column',
					minWidth: 0,
					gridArea: 'preview',
				}}
			>
				<Typography
					variant="h6"
					sx={{
						mb: 1.5,
						pl: 0.5,
						color: accents.preview.accent,
						fontWeight: 700,
						fontSize: { xs: '1.1rem', md: '1.25rem' },
					}}
				>
					Sheet preview
				</Typography>
				<Box
					sx={{
						pl: { xs: 0, sm: 0.5 },
						flex: 1,
						minHeight: 0,
						minWidth: 0,
						width: '100%',
						display: 'flex',
						flexDirection: 'column',
					}}
				>
					<CardsSheetPreview />
				</Box>
			</Box>
			<Box sx={{ minWidth: 0, gridArea: 'generate' }}>
				<GeneratePanel
					label="Generate cards"
					loading={loading}
					progress={progress}
					ready={ready}
					onGenerate={handleGenerate}
				/>
			</Box>
		</Box>
	);
};

export default CardsWorkspace;
