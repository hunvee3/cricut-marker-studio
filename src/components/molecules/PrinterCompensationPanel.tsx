import {
	Box,
	Button,
	Collapse,
	IconButton,
	InputAdornment,
	Stack,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Tooltip,
	Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { useMemo, useState } from 'react';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import {
	defaultPrinterCompensation,
	usePrinterTransformAtom,
	type PageTransform,
	type PrinterCompensationSettings,
} from '../../store/atoms/printerTransformAtom';
import { accents, sectionCardSx } from '../../theme/accents';
import PrinterCalibrationSheetDialog from './PrinterCalibrationSheetDialog';

type GroupKey = keyof PrinterCompensationSettings;

const fieldConfigs: {
	key: keyof PageTransform;
	label: string;
	unit: string;
	tip: string;
}[] = [
	{ key: 'offsetXMm', label: 'X', unit: 'mm', tip: 'Offset X — negative left, positive right' },
	{ key: 'offsetYMm', label: 'Y', unit: 'mm', tip: 'Offset Y — negative up, positive down' },
	{ key: 'rotationDeg', label: 'Rot', unit: '°', tip: 'Rotation — positive counter-clockwise, top-left pivot' },
	{ key: 'skewMm', label: 'Skew', unit: 'mm', tip: 'Skew — top fixed; negative bottom left, positive right' },
];

const parseField = (raw: string): number => {
	if (raw.trim() === '') return 0;
	const n = Number(raw);
	return Number.isFinite(n) ? n : 0;
};

const PrinterCompensationPanel = () => {
	const [printerTransform, setPrinterTransform] = usePrinterTransformAtom();
	const [mainPdf] = useMainPDFAtom();
	const [group, setGroup] = useState<GroupKey>('odd');
	const [open, setOpen] = useState(false);
	const [sheetOpen, setSheetOpen] = useState(false);
	const tone = group === 'odd' ? accents.printerOdd : accents.printerEven;

	const activeTotal = useMemo(() => {
		const count = (g: GroupKey) =>
			fieldConfigs.filter(({ key }) => printerTransform[g][key] !== 0).length;
		return count('odd') + count('even');
	}, [printerTransform]);

	const activeCount = (g: GroupKey) =>
		fieldConfigs.filter(({ key }) => printerTransform[g][key] !== 0).length;

	const updateField = (key: keyof PageTransform, raw: string) => {
		const value = parseField(raw);
		setPrinterTransform((prev) => ({
			...prev,
			[group]: { ...prev[group], [key]: value },
		}));
	};

	const clearAll = (event: React.MouseEvent) => {
		event.stopPropagation();
		setPrinterTransform(defaultPrinterCompensation());
	};

	return (
		<Box sx={sectionCardSx(tone)}>
			<Stack
				direction="row"
				alignItems="center"
				spacing={1}
				onClick={() => setOpen((v) => !v)}
				sx={{
					pl: 0.5,
					cursor: 'pointer',
					userSelect: 'none',
					'&:hover .title': { color: tone.accent },
				}}
			>
				<Box
					sx={{
						width: 28,
						height: 28,
						borderRadius: 1,
						display: 'grid',
						placeItems: 'center',
						bgcolor: tone.soft,
						color: tone.accent,
						flexShrink: 0,
					}}
				>
					<PrintOutlinedIcon sx={{ fontSize: 18 }} />
				</Box>
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography
						className="title"
						variant="subtitle2"
						sx={{ fontWeight: 700, lineHeight: 1.2, transition: 'color 120ms' }}
					>
						Printer compensation
					</Typography>
				</Box>
				{activeTotal > 0 && !open && (
					<Box
						sx={{
							px: 1,
							py: 0.25,
							borderRadius: 999,
							bgcolor: tone.accent,
							color: '#f7f4ee',
							fontSize: 11,
							fontWeight: 700,
						}}
					>
						{activeTotal}
					</Box>
				)}
				<IconButton
					size="small"
					aria-label={open ? 'Collapse printer compensation' : 'Expand printer compensation'}
					onClick={(e) => {
						e.stopPropagation();
						setOpen((v) => !v);
					}}
					sx={{
						color: tone.accent,
						transform: open ? 'rotate(180deg)' : 'none',
						transition: 'transform 160ms',
					}}
				>
					<ExpandMoreIcon fontSize="small" />
				</IconButton>
			</Stack>

			<Collapse in={open} unmountOnExit>
				<Box sx={{ pt: 1.5, pl: 0.5 }}>
					<ToggleButtonGroup
						exclusive
						fullWidth
						size="small"
						value={group}
						onChange={(_, next: GroupKey | null) => {
							if (next) setGroup(next);
						}}
						sx={{
							mb: 1,
							'& .MuiToggleButton-root': {
								py: 0.45,
								textTransform: 'none',
								fontWeight: 600,
								fontSize: 13,
								borderColor: 'divider',
							},
							'& .MuiToggleButton-root.Mui-selected': {
								bgcolor: `${tone.accent} !important`,
								color: '#f7f4ee !important',
								borderColor: `${tone.accent} !important`,
							},
						}}
					>
						<ToggleButton value="odd">
							Odd{activeCount('odd') ? ` · ${activeCount('odd')}` : ''}
						</ToggleButton>
						<ToggleButton value="even">
							Even{activeCount('even') ? ` · ${activeCount('even')}` : ''}
						</ToggleButton>
					</ToggleButtonGroup>

					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: '1fr 1fr',
							gap: 0.75,
						}}
					>
						{fieldConfigs.map(({ key, label, unit, tip }) => (
							<Tooltip key={key} title={tip} enterDelay={350} placement="top">
								<TextField
									label={label}
									type="number"
									size="small"
									value={printerTransform[group][key]}
									onChange={(e) => updateField(key, e.target.value)}
									inputProps={{ step: 0.1 }}
									InputProps={{
										endAdornment: (
											<InputAdornment position="end">
												<Typography variant="caption" color="text.secondary">
													{unit}
												</Typography>
											</InputAdornment>
										),
									}}
									sx={{
										'& .MuiOutlinedInput-root': {
											bgcolor: 'rgba(251, 248, 243, 0.9)',
											'&.Mui-focused fieldset': { borderColor: tone.accent },
										},
										'& .MuiInputLabel-root.Mui-focused': { color: tone.accent },
										'& input': { py: 0.85 },
									}}
								/>
							</Tooltip>
						))}
					</Box>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
							gap: 1,
							mt: 1.25,
						}}
					>
						<Button
							variant="contained"
							size="small"
							startIcon={<PrintOutlinedIcon />}
							onClick={(e) => {
								e.stopPropagation();
								setSheetOpen(true);
							}}
							sx={{
								bgcolor: tone.accent,
								'&:hover': { bgcolor: tone.accent, filter: 'brightness(0.92)' },
							}}
						>
							Print calibration sheet
						</Button>
						<Button
							variant="outlined"
							size="small"
							disabled={activeTotal === 0}
							onClick={clearAll}
							sx={{
								borderColor: tone.accent,
								color: tone.accent,
								'&:hover': {
									borderColor: tone.accent,
									bgcolor: tone.soft,
								},
							}}
						>
							Clear all
						</Button>
					</Box>
				</Box>
			</Collapse>

			<PrinterCalibrationSheetDialog
				open={sheetOpen}
				mainPdf={mainPdf}
				onClose={() => setSheetOpen(false)}
			/>
		</Box>
	);
};

export default PrinterCompensationPanel;
