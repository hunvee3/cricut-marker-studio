import { Box, Tooltip } from '@mui/material';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';

const OptionHelp = ({
	text,
	label,
}: {
	text: string;
	label: string;
}) => (
	<Tooltip
		title={text}
		enterDelay={200}
		enterTouchDelay={0}
		leaveTouchDelay={4000}
		placement="top"
	>
		<Box
			component="span"
			role="img"
			aria-label={`${label}: ${text}`}
			tabIndex={0}
			onClick={(event) => {
				event.preventDefault();
				event.stopPropagation();
			}}
			onMouseDown={(event) => {
				event.preventDefault();
				event.stopPropagation();
			}}
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				width: 18,
				height: 18,
				ml: 0.5,
				color: 'text.secondary',
				cursor: 'help',
				flexShrink: 0,
				borderRadius: '50%',
				'&:hover, &:focus-visible': {
					color: 'text.primary',
				},
			}}
		>
			<HelpOutlineOutlinedIcon sx={{ fontSize: 16 }} />
		</Box>
	</Tooltip>
);

export default OptionHelp;
