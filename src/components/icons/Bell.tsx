import { VoidComponent } from 'solid-js'
import { IconProps } from './index'

type BellProps = IconProps & { filled?: boolean }

const Bell: VoidComponent<BellProps> = (props) => (
	<svg
		width={props.size ?? 20}
		height={props.size ?? 20}
		viewBox='0 0 24 24'
		xmlns='http://www.w3.org/2000/svg'
		class={props.class}
		fill={props.filled ? 'currentColor' : 'none'}
		stroke='currentColor'
		stroke-width='1.8'
		stroke-linecap='round'
		stroke-linejoin='round'>
		<path d='M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9' />
		<path d='M13.7 21a2 2 0 0 1-3.4 0' />
	</svg>
)

export default Bell
