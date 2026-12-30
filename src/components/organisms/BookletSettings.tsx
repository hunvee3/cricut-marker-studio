import {
	Alert,
	Box,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSetAtom } from 'jotai';
import PdfPickerInput from '../molecules/PdfPickerInput';
import { documentPathsAtom } from '../../store/atoms/projectAtoms';
import GeneratePanel from '../molecules/GeneratePanel';
import { accents, sectionCardSx, type AccentTone } from '../../theme/accents';
import { useBookletSourcePdfAtom } from '../../store/atoms/bookletSourcePdfAtom';
import { useBookletContentHeightMmAtom } from '../../store/atoms/bookletContentHeightMmAtom';
import { useBookletGapMmAtom } from '../../store/atoms/bookletGapMmAtom';
import { loadBookletSourceMeta } from '../../helpers/loadBookletSourceMeta';
import { computeBookletLayout } from '../../helpers/computeBookletLayout';
import generateBooklet from '../../helpers/generateBooklet';

const Section = ({
	tone,
	icon,
	title,
	children,
}: {
	tone: AccentTone;
	icon: ReactNode;
	title: string;
	children: ReactNode;
}) => (
	<Box sx={sectionCardSx(tone)}>
		<Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25, pl: 0.5 }}>
			<Box
				sx={{
					width: 28,
					height: 28,
					borderRadius: 1,
					display: 'grid',
					placeItems: 'center',
					bgcolor: tone.soft,
					color: tone.accent,
				}}
			>
				{icon}
			</Box>
			<Typography variant="subtitle1" sx={{ fontWeight: 700, color: tone.accent }}>
				{title}
			</Typography>
		</Stack>
		<Box sx={{ pl: 0.5 }}>{children}</Box>
	</Box>
);

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const BookletSettings = () => {
	const [source, setSource] = useBookletSourcePdfAtom();
	const [contentHeightMm, setContentHeightMm] = useBookletContentHeightMmAtom();
	const [gapMm, setGapMm] = useBookletGapMmAtom();
	const [heightDraft, setHeightDraft] = useState(String(contentHeightMm));
	const [gapDraft, setGapDraft] = useState(String(gapMm));
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);
	const [loadError, setLoadError] = useState<string | null>(null);
	const setPaths = useSetAtom(documentPathsAtom);

	useEffect(() => {
		setHeightDraft(String(contentHeightMm));
	}, [contentHeightMm]);

	useEffect(() => {
		setGapDraft(String(gapMm));
	}, [gapMm]);

	const layout = useMemo(() => {
		if (!source) return null;
		return computeBookletLayout({
			contentHeightMm,
			gapMm,
			sourcePageWidthPt: source.pageWidthPt,
			sourcePageHeightPt: source.pageHeightPt,
		});
	}, [source, contentHeightMm, gapMm]);

	const ready = Boolean(source);

	const handleFile = async (file: File, path: string | null) => {
		setLoadError(null);
		try {
			const meta = await loadBookletSourceMeta(file);
			if (source?.url) {
				URL.revokeObjectURL(source.url);
			}
			setSource({
				file,
				url: URL.createObjectURL(file),
				pageCount: meta.pageCount,
				pageWidthPt: meta.pageWidthPt,
				pageHeightPt: meta.pageHeightPt,
			});
			setPaths((prev) => ({ ...prev, booklet: path }));
		} catch (error) {
			console.error(error);
			setLoadError(
				error instanceof Error
					? error.message
					: 'Could not load that PDF. Please choose a valid file.'
			);
		}
	};
	const commitHeight = () => {
		const next = parseMmField(heightDraft, contentHeightMm);
		setContentHeightMm(next);
		setHeightDraft(String(next));
	};

	const commitGap = () => {
		const next = parseMmField(gapDraft, gapMm);
		setGapMm(next);
		setGapDraft(String(next));
	};

	const handleGenerate = async () => {
		if (!source) return;
		setLoading(true);
		setProgress(4);
		try {
			const outputUrl = await generateBooklet(
				source,
				contentHeightMm,
				gapMm,
				setProgress
			);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: 'Booklet generation failed. Please try again.'
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	return (
		<Stack spacing={1.75}>
			<Section
				tone={accents.main}
				icon={<DescriptionOutlinedIcon sx={{ fontSize: 18 }} />}
				title="Source PDF"
			>
				<PdfPickerInput
					buttonText={source ? 'Replace' : 'Choose file'}
					inputLabel="Booklet document"
					onFile={handleFile}
				/>
				<Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
					{source
						? `${source.file.name} · ${source.pageCount} page${source.pageCount === 1 ? '' : 's'}`
						: 'No document selected'}
				</Typography>
				{loadError && (
					<Alert severity="error" sx={{ mt: 1.25 }}>
						{loadError}
					</Alert>
				)}
			</Section>

			<Section
				tone={accents.marker}
				icon={<StraightenOutlinedIcon sx={{ fontSize: 18 }} />}
				title="Layout"
			>
				<Stack spacing={1.5}>
					<TextField
						label="Content height (mm)"
						type="number"
						size="small"
						fullWidth
						value={heightDraft}
						onChange={(e) => setHeightDraft(e.target.value)}
						onBlur={commitHeight}
						inputProps={{ step: 0.1 }}
					/>
					<TextField
						label="Inter-page gap (mm)"
						type="number"
						size="small"
						fullWidth
						value={gapDraft}
						onChange={(e) => setGapDraft(e.target.value)}
						onBlur={commitGap}
						inputProps={{ step: 0.1 }}
					/>
					{layout?.layoutClamped && (
						<Alert severity="warning">Layout adjusted to fit A4 landscape.</Alert>
					)}
				</Stack>
			</Section>

			<GeneratePanel
				label="Generate booklet"
				loading={loading}
				progress={progress}
				ready={ready}
				onGenerate={handleGenerate}
			/>
		</Stack>
	);
};

export default BookletSettings;
