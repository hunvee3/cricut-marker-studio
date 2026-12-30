import { useMemo, useRef, useState } from 'react';
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useCardsDeckAtom } from '../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../store/atoms/cardsAdvancedSlotsAtom';
import {
	bleedBox,
	composeCardsSheets,
	type CardsComposedPage,
	type CardsSheetPlacement,
} from '../../helpers/composeCardsSheets';
import {
	CUT_MARK_CSS,
	CUT_MARK_STROKE_MM,
} from '../../helpers/cardCutMarks';
import { useElementWidth } from '../../hooks/useElementWidth';

/** MUI `sx` treats bare numbers as theme spacing — always pass CSS pixels as strings. */
const px = (n: number) => `${n}px`;

const FRAME_CSS = 'rgb(51, 51, 51)';
const FRAME_STROKE_MM = 0.2;

type PreviewSide = 'front' | 'back';

const placementTransform = (placement: CardsSheetPlacement): string => {
	const parts: string[] = [];
	if (placement.mirrorX) parts.push('scaleX(-1)');
	if (Math.abs(placement.draw.rotationDeg) > 1e-6) {
		parts.push(`rotate(${placement.draw.rotationDeg}deg)`);
	}
	return parts.join(' ');
};

const SheetPage = ({
	page,
	scale,
}: {
	page: CardsComposedPage;
	scale: number;
}) => {
	const cssW = page.pageWidthMm * scale;
	const cssH = page.pageHeightMm * scale;
	const frameStroke = Math.max(1, FRAME_STROKE_MM * scale);

	return (
		<Box
			sx={{
				position: 'relative',
				width: px(cssW),
				height: px(cssH),
				flexShrink: 0,
				bgcolor: page.backgroundColor,
				border: '1px solid',
				borderColor: 'divider',
				boxShadow: '0 8px 24px rgba(28, 25, 22, 0.08)',
				overflow: 'hidden',
			}}
		>
			{page.placements.map((placement, index) => {
				const clip = bleedBox(
					placement.draw,
					placement.bleedMm,
					page.pageWidthMm,
					page.pageHeightMm
				);
				const transform = placementTransform(placement);
				return (
					<Box
						key={`${placement.trim.xMm}-${placement.trim.yMm}-${index}`}
						sx={{
							position: 'absolute',
							left: px(clip.xMm * scale),
							top: px(clip.yMm * scale),
							width: px(clip.widthMm * scale),
							height: px(clip.heightMm * scale),
							overflow: 'hidden',
							transform: transform || undefined,
							transformOrigin: 'center center',
						}}
					>
						{placement.asset ? (
							<Box
								component="img"
								src={placement.asset.url}
								alt={placement.asset.fileName}
								sx={{
									width: '100%',
									height: '100%',
									objectFit: 'cover',
									display: 'block',
									pointerEvents: 'none',
									userSelect: 'none',
								}}
							/>
						) : (
							<Box
								sx={{
									width: '100%',
									height: '100%',
									bgcolor: 'rgba(28, 25, 22, 0.04)',
								}}
							/>
						)}
					</Box>
				);
			})}
			{page.outerFrame &&
				page.placements.map((placement, index) => (
					<Box
						key={`frame-${placement.trim.xMm}-${placement.trim.yMm}-${index}`}
						sx={{
							position: 'absolute',
							left: px(placement.trim.xMm * scale),
							top: px(placement.trim.yMm * scale),
							width: px(placement.trim.widthMm * scale),
							height: px(placement.trim.heightMm * scale),
							boxSizing: 'border-box',
							border: `${px(frameStroke)} solid ${FRAME_CSS}`,
							pointerEvents: 'none',
						}}
					/>
				))}
			<Box
				component="svg"
				viewBox={`0 0 ${page.pageWidthMm} ${page.pageHeightMm}`}
				sx={{
					position: 'absolute',
					inset: 0,
					width: '100%',
					height: '100%',
					pointerEvents: 'none',
					overflow: 'visible',
				}}
			>
				{page.cutMarks.map((mark, index) => (
					<line
						key={`${mark.x1Mm}-${mark.y1Mm}-${mark.x2Mm}-${mark.y2Mm}-${index}`}
						x1={mark.x1Mm}
						y1={mark.y1Mm}
						x2={mark.x2Mm}
						y2={mark.y2Mm}
						stroke={CUT_MARK_CSS}
						strokeWidth={CUT_MARK_STROKE_MM}
						strokeLinecap="butt"
					/>
				))}
			</Box>
		</Box>
	);
};

const CardsSheetPreview = () => {
	const [deck] = useCardsDeckAtom();
	const [layout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const viewportRef = useRef<HTMLDivElement>(null);
	const [side, setSide] = useState<PreviewSide>('front');

	const composition = useMemo(
		() => composeCardsSheets(deck, layout, advancedSlots),
		[deck, layout, advancedSlots]
	);

	const empty = deck.length === 0;
	const viewportWidth = useElementWidth(viewportRef, empty);

	const firstFront = composition.pages.find(
		(page) => page.sheetIndex === 0 && page.side !== 'back'
	);
	const firstBack = composition.pages.find(
		(page) => page.sheetIndex === 0 && page.side === 'back'
	);
	const showToggle = Boolean(firstBack);
	const activePage =
		showToggle && side === 'back' ? firstBack : firstFront;

	if (empty) {
		return (
			<Box
				ref={viewportRef}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 280 },
					width: '100%',
					display: 'grid',
					placeItems: 'center',
					borderRadius: 1,
					border: '1px dashed',
					borderColor: 'divider',
					bgcolor: 'rgba(27, 58, 75, 0.03)',
					px: 2,
				}}
			>
				<Typography variant="body2" color="text.secondary" textAlign="center">
					Import card images to preview the first sheet.
				</Typography>
			</Box>
		);
	}

	const pageWidthMm = activePage?.pageWidthMm ?? 210;
	const available = Math.max(120, viewportWidth);
	const scale = Math.min(1, available / pageWidthMm);

	return (
		<Box
			sx={{
				flex: 1,
				minHeight: 0,
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
				gap: 1,
			}}
		>
			{showToggle && (
				<ToggleButtonGroup
					exclusive
					size="small"
					value={side}
					onChange={(_event, next: PreviewSide | null) => {
						if (next) setSide(next);
					}}
					aria-label="Preview sheet side"
					sx={{ alignSelf: 'flex-start' }}
				>
					<ToggleButton value="front">Front</ToggleButton>
					<ToggleButton value="back">Back</ToggleButton>
				</ToggleButtonGroup>
			)}
			<Box
				ref={viewportRef}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 0 },
					width: '100%',
					overflow: 'auto',
					WebkitOverflowScrolling: 'touch',
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'flex-start',
					py: 1,
				}}
			>
				{activePage ? (
					<SheetPage page={activePage} scale={scale} />
				) : (
					<Typography variant="body2" color="text.secondary">
						Sheet preview unavailable.
					</Typography>
				)}
			</Box>
		</Box>
	);
};

export default CardsSheetPreview;
