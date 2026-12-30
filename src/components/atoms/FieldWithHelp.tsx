import { Box } from '@mui/material';
import type { ReactNode } from 'react';
import OptionHelp from './OptionHelp';

export const HelpLabel = ({
	label,
	help,
}: {
	label: string;
	help: string;
}) => (
	<Box
		component="span"
		sx={{ display: 'inline-flex', alignItems: 'center', minWidth: 0 }}
	>
		{label}
		<OptionHelp text={help} label={label} />
	</Box>
);

const FieldWithHelp = ({
	label,
	help,
	children,
}: {
	label: string;
	help: string;
	children: ReactNode;
}) => (
	<Box
		sx={{
			display: 'flex',
			alignItems: 'center',
			gap: 0.25,
			minWidth: 0,
			width: '100%',
		}}
	>
		<Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
		<OptionHelp text={help} label={label} />
	</Box>
);

export default FieldWithHelp;
